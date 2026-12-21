import '@fontsource-variable/noto-sans-bengali';
import './index.css';
import { createRouter, RouterProvider } from '@tanstack/react-router';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { StartupGate } from './components/StartupGate';
import { requestPersistentStorage } from './features/sync/storage';
import { routeTree } from './routeTree.gen';

const router = createRouter({
  routeTree,
  basepath: import.meta.env.BASE_URL,
  defaultPreload: 'intent',
  scrollRestoration: true,
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

declare module '@tanstack/history' {
  interface HistoryState {
    itemFormOrigin?: boolean;
  }
}

void requestPersistentStorage();

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Root element #root not found');

createRoot(rootElement).render(
  <StrictMode>
    <StartupGate>
      <RouterProvider router={router} />
    </StartupGate>
  </StrictMode>,
);
