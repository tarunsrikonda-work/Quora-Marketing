import { z } from 'zod';

const serverEnvSchema = z.object({
  VQM_WORKER_URL: z.string().url().default('http://127.0.0.1:8000'),
});

export const serverEnv = serverEnvSchema.parse({
  VQM_WORKER_URL: process.env.VQM_WORKER_URL,
});
