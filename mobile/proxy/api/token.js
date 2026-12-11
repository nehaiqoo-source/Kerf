import {gate,inspect,validMint,fail} from '../lib/data.js';
export default async function handler(req,res){if(!gate(req,res))return;const mint=req.query?.mint;if(!validMint(mint))return res.status(400).json({error:'A valid Solana mint is required'});try{res.status(200).json(await inspect(mint));}catch(e){fail(res,e);}}
