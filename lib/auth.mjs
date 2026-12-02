const BASE='https://app.ahgora.com.br/batidaonline/';
async function post(path,params,fetcher){
 const response=await fetcher(BASE+path,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','Accept':'application/json'},body:new URLSearchParams(params),redirect:'error',signal:AbortSignal.timeout(10000)});
 let data;try{data=await response.json()}catch{data=null}
 return {http:response.status,data};
}
export async function activate(key,fetcher=fetch){
 if(typeof key!=='string'||!key.trim()||key.length>256)return {ok:false,http:null,reason:'invalid activation key input'};
 const {http,data}=await post('activateFunctionality',{key:key.trim()},fetcher);
 if(http!==200||data?.result!==true||typeof data.identity!=='string'||!data.identity||typeof data.company!=='string'||!data.company)return {ok:false,http,reason:http===200&&data?.result===false?'activation rejected: provider did not specify the reason':'activation not accepted'};
 return {ok:true,http,device:{identity:data.identity,company:data.company,registeredAt:new Date().toISOString()}};
}
export async function validate(device,fetcher=fetch){
 if(!device?.identity||!device?.company)return {authenticated:false,http:null,reason:'device not registered',punchSubmitted:false};
 try {
  const {http,data}=await post('getDefaultExternalInfo',{identity:device.identity},fetcher);
  const authenticated=http===200&&typeof data?.token==='string'&&!!data.token&&String(data.company)===String(device.company);
  return {authenticated,http,reason:authenticated?'device registration verified':'device registration not verified',punchSubmitted:false};
 }catch{return {authenticated:false,http:null,reason:'device validation request failed',punchSubmitted:false}}
}
