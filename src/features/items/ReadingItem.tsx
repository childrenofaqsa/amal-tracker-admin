import { ExternalLink } from 'lucide-react';
import { CollapsibleCard, CountBadge } from '@/components/CollapsibleCard';
import { describeRecurrence } from '@/domain/recurrence';
import type { Item, Link, Reference } from '@/domain/types';
import { toBnDigits } from '@/lib/bn';

export function ReadingItem({ item }: { item: Item }) {
  return (
    <CollapsibleCard
      storageKey={`read:item:${item.id}`}
      title={item.name}
      subtitle={describeRecurrence(item.recurrence)}
      badge={item.count !== undefined && <CountBadge count={`${toBnDigits(item.count)} বার`} />}
      className="wrap-anywhere shadow-xs"
    >
      <div className="-mt-2 space-y-3 border-t border-stone-100 px-1 pt-3 leading-relaxed">
        <p dir="auto" className="whitespace-pre-wrap">
          {item.flag}
        </p>
        <References title="কুরআন" references={item.quranRefs} />
        <References title="হাদিস" references={item.hadithRefs} />
        <ReadingLinks links={item.links} />
      </div>
    </CollapsibleCard>
  );
}

function References({ title, references }: { title: string; references: Reference[] }) {
  return references.map((reference) => (
    <div key={reference.id} className="space-y-1 rounded-xl bg-stone-50 p-3">
      <p className="text-sm font-semibold text-brand-800">
        {title} · {reference.label}
      </p>
      {reference.text && (
        <p dir="auto" className="whitespace-pre-wrap">
          {reference.text}
        </p>
      )}
      <ReadingLinks links={reference.links} />
    </div>
  ));
}

function ReadingLinks({ links }: { links: Link[] }) {
  return links.map((link) => (
    <a
      key={link.id}
      href={link.url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-2 py-1 text-sm wrap-anywhere text-brand-700 underline underline-offset-4"
    >
      <ExternalLink className="size-4 shrink-0" aria-hidden />
      {link.title || link.url}
    </a>
  ));
}
