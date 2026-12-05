import assert from 'node:assert/strict';
import test from 'node:test';
import {createPlmImprovementsDemoUI} from '../web/plm-improvements-demo.mjs';

test('category bubbles open the matching project list and retain its scope on the board and on reload', t => {
  const route = {hash:'#/plm-improvements?layout=category'};
  const previous=[];
  const globals = {
    window:new EventTarget(),
    location:route,
    history:{replaceState(_state, _title, hash) {route.hash=hash;},pushState(_state, _title, hash) {previous.push(route.hash);route.hash=hash;}},
    document:Object.assign(new EventTarget(),{getElementById:()=>null}),
  };
  for (const [name,value] of Object.entries(globals)) {
    const original=Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{value,configurable:true});
    t.after(()=>original?Object.defineProperty(globalThis,name,original):Reflect.deleteProperty(globalThis,name));
  }
  const task=(id,title,category)=>({id,title,category,type:'general',owner:'actor-1',status:'Open',code:''});
  const data={
    products:[{code:'T1',name:'Bench tool',category:'Tools'}, {code:'T2',name:'Hand tool',category:'Tools'},
      {code:'M1',name:'Motor',category:'Motors'}, {code:'P1',name:'Pump',category:'Pumps'}],
    productTasks:[task('a','Check tool pack','Tools'),task('b','Check motor pack','Motors')],
    improvements:[{id:'i1',code:'T1',tasks:[task('c','Check tool drawing','Tools')]}],
    owners:['actor-1'],costCentres:[],trashedTasks:[task('gone','Removed task','Tools')],
  };
  const options={model:{read:()=>data},render(){},dt:String,today:()=>'2026-01-01',
    button:()=>'',esc:value=>String(value??''),policy:()=>({actor:'actor-1',canWrite:false})};
  const ui=createPlmImprovementsDemoUI(options);
  const initial=ui.page();
  assert.equal((initial.match(/class="plm-category-bubble"/g)||[]).length,3);
  assert.match(initial, /Tools<\/strong><span>2 tasks/);
  assert.match(initial, /Pumps<\/strong><span>0 tasks/);
  ui.action({action:'plm-demo-category-list',category:'Tools'});
  assert.equal(route.hash,'#/plm-improvements?category=Tools');
  const list=ui.page();
  assert.match(list,/data-layout="list" aria-pressed="true"/);
  assert.match(list,/Check tool pack/);
  assert.match(list,/Check tool drawing/);
  assert.doesNotMatch(list,/Check motor pack|Removed task/);
  const reopened=createPlmImprovementsDemoUI(options);
  assert.match(reopened.page(),/Check tool pack/);
  reopened.action({action:'plm-demo-layout',layout:'board'});
  assert.match(reopened.page(),/class="plm-demo-board-card"/);
  assert.doesNotMatch(reopened.page(),/Check motor pack/);
  reopened.action({action:'plm-demo-layout',layout:'category'});
  assert.equal(route.hash,'#/plm-improvements?layout=category');
  reopened.action({action:'plm-demo-category-list',category:'Pumps'});
  assert.match(reopened.page(),/No tasks match this view/);
  assert.doesNotMatch(reopened.page(),/Check tool pack/);
  const projectRoute=route.hash;
  reopened.action({action:'plm-demo-tab',view:'improvements'});
  assert.match(route.hash,/view=improvements/);
  assert.equal(previous.at(-1),projectRoute);
  route.hash=previous.pop();
  assert.match(reopened.page(),/id="plm-tab-tasks"[^>]*aria-pressed="true"/);
  assert.match(reopened.page(),/No tasks match this view/);
  reopened.dispose();
  ui.dispose();
});
