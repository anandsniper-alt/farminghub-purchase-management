import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {once} from 'node:events';
import {emptyState, makeServer} from '../server/index.mjs';
import {Store} from '../server/store.mjs';
import {PlmWorkStore} from '../server/lae-plm-work.mjs';
import {importPlmForecast} from '../server/lae-plm-forecast.mjs';

const category = 'Test projects', second = 'Second project';
const task = {title:'Check document',owner:'editor',type:'general',due:'2026-12-20',costCenterId:'HYD'};
const filename = 'Drawing notes.txt', contents = Buffer.from('Checked drawing dimensions.');
function fixture(t) {
  const directory = mkdtempSync(join(tmpdir(), 'fh-plm-'));
  const path = join(directory, 'private.sqlite'), seed = emptyState();
  const users = [['editor','EXECUTIVE','LAE_IMPORT'],['reviewer','PRODUCT_MANAGER','LAE_IMPORT'],
    ['reader','VIEWER','LAE_IMPORT'],['other','EXECUTIVE','LAE_DOMESTIC']];
  for (const [id, role, scope] of users) seed.users.push({id,name:'Test '+id,role,scopes:[scope],active:true});
  const store = new Store(path, seed);
  t.after(() => {store.close(); rmSync(directory,{recursive:true,force:true});});
  const sessions = {};
  for (const {id} of seed.users) {
    const email = id+'@example.invalid', password = randomUUID();
    store.addAccount(id,email,password);
    sessions[id] = store.login(email,password);
  }
  const catalog = () => importPlmForecast(store,'admin',{
    expectedRevision:0,source:{fileName:'Source.xlsx',sheet:'MODELS',sha256:'0'.repeat(64)},
    items:[['X-001',category],['X-002',second]].map(([code,group],i) => ({
      code,name:null,category:group,engine:null,grade:null,skuStatus:'',sourceRow:i+2
    }))
  },randomUUID());
  return {store,sessions,catalog,path,work:new PlmWorkStore(store)};
}

test('authenticated HTTP returns scoped data, denies direct reads and writes, gates files, CSRF and account switches', async t => {
  const {store,sessions,catalog} = fixture(t);
  const server = makeServer(store,{log:()=>{}});
  server.listen(0,'127.0.0.1'); await once(server,'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const origin = 'http://127.0.0.1:'+server.address().port;
  function request(path, user, payload, headers={}) {
    const session=sessions[user];
    return fetch(origin+path,{method:payload?'POST':'GET',headers:{origin,
      ...(session?{cookie:'fh_session='+session.token,'x-csrf-token':session.csrf}:{}),
      'idempotency-key':randomUUID(),'content-type':'application/json',...headers},
      ...(payload?{body:JSON.stringify(payload)}:{})});
  }
  const api='/api/lae-plm', cmd={expectedRevision:0,method:'createProjectTask',args:[category,task]};
  assert.equal((await request(api+'/workspace')).status,401);
  assert.equal((await request(api+'/workspace','other')).status,403);
  assert.equal((await request('/plm-improvements-demo.mjs')).status,401);
  assert.equal((await request('/plm-improvements-demo.mjs','other')).status,403);
  assert.equal((await request('/plm-improvements-demo.mjs','reader')).status,200);
  assert.equal((await request('/plm-improvements-demo-data.mjs','admin')).status,404);
  assert.equal((await request(api+'/workspace','editor',undefined,{'x-plm-account':'other'})).status,401);
  const empty = await (await request(api+'/workspace','reader')).json();
  assert.equal(empty.canWrite,false); assert.equal(empty.canReview,false);
  assert.deepEqual(empty.products,[]); assert.deepEqual(empty.state.productTasks,[]); assert.deepEqual(empty.state.improvements,[]);
  assert.deepEqual(empty.owners.sort(),['admin','editor','reviewer']);
  assert.equal(empty.people.some(person => person.id==='other' || 'email' in person),false);
  assert.equal((await request(api+'/commands','reader',cmd)).status,403);
  assert.equal((await request(api+'/commands','editor',cmd,{'x-csrf-token':''})).status,403);
  assert.equal((await request(api+'/commands','editor',cmd,{origin:'https://example.invalid'})).status,403);
  assert.equal((await request(api+'/commands','editor',cmd)).status,400);
  const objects = () => store.db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE name='lae_plm_work'").get().n;
  assert.equal(objects(),0);
  catalog();
  const before=store.read(), key=randomUUID();
  const created = await (await request(api+'/commands','editor',cmd,{'idempotency-key':key})).json();
  assert.deepEqual(created,{revision:1,result:'PT-0001'});
  const retry = await (await request(api+'/commands','editor',cmd,{'idempotency-key':key})).json();
  assert.equal(retry.replayed,true); assert.equal(retry.result,created.result);
  assert.equal((await request(api+'/commands','editor',{...cmd,args:[category,{...task,title:'New title'}]},{'idempotency-key':key})).status,409);
  assert.equal((await request(api+'/commands','editor',cmd)).status,409);
  assert.equal((await request(api+'/commands','editor',{...cmd,expectedRevision:1,args:[category,task,'reviewer']})).status,400);
  assert.equal((await request(api+'/commands','editor',{expectedRevision:1,method:'recordTaskFileActivity',args:[created.result,'Changed','file-id']})).status,400);
  const upload={expectedRevision:1,category,taskId:created.result,files:[{name:filename,base64:contents.toString('base64')}]};
  assert.equal((await request(api+'/files','reader',upload)).status,403);
  const sent=await request(api+'/files','editor',upload);
  assert.equal(sent.status,201);
  const file=(await sent.json()).result[0];
  const fileUrl=api+'/files/'+file.id+'?category='+encodeURIComponent(category);
  assert.equal((await request(fileUrl)).status,401);
  assert.equal((await request(fileUrl,'other')).status,403);
  assert.equal((await request(fileUrl+'&unused=true','reader',undefined,{'x-plm-account':'editor'})).status,401);
  assert.equal((await request(api+'/files/'+file.id+'?category='+encodeURIComponent(second),'editor')).status,404);
  const download=await request(fileUrl,'reader');
  assert.equal(download.status,200); assert.match(download.headers.get('content-disposition'),/^attachment/);
  assert.equal(await download.text(),contents.toString());
  const saved = await (await request(api+'/workspace','reader')).json();
  assert.equal(saved.revision,2); assert.deepEqual(saved.state.productTasks[0].activity.map(row=>row.actor),['editor','editor']);
  assert.equal(saved.state.productTasks[0].activity.at(-1).fileId,file.id);
  assert.deepEqual(store.read(),before);
  const standalone=makeServer(store,{applicationMode:'implements',log:()=>{}});
  standalone.listen(0,'127.0.0.1'); await once(standalone,'listening');
  try {
    for(const path of [api+'/workspace','/plm-improvements-demo.mjs']) {
      assert.equal((await fetch('http://127.0.0.1:'+standalone.address().port+path,{headers:{cookie:'fh_session='+sessions.admin.token}})).status,404);
    }
  } finally {await new Promise(resolve=>standalone.close(resolve));}
});

test('file batches and task activity commit together, survive reopen, follow project moves, and retain audit on removal', t => {
  const {work,store,catalog,path}=fixture(t);
  catalog();
  const command=(rev,method,args,id='editor')=>work.command(id,{expectedRevision:rev,method,args},randomUUID());
  const tid=command(0,'createProjectTask',[category,task]).result;
  const input={expectedRevision:1,category,taskId:tid,files:[{name:filename,base64:contents.toString('base64')}]};
  for (const invalid of [{name:'bad.exe',base64:'AA=='},{name:'Test.txt',base64:'not encoded'},{name:'Folder/test.txt',base64:'AA=='},{name:'empty.jpg',base64:'AA=='}]) {
    assert.throws(()=>work.upload('editor',{...input,files:[...input.files,invalid]},randomUUID()));
  }
  assert.throws(()=>work.upload('editor',{...input,taskId:'PT-9999'},randomUUID()),/active task/);
  assert.throws(()=>work.upload('editor',{...input,category:second},randomUUID()),/active task/);
  assert.throws(()=>work.upload('editor',{...input,files:Array(9).fill(input.files[0])},randomUUID()),/1 and 8/);
  const rowCount=()=>store.db.prepare('SELECT COUNT(*) AS n FROM lae_plm_work_files').get().n;
  assert.equal(rowCount(),0);
  store.db.exec("CREATE TRIGGER simulated_interruption BEFORE INSERT ON lae_plm_work_events WHEN NEW.method='files:add' BEGIN SELECT RAISE(ABORT, 'test interruption'); END");
  assert.throws(()=>work.upload('editor',input,randomUUID()),/test interruption/);
  store.db.exec('DROP TRIGGER simulated_interruption');
  assert.equal(rowCount(),0);assert.equal(work.workspace('reader').state.productTasks[0].activity.length,1);
  const key=randomUUID(), upload=work.upload('editor',input,key), attached=upload.result[0];
  assert.deepEqual(work.upload('editor',input,key),{...upload,replayed:true});
  const project=work.upload('editor',{...input,expectedRevision:2,taskId:''},randomUUID()).result[0];
  command(3,'applyListAction',[[tid],'project',second]);
  assert.deepEqual(work.listFiles('editor',category).map(f=>f.id),[project.id]);
  assert.deepEqual(work.listFiles('reader',second).map(f=>f.id),[attached.id]);
  assert.throws(()=>work.download('reader',attached.id,category),{code:'NOT_FOUND'});
  command(4,'applyListAction',[[tid],'delete',null]);
  assert.equal(work.listFiles('editor',second).length,0);
  assert.throws(()=>work.download('editor',attached.id,second),{code:'NOT_FOUND'});
  command(5,'applyListAction',[[tid],'restore',null]);
  assert.deepEqual(work.download('reader',attached.id,second).bytes,contents);
  const disk=new Store(path);
  try {
    const restored=new PlmWorkStore(disk);
    assert.equal(restored.workspace('editor').revision,6);
    assert.deepEqual(restored.download('reader',attached.id,second).bytes,contents);
  } finally {disk.close();}
  const rmKey=randomUUID(), removal={expectedRevision:6,category:second,id:attached.id};
  assert.throws(()=>work.remove('reader',removal,rmKey),{code:'FORBIDDEN'});
  assert.throws(()=>work.remove('editor',{...removal,category},rmKey),{code:'NOT_FOUND'});
  work.remove('editor',removal,rmKey);
  assert.equal(work.remove('editor',removal,rmKey).replayed,true);
  assert.throws(()=>work.download('reader',attached.id,second),{code:'NOT_FOUND'});
  assert.equal(work.listFiles('editor',category)[0].id,project.id);
  assert.equal(store.db.prepare('SELECT COUNT(*) AS n FROM lae_plm_work_events').get().n,7);
  assert.throws(()=>store.db.exec('DELETE FROM lae_plm_work_events WHERE revision=1'),/append-only/);
  assert.equal(work.workspace('reader').state.productTasks[0].activity.at(-1).fileId,attached.id);
});

test('SKU improvements, independent review, stable audit identity and private preferences are server enforced', t => {
  const {work,catalog,store}=fixture(t);catalog();
  let revision=0;
  const run=(actor,method,args)=>{const receipt=work.command(actor,{expectedRevision:revision,method,args},randomUUID());revision=receipt.revision;return receipt.result;};
  const imp=run('editor','createImprovement',[{code:'X-001',title:'Inspect packaging',description:'Outer box damaged',
    proposedChange:'Trial a thicker box',owner:'editor',priority:'High',due:task.due}]);
  const tid=run('editor','addTask',[imp,task]);
  run('editor','applyListAction',[[tid],'pin',true]);
  assert.deepEqual(work.workspace('reader').state.improvements[0].tasks[0].personal,{});
  assert.deepEqual(work.workspace('editor').state.improvements[0].tasks[0].personal,{editor:{pin:true}});
  run('editor','applyListAction',[[tid],'reviewRequired',true]);
  run('editor','setTaskStatus',[imp,tid,'Done']);
  assert.throws(()=>run('editor','applyListAction',[[tid],'approve',null]),{code:'FORBIDDEN'});
  run('reviewer','applyListAction',[[tid],'approve',null]);
  run('reviewer','sendForReview',[imp]);
  assert.throws(()=>run('reviewer','closeImprovement',[imp,'Approved']),/different/);
  assert.throws(()=>run('editor','closeImprovement',[imp,'Approved']),{code:'FORBIDDEN'});
  run('admin','closeImprovement',[imp,'Approved']);
  const saved=work.workspace('reader').state.improvements[0];
  assert.equal(saved.status,'Closed');assert.equal(saved.history.at(-1).actor,'admin');
  const audit=store.db.prepare('SELECT actor_id,actor_name,method FROM lae_plm_work_events ORDER BY revision').all();
  assert.equal(audit[0].actor_id,'editor');assert.equal(audit.at(-1).actor_name,store.userProfile('admin').name);
  store.db.prepare('UPDATE accounts SET active=0 WHERE id=?').run('editor');
  assert.throws(()=>work.workspace('editor'),{code:'FORBIDDEN'});
  assert.equal(work.workspace('admin').owners.includes('editor'),false);
});

test('forecast replacement preserves historical project and SKU evidence, and reports a stale catalog before mutation', t => {
  const {work,catalog,store}=fixture(t);catalog();
  const commit=(method,args,expectedRevision)=>work.command('editor',{method,args,expectedRevision,expectedCatalogRevision:1},randomUUID());
  const imp=commit('createImprovement',[{code:'X-001',title:'Inspect packaging',description:'Outer box damaged',
    proposedChange:'Trial a thicker box',owner:'editor',priority:'High',due:task.due}],0).result;
  const tid=commit('addTask',[imp,task],1).result;
  const upload={category,files:[{name:filename,base64:contents.toString('base64')}],expectedCatalogRevision:1};
  const attached=work.upload('editor',{...upload,taskId:tid,expectedRevision:2},randomUUID()).result[0];
  const original=work.upload('editor',{...upload,taskId:'',expectedRevision:3},randomUUID()).result[0];
  importPlmForecast(store,'admin',{expectedRevision:1,source:{fileName:'New.xlsx',sheet:'MODELS',sha256:'1'.repeat(64)},
    items:[{code:'X-002',name:null,category:second,engine:null,grade:null,skuStatus:'',sourceRow:2}]},randomUUID());
  assert.equal(work.workspace('reader').catalogRevision,2);
  assert.deepEqual(work.workspace('reader').fileProjects,[category]);
  assert.throws(()=>commit('applyListAction',[[tid],'comment','Old catalog form'],4),{code:'CONFLICT'});
  assert.equal(work.workspace('reader').revision,4);
  assert.deepEqual(work.listFiles('reader',category).map(file=>file.id).sort(),[original.id,attached.id].sort());
  assert.deepEqual(work.download('reader',attached.id,category).bytes,contents);
});
