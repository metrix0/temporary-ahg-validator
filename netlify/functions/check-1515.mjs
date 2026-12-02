import {scheduled} from '../../lib/check.mjs';
export const config={schedule:'15 18 * * 1-5'};
export default async()=>{const r=await scheduled('1515');console.log(JSON.stringify(r));return Response.json(r);};
