import { useLocation, useNavigate, useRouter } from '@tanstack/react-router';
import { ROOT, type Section } from '@/domain/types';

declare module '@tanstack/history' {
  interface HistoryState {
    itemFormOriginHref?: string;
    itemFormCompletionKey?: string;
  }
}

export function useDoneNavigation(section: Section, initialCategoryId?: string) {
  const navigate = useNavigate();
  const router = useRouter();
  const { itemFormOrigin, itemFormOriginHref } = useLocation({
    select: (location) => location.state,
  });
  return async (categoryId: string) => {
    const formState = router.history.location.state;
    const completionKey =
      itemFormOrigin && router.history.canGoBack()
        ? (formState['__TSR_key'] ?? formState.key)
        : undefined;
    const state = completionKey ? { itemFormCompletionKey: completionKey } : undefined;

    // Replace first so Forward cannot reopen the completed form.
    if (
      itemFormOrigin &&
      itemFormOriginHref?.startsWith('/') &&
      !itemFormOriginHref.startsWith('//')
    ) {
      await navigate({ href: itemFormOriginHref, replace: true, state });
    } else {
      const destinationCategory =
        itemFormOrigin && initialCategoryId !== undefined ? initialCategoryId : categoryId;
      await navigate({
        to: '/$section',
        params: { section },
        search: destinationCategory === ROOT ? {} : { cat: destinationCategory },
        replace: true,
        state,
      });
    }

    // Only traverse after our own replacement commits; both transitions honor blockers.
    const currentState = router.history.location.state;
    if (
      completionKey &&
      currentState.itemFormCompletionKey === completionKey &&
      currentState['__TSR_index'] === formState['__TSR_index']
    ) {
      router.history.back();
    }
  };
}
