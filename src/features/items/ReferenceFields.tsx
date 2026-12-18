import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FieldError, Label, RequiredMark } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import { toBnDigits } from '@/lib/bn';
import { LinkFields } from './LinkFields';
import { visibleErrors, type ItemFormApi } from './useItemForm';

type ReferenceFieldsProps = {
  form: ItemFormApi;
  name: 'quranRefs' | 'hadithRefs';
  index: number;
  referenceId: string;
  labelPlaceholder: string;
  textPlaceholder: string;
  onRemove: () => void;
};

export function ReferenceFields({
  form,
  name,
  index,
  referenceId,
  labelPlaceholder,
  textPlaceholder,
  onRemove,
}: ReferenceFieldsProps) {
  const labelId = `${referenceId}-label`;
  const textId = `${referenceId}-text`;

  return (
    <div className="space-y-3 rounded-2xl border border-white bg-white p-3 shadow-xs">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-stone-400">
          রেফারেন্স {toBnDigits(index + 1)}
        </span>
        <Button variant="dangerGhost" size="iconSm" aria-label="রেফারেন্স মুছুন" onClick={onRemove}>
          <Trash2 />
        </Button>
      </div>
      <form.Field name={`${name}[${index}].label`}>
        {(field) => {
          const errors = visibleErrors(field.state.meta);
          return (
            <div>
              <Label htmlFor={labelId}>
                শিরোনাম
                <RequiredMark />
              </Label>
              <Input
                id={labelId}
                className="mt-1"
                placeholder={labelPlaceholder}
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
      <form.Field name={`${name}[${index}].text`}>
        {(field) => (
          <div>
            <Label htmlFor={textId}>বিবরণ</Label>
            <Textarea
              id={textId}
              className="mt-1"
              placeholder={textPlaceholder}
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
              onBlur={field.handleBlur}
            />
          </div>
        )}
      </form.Field>
      <LinkFields form={form} name={`${name}[${index}].links`} />
    </div>
  );
}
