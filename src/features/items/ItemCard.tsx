import { Link, useLocation } from '@tanstack/react-router';
import { ArrowDown, ArrowUp, BookOpen, CalendarDays, Landmark, Link2, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { deleteItem, reorderItem } from '@/db/itemsRepo';
import { describeRecurrence } from '@/domain/recurrence';
import type { Item } from '@/domain/types';
import { toBnDigits } from '@/lib/bn';
import { toast } from '@/stores/uiStore';

type ItemCardProps = {
  item: Item;
  categoryPath?: string;
  /** Show reorder/delete controls; positions decide which arrows are enabled. */
  manage?: { isFirst: boolean; isLast: boolean };
};

export function ItemCard({ item, categoryPath, manage }: ItemCardProps) {
  const [confirming, setConfirming] = useState(false);
  const originHref = useLocation({ select: (location) => location.href });
  const linkCount =
    item.links.length +
    [...item.quranRefs, ...item.hadithRefs].reduce((sum, r) => sum + r.links.length, 0);

  return (
    <article className="rounded-2xl border border-stone-200/80 bg-white p-4 shadow-xs">
      <div className="flex items-start gap-3">
        <Link
          to="/$section/$itemId"
          params={{ section: item.section, itemId: item.id }}
          state={{ itemFormOrigin: true, itemFormOriginHref: originHref }}
          className="min-w-0 flex-1"
        >
          <h3 className="font-semibold text-stone-800">{item.name}</h3>
          <p className="mt-0.5 text-sm text-stone-500">{item.flag}</p>
        </Link>
        {item.count !== undefined && (
          <span
            className="shrink-0 rounded-full bg-brand-800 px-3 py-1 text-sm font-bold text-white"
            title="সংখ্যা"
          >
            {toBnDigits(item.count)} বার
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
        <Chip icon={<CalendarDays />}>{describeRecurrence(item.recurrence)}</Chip>
        {categoryPath && <Chip>{categoryPath}</Chip>}
        {item.quranRefs.length > 0 && (
          <Chip icon={<BookOpen />} tone="green">
            কুরআন {toBnDigits(item.quranRefs.length)}
          </Chip>
        )}
        {item.hadithRefs.length > 0 && (
          <Chip icon={<Landmark />} tone="amber">
            হাদিস {toBnDigits(item.hadithRefs.length)}
          </Chip>
        )}
        {linkCount > 0 && (
          <Chip icon={<Link2 />} tone="violet">
            লিংক {toBnDigits(linkCount)}
          </Chip>
        )}

        {manage && (
          <div className="ml-auto flex items-center">
            <Button
              variant="ghost"
              size="iconSm"
              aria-label="উপরে সরান"
              disabled={manage.isFirst}
              onClick={() => reorderItem(item.id, -1)}
            >
              <ArrowUp />
            </Button>
            <Button
              variant="ghost"
              size="iconSm"
              aria-label="নিচে সরান"
              disabled={manage.isLast}
              onClick={() => reorderItem(item.id, 1)}
            >
              <ArrowDown />
            </Button>
            <Button
              variant="dangerGhost"
              size="iconSm"
              aria-label="মুছে ফেলুন"
              onClick={() => setConfirming(true)}
            >
              <Trash2 />
            </Button>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`"${item.name}" মুছে ফেলবেন?`}
        description="মুছে ফেলার পর এটি আর তালিকায় দেখা যাবে না।"
        onConfirm={async () => {
          await deleteItem(item.id);
          toast('মুছে ফেলা হয়েছে');
        }}
      />
    </article>
  );
}

const CHIP_TONES = {
  stone: 'bg-stone-100 text-stone-600',
  green: 'bg-brand-50 text-brand-800',
  amber: 'bg-amber-50 text-amber-800',
  violet: 'bg-violet-50 text-violet-700',
};

function Chip({
  icon,
  tone = 'stone',
  children,
}: {
  icon?: React.ReactNode;
  tone?: keyof typeof CHIP_TONES;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 [&_svg]:size-3.5 ${CHIP_TONES[tone]}`}
    >
      {icon}
      {children}
    </span>
  );
}
