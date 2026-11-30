import {test} from 'node:test';import assert from 'node:assert/strict';import {mkdtempSync,rmSync,readFileSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
const dir=mkdtempSync(join(tmpdir(),'snack-test-'));process.env.SNACK_DATA_FILE=join(dir,'store.json');const {handleApi}=await import('../src/backend.mjs');
let cookie='';const req=(method,path,body,auth=true)=>handleApi(method,path,auth?{cookie}:{},body);const setCookie=r=>{cookie=r.headers['set-cookie'].split(';')[0];};
test('회원가입, 세션, 상품 CRUD, 비밀번호 변경, 로그아웃, 재로그인',()=>{
 try{
 assert.equal(req('GET','/api/items',undefined,false).status,401);
 assert.equal(req('POST','/api/auth/signup',{email:'bad',password:'pass1234',confirm:'pass1234'}).status,400);
 assert.equal(req('POST','/api/auth/signup',{email:'snack@example.com',password:'pass1234',confirm:'pass9999'}).status,400);
 const signup=req('POST','/api/auth/signup',{email:'snack@example.com',password:'pass1234',confirm:'pass1234'});assert.equal(signup.status,201);setCookie(signup);assert.match(signup.headers['set-cookie'],/HttpOnly/);
 assert.equal(req('POST','/api/auth/signup',{email:'snack@example.com',password:'pass1234',confirm:'pass1234'}).status,409);
 assert.equal(req('GET','/api/auth/me').body.user.email,'snack@example.com');assert.equal(req('GET','/api/items').body.items.length,8);
 const item={name:'테스트 음료',category:'음료',subcategory:'청량 · 탄산음료',price:2500,image:'data:image/png;base64,AAAA',link:'https://example.com'};
 assert.equal(req('POST','/api/items',{...item,price:-1}).status,400);assert.equal(req('POST','/api/items',{...item,link:'javascript:alert(1)'}).status,400);
 const added=req('POST','/api/items',item);assert.equal(added.status,201);const id=added.body.item.id;assert.equal(req('GET','/api/items/'+id).body.item.price,2500);
 assert.equal(req('PATCH','/api/items/'+id,{...item,name:'수정',price:3000}).body.item.name,'수정');assert.equal(req('GET','/api/items/'+id).body.item.price,3000);
 assert.equal(req('DELETE','/api/items/'+id).status,200);assert.equal(req('GET','/api/items/'+id).status,404);
 assert.equal(req('PATCH','/api/profile',{password:'changed123',confirm:'wrong'}).status,400);assert.equal(req('PATCH','/api/profile',{password:'changed123',confirm:'changed123'}).status,200);
 assert.equal(req('POST','/api/auth/logout').status,200);assert.equal(req('GET','/api/auth/me').body.user,null);
 assert.equal(req('POST','/api/auth/login',{email:'snack@example.com',password:'pass1234'}).status,401);
 const login=req('POST','/api/auth/login',{email:'snack@example.com',password:'changed123'});assert.equal(login.status,200);setCookie(login);assert.equal(req('GET','/api/auth/me').body.user.email,'snack@example.com');
 const db=readFileSync(process.env.SNACK_DATA_FILE,'utf8');assert.ok(!db.includes('changed123'));assert.ok(!db.includes('pass1234'));assert.ok(!db.includes(cookie.split('=')[1]));
 }finally{rmSync(dir,{recursive:true,force:true});}
});
