import { useBlocker } from '@tanstack/react-router';
import {
  BookOpen,
  CalendarCheck,
  Flag,
  FolderTree,
  Landmark,
  Link2,
  Pencil,
  Save,
  Trash2,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { CollapsibleCard } from '@/components/CollapsibleCard';
import { Button } from '@/components/ui/button';
import { closeOpenDialog, ConfirmDialog } from '@/components/ui/dialog';
import { FieldError, IconBadge, Label, RequiredMark } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import { createItem, deleteItem, updateItem } from '@/db/itemsRepo';
import { SECTION_META } from '@/domain/sections';
import type { Category, Item, Section } from '@/domain/types';
import { CategoryPicker } from '@/features/categories/CategoryPicker';
import { newId } from '@/lib/utils';
import { toast } from '@/stores/uiStore';
import { emptyItemValues, formValuesToItemInput, itemToFormValues } from './itemFormSchema';
import { LinkFields } from './LinkFields';
import { MonthDayPicker, RecurrenceTypePills, WeekdayPicker } from './RecurrencePicker';
import { ReferenceFields } from './ReferenceFields';
import { ReferenceSection } from './ReferenceSection';
import { useItemForm, visibleErrors } from './useItemForm';

type ItemFormProps = {
  section: Section;
  categories: Category[];
  item?: Item;
  initialCategoryId: string;
  guardUnsavedChanges?: boolean;
  /** Called with the saved item's category after create/update/delete. */
  onDone: (categoryId: string) => void;
};

export function ItemForm({
  section,
  categories,
  item,
  initialCategoryId,
  guardUnsavedChanges = false,
  onDone,
}: ItemFormProps) {
  const meta = SECTION_META[section];
  const [confirmDelete, setConfirmDelete] = useState(false);

  const form = useItemForm({
    defaultValues: item ? itemToFormValues(item) : emptyItemValues(initialCategoryId),
    hasCount: meta.hasCount,
    onSubmit: async (values) => {
      const input = formValuesToItemInput(section, meta.hasCount, values);
      try {
        if (item) await updateItem(item.id, input);
        else await createItem(input);
        form.reset(values);
        toast('সংরক্ষিত হয়েছে');
        onDone(input.categoryId);
      } catch (e) {
        toast(e instanceof Error ? e.message : 'সংরক্ষণ করা যায়নি', 'error');
      }
    },
  });

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      {guardUnsavedChanges && <UnsavedChangesGuard isDirty={() => form.state.isDirty} />}
      <div className={meta.hasCount ? 'grid grid-cols-[1fr_6.5rem] gap-3' : undefined}>
        <form.Field name="name">
          {(field) => {
            const errors = visibleErrors(field.state.meta);
            return (
              <FieldBlock
                icon={<Pencil />}
                label={`${meta.label}-এর নাম`}
                htmlFor="item-name"
                required
              >
                <Input
                  id="item-name"
                  placeholder="যেমন: নিয়মিত পাঁচ ওয়াক্ত নামাজ"
                  value={field.state.value}
                  onChange={(e) => field.handleChange(e.target.value)}
                  onBlur={field.handleBlur}
                  aria-invalid={errors.length > 0}
                />
                <FieldError errors={errors} />
              </FieldBlock>
            );
          }}
        </form.Field>
        {meta.hasCount && (
          <form.Field name="count">
            {(field) => {
              const errors = visibleErrors(field.state.meta);
              return (
                <div className="flex flex-col justify-end">
                  <Label htmlFor="item-count" className="mb-1.5">
                    সংখ্যা
                    <RequiredMark />
                  </Label>
                  <Input
                    id="item-count"
                    inputMode="numeric"
                    placeholder="৩৩"
                    className="text-center text-base font-semibold"
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    aria-invalid={errors.length > 0}
                  />
                  <FieldError errors={errors} />
                </div>
              );
            }}
          </form.Field>
        )}
      </div>

      <form.Field name="flag">
        {(field) => {
          const errors = visibleErrors(field.state.meta);
          return (
            <FieldBlock icon={<Flag />} label="সংক্ষিপ্ত বাণী" htmlFor="item-flag" required>
              <Textarea
                id="item-flag"
                placeholder="যেমন: আল্লাহর সন্তুষ্টি অর্জনের সর্বোত্তম উপায়..."
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
                aria-invalid={errors.length > 0}
              />
              <FieldError errors={errors} />
            </FieldBlock>
          );
        }}
      </form.Field>

      <form.Field name="categoryId">
        {(field) => (
          <FieldBlock icon={<FolderTree />} label="ক্যাটাগরি" htmlFor="item-category">
            <CategoryPicker
              id="item-category"
              categories={categories}
              value={field.state.value}
              onChange={field.handleChange}
              rootLabel="— ক্যাটাগরিহীন —"
            />
          </FieldBlock>
        )}
      </form.Field>

      <form.Field name="quranRefs" mode="array">
        {(listField) => (
          <ReferenceSection
            storageKey="form:quran"
            title="কুরআন থেকে রেফারেন্স"
            icon={<BookOpen />}
            tone="green"
            count={listField.state.value.length}
            addLabel="রেফারেন্স যোগ করুন"
            onAdd={() => listField.pushValue({ id: newId(), label: '', text: '', links: [] })}
          >
            {listField.state.value.map((ref, i) => (
              <ReferenceFields
                key={ref.id}
                form={form}
                name="quranRefs"
                index={i}
                referenceId={ref.id}
                labelPlaceholder="যেমন: সূরা বাকারা : ২২২"
                textPlaceholder="আয়াতের অনুবাদ বা ব্যাখ্যা"
                onRemove={() => listField.removeValue(i)}
              />
            ))}
          </ReferenceSection>
        )}
      </form.Field>

      <form.Field name="hadithRefs" mode="array">
        {(listField) => (
          <ReferenceSection
            storageKey="form:hadith"
            title="হাদিস থেকে রেফারেন্স"
            icon={<Landmark />}
            tone="amber"
            count={listField.state.value.length}
            addLabel="রেফারেন্স যোগ করুন"
            onAdd={() => listField.pushValue({ id: newId(), label: '', text: '', links: [] })}
          >
            {listField.state.value.map((ref, i) => (
              <ReferenceFields
                key={ref.id}
                form={form}
                name="hadithRefs"
                index={i}
                referenceId={ref.id}
                labelPlaceholder="যেমন: সহিহ বুখারি : ১"
                textPlaceholder="হাদিসের অনুবাদ"
                onRemove={() => listField.removeValue(i)}
              />
            ))}
          </ReferenceSection>
        )}
      </form.Field>

      <form.Subscribe selector={(state) => state.values.links.length}>
        {(linkCount) => (
          <CollapsibleCard
            storageKey="form:links"
            title="লিংক"
            subtitle={linkCount === 0 ? 'ভিডিও, প্রবন্ধ বা অন্যান্য সূত্র' : undefined}
            icon={<Link2 />}
            tone="violet"
          >
            <LinkFields form={form} name="links" />
          </CollapsibleCard>
        )}
      </form.Subscribe>

      <section className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
        <h2 className="flex items-center gap-2 font-semibold text-stone-800">
          <CalendarCheck className="size-6 text-brand-700" aria-hidden />
          পুনরাবৃত্তি
        </h2>
        <form.Field name="recurrence.type">
          {(field) => (
            <RecurrenceTypePills value={field.state.value} onChange={field.handleChange} />
          )}
        </form.Field>
        <form.Subscribe selector={(state) => state.values.recurrence.type}>
          {(type) => (
            <>
              {type === 'weekly' && (
                <form.Field name="recurrence.weekdays">
                  {(field) => (
                    <div>
                      <WeekdayPicker value={field.state.value} onChange={field.handleChange} />
                      <FieldError errors={field.state.meta.errors} />
                    </div>
                  )}
                </form.Field>
              )}
              {type === 'monthly' && (
                <form.Field name="recurrence.days">
                  {(field) => (
                    <div>
                      <MonthDayPicker value={field.state.value} onChange={field.handleChange} />
                      <FieldError errors={field.state.meta.errors} />
                    </div>
                  )}
                </form.Field>
              )}
            </>
          )}
        </form.Subscribe>
        <form.Field name="recurrence.startDate">
          {(field) => (
            <div className="flex flex-wrap items-center gap-2">
              <Label htmlFor="item-start" className="font-medium text-stone-600">
                শুরুর তারিখ (ঐচ্ছিক)
              </Label>
              <Input
                id="item-start"
                type="date"
                className="h-10 w-auto"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
              />
              <FieldError errors={visibleErrors(field.state.meta)} />
            </div>
          )}
        </form.Field>
      </section>

      <div className="sticky bottom-20 z-20 flex gap-2 pt-2">
        {item && (
          <Button
            variant="outline"
            size="lg"
            className="text-rose-600"
            aria-label="মুছে ফেলুন"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 />
          </Button>
        )}
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button type="submit" size="lg" className="flex-1 text-base" disabled={isSubmitting}>
              <Save /> সংরক্ষণ করুন
            </Button>
          )}
        </form.Subscribe>
      </div>

      {item && (
        <ConfirmDialog
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title={`"${item.name}" মুছে ফেলবেন?`}
          description="মুছে ফেলার পর এটি আর তালিকায় দেখা যাবে না।"
          onConfirm={async () => {
            await deleteItem(item.id);
            flushSync(() => setConfirmDelete(false));
            form.reset();
            toast('মুছে ফেলা হয়েছে');
            onDone(item.categoryId);
          }}
        />
      )}
    </form>
  );
}

function UnsavedChangesGuard({ isDirty }: { isDirty: () => boolean }) {
  useBlocker({
    shouldBlockFn: ({ action }) =>
      (action === 'BACK' && closeOpenDialog()) ||
      (isDirty() && !window.confirm('সংরক্ষণ না করা পরিবর্তন হারিয়ে যাবে। চলে যেতে চান?')),
    enableBeforeUnload: isDirty,
  });
  return null;
}

function FieldBlock({
  icon,
  label,
  htmlFor,
  required,
  children,
}: {
  icon: ReactNode;
  label: string;
  htmlFor: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center gap-3">
        <IconBadge>{icon}</IconBadge>
        <Label htmlFor={htmlFor} className="text-base">
          {label}
          {required && <RequiredMark />}
        </Label>
      </div>
      {children}
    </div>
  );
}
