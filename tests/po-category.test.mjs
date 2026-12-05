import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../web/app.mjs',import.meta.url),'utf8');
const functions=source.slice(source.indexOf('function choosePoBase('),source.indexOf('function filterPoCatalog('))
 +source.slice(source.indexOf('function poCategory('),source.indexOf('// Keep the dialog, focus'));
function fixture(approve=true){
 const calls=[],select={value:'OTHER'};
 const ctx={
  ui:{draft:{itemLines:[
   {baseId:'weeder',itemId:'gj-weeder',unitPrice:'15.00',specId:'v1',quantity:7,costCenterQuantities:{TN:7}},
   {baseId:'other',itemId:'kd-other',unitPrice:'9.00',quantity:3}
  ]}},
  state:{bases:[{id:'weeder',category:'POWER WEEDER'}]},
  confirm:()=>{calls.push('confirm');return approve;},
  document:{querySelector:()=>select},
  refreshPoWorksheet:i=>calls.push(i),
  emptyPoLine:()=>({baseId:'',itemId:'',specId:'',quantity:'',unitPrice:'0.00',costCenterQuantities:{}}),
  renderModal:()=>{throw Error('Form must not be rebuilt');}
 };
 vm.createContext(ctx);vm.runInContext(functions,ctx);return {ctx,calls,select};
}
test('empty-row category selection only filters choices, retaining entered values in other rows',()=>{
 const {ctx,calls}=fixture();ctx.ui.draft.itemLines[0]={baseId:'',itemId:'',unitPrice:'0.00',quantity:''};const other=structuredClone(ctx.ui.draft.itemLines[1]);ctx.changePoCategory(0,'POWER WEEDER');assert.deepEqual(calls,[null]);assert.equal(ctx.ui.draft.itemLines[0].itemCategory,'POWER WEEDER');assert.deepEqual(ctx.ui.draft.itemLines[1],other);
});
test('cancelled category replacement preserves every row value and restores the category select',()=>{
 const {ctx,calls,select}=fixture(false),before=structuredClone(ctx.ui.draft);ctx.changePoCategory(0,'BRUSH CUTTER');assert.deepEqual(ctx.ui.draft,before);assert.equal(select.value,'POWER WEEDER');assert.deepEqual(calls,['confirm']);
});
test('confirmed category replacement clears only the affected item and its allocations',()=>{
 const {ctx,calls}=fixture(),other=structuredClone(ctx.ui.draft.itemLines[1]);ctx.changePoCategory(0,'BRUSH CUTTER');const row=ctx.ui.draft.itemLines[0];assert.equal(row.baseId,'');assert.equal(row.itemId,'');assert.equal(row.specId,'');assert.equal(row.unitPrice,'');assert.equal(row.quantity,'');assert.equal(Object.keys(row.costCenterQuantities).length,0);assert.equal(row.itemCategory,'BRUSH CUTTER');assert.deepEqual(ctx.ui.draft.itemLines[1],other);assert.deepEqual(calls,['confirm',0]);
});
test('matching category and all-categories retain the selected item, quantities and price',()=>{
 const {ctx,calls}=fixture();ctx.changePoCategory(0,'POWER WEEDER');ctx.changePoCategory(0,'');assert.equal(ctx.ui.draft.itemLines[0].baseId,'weeder');assert.equal(ctx.ui.draft.itemLines[0].itemId,'gj-weeder');assert.equal(ctx.ui.draft.itemLines[0].quantity,7);assert.equal(ctx.ui.draft.itemLines[0].unitPrice,'15.00');assert.deepEqual(calls,[null,null]);
});
