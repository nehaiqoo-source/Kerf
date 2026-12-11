import {describe,it,expect} from 'vitest';
import {createGame,move,canMove,type Game,type Tile} from './game';
import {quoteFor,outcomeFor} from './cases';
function row(values:number[]):Game{return {...createGame(),tiles:values.map((value,col)=>({id:col+1,value,row:0,col})),nextId:20,spawned:null,highest:Math.max(...values)};}
const originals=(g:Game)=>g.tiles.filter(t=>t.id<20).sort((a,b)=>a.col-b.col);
describe('2048 engine',()=>{
 it('merges pairs once, scores their sum, and preserves input',()=>{const g=row([2,2,2,2]),copy=structuredClone(g),next=move(g,'left');expect(originals(next).map(t=>t.value)).toEqual([4,4]);expect(next.score).toBe(8);expect(next.tiles).toHaveLength(3);expect(g).toEqual(copy);});
 it('does not merge a newly merged tile again',()=>{expect(originals(move(row([2,2,4]),'left')).map(t=>t.value)).toEqual([4,4]);});
 it('does not spawn or count a move when nothing moves',()=>{const g=row([2,4]);expect(move(g,'left')).toBe(g);});
 it('packs toward the chosen edge',()=>{expect(originals(move(row([2,2]),'right'))[0]).toMatchObject({value:4,col:3});const g=row([2]);g.tiles[0].row=2;expect(originals(move(g,'up'))[0].row).toBe(0);expect(originals(move(g,'down'))[0].row).toBe(3);});
 it('replays deterministic spawns and never overlaps tiles',()=>{let a=createGame(42),b=createGame(42);for(const d of ['left','up','right','down'] as const){a=move(a,d);b=move(b,d);expect(a).toEqual(b);expect(new Set(a.tiles.map(t=>`${t.row}:${t.col}`)).size).toBe(a.tiles.length);}});
 it('detects a full dead board and permits a remaining merge',()=>{const tiles:Tile[]=Array.from({length:16},(_,i)=>({id:i,value:(Math.floor(i/4)+i%4)%2?4:2,row:Math.floor(i/4),col:i%4}));expect(canMove(tiles)).toBe(false);expect(move({...createGame(),tiles},'left').over).toBe(true);tiles[1].value=2;expect(canMove(tiles)).toBe(true);});
});
describe('replay evidence boundaries',()=>{
 it('quick case reveals the final check through one legal move',()=>{const g=move(createGame(42,true),'left');expect(g.score).toBe(116);expect(g.highest).toBe(64);expect(outcomeFor('dust',g.highest)).toMatchObject({label:'Insufficient Data',count:5});});
 it('keeps incomplete evidence incomplete regardless of score',()=>{expect(outcomeFor('trail',32).code).toBe('INCOMPLETE');expect(outcomeFor('trail',64).code).toBe('NO_CONFIGURED_SIGNAL');});
 it('uses both synthetic USD prices and holds missing freshness',()=>{const q=quoteFor('dust');expect(q.expected).toBe('150.150150');expect(q.decision).toBe('HOLD');expect(Number(q.shortfall)).toBeGreaterThan(2);expect(quoteFor('trail').decision).toBe('PASS');});
});

describe('milestone merge token tracking',()=>{
 it('records the token created by the merge crossing exactly 1,000',()=>{const g={...row([8,8]),score:984};expect(move(g,'left').milestone).toEqual({tier:16,scoreBefore:984,scoreAfter:1000,move:1,tileId:1});expect(g.milestone).toBeUndefined();});
 it('tracks the crossing merge rather than the largest token on the board',()=>{const g={...row([2,2,128,128]),score:996};const n=move(g,'left');expect(n.milestone?.tier).toBe(4);expect(n.highest).toBe(256);expect(n.score).toBe(1256);});
 it('uses fixed lane/edge merge order when multiple merges score',()=>{const g={...row([2,2,8,8]),score:992};expect(move(g,'left').milestone).toMatchObject({tier:16,scoreBefore:996,scoreAfter:1012});expect(move(g,'right').milestone).toMatchObject({tier:16,scoreBefore:992,scoreAfter:1008});});
 it('does not replace the locked token on later moves',()=>{const first=move({...row([8,8]),score:984},'left');expect(move(first,'right').milestone).toEqual(first.milestone);});
 it('does not invent an old run token or record an unearned milestone',()=>{expect(move({...row([2,2]),score:1000},'left').milestone).toBeUndefined();expect(move({...row([2,4]),score:996},'left').milestone).toBeUndefined();});
});
