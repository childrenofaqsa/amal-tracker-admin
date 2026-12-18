import { useEffect, useState, type ReactNode } from 'react';
import { db } from '@/db/db';
import { hydrateUiStore, useUiStore } from '@/stores/uiStore';

type StartupGateProps = {
  children: ReactNode;
  openDatabase?: () => Promise<unknown>;
  hydrate?: () => Promise<void>;
};

const openLocalDatabase = () => db.open();

export function StartupGate({
  children,
  openDatabase = openLocalDatabase,
  hydrate = hydrateUiStore,
}: StartupGateProps) {
  const hydrated = useUiStore((state) => state['_hydrated']);
  const storeHydrationError = useUiStore((state) => state['_hydrationError']);
  const [databaseOpened, setDatabaseOpened] = useState(false);
  const [databaseError, setDatabaseError] = useState<string | null>(null);
  const [hydrationError, setHydrationError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const currentAttempt = attempt;

    void Promise.resolve()
      .then(openDatabase)
      .then(() => {
        if (active && currentAttempt === attempt) setDatabaseOpened(true);
      })
      .catch((error: unknown) => {
        console.error('Failed to open local database', error);
        if (active && currentAttempt === attempt) setDatabaseError(errorMessage(error));
      });

    void Promise.resolve()
      .then(hydrate)
      .catch((error: unknown) => {
        console.error('Failed to hydrate UI preferences', error);
        if (active && currentAttempt === attempt) setHydrationError(errorMessage(error));
      });

    return () => {
      active = false;
    };
  }, [attempt, hydrate, openDatabase]);

  const visibleHydrationError = hydrationError ?? storeHydrationError;
  const retry = () => {
    setDatabaseOpened(false);
    setDatabaseError(null);
    setHydrationError(null);
    setAttempt((value) => value + 1);
  };
  if (databaseError) {
    return <StartupMessage title="ডেটাবেস খোলা যায়নি" detail={databaseError} onRetry={retry} />;
  }
  if (visibleHydrationError) {
    return (
      <StartupMessage
        title="স্থানীয় পছন্দ লোড করা যায়নি"
        detail={visibleHydrationError}
        onRetry={retry}
      />
    );
  }
  if (!databaseOpened || !hydrated) {
    return (
      <output className="grid min-h-dvh place-items-center text-sm text-stone-600">
        লোড হচ্ছে…
      </output>
    );
  }
  return children;
}

function StartupMessage({
  title,
  detail,
  onRetry,
}: {
  title: string;
  detail: string;
  onRetry: () => void;
}) {
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <section className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-sm">
        <h1 className="font-semibold text-rose-700">{title}</h1>
        <p className="mt-2 break-words text-sm text-stone-600">{detail}</p>
        <button
          type="button"
          className="mt-5 rounded-xl bg-brand-700 px-5 py-3 font-semibold text-white"
          onClick={onRetry}
        >
          আবার চেষ্টা করুন
        </button>
      </section>
    </main>
  );
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}
