import {createGame,move,type Direction,type Game} from './game';
export type Action=Direction|'undo';
export const MAX_ACTIONS=20000;
export function replayReward(seed:number,actions:readonly Action[]):Game{
 if(!Number.isInteger(seed)||seed<0||seed>4294967295||!Array.isArray(actions)||actions.length>MAX_ACTIONS)throw Error('Invalid game proof.');
 let game=createGame(seed),previous:Game|null=null;
 for(const action of actions){if(action==='undo'){if(!previous)throw Error('Undo is not available.');game=previous;previous=null;continue;}if(!['left','right','up','down'].includes(action))throw Error('Unknown game move.');if(game.over||game.highest>=2048)throw Error('This reward run has already ended.');const next=move(game,action);if(next===game||next.moves===game.moves)throw Error('Proof contains a move that does not advance the board.');previous=game;game=next;}
 return game;
}
