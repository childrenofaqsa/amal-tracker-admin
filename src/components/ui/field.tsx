import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function Label({ className, ...props }: ComponentProps<'label'>) {
  // oxlint-disable-next-line jsx-a11y/label-has-associated-control -- callers pass htmlFor
  return <label className={cn('text-sm font-semibold text-stone-700', className)} {...props} />;
}

export function FieldError({ errors, id }: { errors: unknown[]; id?: string }) {
  const messages = [...new Set(errors.map(errorMessage).filter(Boolean))];
  if (messages.length === 0) return null;
  return (
    <p id={id} role="alert" className="mt-1 text-xs text-rose-600">
      {messages.join(', ')}
    </p>
  );
}

function errorMessage(error: unknown): string {
  if (!error) return '';
  if (typeof error === 'string') return error;
  if (typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
    return error.message;
  }
  return '';
}

export function RequiredMark() {
  return <span className="text-rose-500"> *</span>;
}

export function IconBadge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'grid size-10 shrink-0 place-items-center rounded-full bg-brand-700 text-white [&_svg]:size-5',
        className,
      )}
    >
      {children}
    </span>
  );
}
