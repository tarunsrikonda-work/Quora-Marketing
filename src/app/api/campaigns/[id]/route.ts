import { NextResponse } from 'next/server';

import { callWorker } from '@/lib/worker-api';

export async function GET(_request: Request, props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  if (!/^[a-f0-9-]{36}$/i.test(id)) return NextResponse.json({ error: 'Invalid campaign ID' }, { status: 400 });
  try {
    const response = await callWorker(`/api/campaigns/${encodeURIComponent(id)}`);
    return new NextResponse(await response.text(), { status: response.status, headers: { 'content-type': 'application/json' } });
  } catch {
    return NextResponse.json({ error: 'The local vQM worker is unavailable. Start it on port 8000.' }, { status: 503 });
  }
}
