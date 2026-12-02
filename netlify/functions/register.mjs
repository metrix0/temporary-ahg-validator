import {timingSafeEqual} from 'node:crypto';
import {activate,validate} from '../../lib/auth.mjs';
import {store,readDevice} from '../../lib/store.mjs';
const reply=(body,status=200)=>Response.json({...body,punchSubmitted:false},{status,headers:{'Cache-Control':'no-store'}});
export default async(req)=>{
 if(req.method!=='POST')return reply({ok:false},405);
 const secret=process.env.VALIDATOR_ADMIN_TOKEN;
 const auth=req.headers.get('Authorization')||'';
 const expected='Bearer '+secret;
 if(!secret||auth.length!==expected.length||!timingSafeEqual(Buffer.from(auth),Buffer.from(expected)))return reply({ok:false,reason:'unauthorized'},401);
 try{
  const existing=await readDevice();
  if(existing){const v=await validate(existing);return reply({ok:v.authenticated,...v,reason:v.authenticated?'existing registration verified':'existing registration requires administrator review'},v.authenticated?200:409);}
  const body=await req.json();
  const a=await activate(body.key);
  if(!a.ok)return reply({ok:false,http:a.http,reason:a.reason},422);
  await store().setJSON('device',a.device,{onlyIfNew:true});
  const v=await validate(await readDevice());
  return reply({ok:v.authenticated,activationHttp:a.http,...v},v.authenticated?200:422);
 }catch{return reply({ok:false,reason:'registration request or storage failed'},502);}
};
