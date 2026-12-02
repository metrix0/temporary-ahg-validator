export const officialURL = 'https://app.ahgora.com.br/batidaonline/getDeviceTime';
export async function check(fetcher=fetch) {
  const started=Date.now();
  try {
    const r=await fetcher(officialURL,{method:'GET',redirect:'manual',signal:AbortSignal.timeout(8000)});
    return {reachable:r.status>=200 && r.status<500,http:r.status,latencyMs:Date.now()-started,authentication:'not verified',punchSubmitted:false,checkedAt:new Date().toISOString()};
  } catch {
    return {reachable:false,http:null,latencyMs:Date.now()-started,authentication:'not verified',punchSubmitted:false,checkedAt:new Date().toISOString()};
  }
}
export async function notify(topic,slot,result,fetcher=fetch) {
  if (!topic || !/^[A-Za-z0-9_-]+$/.test(topic)) return false;
  const r=await fetcher('https://ntfy.sh/'+topic,{method:'POST',headers:{Title:'ALARM TRIGGER - Ahgora validator',Priority:'urgent'},body:'Read-only validator '+slot+': service connectivity failure. No punch was submitted.',signal:AbortSignal.timeout(8000)});
  return r.ok;
}
export async function scheduled(slot,fetcher=fetch,env=process.env) {
  const result=await check(fetcher);
  let notification='not needed';
  if(!result.reachable){
    notification='disabled';
    if(env.VALIDATOR_ALERTS==='true' && env.NTFY_TOPIC) {
      try {notification=await notify(env.NTFY_TOPIC,slot,result,fetcher)?'sent':'failed';} catch {notification='failed';}
    }
  }
  return {...result,slot,notification};
}
