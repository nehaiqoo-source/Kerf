import 'server-only';
import { NextResponse } from 'next/server';
import { localRequest } from '@/lib/monitor/http';
import { getStore } from '@/lib/monitor/store';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function GET(req:Request){if(!localRequest(req))return NextResponse.json({error:'Local access only.'},{status:403});const worker=getStore().snapshot().worker;return NextResponse.json({worker},{status:worker.online?200:503,headers:{'Cache-Control':'no-store'}});}
