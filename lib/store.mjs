import {getStore} from '@netlify/blobs';
export const store=()=>getStore({name:'validator-registration',consistency:'strong'});
export async function readDevice(){return await store().get('device',{type:'json'});}
