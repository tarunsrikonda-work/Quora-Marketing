import { serverEnv } from '@/lib/env';

export async function callWorker(path: string, init?: RequestInit) {
  return fetch(`${serverEnv.VQM_WORKER_URL}${path}`, {
    ...init,
    cache: 'no-store',
    headers: {
      'content-type': 'application/json',
      ...init?.headers,
    },
  });
}
