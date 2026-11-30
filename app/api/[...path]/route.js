import {handleApi} from '../../../src/backend.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
async function run(req){try{const raw=['GET','HEAD'].includes(req.method)?'':await req.text();if(raw.length>3000000)return Response.json({message:'파일이 너무 큽니다.'},{status:413});const result=handleApi(req.method,req.url,Object.fromEntries(req.headers),raw?JSON.parse(raw):{});return Response.json(result.body,{status:result.status,headers:{...result.headers,'cache-control':'no-store'}});}catch(e){console.error(e);return Response.json({message:e instanceof SyntaxError?'잘못된 요청입니다.':'서버 오류가 발생했습니다.'},{status:e instanceof SyntaxError?400:500});}}
export {run as GET,run as POST,run as PATCH,run as DELETE};
