import { Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { CollapsibleCard, CountBadge, type Tone } from '@/components/CollapsibleCard';
import { toBnDigits } from '@/lib/bn';
import { cn } from '@/lib/utils';

const ADD_TONES: Partial<Record<Tone, { circle: string; text: string }>> = {
  green: { circle: 'bg-brand-800', text: 'text-brand-800' },
  amber: { circle: 'bg-amber-800', text: 'text-amber-900' },
  violet: { circle: 'bg-violet-600', text: 'text-violet-700' },
};

type ReferenceSectionProps = {
  storageKey: string;
  title: string;
  icon: ReactNode;
  tone: 'green' | 'amber' | 'violet';
  count: number;
  addLabel: string;
  onAdd: () => void;
  children: ReactNode;
};

export function ReferenceSection({
  storageKey,
  title,
  icon,
  tone,
  count,
  addLabel,
  onAdd,
  children,
}: ReferenceSectionProps) {
  const add = ADD_TONES[tone]!;
  return (
    <CollapsibleCard
      storageKey={storageKey}
      title={title}
      icon={icon}
      tone={tone}
      badge={
        count > 0 ? <CountBadge count={toBnDigits(count)} className="bg-white/80" /> : undefined
      }
    >
      <div className="space-y-3">
        {children}
        <button
          type="button"
          onClick={onAdd}
          className="flex w-full flex-col items-center gap-1.5 rounded-2xl border border-white/80 bg-white/60 py-4 transition-colors hover:bg-white"
        >
          <span
            className={cn('grid size-8 place-items-center rounded-full text-white', add.circle)}
          >
            <Plus className="size-5" aria-hidden />
          </span>
          <span className={cn('text-sm font-medium', add.text)}>{addLabel}</span>
        </button>
      </div>
    </CollapsibleCard>
  );
}
