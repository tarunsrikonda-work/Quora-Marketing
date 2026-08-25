import { NextResponse } from 'next/server';
import { z } from 'zod';

import { callWorker } from '@/lib/worker-api';

const campaignSchema = z.object({
  keyword: z.string().trim().min(2).max(160),
  targetUrl: z.string().url().refine((value) => ['http:', 'https:'].includes(new URL(value).protocol), 'Use an HTTP or HTTPS link'),
});

export async function GET() {
  try {
    const response = await callWorker('/api/campaigns');
    return new NextResponse(await response.text(), { status: response.status, headers: { 'content-type': 'application/json' } });
  } catch {
    return NextResponse.json({ error: 'The local vQM worker is unavailable. Start it on port 8000.' }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const parsed = campaignSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? 'Invalid campaign details' }, { status: 400 });
  try {
    const response = await callWorker('/api/campaigns', { method: 'POST', body: JSON.stringify(parsed.data) });
    return new NextResponse(await response.text(), { status: response.status, headers: { 'content-type': 'application/json' } });
  } catch {
    return NextResponse.json({ error: 'The local vQM worker is unavailable. Start it on port 8000.' }, { status: 503 });
  }
}
