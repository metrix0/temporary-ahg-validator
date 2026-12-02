import {timingSafeEqual} from 'node:crypto';
import {activate,validate} from '../../lib/auth.mjs';
import {configuredKeys,selectKey} from '../../lib/keys.mjs';
import {store} from '../../lib/store.mjs';
const reply=(body,status=200)=>Response.json({...body,punchSubmitted:false},{status,headers:{'Cache-Control':'no-store'}});
export default async(req)=>{
 if(req.method!=='POST')return reply({ok:false},405);
 const secret=process.env.VALIDATOR_ADMIN_TOKEN;
 const auth=req.headers.get('Authorization')||'';
 const expected='Bearer '+secret;
 if(!secret||Buffer.byteLength(auth)!==Buffer.byteLength(expected)||!timingSafeEqual(Buffer.from(auth),Buffer.from(expected)))return reply({ok:false,reason:'unauthorized'},401);
 let body;try{body=await req.json()}catch{return reply({ok:false,reason:'invalid JSON'},400);}
 if(!body||typeof body!=='object')return reply({ok:false,reason:'invalid body'},400);
 try{
  const s=store(), existing=await s.getWithMetadata('device',{type:'json'}), keys=configuredKeys();
  if(body.action==='status'){
   const v=await validate(existing?.data);
   return reply({ok:true,configuredKeyCount:keys.length,registered:!!existing,...v});
  }
  if(body.action!=='register'&&body.action!=='replace')return reply({ok:false,reason:'select register or replace'},400);
  if(existing&&body.action!=='replace'){
   const v=await validate(existing.data);
   return reply({ok:v.authenticated,...v},v.authenticated?200:409);
  }
  if(body.action==='replace'){
   if(!existing||body.confirm!==true)return reply({ok:false,reason:'explicit replacement confirmation required'},400);
   const v=await validate(existing.data);
   if(v.authenticated)return reply({ok:false,reason:'existing registration verified; replacement unnecessary'},409);
   if(v.http===null||v.http>=500||v.http===429)return reply({ok:false,reason:'registration status uncertain; no replacement attempted'},409);
  }
  const key=selectKey(keys,body.index);
  if(!key)return reply({ok:false,reason:'select a configured key index (1-based)'},400);
  const a=await activate(key);
  if(!a.ok)return reply({ok:false,http:a.http,reason:a.reason,attempts:1},422);
  const v=await validate(a.device);
  if(!v.authenticated)return reply({ok:false,activationHttp:a.http,...v},422);
  const write=await s.setJSON('device',a.device,existing?{onlyIfMatch:existing.etag}:{onlyIfNew:true});
  if(!write.modified)return reply({ok:false,reason:'registration changed concurrently; review status'},409);
  return reply({ok:true,activationHttp:a.http,attempts:1,...v});
 }catch{return reply({ok:false,reason:'registration request or storage failed'},502);}
};
