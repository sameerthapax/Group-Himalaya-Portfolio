import { createBrowserRouter } from 'react-router'
import App from '@/App'
import { pages } from '@/lib/preload'

// One entry per route. Pages are lazy-loaded so each ships as its own chunk.
export const router = createBrowserRouter([
  {
    path: '/',
    Component: App,
    // Pages are lazy, so nothing renders until the first one loads.
    HydrateFallback: () => null,
    children: [
      { index: true, lazy: async () => ({ Component: (await pages.home()).default }) },
      { path: 'about', lazy: async () => ({ Component: (await pages.about()).default }) },
      {
        path: 'business/:slug',
        lazy: async () => ({ Component: (await pages.division()).default }),
      },
      {
        path: 'community',
        lazy: async () => ({ Component: (await pages.community()).default }),
      },
      { path: 'contact', lazy: async () => ({ Component: (await pages.contact()).default }) },
      { path: '*', lazy: async () => ({ Component: (await pages.notFound()).default }) },
    ],
  },
])
