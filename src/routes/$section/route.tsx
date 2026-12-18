import { createFileRoute, notFound } from '@tanstack/react-router';
import { isSection } from '@/domain/types';

export const Route = createFileRoute('/$section')({
  params: {
    parse: ({ section }) => {
      if (!isSection(section)) throw notFound();
      return { section };
    },
    stringify: ({ section }) => ({ section }),
  },
});
