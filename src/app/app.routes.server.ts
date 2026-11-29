import { RenderMode, ServerRoute } from '@angular/ssr';
import { EXERCISE_METAS } from '../exercises/chapters';

export const serverRoutes: ServerRoute[] = [
  {
    // One HTML file per exercise.
    path: 'exercises/:id',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => EXERCISE_METAS.map(({ id }) => ({ id })),
  },
  {
    // /exercises itself is a redirect, handled by public/_redirects.
    path: 'exercises',
    renderMode: RenderMode.Client,
  },
  {
    path: '**',
    renderMode: RenderMode.Prerender,
  },
];
