import { ChevronDown } from 'lucide-react';
import { Collapsible } from 'radix-ui';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { useCollapsed } from '@/stores/uiStore';

export type Tone = 'green' | 'amber' | 'violet' | 'sky' | 'rose' | 'stone';

const TONES: Record<Tone, { header: string; body: string; icon: string; border: string }> = {
  green: {
    header: 'bg-brand-100/70',
    body: 'bg-brand-50/60',
    icon: 'text-brand-700',
    border: 'border-brand-100',
  },
  amber: {
    header: 'bg-amber-100/70',
    body: 'bg-amber-50/70',
    icon: 'text-amber-800',
    border: 'border-amber-100',
  },
  violet: {
    header: 'bg-violet-100/70',
    body: 'bg-violet-50/70',
    icon: 'text-violet-700',
    border: 'border-violet-100',
  },
  sky: {
    header: 'bg-sky-100/70',
    body: 'bg-sky-50/70',
    icon: 'text-sky-700',
    border: 'border-sky-100',
  },
  rose: {
    header: 'bg-rose-100/70',
    body: 'bg-rose-50/70',
    icon: 'text-rose-700',
    border: 'border-rose-100',
  },
  stone: {
    header: 'bg-white',
    body: 'bg-white',
    icon: 'text-brand-700',
    border: 'border-stone-200',
  },
};

type CollapsibleCardProps = {
  /** Key under which the open/closed state is persisted. */
  storageKey: string;
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  tone?: Tone;
  badge?: ReactNode;
  defaultOpen?: boolean;
  children: ReactNode;
  className?: string;
};

export function CollapsibleCard({
  storageKey,
  title,
  subtitle,
  icon,
  tone = 'stone',
  badge,
  defaultOpen = true,
  children,
  className,
}: CollapsibleCardProps) {
  const [open, setOpen] = useCollapsed(storageKey, defaultOpen);
  const t = TONES[tone];

  return (
    <Collapsible.Root
      open={open}
      onOpenChange={setOpen}
      className={cn('overflow-hidden rounded-2xl border bg-white shadow-sm', t.border, className)}
    >
      <Collapsible.Trigger
        className={cn('flex w-full items-center gap-3 px-4 py-3 text-left', t.header)}
      >
        {icon && <span className={cn('shrink-0 [&_svg]:size-6', t.icon)}>{icon}</span>}
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-stone-800">{title}</span>
          {subtitle && <span className="block truncate text-xs text-stone-500">{subtitle}</span>}
        </span>
        {badge}
        <ChevronDown
          className={cn(
            'size-5 shrink-0 text-stone-500 transition-transform',
            open && 'rotate-180',
          )}
          aria-hidden
        />
      </Collapsible.Trigger>
      <Collapsible.Content className={cn('p-3', t.body)}>{children}</Collapsible.Content>
    </Collapsible.Root>
  );
}

export function CountBadge({ count, className }: { count: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'grid h-7 min-w-7 place-items-center rounded-full bg-brand-100 px-2 text-sm font-semibold text-brand-800',
        className,
      )}
    >
      {count}
    </span>
  );
}
