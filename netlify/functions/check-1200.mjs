import {scheduled} from '../../lib/check.mjs';
export const config={schedule:'0 15 * * 1-5'};
export default async()=>{const r=await scheduled('1200');console.log(JSON.stringify(r));return Response.json(r);};
