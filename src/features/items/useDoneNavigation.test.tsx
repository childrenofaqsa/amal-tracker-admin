import type { BlockerFn } from '@tanstack/history';
import {
  createBrowserHistory,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ROOT } from '@/domain/types';
import { useDoneNavigation } from './useDoneNavigation';

function FormPage({ initialCategory }: { initialCategory?: string }) {
  const done = useDoneNavigation('amal', initialCategory);
  return <button onClick={() => done('saved-category')}>Complete</button>;
}

function setup({
  origin = '/today?date=2026-11-06',
  state = { itemFormOrigin: true, itemFormOriginHref: origin },
  initialCategory,
  basepath = '/',
  browser = false,
}: {
  origin?: string;
  state?: { itemFormOrigin?: boolean; itemFormOriginHref?: string };
  initialCategory?: string;
  basepath?: string;
  browser?: boolean;
} = {}) {
  const root = createRootRoute({ component: Outlet });
  const today = createRoute({
    getParentRoute: () => root,
    path: '/today',
    component: () => <div>Today</div>,
    validateSearch: (search: Record<string, unknown>) => search,
  });
  const section = createRoute({
    getParentRoute: () => root,
    path: '/$section',
    component: () => <div>Section</div>,
    validateSearch: (search: Record<string, unknown>) => search,
  });
  const form = createRoute({
    getParentRoute: () => root,
    path: '/$section/new',
    component: () => <FormPage initialCategory={initialCategory} />,
  });
  const settings = createRoute({
    getParentRoute: () => root,
    path: '/settings',
    component: () => <div>Settings</div>,
  });
  const earlier = `${basepath === '/' ? '' : basepath}/settings`;
  if (browser) window.history.replaceState(null, '', earlier);
  const history = browser
    ? createBrowserHistory()
    : createMemoryHistory({ initialEntries: [earlier] });
  history.push(origin);
  history.flush();
  history.push(`${basepath === '/' ? '' : basepath}/amal/new`, state);
  history.flush();
  const router = createRouter({
    routeTree: root.addChildren([today, section, form, settings]),
    history,
    basepath,
  });
  render(<RouterProvider router={router} />);
  return { router, history };
}

describe('item completion navigation', () => {
  it('returns to the dated origin without a duplicate Back stop, including under a base path', async () => {
    const { history } = setup({
      basepath: '/app',
      origin: '/app/today?date=2026-11-06',
    });
    fireEvent.click(await screen.findByText('Complete'));
    await screen.findByText('Today');
    await waitFor(() => expect(history.location.state['__TSR_index']).toBe(1));
    expect(history.location.href).toBe('/app/today?date=2026-11-06');
    act(() => history.back());
    await waitFor(() => expect(history.location.href).toBe('/app/settings'));
    act(() => history.forward());
    await waitFor(() => expect(history.location.href).toBe('/app/today?date=2026-11-06'));
    act(() => history.forward());
    await waitFor(() => expect(history.location.state['__TSR_index']).toBe(2));
    expect(history.location.href).toBe('/app/today?date=2026-11-06');
  });

  it('returns a new form to its original category, not the saved category', async () => {
    const { history } = setup({
      origin: '/amal?cat=original',
      state: { itemFormOrigin: true },
      initialCategory: 'original',
    });
    fireEvent.click(await screen.findByText('Complete'));
    await screen.findByText('Section');
    await waitFor(() => expect(history.location.state['__TSR_index']).toBe(1));
    expect(history.location.href).toBe('/amal?cat=original');
  });

  it('falls back to the saved category for direct links', async () => {
    const { history } = setup({ origin: '/today', state: {}, initialCategory: ROOT });
    fireEvent.click(await screen.findByText('Complete'));
    await screen.findByText('Section');
    expect(history.location.state['__TSR_index']).toBe(2);
    expect(history.location.href).toBe('/amal?cat=saved-category');
  });

  it('honors other router blockers when completing the form', async () => {
    const { history } = setup();
    const blockerFn = vi.fn<BlockerFn>(() => true);
    const unblock = history.block({ blockerFn, enableBeforeUnload: false });
    fireEvent.click(await screen.findByText('Complete'));
    await waitFor(() => expect(blockerFn).toHaveBeenCalled());
    expect(blockerFn).toHaveBeenCalledWith(expect.objectContaining({ action: 'REPLACE' }));
    expect(history.location.href).toBe('/amal/new');
    expect(screen.getByText('Complete')).toBeInTheDocument();
    unblock();
  });

  it('uses the real browser history to skip the duplicate on the first Back', async () => {
    const { history } = setup({ browser: true });
    try {
      fireEvent.click(await screen.findByText('Complete'));
      await waitFor(() => expect(history.location.state['__TSR_index']).toBe(1));
      expect(history.location.href).toBe('/today?date=2026-11-06');
      act(() => history.back());
      await waitFor(() => expect(history.location.href).toBe('/settings'));
      act(() => history.forward());
      await waitFor(() => expect(history.location.state['__TSR_index']).toBe(1));
      act(() => history.forward());
      await waitFor(() => expect(history.location.state['__TSR_index']).toBe(2));
      expect(history.location.href).toBe('/today?date=2026-11-06');
    } finally {
      history.destroy();
    }
  });

  it('does not bypass a blocker on the subsequent browser Back traversal', async () => {
    const { history } = setup({ browser: true });
    const blockerFn = vi.fn<BlockerFn>(({ action }) => action === 'BACK');
    const unblock = history.block({ blockerFn, enableBeforeUnload: false });
    try {
      fireEvent.click(await screen.findByText('Complete'));
      await screen.findByText('Today');
      await waitFor(() =>
        expect(blockerFn).toHaveBeenCalledWith(expect.objectContaining({ action: 'BACK' })),
      );
      await waitFor(() => expect(history.location.state['__TSR_index']).toBe(2));
      expect(history.location.href).toBe('/today?date=2026-11-06');
    } finally {
      unblock();
      history.destroy();
    }
  });
});
