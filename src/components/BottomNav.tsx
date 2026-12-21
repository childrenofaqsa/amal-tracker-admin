import { Link } from '@tanstack/react-router';
import { CalendarCheck, HeartHandshake, Leaf, Sparkles, type LucideIcon } from 'lucide-react';
import { SECTION_META } from '@/domain/sections';
import { SECTIONS, type Section } from '@/domain/types';

export const SECTION_ICONS: Record<Section, LucideIcon> = {
  amal: Leaf,
  azkar: Sparkles,
  attoshuddhi: HeartHandshake,
};

const tabClass =
  'flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-xs font-medium text-stone-500 transition-colors data-[status=active]:bg-brand-50 data-[status=active]:text-brand-800 [&_svg]:size-5';

export function BottomNav() {
  return (
    <nav
      aria-label="প্রধান ট্যাব"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <div className="mx-auto flex max-w-3xl gap-1 px-2 py-1.5">
        {SECTIONS.map((section) => {
          const Icon = SECTION_ICONS[section];
          return (
            <Link
              key={section}
              to="/$section"
              params={{ section }}
              className={tabClass}
              activeProps={{ 'aria-current': 'page' }}
            >
              <Icon aria-hidden />
              {SECTION_META[section].label}
            </Link>
          );
        })}
        <Link to="/today" className={tabClass} activeProps={{ 'aria-current': 'page' }}>
          <CalendarCheck aria-hidden />
          আজ
        </Link>
      </div>
    </nav>
  );
}
