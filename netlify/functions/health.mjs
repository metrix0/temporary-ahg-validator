import {check} from '../../lib/check.mjs';
import {validate} from '../../lib/auth.mjs';
import {configuredKeys} from '../../lib/keys.mjs';
import {readDevice} from '../../lib/store.mjs';
export default async(req)=>{
 if(req.method!=='GET')return new Response('Method not allowed',{status:405});
 const network=await check();
 let registration;try{registration=await validate(await readDevice())}catch{registration={authenticated:false,http:null,reason:'registration storage unavailable'}}
 return Response.json({...network,activationKeysConfigured:configuredKeys().length>0,authentication:registration.authenticated?'device registration verified':registration.reason,registrationHttp:registration.http,authenticated:registration.authenticated,punchSubmitted:false},{headers:{'Cache-Control':'no-store'}});
};
