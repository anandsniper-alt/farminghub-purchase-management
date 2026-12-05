import assert from 'node:assert/strict';
import test from 'node:test';
import {createLivePlmSource} from '../web/plm-live-workspace.mjs';

const account='user-a';
function fixture(request,options={}){
 let user=account;
 const calls=[];
 const payload={actor:account,revision:7,catalogRevision:3,canWrite:true,people:[{id:account,name:'Purchaser'}],
  state:{products:[],owners:[account],improvements:[],productTasks:[],costCentres:[]}};
 const source=createLivePlmSource({account,currentAccount:()=>user,requestId:()=>crypto.randomUUID(),
  async api(path,req){
   calls.push({path,req});
   assert.equal(req.headers['X-PLM-Account'],account);
   return request?request(path,req,payload):payload;
  },...options});
 return {source,calls,payload,switchUser:()=>{user='user-b';}};
}

test('shared command sends both revisions with authenticated identity and reuses an uncertain write key',async()=>{
 const writes=[];
 const {source}=fixture((path,req,data)=>{
  if(path.endsWith('/workspace'))return structuredClone(data);
  writes.push(req);
  if(writes.length===1)throw new TypeError('network interrupted');
  data.revision++;data.state.productTasks=[{id:'new'}];return {revision:data.revision,result:'new'};
 });
 await source.load();
 const save=()=>source.model.createProjectTask('Motors',{title:'Inspection'},'other actor');
 await assert.rejects(save,/could not be confirmed/);
 await assert.rejects(source.model.createProjectTask('Motors',{title:'Different'}),/same entries/);
 assert.equal(await save(),'new');
 assert.equal(writes.length,2);
 assert.equal(writes[0].headers['Idempotency-Key'],writes[1].headers['Idempotency-Key']);
 assert.deepEqual(JSON.parse(writes[0].body),{expectedRevision:7,expectedCatalogRevision:3,method:'createProjectTask',args:['Motors',{title:'Inspection'}]});
 assert.equal(source.model.read().productTasks[0].id,'new');
 source.dispose();
 await assert.rejects(save,/account changed/);
});

test('stale saves require an explicit refresh and do not resend the old mutation',async()=>{
 let writes=0;
 const {source}=fixture((path,req,data)=>{
  if(path.endsWith('/workspace'))return structuredClone(data);
  writes++;
  if(writes===1){data.revision++;throw Object.assign(new Error('revision mismatch'),{status:409});}
  assert.equal(JSON.parse(req.body).expectedRevision,8);return {revision:9,result:'ok'};
 });
 await source.load();
 const save=()=>source.model.updateProductTask('t1',{title:'Current title'});
 await assert.rejects(save,/Another change/);
 await assert.rejects(save,/Refresh the shared workspace/);
 assert.equal(writes,1);
 await source.refresh();assert.equal(await save(),'ok');
});

test('read-only policy and account change suppress local writes and reject late private file data',async()=>{
 let resolveFiles;
 const {source,switchUser}=fixture((path,req,data)=>{
  if(path.endsWith('/workspace'))return {...data,canWrite:false};
  return new Promise(resolve=>resolveFiles=resolve);
 });
 await source.load();
 await assert.rejects(source.model.createImprovement({}),/read-only/);
 const pending=source.fileStore.list('Motors');
 switchUser();resolveFiles({files:[{id:'private'}]});
 await assert.rejects(pending,/account changed/);
});

test('a successful receipt remains successful when readback fails, and further edits wait for refresh',async()=>{
 let workspaceReads=0,writes=0;
 const {source}=fixture((path,req,data)=>{
  if(path.endsWith('/workspace')){
   workspaceReads++;
   if(workspaceReads===2)throw new TypeError('offline');
   return structuredClone(data);
  }
  writes++;data.revision++;return {revision:data.revision,result:'saved'};
 });
 await source.load();
 assert.equal(await source.model.addTask('i1',{title:'Inspection'}),'saved');
 assert.equal(source.stale(),true);
 await assert.rejects(source.model.addTask('i1',{title:'Inspection'}),/Refresh the shared workspace/);
 assert.equal(writes,1);
 await source.refresh();
 assert.equal(source.stale(),false);
});
