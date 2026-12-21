import { useBlocker } from '@tanstack/react-router';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { FieldError, Label, RequiredMark } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { createCategory, moveCategory, updateCategory } from '@/db/categoriesRepo';
import { getDescendantIds } from '@/domain/categoryTree';
import type { Category, Section } from '@/domain/types';
import { CATEGORY_COLORS, CATEGORY_ICONS } from '@/lib/categoryStyle';
import { cn } from '@/lib/utils';
import { toast } from '@/stores/uiStore';
import { CategoryPicker } from './CategoryPicker';

export type CategoryDialogMode = { kind: 'edit'; category: Category };

export type CategoryFormMode = CategoryDialogMode | { kind: 'create'; parentId: string };

const iconLabels: Record<string, string> = {
  leaf: 'পাতা',
  landmark: 'ঐতিহাসিক স্থাপনা',
  moon: 'চাঁদ',
  sun: 'সূর্য',
  heart: 'হৃদয়',
  hand: 'সেবার হাত',
  users: 'মানুষের দল',
  home: 'বাড়ি',
  briefcase: 'কর্মজীবন',
  book: 'বই',
  sparkles: 'ঝিলিক',
  star: 'তারা',
  shield: 'সুরক্ষা',
  droplets: 'পানির ফোঁটা',
};

const colorLabels: Record<string, string> = {
  emerald: 'পান্না সবুজ',
  rose: 'গোলাপি',
  sky: 'আকাশি',
  amber: 'সোনালি',
  violet: 'বেগুনি',
  teal: 'নীলাভ সবুজ',
};

type CategoryDialogProps = {
  section: Section;
  categories: Category[];
  mode: CategoryDialogMode | null;
  onClose: () => void;
};

export function CategoryDialog({ section, categories, mode, onClose }: CategoryDialogProps) {
  return (
    <Dialog open={mode !== null} onOpenChange={(open) => !open && onClose()} title="ক্যাটাগরি সম্পাদনা">
      {mode && mode.kind === 'edit' && (
        <CategoryForm
          key={mode.category.id}
          section={section}
          categories={categories}
          mode={mode}
          onDone={onClose}
        />
      )}
    </Dialog>
  );
}

export function CategoryForm({
  section,
  categories,
  mode,
  onDone,
  protectUnsavedChanges = false,
}: {
  section: Section;
  categories: Category[];
  mode: CategoryFormMode;
  onDone: () => void;
  protectUnsavedChanges?: boolean;
}) {
  const initial = mode.kind === 'edit' ? mode.category : undefined;
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [icon, setIcon] = useState(initial?.icon ?? 'leaf');
  const [color, setColor] = useState(initial?.color ?? 'emerald');
  const [parentId, setParentId] = useState(
    mode.kind === 'edit' ? mode.category.parentId : mode.parentId,
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const isDirty = useRef(false);

  const excludeIds = initial
    ? new Set([initial.id, ...getDescendantIds(categories, initial.id)])
    : undefined;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setError('ক্যাটাগরির নাম দিন');
      return;
    }
    setSaving(true);
    try {
      const fields = { name, description: description.trim() || undefined, icon, color };
      if (initial) {
        await updateCategory(initial.id, fields);
        if (parentId !== initial.parentId) await moveCategory(initial.id, parentId);
        toast('ক্যাটাগরি হালনাগাদ হয়েছে');
      } else {
        await createCategory({ section, parentId, ...fields });
        toast('ক্যাটাগরি যুক্ত হয়েছে');
      }
      isDirty.current = false;
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'সংরক্ষণ করা যায়নি');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {protectUnsavedChanges && (
        <CategoryUnsavedChangesGuard
          isDirty={() => isDirty.current}
          onDiscard={() => {
            isDirty.current = false;
          }}
        />
      )}
      <div>
        <Label htmlFor="category-name">
          নাম
          <RequiredMark />
        </Label>
        <Input
          id="category-name"
          className="mt-1.5"
          value={name}
          onChange={(e) => {
            isDirty.current = true;
            setName(e.target.value);
            setError('');
          }}
          placeholder="যেমন: নামাজ ও ইবাদত"
          aria-invalid={!!error}
        />
        <FieldError errors={[error]} />
      </div>
      <div>
        <Label htmlFor="category-description">সংক্ষিপ্ত বর্ণনা</Label>
        <Input
          id="category-description"
          className="mt-1.5"
          value={description}
          onChange={(e) => {
            isDirty.current = true;
            setDescription(e.target.value);
          }}
          placeholder="যেমন: নিয়মিত নামাজ ও ইবাদত সংক্রান্ত আমল"
        />
      </div>
      <div>
        <Label htmlFor="category-parent">মূল ক্যাটাগরি</Label>
        <div className="mt-1.5">
          <CategoryPicker
            id="category-parent"
            categories={categories}
            value={parentId}
            onChange={(nextParentId) => {
              isDirty.current = true;
              setParentId(nextParentId);
            }}
            rootLabel="— সর্বোচ্চ স্তর —"
            excludeIds={excludeIds}
          />
        </div>
      </div>
      <fieldset>
        <legend className="text-sm font-semibold text-stone-700">আইকন</legend>
        <div className="mt-1.5 grid grid-cols-7 gap-2">
          {Object.entries(CATEGORY_ICONS).map(([key, Icon]) => (
            <button
              key={key}
              type="button"
              aria-label={iconLabels[key]}
              aria-pressed={icon === key}
              onClick={() => {
                isDirty.current = true;
                setIcon(key);
              }}
              className={cn(
                'grid aspect-square place-items-center rounded-xl border border-stone-200 bg-white text-stone-600',
                icon === key &&
                  'border-brand-600 bg-brand-50 text-brand-800 ring-2 ring-brand-500/30',
              )}
            >
              <Icon className="size-5" />
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="text-sm font-semibold text-stone-700">রং</legend>
        <div className="mt-1.5 flex gap-3">
          {Object.entries(CATEGORY_COLORS).map(([key, value]) => (
            <button
              key={key}
              type="button"
              aria-label={colorLabels[key]}
              aria-pressed={color === key}
              onClick={() => {
                isDirty.current = true;
                setColor(key);
              }}
              className={cn(
                'size-8 rounded-full ring-offset-2',
                value.swatch,
                color === key && 'ring-2 ring-stone-700',
              )}
            />
          ))}
        </div>
      </fieldset>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onDone}>
          বাতিল
        </Button>
        <Button type="submit" disabled={saving}>
          সংরক্ষণ করুন
        </Button>
      </div>
    </form>
  );
}

function CategoryUnsavedChangesGuard({
  isDirty,
  onDiscard,
}: {
  isDirty: () => boolean;
  onDiscard: () => void;
}) {
  useBlocker({
    shouldBlockFn: () => {
      if (!isDirty()) return false;
      const discard = window.confirm('সংরক্ষণ না করা পরিবর্তন হারিয়ে যাবে। চলে যেতে চান?');
      if (discard) onDiscard();
      return !discard;
    },
    enableBeforeUnload: isDirty,
  });
  return null;
}
