import { useForm } from '@tanstack/react-form';
import { itemFormSchema, type ItemFormValues } from './itemFormSchema';

export function useItemForm({
  defaultValues,
  hasCount,
  onSubmit,
}: {
  defaultValues: ItemFormValues;
  hasCount: boolean;
  onSubmit: (values: ItemFormValues) => Promise<void>;
}) {
  return useForm({
    defaultValues,
    validators: { onChange: itemFormSchema(hasCount) },
    onSubmit: ({ value }) => onSubmit(value),
  });
}

export type ItemFormApi = ReturnType<typeof useItemForm>;

/** Errors are shown once a field has been touched (submitting touches every field). */
export function visibleErrors(meta: { isTouched: boolean; errors: unknown[] }): unknown[] {
  return meta.isTouched ? meta.errors : [];
}
