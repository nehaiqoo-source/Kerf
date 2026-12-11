import {describe,it,expect} from 'vitest';
import {createGame,move} from './game';
import {loadEasyCheckpoint,saveEasyCheckpoint,validCheckpoint} from './checkpoint';
describe('Easy offline checkpoints',()=>{
 it('accepts real game states and restores progress',()=>{const g=move(createGame(42,true),'left');let saved='';saveEasyCheckpoint(g,{setItem(_k,v){saved=v;}});expect(loadEasyCheckpoint({getItem(){return saved;}})).toEqual(g);expect(g.score).toBe(116);});
 it('returns a new game for missing or corrupted storage',()=>{for(const raw of [null,'bad','{}','[]'])expect(loadEasyCheckpoint({getItem(){return raw;}})).toEqual(createGame(42));});
 it('rejects duplicate cells and invalid token tiers',()=>{const g=createGame(42);expect(validCheckpoint({...g,tiles:[g.tiles[0],g.tiles[0]]})).toBe(false);expect(validCheckpoint({...g,tiles:[{...g.tiles[0],value:7}]})).toBe(false);});
 it('handles unavailable storage without stopping the game',()=>{expect(loadEasyCheckpoint({getItem(){throw Error('blocked');}})).toEqual(createGame(42));expect(()=>saveEasyCheckpoint(createGame(42),{setItem(){throw Error('full');}})).not.toThrow();});
 it('never saves a malformed checkpoint',()=>{let called=false;saveEasyCheckpoint({...createGame(42),score:NaN},{setItem(){called=true;}});expect(called).toBe(false);});
});
