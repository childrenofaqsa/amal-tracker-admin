import { createFileRoute } from '@tanstack/react-router';
import { useLiveQuery } from 'dexie-react-hooks';
import { CloudOff, Download, HardDrive, Sheet, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AppHeader, PageBody } from '@/components/AppHeader';
import { Button } from '@/components/ui/button';
import { ConfirmDialog, Dialog } from '@/components/ui/dialog';
import { usePendingCount } from '@/db/hooks';
import {
  backupFileName,
  downloadJson,
  exportBackup,
  importBackup,
  parseBackup,
  resetAllData,
  type ImportMode,
} from '@/features/sync/backup';
import { SheetsControls } from '@/features/sync/SheetsControls';
import {
  getStorageInfo,
  requestPersistentStorage,
  type StorageInfo,
} from '@/features/sync/storage';
import { getLastSyncedAt } from '@/features/sync/syncEngine';
import { activeSyncProvider } from '@/features/sync/syncProvider';
import { formatBytesBn, formatDateBn, toBnDigits } from '@/lib/bn';
import { toast, useUiStore } from '@/stores/uiStore';

export const Route = createFileRoute('/settings')({
  component: SettingsPage,
});

function SettingsPage() {
  return (
    <>
      <AppHeader
        subtitle="সেটিংস ও ব্যাকআপ"
        back={{ to: '/$section', params: { section: 'amal' } }}
      />
      <PageBody>
        <SyncCard />
        <BackupCard />
        <Card icon={<Sheet />} title="গুগল শিট">
          <SheetsControls />
        </Card>
        <StorageCard />
        <DangerCard />
      </PageBody>
    </>
  );
}

function Card({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="space-y-3 rounded-3xl border border-stone-200 bg-white p-4 shadow-sm">
      <h2 className="flex items-center gap-2 font-semibold text-stone-800 [&_svg]:size-5 [&_svg]:text-brand-700">
        {icon}
        {title}
      </h2>
      {children}
    </section>
  );
}

function SyncCard() {
  const pending = usePendingCount();
  const lastSyncedAt = useLiveQuery(() => getLastSyncedAt(), [], 0);
  const available = activeSyncProvider.isAvailable();

  return (
    <Card icon={<CloudOff />} title="ক্লাউড সিঙ্ক">
      <p className="text-sm text-stone-600">
        {available
          ? 'সিঙ্ক চালু আছে।'
          : 'সব তথ্য এখন শুধু এই ব্রাউজারে সংরক্ষিত আছে। Firebase সিঙ্ক ও লগইন শীঘ্রই যুক্ত হবে।'}
      </p>
      <dl className="grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-2xl bg-stone-50 p-3">
          <dt className="text-xs text-stone-500">অপেক্ষমাণ পরিবর্তন</dt>
          <dd className="text-lg font-bold text-brand-900">{toBnDigits(pending)}</dd>
        </div>
        <div className="rounded-2xl bg-stone-50 p-3">
          <dt className="text-xs text-stone-500">শেষ সিঙ্ক</dt>
          <dd className="font-semibold text-brand-900">
            {lastSyncedAt ? formatDateBn(new Date(lastSyncedAt), false) : 'কখনো হয়নি'}
          </dd>
        </div>
      </dl>
    </Card>
  );
}

async function exportToFile() {
  downloadJson(await exportBackup(), backupFileName());
  toast('ব্যাকআপ ফাইল ডাউনলোড হয়েছে');
}

function BackupCard() {
  const fileInput = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<{ name: string; text: string } | null>(null);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    try {
      parseBackup(text);
      setPendingFile({ name: file.name, text });
    } catch (e) {
      toast(e instanceof Error ? e.message : 'ফাইল পড়া যায়নি', 'error');
    }
  };

  const doImport = async (mode: ImportMode) => {
    if (!pendingFile) return;
    try {
      const result = await importBackup(pendingFile.text, mode);
      toast(
        `${toBnDigits(result.imported)}টি রেকর্ড ইমপোর্ট হয়েছে` +
          (result.skipped ? `, ${toBnDigits(result.skipped)}টি বাদ গেছে` : ''),
      );
    } catch (e) {
      toast(e instanceof Error ? e.message : 'ইমপোর্ট ব্যর্থ হয়েছে', 'error');
    } finally {
      setPendingFile(null);
    }
  };

  return (
    <Card icon={<Download />} title="ব্যাকআপ">
      <p className="text-sm text-stone-600">
        ব্রাউজারের ডেটা মুছে গেলে তথ্য হারাতে পারে। নিয়মিত ব্যাকআপ ফাইল ডাউনলোড করে রাখুন।
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={exportToFile}>
          <Download /> ব্যাকআপ ডাউনলোড
        </Button>
        <Button variant="outline" onClick={() => fileInput.current?.click()}>
          <Upload /> ব্যাকআপ থেকে ফেরত আনুন
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          aria-label="ব্যাকআপ ফাইল"
          onChange={(e) => {
            void onFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </div>
      <Dialog
        open={pendingFile !== null}
        onOpenChange={(open) => !open && setPendingFile(null)}
        title="ব্যাকআপ ইমপোর্ট"
        description={pendingFile?.name}
      >
        <div className="space-y-2 text-sm text-stone-600">
          <p>
            <strong>একত্র করুন:</strong> নতুন ও হালনাগাদ রেকর্ড যুক্ত হবে, বর্তমান তথ্য থাকবে।
          </p>
          <p>
            <strong>প্রতিস্থাপন:</strong> বর্তমান সব তথ্য মুছে ব্যাকআপের তথ্য বসবে।
          </p>
        </div>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={() => doImport('replace')}>
            প্রতিস্থাপন
          </Button>
          <Button onClick={() => doImport('merge')}>একত্র করুন</Button>
        </div>
      </Dialog>
    </Card>
  );
}

function StorageCard() {
  const [info, setInfo] = useState<StorageInfo | null>(null);
  const refresh = () => getStorageInfo().then(setInfo);

  useEffect(() => {
    void getStorageInfo().then(setInfo);
  }, []);

  return (
    <Card icon={<HardDrive />} title="স্টোরেজ">
      {info && (
        <dl className="space-y-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-stone-500">ব্যবহৃত</dt>
            <dd>
              {info.usage === null ? '—' : formatBytesBn(info.usage)}
              {info.quota !== null && ` / ${formatBytesBn(info.quota)}`}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-stone-500">স্থায়ী সংরক্ষণ</dt>
            <dd className={info.persisted ? 'text-brand-700' : 'text-amber-700'}>
              {info.persisted ? 'চালু' : 'চালু নেই'}
            </dd>
          </div>
        </dl>
      )}
      {info && !info.persisted && (
        <Button
          variant="soft"
          size="sm"
          onClick={async () => {
            const granted = await requestPersistentStorage();
            toast(
              granted ? 'স্থায়ী সংরক্ষণ চালু হয়েছে' : 'ব্রাউজার অনুমতি দেয়নি',
              granted ? 'success' : 'info',
            );
            await refresh();
          }}
        >
          <ShieldCheck /> স্থায়ী সংরক্ষণ চালু করুন
        </Button>
      )}
    </Card>
  );
}

function DangerCard() {
  const [confirming, setConfirming] = useState(false);

  return (
    <Card icon={<Trash2 />} title="সব তথ্য মুছুন">
      <p className="text-sm text-stone-600">
        এই ব্রাউজারে থাকা সব আমল, আযকার, আত্মশুদ্ধি ও ক্যাটাগরি স্থায়ীভাবে মুছে যাবে।
      </p>
      <Button variant="danger" onClick={() => setConfirming(true)}>
        <Trash2 /> সব তথ্য মুছুন
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="সব তথ্য মুছে ফেলবেন?"
        description="আগে ব্যাকআপ ডাউনলোড করে রাখুন। এই কাজ ফেরানো যাবে না।"
        confirmLabel="হ্যাঁ, সব মুছুন"
        onConfirm={async () => {
          await resetAllData();
          useUiStore.persist.clearStorage();
          useUiStore.setState({ collapsed: {} });
          toast('সব তথ্য মুছে ফেলা হয়েছে');
        }}
      />
    </Card>
  );
}
