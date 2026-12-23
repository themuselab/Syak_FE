const assert=require('node:assert/strict'),ts=require('typescript'),fs=require('node:fs');
const {test}=require('node:test');
function load(file,imports,fetch){
 const js=ts.transpileModule(fs.readFileSync(file,'utf8').replaceAll('import.meta.env','({})'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const out={};
 new Function('exports','require','fetch','window',js)(out,k=>imports[k],fetch,{});
 return out;
}
for(const [status,expected] of [[503,'INTERNAL_ERROR'],[429,'INTERNAL_ERROR'],[0,'NETWORK_ERROR'],[401,'AUTH_REFRESH_INVALID'],[204,'ok']]){
 test('expired access with refresh '+status,async()=>{
 const path='src/shared/api/';
 const errors=load(path+'errors.ts',{});
 const imports={'@/shared/lib/analytics':{track(){}},'@/shared/lib/env':{API_URL:'https://test.invalid'},'@/shared/api/errors':errors,'./errors':errors};
 let count=0;
 const fetch=async url=>{
   if(url.endsWith('/refresh')){
     count++;if(!status)throw new Error('offline');
     return new Response(null,{status});
   }
   return count?Response.json('ok'):Response.json({code:'AUTH_TOKEN_EXPIRED',message:'expired'},{status:401});
 };
 imports['./fetchWithTimeout']=load(path+'fetchWithTimeout.ts',imports,fetch);
 imports['@/shared/api/refresh']=load(path+'refresh.ts',imports,fetch);
 const {apiFetch}=load(path+'client.ts',imports,fetch);
 if(status===204)assert.equal(await apiFetch('/me'),expected);
 else await assert.rejects(apiFetch('/me'),{code:expected});
 assert.equal(count,1);
 });
}
function store(getMe){
 return load('src/shared/domain/auth/auth.store.ts',{'../user/user.api':{getMe},zustand:{create:init=>{
  let state;const subs=[];const set=patch=>{const old=state;state={...state,...patch};subs.forEach(fn=>fn(state,old));};
  state=init(set,()=>state);return {getState:()=>state,subscribe:fn=>subs.push(fn)};
 }}}).useAuthStore;
}
test('a transient failure keeps a signed-in user; a confirmed 401 does not',async()=>{
 let result=async()=>({id:'1'});
 const auth=store(()=>result());
 result=async()=>{throw {status:503};};
 assert.equal(await auth.getState().ensureSession(),null);assert.equal(auth.getState().status,'error');
 result=async()=>({id:'1'});
 assert.equal((await auth.getState().ensureSession()).id,'1');
 result=async()=>{throw {status:0};};
 assert.equal((await auth.getState().ensureSession(true)).id,'1');assert.equal(auth.getState().status,'authenticated');
 result=async()=>{throw {status:401};};
 assert.equal(await auth.getState().ensureSession(true),null);assert.equal(auth.getState().status,'guest');
});
test('account changes clear the previous account cache and dead sessions sign out',()=>{
 const errors=load('src/shared/api/errors.ts',{});
 const auth=store(async()=>null);const removed=[];let onError;
 class QueryCache{constructor(options){onError=options.onError;}}
 class QueryClient{removeQueries({queryKey}){removed.push(queryKey[0]);}}
 const replaced=[];
 load('src/shared/lib/queryClient.ts',{'@tanstack/react-query':{QueryCache,QueryClient,MutationCache:QueryCache},
  'expo-router':{router:{replace:path=>replaced.push(path)}},'@/shared/api/errors':errors,'@/shared/domain/auth/auth.store':{useAuthStore:auth}});
 const {setUser}=auth.getState();
 setUser({id:'a'});setUser({id:'a',nickname:'x'});assert.deepEqual(removed,[]);
 setUser({id:'b'});assert.deepEqual(removed,['favorites','notifications','user']);
 onError(new errors.ApiError(401,{code:'AUTH_UNAUTHORIZED',message:''}));
 assert.equal(auth.getState().user,null);assert.deepEqual(replaced,[]);
});
