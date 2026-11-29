import { betterAuth } from 'better-auth';
import { authOptions } from './auth-options.ts';

function createAuth(env: Env) {
  return betterAuth({ ...authOptions(env), database: env.DB });
}

let instance: ReturnType<typeof createAuth> | undefined;

/** One auth instance per Worker isolate; bindings don't change within one. */
export function auth(env: Env) {
  return (instance ??= createAuth(env));
}
