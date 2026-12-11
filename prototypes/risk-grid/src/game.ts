export type Direction='left'|'right'|'up'|'down';
export type Tile={id:number;value:number;row:number;col:number};
export type Milestone={tier:number;scoreBefore:number;scoreAfter:number;move:number;tileId:number};
export type Game={milestone?:Milestone;tiles:Tile[];score:number;moves:number;nextId:number;seed:number;highest:number;merged:number[];spawned:number|null;over:boolean};
function random(seed:number){const next=(Math.imul(seed,1664525)+1013904223)>>>0;return {seed:next,n:next/4294967296};}
function spawn(game:Game,fourChance=.1):Game{
 const empty=Array.from({length:16},(_,i)=>({row:Math.floor(i/4),col:i%4})).filter(p=>!game.tiles.some(t=>t.row===p.row&&t.col===p.col));if(!empty.length)return game;
 const a=random(game.seed),b=random(a.seed),p=empty[Math.floor(a.n*empty.length)];const tile={id:game.nextId,value:b.n<1-fourChance?2:4,...p};
 return {...game,tiles:[...game.tiles,tile],nextId:game.nextId+1,seed:b.seed,spawned:tile.id};
}
export function canMove(tiles:Tile[]):boolean{if(tiles.length<16)return true;return tiles.some(t=>tiles.some(o=>o.value===t.value&&Math.abs(t.row-o.row)+Math.abs(t.col-o.col)===1));}
export function createGame(seed=42,quick=false,fourChance=.1):Game{
 let g:Game={tiles:[],score:0,moves:0,nextId:1,seed:seed>>>0,highest:2,merged:[],spawned:null,over:false};
 if(quick){g={...g,tiles:[{id:1,value:2,row:0,col:0},{id:2,value:2,row:0,col:1},{id:3,value:8,row:1,col:0},{id:4,value:8,row:1,col:1},{id:5,value:16,row:2,col:0},{id:6,value:16,row:2,col:1},{id:7,value:32,row:3,col:0},{id:8,value:32,row:3,col:1}],nextId:9,highest:32};return g;}return spawn(spawn(g,fourChance),fourChance);
}
export function move(game:Game,direction:Direction,fourChance=.1):Game{
 if(game.over)return game;const tiles:Tile[]=[],merged:number[]=[];let score=game.score,milestone=game.milestone;
 const vertical=direction==='up'||direction==='down',reverse=direction==='down'||direction==='right';
 for(let line=0;line<4;line++){
  const source=game.tiles.filter(t=>(vertical?t.col:t.row)===line).sort((a,b)=>(vertical?a.row-b.row:a.col-b.col)*(reverse?-1:1));const packed:Tile[]=[];
  for(let i=0;i<source.length;i++){const current={...source[i]};if(source[i+1]?.value===current.value){current.value*=2;const scoreBefore=score;score+=current.value;if(!milestone&&scoreBefore<1000&&score>=1000)milestone={tier:current.value,scoreBefore,scoreAfter:score,move:game.moves+1,tileId:current.id};merged.push(current.id);i++;}packed.push(current);}
  packed.forEach((tile,index)=>{const coordinate=reverse?3-index:index;tiles.push({...tile,row:vertical?coordinate:line,col:vertical?line:coordinate});});
 }
 const changed=tiles.length!==game.tiles.length||tiles.some(t=>{const old=game.tiles.find(x=>x.id===t.id);return !old||old.row!==t.row||old.col!==t.col||old.value!==t.value;});
 if(!changed)return canMove(game.tiles)?game:{...game,over:true};
 let next=spawn({...game,milestone,tiles,score,moves:game.moves+1,highest:Math.max(game.highest,...tiles.map(t=>t.value)),merged,spawned:null},fourChance);next={...next,over:!canMove(next.tiles)};return next;
}
export const STAGES=[{value:2,title:'Receipt',short:'Receipt',symbol:'in'},{value:4,title:'Mint permissions',short:'Authority',symbol:'key'},{value:8,title:'Pool liquidity',short:'Liquidity',symbol:'pool'},{value:16,title:'Holder distribution',short:'Holders',symbol:'holders'},{value:32,title:'Quote guard',short:'Quote',symbol:'quote'},{value:64,title:'Price freshness',short:'Freshness',symbol:'clock'},{value:128,title:'Incident assembled',short:'Incident',symbol:'flag'},{value:256,title:'Evidence receipt',short:'Receipt',symbol:'file'},{value:512,title:'Trace reviewed',short:'Trace',symbol:'trace'},{value:1024,title:'Case reviewed',short:'Review',symbol:'eye'},{value:2048,title:'Case closed',short:'Case closed',symbol:'check'}] as const;
export const stageFor=(value:number)=>[...STAGES].reverse().find(s=>value>=s.value)||STAGES[0];
