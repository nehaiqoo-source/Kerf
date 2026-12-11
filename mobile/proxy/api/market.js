import {gate,markets,fail} from '../lib/data.js';
export default async function handler(req,res){if(!gate(req,res))return;try{res.setHeader('Cache-Control','public, s-maxage=60');res.status(200).json(await markets());}catch(e){res.setHeader('Cache-Control','no-store');fail(res,e);}}
