import {check} from '../../lib/check.mjs';
export default async (req) => {
  if(req.method!=='GET') return new Response('Method not allowed',{status:405});
  return Response.json(await check(),{headers:{'Cache-Control':'no-store'}});
};
