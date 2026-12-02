// Device registration uses the activation host from the recovered original source.
// No captured browser device or hardcoded activation credentials are used.
const BASE='https://www.ahgora.com.br/batidaonline/';
async function request(path,options,fetcher){
 const response=await fetcher(BASE+path,{...options,headers:{Accept:'application/json, text/plain, */*',...(options.headers||{})},redirect:'error',signal:AbortSignal.timeout(10000)});
 let data;try{data=await response.json()}catch{data=null}
 return {http:response.status,data};
}
function post(path,params,fetcher){
 return request(path,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(params)},fetcher);
}
export async function activate(key,fetcher=fetch){
 if(typeof key!=='string'||!key.trim()||key.length>256)return {ok:false,http:null,reason:'invalid activation key input'};
 const {http,data}=await post('activateFunctionality',{key:key.trim()},fetcher);
 if(http!==200||data?.result===false||typeof data?.identity!=='string'||!data.identity)return {ok:false,http,reason:http===200&&data?.result===false?'activation rejected: provider did not specify the reason':'activation not accepted'};
 // The original provider response does not require result:true or a company field.
 return {ok:true,http,device:{identity:data.identity,registeredAt:new Date().toISOString()}};
}
export async function validate(device,fetcher=fetch){
 if(!device?.identity)return {authenticated:false,http:null,reason:'device not registered',punchSubmitted:false};
 try{
  const {http,data}=await post('getDefaultExternalInfo',{identity:device.identity},fetcher);
  const expected=device.company||process.env.AHGORA_COMPANY;
  const actual=data?.company?.code??data?.company?.id??data?.company;
  const matches=!expected||String(actual)===String(expected);
  const authenticated=http===200&&typeof data?.token==='string'&&!!data.token&&matches;
  return {authenticated,http,reason:authenticated?'device registration verified':'device registration not verified',punchSubmitted:false};
 }catch{return {authenticated:false,http:null,reason:'device validation request failed',punchSubmitted:false}}
}
