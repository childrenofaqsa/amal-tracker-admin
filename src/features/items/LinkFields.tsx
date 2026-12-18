import { Link2, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { newId } from '@/lib/utils';
import { visibleErrors, type ItemFormApi } from './useItemForm';

export type LinkListPath = 'links' | `quranRefs[${number}].links` | `hadithRefs[${number}].links`;

export function LinkFields({ form, name }: { form: ItemFormApi; name: LinkListPath }) {
  return (
    <form.Field name={name} mode="array">
      {(listField) => (
        <div className="space-y-2">
          {listField.state.value.map((link, j) => (
            <div key={link.id} className="flex items-start gap-2">
              <Link2 className="mt-3 size-4 shrink-0 text-violet-500" aria-hidden />
              <div className="grid flex-1 gap-2 sm:grid-cols-[2fr_3fr]">
                <form.Field name={`${name}[${j}].title`}>
                  {(field) => (
                    <Input
                      aria-label="লিংকের শিরোনাম"
                      placeholder="শিরোনাম (ঐচ্ছিক)"
                      value={field.state.value ?? ''}
                      onChange={(e) => field.handleChange(e.target.value)}
                      onBlur={field.handleBlur}
                    />
                  )}
                </form.Field>
                <form.Field name={`${name}[${j}].url`}>
                  {(field) => {
                    const errors = visibleErrors(field.state.meta);
                    const errorId = `link-${link.id}-url-error`;
                    return (
                      <div>
                        <Input
                          type="url"
                          inputMode="url"
                          aria-label="লিংক"
                          placeholder="https://..."
                          value={field.state.value}
                          onChange={(e) => field.handleChange(e.target.value)}
                          onBlur={field.handleBlur}
                          aria-invalid={errors.length > 0}
                          aria-describedby={errors.length > 0 ? errorId : undefined}
                        />
                        <FieldError errors={errors} id={errorId} />
                      </div>
                    );
                  }}
                </form.Field>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="লিংক মুছুন"
                onClick={() => listField.removeValue(j)}
              >
                <X />
              </Button>
            </div>
          ))}
          <Button
            variant="ghost"
            size="sm"
            className="text-violet-700 hover:bg-violet-50"
            onClick={() => listField.pushValue({ id: newId(), title: '', url: '' })}
          >
            <Plus /> লিংক যোগ করুন
          </Button>
        </div>
      )}
    </form.Field>
  );
}
