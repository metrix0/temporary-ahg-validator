import {createPublicKey} from 'node:crypto';
const BASE='https://www.ahgora.com.br/batidaonline/';
const expected=(env)=>({company:String(env.AHGORA_COMPANY||'').trim(),enrollment:String(env.AHGORA_ENROLLMENT||'').trim()});
const configured=(e)=>!!(e.company&&e.enrollment);
function belongs(data,e){
 const employees=Array.isArray(data?.employee)?data.employee:[data?.employee];
 const company=data?.company?.code??data?.company?.id??data?.company;
 return String(company??'')===e.company&&employees.some(x=>String(x?.enrollment??'')===e.enrollment);
}
async function request(path,options,fetcher){
 const response=await fetcher(BASE+path,{...options,headers:{Accept:'application/json, text/plain, */*',...(options.headers||{})},redirect:'error',signal:AbortSignal.timeout(8000)});
 let data;try{data=await response.json()}catch{data=null}
 return {http:response.status,data};
}
function post(path,params,fetcher){
 return request(path,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(params)},fetcher);
}
export async function activate(key,fetcher=fetch,env=process.env){
 const e=expected(env);
 if(!configured(e))return {ok:false,http:null,reason:'expected company and enrollment required'};
 if(typeof key!=='string'||!key.trim()||key.length>256)return {ok:false,http:null,reason:'invalid activation key input'};
 try{
  const {http,data}=await post('activateFunctionality',{key:key.trim()},fetcher);
  if(http!==200||data?.result!==true||typeof data?.identity!=='string'||!data.identity)
   return {ok:false,http,reason:http===200&&data?.result===false?'activation rejected: provider did not specify the reason':'activation not accepted'};
  if(!belongs(data,e))return {ok:false,http,reason:'activation does not match configured account'};
  return {ok:true,http,device:{identity:data.identity,company:e.company,enrollment:e.enrollment,registeredAt:new Date().toISOString()}};
 }catch{return {ok:false,http:null,reason:'activation request failed; no automatic retry'};}
}
const result=(authenticated,http,reason,extra={})=>({authenticated,http,reason,attendanceAuthentication:'not tested',punchSubmitted:false,...extra});
export async function validate(device,fetcher=fetch,env=process.env){
 const e=expected(env);
 if(!configured(e))return result(false,null,'expected company and enrollment required');
 if(!device?.identity)return result(false,null,'device not registered');
 if((device.company&&device.company!==e.company)||(device.enrollment&&device.enrollment!==e.enrollment))return result(false,null,'stored device account mismatch');
 try{
  const {http,data}=await post('getDefaultExternalInfo',{identity:device.identity},fetcher);
  if(http!==200||typeof data?.token!=='string'||!data.token.trim()||data.error===true||!belongs(data,e))
   return result(false,http,'registration metadata not verified',{stage:'metadata'});
  // HAR shows that metadata/token can be returned for an inactive device.
  // A separate read-only check must succeed before reporting registration verified.
  const k=await request('getPublicKey?identity='+encodeURIComponent(device.identity),{method:'GET'},fetcher);
  if(k.http!==200||k.data?.error===true||typeof k.data?.public_key!=='string')
   return result(false,k.http,'device key not available; check registration in official Ahgora',{stage:'public_key'});
  try{if(createPublicKey(k.data.public_key).asymmetricKeyType!=='rsa')throw Error('not RSA');}
  catch{return result(false,k.http,'invalid device public key',{stage:'public_key'});}
  return result(true,k.http,'registration checks passed; attendance authentication not tested',{stage:'registration'});
 }catch{return result(false,null,'device validation request failed');}
}
