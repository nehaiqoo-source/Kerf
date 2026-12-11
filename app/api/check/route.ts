import 'server-only';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { decide, toRaw } from '@/lib/engine';
import { fixture } from '@/lib/fixtures';
import { liveEvidence } from '@/lib/providers';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const schema = z.object({amount:z.string().max(30),threshold:z.string().regex(/^(100(\.0{1,2})?|\d{1,2}(\.\d{1,2})?)$/),mode:z.enum(['live','fixture']),scenario:z.enum(['pass','hold']).default('pass')}).strict();
export async function POST(request: Request) {
  try {
    if (Number(request.headers.get('content-length')) > 2048) return NextResponse.json({error:'Request too large.'},{status:413});
    const body = schema.parse(await request.json());
    const raw = toRaw(body.amount,9);
    const evidence = body.mode==='fixture'?fixture(body.amount,body.scenario):await liveEvidence(raw);
    const receipt=decide(body.amount,body.threshold,body.mode,evidence);
    if (body.mode==='fixture') receipt.scenario=body.scenario;
    return NextResponse.json(receipt,{headers:{'Cache-Control':'no-store'}});
  } catch {return NextResponse.json({error:'Enter a positive SOL amount (up to 9 decimal places) and a threshold from 0 to 100 (up to 2 decimal places).'},{status:400});}
}
