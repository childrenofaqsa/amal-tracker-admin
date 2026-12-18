import { useNavigate } from '@tanstack/react-router';
import { ROOT, type Section } from '@/domain/types';

/** Returns to the section browser at the category the item belongs to. */
export function useDoneNavigation(section: Section) {
  const navigate = useNavigate();
  return (categoryId: string) =>
    navigate({
      to: '/$section',
      params: { section },
      search: categoryId === ROOT ? {} : { cat: categoryId },
    });
}
