import {readFileSync,writeFileSync,mkdirSync,renameSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {randomBytes,scryptSync,timingSafeEqual,randomUUID,createHash} from 'node:crypto';
const path=process.env.SNACK_DATA_FILE || resolve(process.cwd(),'data/store.json');
const seed=JSON.parse(readFileSync(resolve(process.cwd(),'data/seed.json'),'utf8'));
const hashToken=t=>createHash('sha256').update(t).digest('hex');
const hashPassword=(p,s=randomBytes(16).toString('hex'))=>`${s}:${scryptSync(p,s,64).toString('hex')}`;
function matches(p,hash){const [s,h]=hash.split(':');return timingSafeEqual(Buffer.from(h,'hex'),Buffer.from(hashPassword(p,s).split(':')[1],'hex'));}
function load(){try{return JSON.parse(readFileSync(path,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;return {users:[],sessions:[],items:seed.map(x=>({...x,createdAt:0}))};}}
function save(db){mkdirSync(dirname(path),{recursive:true});writeFileSync(path+'.tmp',JSON.stringify(db,null,2),{mode:0o600});renameSync(path+'.tmp',path);}
const userView=u=>({id:u.id,email:u.email,name:u.name,company:u.company});
const res=(status,body,cookie)=>({status,body,headers:cookie?{'set-cookie':cookie}:{}});
const bad=(message,status=400)=>res(status,{message});
const emailOK=e=>typeof e==='string'&&e.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const passOK=p=>typeof p==='string'&&p.length>=8&&p.length<=128;
const clean=v=>typeof v==='string'?v.trim():'';
const cookie=(token,maxAge,secure)=>`snack_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure?'; Secure':''}`;
const sessionToken=c=>/(?:^|;\s*)snack_session=([a-f0-9]{64})(?:;|$)/.exec(c||'')?.[1];
export function handleApi(method,url,headers={},body={}){
 if(!body||typeof body!=='object'||Array.isArray(body))return bad('잘못된 요청입니다.');
 const pathname=new URL(url,'http://localhost').pathname.replace(/\/$/,'');
 const secure=process.env.SNACK_SECURE_COOKIE==='1'||headers['x-forwarded-proto']==='https';
 if(!['GET','HEAD'].includes(method)&&headers.origin){try{const o=new URL(headers.origin);const host=headers['x-forwarded-host']||headers.host;if(host&&o.host!==host)return bad('허용되지 않은 요청입니다.',403);}catch{return bad('잘못된 요청입니다.',403);}}
 const db=load();const token=sessionToken(headers.cookie); const session=token&&db.sessions.find(s=>s.token===hashToken(token)&&s.expires>Date.now());const user=session&&db.users.find(u=>u.id===session.userId);
 function login(u,status=200){const t=randomBytes(32).toString('hex');db.sessions=db.sessions.filter(s=>s.expires>Date.now()&&s!==session);db.sessions.push({token:hashToken(t),userId:u.id,expires:Date.now()+7*86400000});save(db);return res(status,{user:userView(u)},cookie(t,604800,secure));}
 if(pathname==='/api/auth/signup'&&method==='POST'){
  const email=clean(body.email).toLowerCase();if(!emailOK(email))return bad('올바른 이메일을 입력해주세요.');if(!passOK(body.password))return bad('비밀번호는 8자 이상 128자 이하로 입력해주세요.');if(body.password!==body.confirm)return bad('비밀번호가 일치하지 않습니다.');if(db.users.some(u=>u.email===email))return bad('이미 가입된 이메일입니다.',409);
  const u={id:randomUUID(),email,password:hashPassword(body.password),name:email.split('@')[0],company:'코드잇'};db.users.push(u);return login(u,201);
 }
 if(pathname==='/api/auth/login'&&method==='POST'){
  const u=db.users.find(u=>u.email===clean(body.email).toLowerCase());if(!u||!passOK(body.password)||!matches(body.password,u.password))return bad('이메일 또는 비밀번호를 확인해주세요.',401);return login(u);
 }
 if(pathname==='/api/auth/logout'&&method==='POST'){if(session){db.sessions=db.sessions.filter(s=>s!==session);save(db);}return res(200,{ok:true},cookie('',0,secure));}
 if(pathname==='/api/auth/me'&&method==='GET')return res(200,{user:user?userView(user):null});
 if(!user)return bad('로그인이 필요합니다.',401);
 if(pathname==='/api/profile'&&method==='PATCH'){
  if(!passOK(body.password))return bad('비밀번호는 8자 이상 128자 이하로 입력해주세요.');if(body.password!==body.confirm)return bad('비밀번호가 일치하지 않습니다.');user.password=hashPassword(body.password);db.sessions=db.sessions.filter(s=>s.userId!==user.id||s===session);save(db);return res(200,{user:userView(user)});
 }
 const itemMatch=/^\/api\/items(?:\/([\w-]+))?$/.exec(pathname);
 if(itemMatch){const id=itemMatch[1], item=db.items.find(i=>i.id===id);
  if(method==='GET')return id?(item?res(200,{item}):bad('상품을 찾을 수 없습니다.',404)):res(200,{items:db.items});
  if(id&&!item)return bad('상품을 찾을 수 없습니다.',404);
  if(method==='DELETE'&&id){db.items=db.items.filter(i=>i.id!==id);save(db);return res(200,{ok:true});}
  if((method==='POST'&&!id)||(method==='PATCH'&&id)){
   const name=clean(body.name),category=clean(body.category),subcategory=clean(body.subcategory),price=Number(body.price),image=clean(body.image),link=clean(body.link);
   if(!name||name.length>100||!category||!subcategory||body.price===''||!Number.isSafeInteger(price)||price<0||price>100000000)return bad('상품명, 카테고리와 가격을 확인해주세요.');
   if(image&&!/^\/assets\/(zero|cola|fanta|sprite)\.png$/.test(image)&&!/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(image))return bad('지원하지 않는 이미지입니다.');if(image.length>2800000)return bad('이미지는 2MB 이하로 등록해주세요.');
   if(link){try{const u=new URL(link);if(!['http:','https:'].includes(u.protocol))throw Error();}catch{return bad('제품 링크는 http:// 또는 https://로 시작해야 합니다.');}}
   const result={...(item||{id:randomUUID(),purchases:0,createdAt:Date.now()}),name,category,subcategory,price,image,link};if(item)db.items=db.items.map(i=>i.id===id?result:i);else db.items.unshift(result);save(db);return res(item?200:201,{item:result});
  }
 }
 return bad('요청한 기능을 찾을 수 없습니다.',404);
}
