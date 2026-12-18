import {
  BookOpen,
  Briefcase,
  Droplets,
  HandHeart,
  Heart,
  House,
  Landmark,
  Leaf,
  Moon,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { createElement } from 'react';

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  leaf: Leaf,
  landmark: Landmark,
  moon: Moon,
  sun: Sun,
  heart: Heart,
  hand: HandHeart,
  users: Users,
  home: House,
  briefcase: Briefcase,
  book: BookOpen,
  sparkles: Sparkles,
  star: Star,
  shield: ShieldCheck,
  droplets: Droplets,
};

export function categoryIcon(name?: string): LucideIcon {
  return (name && CATEGORY_ICONS[name]) || Leaf;
}

export function CategoryIcon({ name, className }: { name?: string; className?: string }) {
  return createElement(categoryIcon(name), { className, 'aria-hidden': true });
}

export type CategoryColor = {
  swatch: string;
  text: string;
  circle: string;
  tile: string;
  badge: string;
};

export const CATEGORY_COLORS: Record<string, CategoryColor> = {
  emerald: {
    swatch: 'bg-emerald-500',
    text: 'text-emerald-700',
    circle: 'bg-emerald-100 text-emerald-700',
    tile: 'bg-emerald-50 border-emerald-100',
    badge: 'bg-emerald-100 text-emerald-800',
  },
  rose: {
    swatch: 'bg-rose-500',
    text: 'text-rose-600',
    circle: 'bg-rose-100 text-rose-600',
    tile: 'bg-rose-50 border-rose-100',
    badge: 'bg-rose-100 text-rose-700',
  },
  sky: {
    swatch: 'bg-sky-500',
    text: 'text-sky-700',
    circle: 'bg-sky-100 text-sky-700',
    tile: 'bg-sky-50 border-sky-100',
    badge: 'bg-sky-100 text-sky-800',
  },
  amber: {
    swatch: 'bg-amber-500',
    text: 'text-amber-700',
    circle: 'bg-amber-100 text-amber-700',
    tile: 'bg-amber-50 border-amber-100',
    badge: 'bg-amber-100 text-amber-800',
  },
  violet: {
    swatch: 'bg-violet-500',
    text: 'text-violet-700',
    circle: 'bg-violet-100 text-violet-700',
    tile: 'bg-violet-50 border-violet-100',
    badge: 'bg-violet-100 text-violet-800',
  },
  teal: {
    swatch: 'bg-teal-500',
    text: 'text-teal-700',
    circle: 'bg-teal-100 text-teal-700',
    tile: 'bg-teal-50 border-teal-100',
    badge: 'bg-teal-100 text-teal-800',
  },
};

export function categoryColor(name?: string): CategoryColor {
  return (name && CATEGORY_COLORS[name]) || CATEGORY_COLORS.emerald!;
}
