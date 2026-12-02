export function configuredKeys(env=process.env){
 return [...new Set(String(env.AHGORA_ACTIVATION_KEYS||'').split(/[,\r\n]+/).map(x=>x.trim()).filter(x=>x.length>0&&x.length<=256))];
}
export function selectKey(keys,index){
 if(!Number.isSafeInteger(index)||index<1||index>keys.length)return null;
 return keys[index-1];
}
// Only an explicit expiry/consumption classification may permit fallback.
// A generic unsuccessful activation is not an expiry classification.
export async function tryExpiredKeys(keys,activate,{start=1,limit=5}={}){
 if(!selectKey(keys,start))return {ok:false,reason:'invalid configured key index',attempts:0};
 const max=Math.min(5,Math.max(1,limit));
 let attempts=0;
 for(let i=start-1;i<keys.length&&attempts<max;i++){
  const result=await activate(keys[i]);attempts++;
  if(result.ok||result.retryableExpired!==true)return {...result,attempts};
 }
 return {ok:false,reason:'confirmed expired keys exhausted',attempts};
}
