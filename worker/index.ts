import { auth } from './auth.ts';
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

    return Response.json({ error: 'Not found' }, { status: 404 });
  },
} satisfies ExportedHandler<Env>;
