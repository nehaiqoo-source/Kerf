import {createGame,type Game} from './game';
const KEY='kerf-easy-checkpoint-v1';
export function validCheckpoint(value:unknown):value is Game{
 const g=value as Game;if(!g||typeof g!=='object'||!Array.isArray(g.tiles)||g.tiles.length<1||g.tiles.length>16)return false;
 if(![g.score,g.moves,g.nextId,g.seed,g.highest].every(n=>Number.isSafeInteger(n)&&n>=0)||g.seed>0xffffffff||g.score>1e9||g.moves>1e7||g.nextId<1||typeof g.over!=='boolean'||!Array.isArray(g.merged))return false;
 const ids=new Set<number>(),cells=new Set<string>();
 for(const t of g.tiles){if(!t||!Number.isInteger(t.id)||t.id<1||t.id>=g.nextId||!Number.isInteger(t.row)||t.row<0||t.row>3||!Number.isInteger(t.col)||t.col<0||t.col>3||!Number.isInteger(t.value)||t.value<2||t.value>2048||(t.value&(t.value-1))!==0||ids.has(t.id)||cells.has(`${t.row}:${t.col}`))return false;ids.add(t.id);cells.add(`${t.row}:${t.col}`);}
 if(g.highest<Math.max(...g.tiles.map(t=>t.value))||g.highest>2048||!g.merged.every(id=>Number.isInteger(id)&&ids.has(id))||(g.spawned!==null&&!ids.has(g.spawned)))return false;
 if(g.milestone){const m=g.milestone;if(![m.tier,m.scoreBefore,m.scoreAfter,m.move,m.tileId].every(Number.isSafeInteger)||m.tier<4||m.tier>2048||(m.tier&(m.tier-1))!==0||m.scoreBefore<0||m.scoreBefore>=1000||m.scoreAfter<1000||m.scoreAfter!==m.scoreBefore+m.tier||m.scoreAfter>g.score||m.move<1||m.move>g.moves||m.tileId<1)return false;}
 return true;
}
export function loadEasyCheckpoint(storage:Pick<Storage,'getItem'>=localStorage):Game{try{const parsed=JSON.parse(storage.getItem(KEY)||'null');if(validCheckpoint(parsed))return parsed;}catch{}return createGame(42);}
export function saveEasyCheckpoint(game:Game,storage:Pick<Storage,'setItem'>=localStorage){if(!validCheckpoint(game))return;try{storage.setItem(KEY,JSON.stringify(game));}catch{}}
