import { z } from 'zod';
import { toIsoDate } from '@/domain/dates';
import { tabs, type Workbook } from './sheetFormat';

export const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim();
const endpoint = 'https://sheets.googleapis.com/v4/spreadsheets';
const scope = 'https://www.googleapis.com/auth/drive.file';

type OAuth = {
  initTokenClient(options: {
    client_id: string;
    scope: string;
    include_granted_scopes: boolean;
    callback: (response: { access_token?: string; error?: string }) => void;
    error_callback: (error: { type: string }) => void;
  }): { requestAccessToken: () => void };
};

declare global {
  interface Window {
    google?: { accounts?: { oauth2?: OAuth } };
  }
}

let loading: Promise<void> | undefined;

export function loadGoogle() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    const fail = () => {
      loading = undefined;
      script.remove();
      reject(new Error('গুগল চালু করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।'));
    };
    const timeout = window.setTimeout(fail, 20000);
    script.addEventListener('load', () => {
      clearTimeout(timeout);
      if (window.google?.accounts?.oauth2) resolve();
      else fail();
    });
    script.addEventListener('error', () => {
      clearTimeout(timeout);
      fail();
    });
    document.head.append(script);
  });
  return loading;
}

// Run directly from the click so the account chooser isn't blocked as a popup.
export function authorize(): Promise<string> {
  return new Promise((resolve, reject) => {
    const oauth = window.google?.accounts?.oauth2;
    if (!oauth || !googleClientId) throw new Error('গুগল সংযোগ প্রস্তুত নয়');
    oauth
      .initTokenClient({
        client_id: googleClientId,
        scope,
        include_granted_scopes: false,
        callback: (response) => {
          if (response.access_token && !response.error) resolve(response.access_token);
          else reject(new Error('গুগল শিট ব্যবহারের অনুমতি পাওয়া যায়নি'));
        },
        error_callback: ({ type }) =>
          reject(
            new Error(
              type === 'popup_closed'
                ? 'গুগল লগইন বাতিল হয়েছে'
                : 'গুগল লগইন খোলা যায়নি। পপ-আপের অনুমতি দিন।',
            ),
          ),
      })
      .requestAccessToken();
  });
}

const idSchema = z.string().regex(/^[\w-]+$/);

export function spreadsheetId(input: string): string {
  const value = input.trim();
  const id =
    /^https:\/\/docs\.google\.com\/spreadsheets\/(?:u\/\d+\/)?d\/([\w-]+)(?:[/?#]|$)/.exec(
      value,
    )?.[1] ?? value;
  if (!idSchema.safeParse(id).success) throw new Error('সঠিক গুগল শিট লিংক বা আইডি দিন');
  return id;
}

async function request(token: string, path: string, body?: unknown): Promise<unknown> {
  const response = await fetch(`${endpoint}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(60000),
  });
  if (!response.ok) {
    if (response.status === 401) throw new Error('আবার গুগলে লগইন করুন');
    if (response.status === 403 || response.status === 404) {
      throw new Error('শিট পাওয়া যায়নি বা অনুমতি নেই। একই অ্যাকাউন্ট ও এই অ্যাপের শিট ব্যবহার করুন।');
    }
    throw new Error(`গুগল শিট অনুরোধ ব্যর্থ (${response.status})। শিটের ফরম্যাট ও সংযোগ পরীক্ষা করুন।`);
  }
  return response.json();
}

export async function createSheet(token: string, workbook: Workbook) {
  const result = await request(token, '?fields=spreadsheetId', {
    properties: { title: `Amal Admin · ${toIsoDate(new Date())}` },
    sheets: workbook.map((rows, index) => ({
      properties: {
        title: tabs[index],
        gridProperties: {
          frozenRowCount: 1,
          rowCount: Math.max(1000, rows.length),
          columnCount: 26,
        },
      },
      data: [
        {
          rowData: rows.map((row) => ({
            values: row.map((text) => ({
              userEnteredValue: { stringValue: text },
              userEnteredFormat: { numberFormat: { type: 'TEXT' } },
            })),
          })),
        },
      ],
    })),
  });
  return z.object({ spreadsheetId: idSchema }).parse(result).spreadsheetId;
}

export async function readSheet(token: string, id: string): Promise<Workbook> {
  const query = new URLSearchParams({ valueRenderOption: 'UNFORMATTED_VALUE' });
  for (const tab of tabs) query.append('ranges', `'${tab}'`);
  const response = await request(token, `/${idSchema.parse(id)}/values:batchGet?${query}`);
  const cell = z.union([z.string(), z.number()]).transform(String);
  const result = z
    .object({
      valueRanges: z.array(z.object({ values: z.array(z.array(cell)) })).length(tabs.length),
    })
    .safeParse(response);
  if (!result.success) throw new Error('সঠিক আমল শিট নয়। ট্যাব ও কলাম পরীক্ষা করুন।');
  return result.data.valueRanges.map(({ values }) => values);
}
