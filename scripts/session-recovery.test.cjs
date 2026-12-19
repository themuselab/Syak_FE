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
