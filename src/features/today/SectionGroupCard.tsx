import { CollapsibleCard, CountBadge, type Tone } from '@/components/CollapsibleCard';
import { SECTION_ICONS } from '@/components/BottomNav';
import { SECTION_META } from '@/domain/sections';
import type { Section } from '@/domain/types';
import { ItemCard } from '@/features/items/ItemCard';
import { toBnDigits } from '@/lib/bn';
import type { DueGroup } from './groupDue';

const SECTION_TONES: Record<Section, Tone> = { amal: 'green', azkar: 'sky', attoshuddhi: 'rose' };

export function SectionGroupCard({ section, groups }: { section: Section; groups: DueGroup[] }) {
  const Icon = SECTION_ICONS[section];
  const meta = SECTION_META[section];
  const total = groups.reduce((sum, g) => sum + g.items.length, 0);

  return (
    <CollapsibleCard
      storageKey={`today:${section}`}
      title={meta.label}
      subtitle={meta.tagline}
      icon={<Icon />}
      tone={SECTION_TONES[section]}
      badge={<CountBadge count={toBnDigits(total)} className="bg-white/80" />}
    >
      {total === 0 ? (
        <p className="py-4 text-center text-sm text-stone-500">
          এই দিনের জন্য কোনো {meta.label} নেই।
        </p>
      ) : (
        <div className="space-y-4">
          {groups.map((group) => (
            <section key={group.key} className="space-y-2">
              <h3 className="px-1 text-xs font-semibold text-stone-500">
                {group.label ?? 'ক্যাটাগরিহীন'}
              </h3>
              {group.items.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </section>
          ))}
        </div>
      )}
    </CollapsibleCard>
  );
}
