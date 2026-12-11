import {describe,it,expect,vi,beforeEach} from 'vitest';
import {POST} from '../app/api/inspect/route';
import {runTool} from '../lib/monitor/tools';
vi.mock('../lib/monitor/tools',()=>({runTool:vi.fn()}));
const mint='So11111111111111111111111111111111111111112';
const req=(body:unknown={mint},origin='http://localhost:3002')=>new Request('http://localhost:3002/api/inspect',{method:'POST',headers:{'Content-Type':'application/json',origin},body:JSON.stringify(body)});
beforeEach(()=>{vi.mocked(runTool).mockReset();vi.mocked(runTool).mockImplementation(async name=>({name,mode:'live',status:'ok',facts:[],data:{}}));});
describe('manual live mint inspection route',()=>{
 it('rejects cross-origin requests before using tools',async()=>{expect((await POST(req({mint},'https://example.com'))).status).toBe(403);expect(runTool).not.toHaveBeenCalled();});
 it('validates the mint and forbids additional inputs',async()=>{expect((await POST(req({mint:'bad'}))).status).toBe(400);expect((await POST(req({mint,mode:'replay'}))).status).toBe(400);expect(runTool).not.toHaveBeenCalled();});
 it('uses only scoped live read tools and labels the manual driver',async()=>{const r=await POST(req()),b=await r.json();expect(b.driver).toBe('manual_read_tools');expect(b.status).toBe('EVIDENCE_COLLECTED');expect(runTool).toHaveBeenCalledTimes(3);for(const call of vi.mocked(runTool).mock.calls){expect(call[1]).toEqual({mint});expect(call[2].sourceMode).toBe('live');}expect(b.limits.join(' ')).toContain('not an AI');expect(r.headers.get('Cache-Control')).toBe('no-store');});
 it('keeps failed provider evidence incomplete without fixtures',async()=>{vi.mocked(runTool).mockResolvedValue({name:'inspect_mint',mode:'live',status:'unavailable',facts:[],data:{},error:'TIMEOUT'});const b=await (await POST(req())).json();expect(b.status).toBe('INSUFFICIENT_DATA');expect(b.tools[0].error).toBe('TIMEOUT');expect(b.mode).toBe('live');});
});
