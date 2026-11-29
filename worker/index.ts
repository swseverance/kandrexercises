import { auth } from './auth.ts';
import { exercisesHandler } from './exercises.ts';
import { getProgressHandler } from './progress.ts';
import { getStatsHandler } from './stats.ts';

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);

    if (pathname.startsWith('/api/auth/')) {
      return auth(env).handler(request);
    }

    if (pathname === '/api/stats' && request.method === 'GET') {
      return getStatsHandler(env);
    }

    if (pathname === '/api/progress' && request.method === 'GET') {
      return getProgressHandler(request, env);
    }

    const exercise = /^\/api\/exercises\/([^/]+)$/.exec(pathname);

    if (exercise) {
      return exercisesHandler(request, env, exercise[1]);
    }

    return Response.json({ error: 'Not found' }, { status: 404 });
  },
} satisfies ExportedHandler<Env>;
