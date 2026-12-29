import { Download, ExternalLink, Upload } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { toBnDigits } from '@/lib/bn';
import { toast } from '@/stores/uiStore';
import { exportBackup } from './backup';
import {
  authorize,
  createSheet,
  googleClientId,
  loadGoogle,
  readSheet,
  spreadsheetId,
} from './googleSheets';
import { activeRecords, toWorkbook } from './sheetFormat';
import {
  applyReview,
  prepareReview,
  rememberExport,
  type Choice,
  type Decisions,
  type Review,
} from './sheetReview';

function display(value: unknown) {
  if (value === undefined || value === '') return '—';
  return typeof value === 'string' ? value : JSON.stringify(value, null, 2);
}

const choices = ['existing', 'incoming'] as const;
const labels = { existing: 'অ্যাপেরটি রাখুন', incoming: 'শিটেরটি নিন' };

export function SheetPreview({
  review,
  onConfirm,
  busy,
}: {
  review: Review;
  onConfirm: (decisions: Decisions) => void;
  busy: boolean;
}) {
  const [decisions, setDecisions] = useState<Decisions>({});
  const conflicts = review.changes.filter((change) => change.conflict);
  const unresolved = conflicts.filter(({ key }) => !decisions[key]).length;
  const added = review.changes.filter((change) => change.added).length;
  const updated = review.changes.length - conflicts.length - added;
  const chooseAll = (choice: Choice) => {
    setDecisions(Object.fromEntries(conflicts.map(({ key }) => [key, choice])));
  };
  if (!review.changes.length) return <p>ইমপোর্ট করার মতো পরিবর্তন নেই।</p>;
  return (
    <div className="space-y-4 text-sm">
      <p>
        নতুন {toBnDigits(added)}টি · পরিবর্তিত {toBnDigits(updated)}টি · অমিল{' '}
        {toBnDigits(conflicts.length)}টি
      </p>
      {conflicts.length > 0 && (
        <>
          <p>
            শুধু অমিলের জন্য সিদ্ধান্ত নিন। অন্য পরিবর্তনগুলো স্বয়ংক্রিয়ভাবে একত্র হবে। আগের কপি না থাকলে সব পার্থক্য
            অমিল হিসেবে দেখানো হয়।
          </p>
          <div className="flex flex-wrap gap-2">
            {choices.map((choice) => (
              <Button
                key={choice}
                disabled={busy}
                size="sm"
                variant="outline"
                onClick={() => chooseAll(choice)}
              >
                সবগুলোতে {labels[choice]}
              </Button>
            ))}
          </div>
        </>
      )}
      {review.changes.map((change) => (
        <details
          key={change.key}
          open={change.conflict}
          className="rounded-2xl border border-stone-200 bg-white p-3 wrap-anywhere"
        >
          <summary className="cursor-pointer font-semibold text-brand-900">
            {change.conflict ? 'অমিল' : change.added ? 'নতুন' : 'পরিবর্তিত'} · {change.name}
          </summary>
          <div className="mt-2 text-xs text-stone-500">{change.key}</div>
          {change.differences.map((diff) => (
            <div
              key={diff.field}
              className="mt-3 space-y-1 border-t border-stone-100 pt-2 whitespace-pre-wrap"
            >
              <strong className={diff.conflict ? 'text-amber-800' : undefined}>
                {diff.field}
                {diff.conflict && ' · অমিল'}
              </strong>
              {diff.conflict && (
                <p className="text-stone-500">আগের কপি: {display(diff.original)}</p>
              )}
              {!change.added && <p>অ্যাপ: {display(diff.existing)}</p>}
              <p>শিট: {display(diff.incoming)}</p>
            </div>
          ))}
          {change.conflict && (
            <fieldset className="mt-3 flex flex-wrap gap-2" disabled={busy}>
              <legend className="sr-only">{change.name}</legend>
              {choices.map((choice) => (
                <Button
                  key={choice}
                  size="sm"
                  variant={decisions[change.key] === choice ? 'primary' : 'outline'}
                  aria-pressed={decisions[change.key] === choice}
                  onClick={() => setDecisions({ ...decisions, [change.key]: choice })}
                >
                  {labels[choice]}
                </Button>
              ))}
            </fieldset>
          )}
        </details>
      ))}
      <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-2 bg-cream py-2">
        {unresolved > 0 && <output>বাকি {toBnDigits(unresolved)}টি</output>}
        <Button disabled={busy || unresolved > 0} onClick={() => onConfirm(decisions)}>
          ইমপোর্ট নিশ্চিত করুন
        </Button>
      </div>
    </div>
  );
}

export function SheetsControls() {
  const [action, setAction] = useState<'export' | 'import' | null>(null);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [link, setLink] = useState('');
  const [created, setCreated] = useState('');
  const [review, setReview] = useState<Review | null>(null);
  const [error, setError] = useState('');

  if (!googleClientId) {
    return (
      <p className="text-sm text-stone-600">
        গুগল শিট চালু করতে অ্যাপের গুগল ক্লায়েন্ট আইডি (VITE_GOOGLE_CLIENT_ID) সেট করুন।
      </p>
    );
  }

  async function run(task: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await task();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'গুগল শিট ব্যবহার করা যায়নি');
    } finally {
      setBusy(false);
    }
  }

  function open(mode: 'export' | 'import') {
    setAction(mode);
    setReview(null);
    setCreated('');
    void run(async () => {
      await loadGoogle();
      setReady(true);
    });
  }

  function transfer() {
    void run(async () => {
      if (action === 'export') {
        const token = await authorize();
        const workbook = toWorkbook(activeRecords(await exportBackup()));
        const id = await createSheet(token, workbook);
        const url = `https://docs.google.com/spreadsheets/d/${id}/edit`;
        setCreated(url);
        setLink(url);
        await rememberExport(id, workbook);
      } else {
        const id = spreadsheetId(link);
        const workbook = await readSheet(await authorize(), id);
        setReview(await prepareReview(id, workbook));
      }
    });
  }

  function confirm(decisions: Decisions) {
    if (!review) return;
    void run(async () => {
      const count = await applyReview(review, decisions);
      toast(`${toBnDigits(count)}টি রেকর্ড ইমপোর্ট হয়েছে`);
      setAction(null);
    });
  }

  return (
    <>
      <p className="text-sm text-stone-600">
        শিট থেকে পরিবর্তন আনার আগে মিলিয়ে দেখুন। শিটে সারি বাদ দিলে অ্যাপ থেকে তথ্য মুছবে না।
      </p>
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy} onClick={() => open('export')}>
          <Upload /> শিটে এক্সপোর্ট
        </Button>
        <Button disabled={busy} variant="outline" onClick={() => open('import')}>
          <Download /> শিট থেকে ইমপোর্ট
        </Button>
      </div>
      <Dialog
        open={action !== null}
        onOpenChange={(value) => {
          if (!value && !busy) setAction(null);
        }}
        title={
          review
            ? 'পরিবর্তন পর্যালোচনা'
            : action === 'export'
              ? 'গুগল শিটে এক্সপোর্ট'
              : 'গুগল শিট থেকে ইমপোর্ট'
        }
      >
        {created ? (
          <a
            href={created}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 font-medium text-brand-800 underline"
          >
            নতুন শিট খুলুন <ExternalLink size={16} />
          </a>
        ) : review ? (
          <SheetPreview review={review} onConfirm={confirm} busy={busy} />
        ) : (
          <div className="space-y-3 text-sm">
            {action === 'export' ? (
              <p>
                সব বিভাগের বর্তমান ক্যাটাগরি, আমল, রেফারেন্স ও লিংক আপনার গুগল ড্রাইভে নতুন শিটে পাঠানো হবে। তুলনার
                জন্য এই ব্রাউজারেও একটি কপি রাখা হবে।
              </p>
            ) : (
              <>
                <label htmlFor="sheet-url">
                  এই অ্যাপ থেকে এক্সপোর্ট করা শিটের লিংক বা আইডি দিন। একই গুগল অ্যাকাউন্ট ব্যবহার করুন।
                </label>
                <Input
                  id="sheet-url"
                  value={link}
                  onChange={(event) => setLink(event.target.value)}
                  disabled={busy}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                />
              </>
            )}
            <Button
              disabled={!ready || busy || (action === 'import' && !link.trim())}
              onClick={transfer}
            >
              {action === 'export' ? 'গুগলে লগইন করে পাঠান' : 'গুগলে লগইন করে শিট পড়ুন'}
            </Button>
          </div>
        )}
        {busy && <output className="mt-3 block text-sm">অপেক্ষা করুন…</output>}
        {error && (
          <p role="alert" className="mt-3 text-sm text-rose-700">
            {error}
          </p>
        )}
      </Dialog>
    </>
  );
}
