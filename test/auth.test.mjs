import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import {activate,validate} from '../lib/auth.mjs';
const env={AHGORA_COMPANY:'test-company',AHGORA_ENROLLMENT:'123'};
const employee={enrollment:'123'}, company='test-company';
const device={identity:'test-device',company,enrollment:'123'};
const {publicKey}=generateKeyPairSync('rsa',{modulusLength:2048,publicKeyEncoding:{type:'spki',format:'pem'},privateKeyEncoding:{type:'pkcs8',format:'pem'}});
const response=(data,status=200)=>({status,json:async()=>data});
const info={token:'mock-token',company,employee:[employee]};
test('key activation and separate read-only checks use expected host and account',async()=>{
 const calls=[];
 const fake=async(url,o)=>{
  const u=new URL(url);assert.equal(u.hostname,'www.ahgora.com.br');calls.push(u.pathname.split('/').pop());
  if(url.endsWith('/activateFunctionality')){assert.equal(o.method,'POST');assert.equal(o.body.get('key'),'test-key');return response({result:true,identity:'test-device',company,employee:[employee]});}
  if(url.endsWith('/getDefaultExternalInfo'))return response(info);
  assert.equal(o.method,'GET');return response({error:false,public_key:publicKey});
 };
 const a=await activate('test-key',fake,env);assert.equal(a.ok,true);
 const v=await validate(a.device,fake,env);assert.equal(v.authenticated,true);assert.equal(v.attendanceAuthentication,'not tested');assert.equal(v.punchSubmitted,false);
 assert.deepEqual(calls,['activateFunctionality','getDefaultExternalInfo','getPublicKey']);
});
test('generic rejection never tries password or another key',async()=>{
 let n=0;const a=await activate('test-key',async()=>{n++;return response({result:false})},env);assert.equal(n,1);assert.equal(a.ok,false);assert.match(a.reason,/did not specify/);
});
test('reject activation from wrong company or enrollment and missing explicit success',async()=>{
 for(const d of [{result:true,identity:'x',company:'wrong',employee:[employee]},{result:true,identity:'x',company,employee:[{enrollment:'999'}]},{identity:'x',company,employee:[employee]}]){
  assert.equal((await activate('key',async()=>response(d),env)).ok,false);
 }
});
test('token alone cannot verify inactive device',async()=>{
 const v=await validate(device,async u=>u.endsWith('getDefaultExternalInfo')?response(info):response({},401),env);
 assert.equal(v.authenticated,false);assert.equal(v.http,401);assert.equal(v.stage,'public_key');
});
test('wrong account, missing token or malformed key fail closed',async()=>{
 for(const d of [{...info,company:'wrong'},{...info,employee:[{enrollment:'wrong'}]},{...info,token:null}]){
  let n=0;const v=await validate(device,async()=>{n++;return response(d)},env);assert.equal(v.authenticated,false);assert.equal(n,1);
 }
 assert.equal((await validate(device,async u=>u.endsWith('getDefaultExternalInfo')?response(info):response({public_key:'bad'}),env)).authenticated,false);
});
test('no config, no registration and wrong stored account never send request',async()=>{
 const no=()=>{throw Error('unexpected network')};
 assert.equal((await validate(null,no,env)).authenticated,false);
 assert.equal((await activate('key',no,{})).ok,false);
 assert.equal((await validate({...device,enrollment:'wrong'},no,env)).authenticated,false);
});
test('network errors are uncertain and never retried',async()=>{
 let n=0;const fail=()=>{n++;throw Error('offline')};
 assert.equal((await activate('key',fail,env)).http,null);assert.equal(n,1);
 assert.equal((await validate(device,fail,env)).http,null);assert.equal(n,2);
});
