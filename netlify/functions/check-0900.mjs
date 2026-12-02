import {scheduled} from '../../lib/check.mjs';
export const config={schedule:'0 12 * * 1-5'};
export default async()=>{const r=await scheduled('0900');console.log(JSON.stringify(r));return Response.json(r);};
