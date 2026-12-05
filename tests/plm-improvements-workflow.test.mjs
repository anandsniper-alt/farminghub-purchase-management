import test from 'node:test';
import assert from 'node:assert/strict';
import {createPlmImprovementWorkflow} from '../shared/plm-improvements-workflow.mjs';

const inspector = 'u-inspector', manager = 'u-manager', staff = 'u-staff';
const products = [{code:'M-98',name:'Machine 98',category:'Machines'}];
const owners = [inspector,manager,staff];
const today = () => '2026-12-05', now = () => '2026-12-05T12:00:00.000Z';
const load = (payload,actor,canReview = false) => createPlmImprovementWorkflow({payload,products,owners,actor,canReview,today,now});
const task = {title:'Check bearing',owner:inspector,due:today(),costCenterId:'TN'};
const improvement = {code:'M-98',description:'Bearing needs review',proposedChange:'Inspect drawing',priority:'High',...task};

test('the server workspace starts empty and every logged change uses the authenticated actor and service time', () => {
  const empty = load(undefined,inspector);
  assert.deepEqual(empty.read().products,products);
  assert.deepEqual(empty.read().owners,owners);
  assert.equal(empty.read().persistence,'server');
  const original = {nextImprovement:1,improvements:[],productTasks:[]};
  assert.deepEqual(empty.snapshot(),original);
  for (const args of [[{...improvement,code:'UNKNOWN'}],[{...improvement,owner:'unknown'}],[improvement,staff]]) {
    assert.throws(() => empty.execute('createImprovement',args));
    assert.deepEqual(empty.snapshot(),original);
  }
  const id = empty.execute('createImprovement',[improvement]);
  const taskId = empty.execute('addTask',[id,{...task,creator:manager,activity:[]}]);
  empty.execute('recordTaskFileActivity',[taskId,'Added evidence', 'file-one']);
  const record = empty.read().improvements[0];
  assert.equal(id,'IMP-0001');
  assert.equal(record.tasks[0].creator,inspector);
  assert.deepEqual(record.tasks[0].activity.at(-1),{action:'file',fileId:'file-one',actor:inspector,at:now(),text:'Added evidence'});
  assert.ok(record.history.every(event => event.actor === inspector && event.date === today() && event.at === now()));
  const snapshot = empty.snapshot();
  const reloaded = load(snapshot,staff);
  reloaded.execute('updateSkuTask',[id,taskId,{title:'Checked'}]);
  assert.equal(snapshot.improvements[0].tasks[0].title,task.title);
  assert.equal(reloaded.read().improvements[0].tasks[0].activity.at(-1).actor,staff);
  assert.throws(() => reloaded.execute('recordTaskFileActivity',[taskId,'Missing ID','']));
  assert.throws(() => load(snapshot).execute('reopenImprovement',[id]));
  assert.throws(() => load({}));
});

test('review and closure require the authenticated reviewer, an independent decision and a traceable outcome', () => {
  const requester = load(null,inspector,true);
  const id = requester.execute('createImprovement',[improvement]);
  const taskId = requester.execute('addTask',[id,task]);
  requester.execute('applyListAction',[[taskId],'reviewRequired',true]);
  requester.execute('setTaskStatus',[id,taskId,'Done']);
  const pending = requester.snapshot();
  assert.throws(() => requester.execute('applyListAction',[[taskId],'approve',null]),/different authorized/);
  const unauthorized = load(pending,staff);
  for (const [action,value] of [['approve',null],['reject',null],['reviewRequired',false]]) {
    assert.throws(() => unauthorized.execute('applyListAction',[[taskId],action,value]),{status:403});
    assert.deepEqual(unauthorized.snapshot(),pending);
  }
  const reviewer = load(pending,manager,true);
  reviewer.execute('applyListAction',[[taskId],'approve',null]);
  const send = load(reviewer.snapshot(),inspector,true);
  send.execute('sendForReview',[id]);
  const review = send.snapshot();
  assert.throws(() => send.execute('recordTaskFileActivity',[taskId,'Remove evidence','file-one']),/Reopen/);
  assert.deepEqual(send.snapshot(),review);
  assert.throws(() => send.execute('closeImprovement',[id,'Accept']),/different authorized/);
  assert.throws(() => load(review,staff).execute('closeImprovement',[id,'Accept']),{status:403});
  const approved = load(review,manager,true);
  approved.execute('closeImprovement',[id,'Drawing approved']);
  const closed = approved.read().improvements[0];
  assert.equal(closed.status,'Closed');
  assert.throws(() => approved.execute('recordTaskFileActivity',[taskId,'Replace evidence','file-one']),/Reopen/);
  assert.equal(closed.outcome,'Drawing approved');
  assert.equal(closed.history.at(-1).actor,manager);
  assert.throws(() => load(approved.snapshot(),staff).execute('reopenImprovement',[id]),{status:403});
});

test('read views hide other accounts personal flags on active, improvement and recycled tasks', () => {
  const model = load(null,inspector);
  const item = model.execute('createImprovement',[improvement]);
  const sku = model.execute('addTask',[item,task]);
  const project = model.execute('createProjectTask',['Machines',{...task,type:'general',code:'M-98'}]);
  model.execute('applyListAction',[[sku,project],'mute',true]);
  const second = load(model.snapshot(),staff);
  second.execute('applyListAction',[[sku,project],'pin',true]);
  const view = second.read();
  for (const row of [view.productTasks[0],view.improvements[0].tasks[0]]) {
    assert.deepEqual(row.personal,{[staff]:{pin:true}});
  }
  second.execute('applyListAction',[[project,sku],'delete',null]);
  assert.ok(second.read().trashedTasks.every(row => Object.keys(row.personal).join() === staff));
  assert.deepEqual(load(second.snapshot(),manager).read().trashedTasks.map(row => row.personal),[{},{}]);
  assert.deepEqual(second.snapshot().productTasks[0].personal,{[inspector]:{mute:true},[staff]:{pin:true}});
});

test('removing a SKU from the live forecast preserves its improvement and recycled task project', () => {
  const old = load(null,inspector);
  const item = old.execute('createImprovement',[{...improvement,category:'Unverified project'}]);
  const taskId = old.execute('addTask',[item,task]);
  assert.equal(old.read().improvements[0].category,'Machines');
  const updated = createPlmImprovementWorkflow({payload:old.snapshot(),products:[], owners,actor:inspector,today,now});
  const active = updated.read();
  assert.deepEqual(active.products,[]);
  assert.equal(active.improvements[0].category,'Machines');
  assert.throws(() => updated.execute('createImprovement',[improvement]),/valid product/);
  updated.execute('applyListAction',[[taskId],'delete',null]);
  assert.equal(updated.read().trashedTasks[0].category,'Machines');
  updated.execute('applyListAction',[[taskId],'restore',null]);
  assert.equal(updated.read().improvements[0].tasks[0].id,taskId);
});
