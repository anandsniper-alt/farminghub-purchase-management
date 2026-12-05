import {createNpdTaskList} from './plm-npd-list.mjs';

export function createPlmImprovementsDemoUI({esc,button,render,dt,today,model,fileStore,storage,policy,refreshSource,stale=()=>false}) {
 const live=Boolean(policy);
 const canWrite=()=>!live||Boolean(policy()?.canWrite);
 const canReview=()=>!live||Boolean(policy()?.canReview);
 const person=id=>policy?.()?.people?.find(p=>p.id===id)?.name||id;
 const lifetime=new AbortController();
 let saving=false,disposed=false;
 const fileCache=new Map();
 const route='#/plm-improvements';
 const defaults=()=>({query:'',product:'',owner:'',status:'',source:'',type:'',costCenterId:'',overdue:false});
 const filters={improvements:defaults(),tasks:defaults()};
 const states=['Open','In progress','In review','Closed'];
 const taskStates=['Open','In progress','Done','Deferred'];
 let showFilters=false,activeTask='',improvementCategory='';
 const taskTypes=[['general','General task'],['requirement','New requirement'],['improvement','Improvement follow-up']];
 const projectOnly='@project';
 let view='tasks',contextProduct='',selected='',category='',product='',draft=null,lastHash='',message='',error='';
 let projectSection='tasks',taskLayout='list',taskFiles=null,fileBusy=false,confirmFile='';

 const list=createNpdTaskList({
  esc,dt,today,storage,model,render,policy,person,signal:lifetime.signal,
  onOpenTask:row=>action({action:'plm-demo-select-task',id:row.task.id}),
  onOpenSku:row=>action({action:'plm-demo-select',id:row.record.id}),
  onOpenProject:name=>action({action:'plm-demo-open-project',category:name}),
  onCreateSubtask:row=>showForm('subtask',row.task.id),
  onFiles:row=>action({action:'plm-demo-task-files',id:row.task.id,category:row.category}),
  onEdit:row=>showForm(row.record?'sku-edit':'product-edit',row.task.id),
 });

 window.addEventListener('beforeunload', event=>{
  if(!draft?.dirty&&!saving&&!fileBusy&&!list.busy())return;
  event.preventDefault();
  event.returnValue='';
 },{signal:lifetime.signal});

 const option=(value,label,selectedValue)=>`<option value="${esc(value)}"${value===selectedValue?' selected':''}>${esc(label)}</option>`;
 const options=(items,value)=>items.map(item=>option(item,item,value)).join('');
 const overdue=task=>task.status!=='Done'&&task.due&&task.due<today();
 const pill=(label,kind=label)=>`<span class="plm-demo-pill" data-kind="${esc(kind)}">${esc(label)}</span>`;
 const writes=new Set(['add-product-task','edit-product-task','edit-sku-task','add-subtask','comment','new','open-task','review','open-outcome','reopen','approve-task','reject-task','confirm-file','delete-file']);
 const reviews=new Set(['approve-task','reject-task','open-outcome','reopen']);
 const allowed=action=>(!writes.has(action)||canWrite())&&(!reviews.has(action)||canReview());
 const makeButton=(label,action,data={},kind='',icon='')=>!allowed(action)?'':button(label,'plm-demo-'+action,data,kind,icon);
 const productLabel=(products,code)=>products.find(p=>p.code===code)?.name||code;
 const productCategory=(products,code)=>products.find(p=>p.code===code)?.category||'';
 const centreLabel=(centres,id)=>centres.find(centre=>centre.id===id)?.name||'—';
 const typeLabel=id=>taskTypes.find(([type])=>id===type)?.[1]||'Unclassified';
 const taskCount=record=>record.tasks.filter(task=>task.status==='Done').length;
 function projectTasks(data){
  const categoryForCode=new Map(data.products.map(item=>[item.code,item.category]));
  return [
   ...data.productTasks.map(task=>({category:task.category,code:task.code,type:task.type,record:null,task})),
   ...data.improvements.flatMap(record=>record.tasks.map(task=>({category:categoryForCode.get(record.code)||record.category,code:record.code,type:'improvement',record,task}))),
  ];
 }
 function projectCategories(data){
  return [...new Set([
   ...data.products.map(p=>p.category), ...data.productTasks.map(t=>t.category),
   ...data.improvements.map(i=>i.category), ...(data.trashedTasks||[]).map(t=>t.category),
   ...(policy?.()?.fileProjects||[]),
  ].filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 }
 const dueSort=(a,b)=>String(a||'9999-12-31').localeCompare(String(b||'9999-12-31'));
 const visibleRecords=(records,f,products)=>records.filter(record=>{
  const words=[record.title,record.code,productLabel(products,record.code)].join(' ').toLowerCase();
  return words.includes(f.query.trim().toLowerCase())&&(!f.product||f.product===record.code)&&
    (!f.owner||f.owner===record.owner)&&(!f.status||f.status===record.status||f.status==='Active'&&record.status!=='Closed');
 });
 const visibleTasks=(rows,f)=>rows.filter(({code,record,task})=>{
  const words=[task.title,task.details,record?.title,code].join(' ').toLowerCase();
  return words.includes(f.query.trim().toLowerCase())&&(!f.source||(f.source==='model'?Boolean(record):!record))&&(!f.type||!record&&f.type===task.type)&&
    (!f.costCenterId||f.costCenterId===task.costCenterId)&&(!f.owner||f.owner===task.owner)&&(!f.status||f.status===task.status)&&(!f.overdue||overdue(task));
 }).sort((a,b)=>Number(overdue(b.task))-Number(overdue(a.task))||dueSort(a.task.due,b.task.due));

 function syncRoute() {
  if(location.hash===lastHash)return;
  lastHash=location.hash;
  const query=new URLSearchParams(lastHash.split('?')[1]);
  contextProduct=query.get('product')||'';
  view=query.get('view')==='improvements'||query.has('improvement')?'improvements':'tasks';
  product=query.get('scope')==='project'?projectOnly:contextProduct;
  category=query.get('category')||'';
  projectSection=query.get('section')==='files'?'files':'tasks';
  if(query.get('section')==='models'||query.get('work')==='improvement')view='improvements';
  improvementCategory=view==='improvements'?category:'';
  activeTask=query.get('task')||'';showFilters=false;
  taskLayout=['board','category'].includes(query.get('layout'))?query.get('layout'):'list';
  taskFiles=null;confirmFile='';
  filters.improvements={...defaults(),product:contextProduct};
  filters.tasks=defaults();
  selected=query.get('improvement')||'';
  message='';error='';
 }

 function writeRoute(push=false) {
  const params=new URLSearchParams();
  if(view==='improvements'){
   params.set('view','improvements');
   if(improvementCategory)params.set('category',improvementCategory);
   if(filters.improvements.product)params.set('product',filters.improvements.product);
   if(selected)params.set('improvement',selected);
  }else{
   if(category)params.set('category',category);
   if(product===projectOnly)params.set('scope','project');
   else if(product)params.set('product',product);
   if(activeTask)params.set('task',activeTask);
   if(projectSection!=='tasks')params.set('section',projectSection);
   if(taskLayout!=='list')params.set('layout',taskLayout);
  }
  lastHash=route+(params.size?'?'+params:'');
  if(push&&lastHash!==location.hash)history.pushState(null,'',lastHash);
  else history.replaceState(null,'',lastHash);
 }

 function rerender(focus) {
  if(disposed)return;
  const extra=document.getElementById('plm-task-extra');
  if(draft&&extra)draft.extraOpen=extra.open;
  render();
  if(focus)document.getElementById(focus)?.focus({preventScroll:true});
 }

 function filterButton() {
  const count=Object.values(filters[view]).filter(Boolean).length+(view==='tasks'&&product?1:0);
  return `<button type="button" id="plm-filter-toggle" class="button small" data-action="plm-demo-filters" aria-expanded="${showFilters}">Filters${count?' ('+count+')':''}</button>`;
 }

 function filtersMarkup(products,owners,count,centres=[]) {
  const f=filters[view],tasks=view==='tasks';
  const select=(id,label,items)=>`<label for="plm-filter-${id}">${label}<select id="plm-filter-${id}" data-plm-filter="${id}">${items}</select></label>`;
  return `<form class="plm-demo-filters" id="plm-demo-filter-form">
   <label for="plm-filter-query">Search <span class="plm-demo-search"><input id="plm-filter-query" name="query" type="search" value="${esc(f.query)}" placeholder="${tasks?'Task or product code':'Improvement or product code'}"><button type="submit" class="button">Find</button></span></label>
   ${tasks?select('task-product','Item code',option('','All item codes',product)+option(projectOnly,'Project tasks without an item code',product)+products.map(p=>option(p.code,p.code+' · '+p.name,product)).join('')):
   select('product','Product',option('','All products',f.product)+products.map(p=>option(p.code,p.code+' · '+p.name,f.product)).join(''))}
   ${select('owner','Owner',option('','All owners',f.owner)+owners.map(id=>option(id,person(id),f.owner)).join(''))}
   ${select('status','Status',option('','All statuses',f.status)+options(tasks?taskStates:['Active',...states],f.status))}
   ${tasks?select('costCenterId','Cost centre',option('','Any cost centre',f.costCenterId)+centres.map(c=>option(c.id,c.name,f.costCenterId)).join('')):''}
   ${tasks?select('source','Task source',option('','All tasks',f.source)+option('project','NPD task',f.source)+option('model','SKU improvement task',f.source)):''}
   ${tasks&&f.source==='project'?select('type','Task type',option('','All types',f.type)+taskTypes.map(([id,label])=>option(id,label,f.type)).join('')+option('unclassified','Unclassified',f.type)):''}
   ${tasks?`<label class="plm-demo-check"><input type="checkbox" id="plm-filter-overdue" data-plm-filter="overdue"${f.overdue?' checked':''}> Overdue only</label>`:''}
   ${makeButton('Clear filters','clear',{},'small ghost')}<span class="plm-demo-count" role="status">${count} ${tasks?'tasks':'improvements'}</span>
  </form>`;
 }

 function backlog(records,products) {
  const groups=new Map();
  for(const record of records){
   if(!groups.has(record.code))groups.set(record.code,[]);
   groups.get(record.code).push(record);
  }
  return `<section class="panel plm-demo-list" aria-label="Improvements by SKU">${records.length?[...groups].sort(([a],[b])=>a.localeCompare(b,undefined,{numeric:true})).map(([code,items])=>`<section class="plm-demo-model-group"><h3><span class="plm-demo-code">${esc(code)}</span> ${esc(productLabel(products,code))}</h3>${items.map(record=>{
   const current=record.id===selected;
   return `<button type="button" id="plm-record-${esc(record.id)}" class="plm-demo-list-row${current?' selected':''}" data-action="plm-demo-select" data-id="${esc(record.id)}" aria-pressed="${current}">
    <span class="plm-demo-list-top"><strong>${esc(record.title)}</strong>${pill(record.status)}</span>
    <span class="plm-demo-list-meta">${esc(person(record.owner))} <span aria-hidden="true">·</span> ${taskCount(record)}/${record.tasks.length} tasks done</span>
   </button>`;
  }).join('')}</section>`).join(''):'<p class="plm-demo-empty">No improvements match these filters.</p>'}</section>`;
 }

 function taskStatusControl(record,task) {
  return !canWrite()||record?.status==='Closed'||record?.status==='In review'?pill(task.status):
   `<select class="plm-demo-task-status" id="plm-task-${esc(task.id)}" aria-label="Status for ${esc(task.title)}" data-plm-task="${esc(task.id)}" data-record="${esc(record?.id||'')}">${options(taskStates,task.status)}</select>`;
 }

 function taskActions(row,forProject) {
  const {category:project,record,task}=row;
  const follow=forProject?(record?makeButton('Open SKU improvement','select',{id:record.id},'small ghost')+(['Open','In progress'].includes(record.status)?makeButton('Edit','edit-sku-task',{id:task.id},'small ghost'):''):makeButton('Edit','edit-product-task',{id:task.id},'small ghost')):'';
  return follow+(project?makeButton('Files','task-files',{id:task.id,category:project},'small ghost','file'):'');
 }

 function taskTable(rows,forProject,centres) {
  if(!rows.length)return '<p class="plm-demo-empty">'+(forProject?'No tasks match these filters.':'No tasks assigned yet.')+'</p>';
  return `<div class="table-wrap plm-demo-table" role="region" aria-label="${forProject?'Project tasks':'Improvement tasks'}" tabindex="0"><table><thead><tr>
   <th scope="col">Task</th>${forProject?'<th scope="col">Item code</th>':''}<th scope="col">Owner</th><th scope="col">Cost centre</th><th scope="col">Due date</th><th scope="col">Status</th><th scope="col">Actions</th>
   </tr></thead><tbody>${rows.map(row=>{const {code,record,task}=row;return `<tr><td><button type="button" class="plm-demo-task-link" data-action="plm-demo-sku-task-detail" data-category="${esc(row.category)}" data-id="${esc(task.id)}">${esc(task.title)}</button>${forProject?`<small>${esc(record?'SKU improvement · '+record.title:typeLabel(task.type))}</small>`:''}${task.details?`<details class="plm-demo-task-details"><summary>Details</summary><p>${esc(task.details)}</p></details>`:''}</td>
   ${forProject?`<td>${code?`<span class="plm-demo-code">${esc(code)}</span>`:'Project level'}</td>`:''}
   <td>${esc(person(task.owner))}</td><td>${esc(centreLabel(centres,task.costCenterId))}</td><td>${esc(dt(task.due))}${overdue(task)?`<small class="plm-demo-overdue">Overdue</small>`:''}</td><td>${taskStatusControl(record,task)}</td>
   <td><div class="plm-demo-row-actions">${taskActions(row,forProject)}</div></td></tr>`;}).join('')}</tbody></table></div>`;
 }

 function projectTaskLink(row) {
  return `<button type="button" class="plm-demo-task-link" data-action="plm-demo-select-task" data-id="${esc(row.task.id)}">${esc(row.task.title)}</button>`;
 }

 function taskBoard(rows) {
  const stages=rows.some(({task})=>task.status==='Deferred')?['Open','In progress','Deferred','Done']:['Open','In progress','Done'];
  return `<div class="plm-demo-board" aria-label="Project task board">${stages.map(stage=>{
   const items=rows.filter(({task})=>task.status===stage);
   return `<section class="plm-demo-board-column" data-stage="${stage}" aria-label="${stage} tasks"><h3>${stage}<span>${items.length}</span></h3>
    ${items.map(row=>`<article class="plm-demo-board-card">${projectTaskLink(row)}
     <p>${esc(row.category)}${row.code?' · '+esc(row.code):''}</p>
     <p class="plm-demo-board-meta"><span>${esc(person(row.task.owner))}</span><span class="${overdue(row.task)?'plm-demo-overdue':''}">${esc(dt(row.task.due))}${overdue(row.task)?' · overdue':''}</span></p>
     </article>`).join('')||'<p class="plm-demo-empty">No tasks</p>'}</section>`;
  }).join('')}</div>`;
 }

 function projectTaskDetail(row,data) {
  const {record,task,code}=row;
  const all=projectTasks(data),parent=task.parentId&&all.find(r=>r.task.id===task.parentId);
  const children=all.filter(r=>r.task.parentId===task.id);
  return `<section class="panel plm-demo-detail"><header class="plm-demo-detail-header"><div><p class="plm-demo-product-line">${esc(row.category)}${code?' · '+esc(code):''}</p>
   <h2 id="plm-task-title" tabindex="-1">${esc(task.title)}</h2></div>${taskStatusControl(record,task)}</header>
   <div class="plm-demo-detail-body"><dl class="plm-demo-facts"><div><dt>Assigned to</dt><dd>${esc(person(task.owner))}</dd></div><div><dt>Due date</dt><dd>${esc(dt(task.due))}</dd></div>
    <div><dt>Cost centre</dt><dd>${esc(centreLabel(data.costCentres,task.costCenterId))}</dd></div></dl>
   <p>${esc(record?record.title:typeLabel(task.type))}</p>${task.details?`<p class="plm-demo-task-notes">${esc(task.details)}</p>`:''}
   <div class="plm-demo-detail-links">${taskActions(row,true)}${!record||['Open','In progress'].includes(record.status)?makeButton('Add subtask','add-subtask',{id:task.id},'small ghost','plus'):''}</div>
   ${task.reviewState==='Pending'?`<div class="plm-demo-review"><span>Completion review requested by ${esc(person(task.reviewRequestedBy))}.</span>${task.reviewRequestedBy!==list.actor()?`<div>${makeButton('Approve completion','approve-task',{id:task.id},'small')}${makeButton('Return for work','reject-task',{id:task.id},'small ghost')}</div>`:''}</div>`:''}
   ${parent?`<p class="plm-task-family">Parent task · ${projectTaskLink(parent)}</p>`:''}
   ${children.length?`<section class="plm-task-family"><h3>Subtasks</h3><ul>${children.map(child=>`<li>${projectTaskLink(child)} · ${esc(child.task.status)}</li>`).join('')}</ul></section>`:''}
   <details class="plm-demo-history"><summary>People and tags</summary><dl class="plm-demo-facts"><div><dt>Created by</dt><dd>${esc(person(task.creator)||'Unrecorded')}</dd></div><div><dt>Participants</dt><dd>${esc(task.participants?.map(person).join(', ')||'—')}</dd></div><div><dt>Observers</dt><dd>${esc(task.observers?.map(person).join(', ')||'—')}</dd></div><div><dt>Tags</dt><dd>${esc(task.tags?.join(', ')||'—')}</dd></div></dl></details>
   <details class="plm-demo-history"><summary>Activity and comments <span>${task.activity?.length||0}</span></summary>
    <ul>${(task.activity||[]).slice().reverse().map(entry=>`<li><time datetime="${esc(entry.at)}">${esc(dt(entry.at))}</time><span>${esc(person(entry.actor))} · ${esc(entry.text)}</span></li>`).join('')}</ul>
    ${!record||['Open','In progress'].includes(record.status)?makeButton('Add comment','comment',{id:task.id},'small'):''}</details>
   </div></section>`;
 }

 function filesVisible(project) {
  return location.hash.startsWith(route)&&(taskFiles?.category===project||view==='tasks'&&projectSection==='files'&&category===project);
 }

 function loadFiles(project,force=false) {
  const scope=projectTasks(model.read()).filter(row=>row.category===project).map(row=>row.task.id).sort().join(',');
  if(force||fileCache.get(project)?.scope!==scope){
   const request={status:'loading',entries:[],scope};
   fileCache.set(project,request);
   fileStore.list(project).then(entries=>{
    if(fileCache.get(project)!==request)return;
    request.status='ready';request.entries=entries;
   }).catch(e=>{
    if(fileCache.get(project)!==request)return;
    request.status='error';request.message=e.message;
   }).finally(()=>{
    if(fileCache.get(project)===request&&filesVisible(project))rerender();
   });
  }
  return fileCache.get(project);
 }

 const fileSize=bytes=>bytes>=1048576?`${(bytes/1048576).toFixed(1)} MB`:bytes>=1024?`${(bytes/1024).toFixed(1)} KB`:`${bytes} B`;

 function filePanel(data,project,target=null) {
  const files=loadFiles(project);
  const inProject=projectTasks(data).filter(row=>row.category===project);
  const title=target?'Task files':'Project files';
  const rows=target?files.entries.filter(file=>file.taskId===target.id):files.entries;
  const taskOptions=option('','Project file','')+inProject.map(({task})=>option(task.id,task.title,'')).join('');
  const body=files.status==='loading'?'<p role="status">Loading files…</p>':files.status==='error'?`<p role="alert">${esc(files.message)}</p>${makeButton('Retry','retry-files',{category:project},'small')}`:`
   ${canWrite()&&data.products.some(p=>p.category===project)?`<form id="plm-demo-file-form" class="plm-demo-file-form"><input type="hidden" name="category" value="${esc(project)}">
    ${target?`<input type="hidden" name="taskId" value="${esc(target.id)}">`:`<label for="plm-file-link">Attach to<select id="plm-file-link" name="taskId">${taskOptions}</select></label>`}
    <label for="plm-file-pick">Choose files<input id="plm-file-pick" type="file" name="files" multiple required aria-describedby="plm-file-limit"></label>
    <button type="submit" class="button primary"${fileBusy?' disabled':''}>${fileBusy?'Adding files…':'Upload files'}</button>
    <span id="plm-file-limit" class="plm-demo-file-help">Up to 8 files, 10 MB each.${live?' PDF, PNG, JPG, WEBP, TXT, DOCX, XLSX, CSV or EML.':''}</span>
   </form>`:''}
   ${rows.length?`<div class="table-wrap plm-demo-table" role="region" aria-label="${title} list" tabindex="0"><table><thead><tr><th scope="col">File</th>${target?'':'<th scope="col">Linked to</th>'}<th scope="col">Size</th><th scope="col">Added</th><th scope="col">Actions</th></tr></thead><tbody>
    ${rows.map(file=>`<tr><td><strong>${esc(file.name)}</strong>${file.sample?'<small>Sample file</small>':''}</td>${target?'':`<td>${esc(file.taskId?inProject.find(row=>row.task.id===file.taskId)?.task.title||file.taskId:'Project')}</td>`}<td>${esc(fileSize(file.size))}</td><td>${esc(dt(file.addedAt))}</td>
     <td><div class="plm-demo-row-actions">${makeButton('Download','download-file',{id:file.id,category:project},'small','download')}${file.sample?'':confirmFile===file.id?makeButton('Keep file','keep-file',{},'small ghost')+makeButton('Confirm remove','delete-file',{id:file.id,category:project},'small danger'):makeButton('Remove','confirm-file',{id:file.id},'small ghost')}</div></td></tr>`).join('')}
   </tbody></table></div>`:'<p class="plm-demo-empty">No files attached yet.</p>'}`;
  return `<section class="panel plm-demo-file-panel" aria-labelledby="plm-files-heading"><div class="plm-demo-section-head"><div><h2 id="plm-files-heading" tabindex="-1">${title}</h2>${target?`<p>${esc(target.title)}</p>`:''}</div>${target?makeButton('Close files','close-files',{},'small ghost'):''}</div>${body}</section>`;
 }

 function productTaskPage(data) {
  const rows=projectTasks(data);
  const categories=projectCategories(data);
  const item=data.products.find(p=>p.code===product);
  category=item?.category||category;
  if(category&&!categories.includes(category))return '<p class="plm-demo-empty">This category is unavailable.</p>'+makeButton('All projects','open-project',{category:''},'small ghost');
  const available=data.products.filter(p=>!category||p.category===category);
  if(product&&product!==projectOnly&&!item&&!rows.some(r=>r.code===product))
   return '<p class="plm-demo-empty">No matching product or tasks in the current PLM workspace.</p>'+makeButton('Clear item filter','clear-scope',{},'small ghost');
  const inProject=rows.filter(row=>!category||row.category===category);
  const current=inProject.find(row=>row.task.id===activeTask);
  const back=makeButton('Back to tasks','back-tasks',{},'small ghost');
  if(current)return `<div class="plm-demo-context">${back}</div>${projectTaskDetail(current,data)}`;
  if(projectSection==='files'&&category)return `<div class="plm-demo-context">${back}<span>${esc(category)}</span></div>${filePanel(data,category)}`;
  const scoped=inProject.filter(row=>!product||(product===projectOnly?!row.code:row.code===product));
  const visible=taskLayout==='board'?visibleTasks(scoped,filters.tasks):scoped;
  const layout=`<div class="plm-demo-layout" role="group" aria-label="Task layout">${[['list','List'],['board','Board'],['category','Category']].map(([id,label])=>`<button type="button" id="plm-layout-${id}" data-action="plm-demo-layout" data-layout="${id}" aria-pressed="${taskLayout===id}">${label}</button>`).join('')}</div>`;
  if(taskLayout==='category'){
   const counts=new Map();
   for(const {category:project} of rows)counts.set(project,(counts.get(project)||0)+1);
   const bubbles=categories.map(project=>{
    const count=counts.get(project)||0;
    return `<button type="button" class="plm-category-bubble" data-action="plm-demo-category-list" data-category="${esc(project)}"><strong>${esc(project)}</strong><span>${count} ${count===1?'task':'tasks'}</span></button>`;
   }).join('');
   return `<div class="plm-demo-project-head plm-npd-project-head">${layout}${makeButton('New task','add-product-task',{},'primary','plus')}</div><section class="panel plm-category-panel" aria-labelledby="plm-category-heading"><h2 id="plm-category-heading">Product categories</h2><div class="plm-category-bubbles">${bubbles||'<p>No product categories available.</p>'}</div></section>`;
  }
  return `<div class="plm-demo-project-head plm-npd-project-head"><div class="plm-npd-project-tools"><div class="plm-demo-scope"><label for="plm-project-title">Project</label><select id="plm-project-title" data-plm-category>${option('','All category projects',category)}${options(categories,category)}</select></div>${layout}</div>
    <div class="plm-demo-row-actions">${taskLayout==='board'?filterButton():''}${category?makeButton('Project files','project-files',{},'small','file'):''}${(!category||available.length?makeButton('New task','add-product-task',{id:category},'primary','plus'):'')}</div></div>
    ${product&&taskLayout==='list'?`<div class="plm-demo-context">${esc(product===projectOnly?'Project-level tasks':product)} ${makeButton('Clear item filter','clear-scope',{},'small ghost')}</div>`:''}
    ${taskLayout==='board'&&showFilters?`<section class="plm-demo-toolbar" aria-label="Task filters">${filtersMarkup(available,data.owners,visible.length,data.costCentres)}</section>`:''}
    ${taskLayout==='board'?taskBoard(visible):list.page(scoped,data,category,product)}
    ${category?`<div class="plm-demo-detail-links">${makeButton('View SKU improvements for this category','category-improvements',{},'small ghost')}</div>`:''}`;
 }

 function detail(record,products,centres) {
  if(!record)return '<section class="panel plm-demo-detail"><p class="plm-demo-empty">Select an improvement to see its tasks and review history.</p></section>';
  const done=taskCount(record),all=record.tasks.length,canReview=all>0&&done===all;
  const editable=record.status==='Open'||record.status==='In progress';
  const project=productCategory(products,record.code)||record.category||'';
  return `<section class="panel plm-demo-detail" aria-labelledby="plm-detail-title">
   <header class="plm-demo-detail-header"><div><p class="plm-demo-product-line"><span class="plm-demo-code">${esc(record.code)}</span> ${esc(productLabel(products,record.code))}</p>
   <h2 id="plm-detail-title" tabindex="-1">${esc(record.title)}</h2></div><div class="plm-demo-row-actions">${pill(record.status)}<a href="#/plm-complaints?code=${esc(encodeURIComponent(record.code))}">Product complaints</a>${project?makeButton('Open category project','open-project',{category:project},'small ghost'):''}</div></header>
   <div class="plm-demo-detail-body">
    <dl class="plm-demo-facts"><div><dt>Owner</dt><dd>${esc(person(record.owner))}</dd></div><div><dt>Target date</dt><dd>${esc(dt(record.due))}</dd></div><div><dt>Priority</dt><dd>${pill(record.priority)}</dd></div></dl>
    <div class="plm-demo-brief"><div><h3>Current issue</h3><p>${esc(record.description)}</p></div><div><h3>Proposed change</h3><p>${esc(record.proposedChange)}</p></div></div>
    ${record.status==='Closed'&&record.outcome?`<div class="plm-demo-outcome"><h3>Review outcome</h3><p>${esc(record.outcome)}</p></div>`:''}
    <section class="plm-demo-detail-tasks" aria-label="Tasks"><div class="plm-demo-section-head"><h3>Tasks <small>${done} of ${all} done</small></h3>${editable?makeButton('Add task','open-task',{id:record.id},'small','plus'):''}</div>
    ${taskTable(record.tasks.map(task=>({category:project,record,task})),false,centres)}</section>
    <div class="plm-demo-review"><div>${editable?(canReview?'All tasks are complete.':'Complete the tasks to send this improvement for review.'):record.status==='In review'?'Record the review outcome to close the improvement.':'This improvement is closed.'}</div><div class="plm-demo-actions">
    ${editable&&canWrite()?`<button type="button" class="button primary" data-action="plm-demo-review" data-id="${esc(record.id)}"${canReview?'':' disabled'}>Send for review</button>`:record.status==='In review'?makeButton('Request changes','reopen',{id:record.id},'small')+(live&&list.actor()===record.reviewRequestedBy?'':makeButton('Close improvement','open-outcome',{id:record.id},'primary')):makeButton('Reopen improvement','reopen',{id:record.id},'small')}</div></div>
    <details class="plm-demo-history"><summary>Activity history <span>${record.history.length}</span></summary><ul>${[...record.history].reverse().map(item=>`<li><time datetime="${esc(item.date)}">${esc(dt(item.date))}</time> <span>${esc(item.text)}</span></li>`).join('')}</ul></details>
   </div></section>`;
 }

 function input(label,key,{type='text',max=100,required=true}={}) {
  const value=draft.values[key]||'';
  const mandatory=required?' required':'';
  return `<label for="plm-field-${key}">${label}${type==='textarea'?`<textarea id="plm-field-${key}" name="${key}" rows="3" maxlength="${max}"${mandatory}>${esc(value)}</textarea>`:`<input id="plm-field-${key}" name="${key}" type="${type}" value="${esc(value)}"${type==='text'?` maxlength="${max}"`:''}${mandatory}>`}</label>`;
 }

 function selectField(label,key,items,required=true,disabled=false) {
  return `<label for="plm-field-${key}">${label}<select id="plm-field-${key}" name="${key}"${required?' required':''}${disabled?' disabled':''}>${items}</select></label>`;
 }

 function draftActions(saveLabel) {
  if(draft.confirmDiscard)return `<p class="plm-demo-alert" role="alert">Discard your unsaved changes?</p><div class="plm-demo-actions">${makeButton('Keep editing','keep')}${makeButton('Discard draft','discard',{},'danger')}</div>`;
  return `<div class="plm-demo-actions">${makeButton('Cancel','cancel')}<button class="button primary" type="submit">${saveLabel}</button></div>`;
 }

 function draftMarkup(data) {
  if(!draft)return '';
  const {kind,values,id}=draft;
  const record=data.improvements.find(r=>r.id===id);
  const parent=['subtask','sku-edit','product-edit','comment'].includes(kind)?projectTasks(data).find(row=>row.task.id===id):null;
  if(kind==='comment'||kind==='outcome'){
   const comment=kind==='comment',context=parent?.task.title||record?.title;
   return `<section class="panel plm-demo-draft" aria-labelledby="plm-draft-heading"><div class="plm-demo-section-head"><div><h2 id="plm-draft-heading" tabindex="-1">${comment?'Add task comment':'Close improvement'}</h2>${context?`<p>${esc(context)}</p>`:''}</div></div><form id="plm-demo-draft-form">${comment?input('Comment','comment',{type:'textarea',max:1000}):input('Review outcome and evidence reference','outcome',{type:'textarea',max:1200})}${draftActions(comment?'Save comment':'Save and close')}</form></section>`;
  }
  const isImprovement=kind==='new';
  const isProjectTask=kind==='product-edit'||kind==='product-new';
  const projectCategory=kind==='product-new'?id||values.category:parent?.category;
  const owner=selectField('Owner','owner',option('','Select owner',values.owner)+data.owners.map(id=>option(id,person(id),values.owner)).join(''));
  const titles={'product-new':'New NPD task','product-edit':'Edit NPD task','sku-edit':'Edit SKU task',subtask:'New subtask',task:'New SKU task',new:'New SKU improvement'};
  const saveLabel=kind.endsWith('-edit')?'Save changes':isImprovement?'Create improvement':kind==='subtask'?'Create subtask':'Create task';
  const context=kind==='subtask'?parent?.task.title:parent?.record?.title||record?.title;
  const skuOptions=items=>items.map(p=>option(p.code,p.code+' · '+p.name,values.code)).join('');
  const categories=[...new Set(data.products.map(p=>p.category))].sort();
  let scope='',extra='',centre='';
  if(isProjectTask){
   scope=kind==='product-new'&&!id?selectField('Category project','category',option('','Select a category',values.category)+options(categories,values.category)):
    `<div class="plm-compose-fixed"><span>Category project</span><strong>${esc(projectCategory)}</strong></div>`;
   scope+=selectField('Task type','type',option('','Select task type',values.type)+taskTypes.map(([key,label])=>option(key,label,values.type)).join(''));
  }else if(isImprovement){
   scope=selectField('Product','code',option('','Select product',values.code)+skuOptions(data.products));
  }
  if(!isImprovement){
   const editing=kind.endsWith('-edit');
   const wasUnassigned=editing&&!parent?.task.costCenterId;
   const choices=data.costCentres.filter(c=>!c.historical||(editing&&c.id===parent?.task.costCenterId));
   const centreOptions=option('',wasUnassigned?'Unassigned':'Select a cost centre',values.costCenterId)+
    choices.map(c=>option(c.id,c.historical?c.name+' (previous)':c.name,values.costCenterId)).join('');
   centre=selectField('Cost centre','costCenterId',centreOptions,!wasUnassigned);
  }
  if(isProjectTask){
   const itemField=selectField('Item code','code',option('',projectCategory?'All items in this category':'Select a category first',values.code)+skuOptions(data.products.filter(p=>p.category===projectCategory)),false,!projectCategory);
   extra=`<details id="plm-task-extra" class="plm-compose-extra"${draft.extraOpen?' open':''}><summary>Item code <small>Optional</small></summary><div>${itemField}</div></details>`;
  }
  const notes=isImprovement?input('Current issue','description',{type:'textarea',max:1200})+input('Proposed change','proposedChange',{type:'textarea',max:1200}):
   input('Details (optional)','details',{type:'textarea',max:1200,required:false});
  return `<section class="plm-compose" aria-labelledby="plm-draft-heading">
   <header class="plm-compose-head"><h1 id="plm-draft-heading" tabindex="-1">${titles[kind]}</h1>${context?`<p>${esc(context)}</p>`:''}</header>
   <form id="plm-demo-draft-form" class="plm-compose-form">
    <div class="plm-compose-grid"><div class="plm-compose-brief">${input(isImprovement?'Improvement title':'Task title','title')}${centre}${scope}${notes}</div>
     <section class="plm-compose-assignment" aria-labelledby="plm-compose-assigned"><h2 id="plm-compose-assigned">Assignment</h2>${owner}${input(isImprovement?'Target date':'Due date','due',{type:'date'})}${isImprovement?selectField('Priority','priority',options(['High','Normal','Low'],values.priority)):''}</section>
     ${extra}</div>
    <footer class="plm-compose-foot">${draftActions(saveLabel)}</footer>
   </form></section>`;
 }

 function page() {
  syncRoute();
  const data=model.read();
  const tabs=`<nav class="plm-demo-tabs" aria-label="PLM work views">${[['tasks','NPD tasks'],['improvements','SKU improvements']].map(([id,label])=>`<button type="button" id="plm-tab-${id}" data-action="plm-demo-tab" data-view="${id}" aria-pressed="${view===id}">${label}</button>`).join('')}</nav>`;
  const feedback=error?`<p class="plm-demo-alert" id="plm-demo-error" role="alert" tabindex="-1">${esc(error)}</p>`:message?`<p class="plm-demo-notice" role="status">${esc(message)}</p>`:'';
  let content;
  if(draft)content=draftMarkup(data);
  else if(taskFiles)content=filePanel(data,taskFiles.category,taskFiles);
  else if(view==='tasks')content=productTaskPage(data);
  else{
   const record=data.improvements.find(item=>item.id===selected);
   if(record)content=`<div class="plm-demo-context">${makeButton('Back to SKU improvements','all-improvements',{},'small ghost')}</div>${detail(record,data.products,data.costCentres)}`;
   else{
    const products=data.products.filter(p=>!improvementCategory||p.category===improvementCategory);
    const records=visibleRecords(data.improvements.filter(item=>!improvementCategory||(productCategory(data.products,item.code)||item.category)===improvementCategory),filters.improvements,products);
    content=`<div class="plm-demo-project-head"><div class="plm-demo-scope"><label for="plm-model-category">Category</label><select id="plm-model-category" data-plm-model-category>${option('','All categories',improvementCategory)}${options(projectCategories(data),improvementCategory)}</select></div>
     <div class="plm-demo-row-actions">${filterButton()}${makeButton('New SKU improvement','new',{},'primary','plus')}</div></div>
     ${showFilters?`<section class="plm-demo-toolbar" aria-label="Improvement filters">${filtersMarkup(products,data.owners,records.length)}</section>`:''}${backlog(records,products)}`;
   }
  }
  if(draft&&!['outcome','comment'].includes(draft.kind)){
   const backLabel=view==='tasks'?(activeTask?'Back to task':'Back to NPD tasks'):(selected?'Back to improvement':'Back to SKU improvements');
   return `<div class="plm-demo plm-demo-simple plm-compose-page"><div class="plm-compose-back">${makeButton(backLabel,'cancel',{},'small ghost','arrow')}</div>${stale()?'<p role="alert">Refresh Task Manager to load the latest saved records.</p>':''}${feedback}${content}</div>`;
  }
  return `<div class="plm-demo plm-demo-simple">
   <header class="plm-demo-top"><h1>Task Manager</h1><div class="plm-demo-header-actions"><a class="button small" href="#/plm-complaints">Complaints</a>${live?makeButton('Refresh','refresh',{},'small ghost'):''}</div>${tabs}</header>
   ${live&&!canWrite()?'<p role="status">Read-only access</p>':''}${stale()?'<p role="alert">The shared workspace has changed or could not be reloaded. Refresh to see the latest saved records.</p>':''}${feedback}${content}</div>`;
 }

 function resetView(nextView) {
  view=nextView;
  filters[view]=defaults();
 }

 function showForm(kind,id) {
  if(draft?.dirty){error='Save or discard the current draft first.';rerender('plm-demo-error');return;}
  const taskData=['product-edit','sku-edit','subtask'].includes(kind)?model.read():null;
  const target=taskData?projectTasks(taskData).find(row=>row.task.id===id):null;
  const task=target?.task;
  const values=kind==='new'?{code:filters[view].product||contextProduct,priority:'Normal'}:
   kind==='product-new'?{code:product===projectOnly?'':product,type:'general',owner:list.actor()}:
   kind==='subtask'&&task?{owner:task.owner,due:task.due,costCenterId:taskData.costCentres.find(c=>c.id===task.costCenterId&&!c.historical)?.id||''}:
   task?{title:task.title,owner:task.owner,due:task.due,type:task.type==='unclassified'?'':task.type,code:task.code,details:task.details,costCenterId:task.costCenterId}:{};
  taskFiles=null;
  const opener=document.activeElement?.closest('[data-action]');
  const returnAction=opener?{...opener.dataset}:null;
  draft={kind,id,dirty:false,values,returnAction,extraOpen:Boolean(values.code)};
  rerender(['comment','outcome'].includes(kind)?'plm-draft-heading':'plm-field-title');
  document.getElementById('plm-draft-heading')?.scrollIntoView({block:'nearest'});
 }

 async function runUpdate(fn,success,focus) {
  if(saving)return;
  saving=true;
  const controls=[...document.querySelectorAll('.plm-demo input:not(:disabled),.plm-demo button:not(:disabled),.plm-demo select:not(:disabled),.plm-demo textarea:not(:disabled)')];
  controls.forEach(el=>{el.disabled=true;});
  message='';error='';
  try {await fn();if(disposed)return;message=success;rerender(focus);}
  catch(e){error=e.message;rerender('plm-demo-error');}
  finally{saving=false;controls.forEach(el=>{el.disabled=false;});}
 }

 function action(dataset) {
  if(saving||fileBusy||list.busy())return;
  if(dataset.action?.startsWith('plm-demo-list-')){message='';error='';list.action(dataset);return;}
  const action=dataset.action.slice('plm-demo-'.length),id=dataset.id;
  message='';error='';
  if(!allowed(action))return;
  if(action==='refresh'&&refreshSource){
   if(draft?.dirty&&!window.confirm('Discard this draft and reload the shared workspace?'))return;
   void runUpdate(async()=>{await refreshSource();draft=null;fileCache.clear();},'Workspace refreshed.');return;
  }
  if(['tab','select','select-task','category','category-list','layout','all-improvements','category-improvements','project-files','back-tasks','open-project'].includes(action)){
   if(draft?.dirty){error='Save or discard the current draft first.';rerender('plm-demo-error');return;}
   draft=null;taskFiles=null;confirmFile='';
  }
  if(action==='tab'){
   view=dataset.view;selected='';activeTask='';taskFiles=null;projectSection='tasks';improvementCategory='';showFilters=false;
   writeRoute(true);rerender('plm-tab-'+view);return;
  }
  if(action==='filters'){showFilters=!showFilters;rerender('plm-filter-toggle');return;}
  if(action==='approve-task'||action==='reject-task'){
   runUpdate(()=>model.applyListAction([id],action==='approve-task'?'approve':'reject',null,list.actor()),'Completion review saved.','plm-task-title');return;
  }
  if(action==='sku-task-detail'){view='tasks';category=dataset.category;product='';activeTask=id;projectSection='tasks';writeRoute(true);rerender('plm-task-title');return;}
  if(action==='clear-scope'){product='';writeRoute();rerender('plm-project-title');return;}
  if(action==='category'||action==='open-project'||action==='category-list'){
   if(action==='category-list'){taskLayout='list';list.startCategory();}
   if(action==='open-project'&&taskLayout==='category')taskLayout='list';
   view='tasks';category=dataset.category||'';product='';activeTask='';projectSection='tasks';showFilters=false;filters.tasks=defaults();
   writeRoute(true);rerender('plm-project-title');return;
  }
  if(action==='project-files'||action==='back-tasks'||action==='select-task'){
   activeTask=action==='select-task'?id:'';projectSection=action==='project-files'?'files':'tasks';
   writeRoute(true);rerender(activeTask?'plm-task-title':projectSection==='files'?'plm-files-heading':'plm-project-title');return;
  }
  if(action==='category-improvements'||action==='all-improvements'){
   if(action==='category-improvements'){resetView('improvements');improvementCategory=category;showFilters=false;}
   selected='';writeRoute(true);rerender('plm-model-category');return;
  }
  if(action==='layout'){
   taskLayout=['board','category'].includes(dataset.layout)?dataset.layout:'list';
   if(taskLayout==='category'){category='';product='';activeTask='';projectSection='tasks';showFilters=false;}
   writeRoute(true);rerender('plm-layout-'+taskLayout);return;
  }
  if(action==='clear'){filters[view]=defaults();if(view==='tasks')product='';writeRoute();rerender('plm-filter-query');return;}
  if(action==='select'){
   if(view==='tasks'){resetView('improvements');improvementCategory=category;}
   selected=id;writeRoute(true);rerender('plm-detail-title');
   if(window.matchMedia('(max-width: 820px)').matches)document.getElementById('plm-detail-title')?.scrollIntoView({block:'nearest'});
   return;
  }
  if(action==='new'){showForm('new');return;}
  if(action==='comment'){showForm('comment',id);return;}
  if(action==='add-subtask'||action==='edit-sku-task'){showForm(action==='add-subtask'?'subtask':'sku-edit',id);return;}
  if(action==='add-product-task'||action==='edit-product-task'){showForm(action==='add-product-task'?'product-new':'product-edit',id);return;}
  if(action==='open-task'||action==='open-outcome'){showForm(action==='open-task'?'task':'outcome',id);return;}
  if(action==='task-files'){
   const row=projectTasks(model.read()).find(item=>item.category===dataset.category&&item.task.id===id);
   if(row){taskFiles={id,category:row.category,title:row.task.title};confirmFile='';rerender('plm-files-heading');document.getElementById('plm-files-heading')?.scrollIntoView({block:'nearest'});}
   return;
  }
  if(action==='close-files'){taskFiles=null;confirmFile='';rerender(view==='tasks'&&activeTask?'plm-task-title':view==='tasks'?'plm-project-title':'plm-detail-title');return;}
  if(action==='retry-files'){loadFiles(dataset.category,true);rerender('plm-files-heading');return;}
  if(action==='confirm-file'||action==='keep-file'){confirmFile=action==='confirm-file'?id:'';rerender('plm-files-heading');return;}
  if(action==='download-file'||action==='delete-file'){void actOnFile(action,id,dataset.category);return;}
  if(action==='cancel'||action==='keep'||action==='discard'){
   if(!draft)return;
   if(action==='keep'){
    draft.confirmDiscard=false;rerender('plm-draft-heading');return;
   }
   if(action==='cancel'&&draft.dirty){
    draft.confirmDiscard=true;rerender();
    document.querySelector('[data-action="plm-demo-keep"]')?.focus();return;
   }
   const {returnAction}=draft;
   draft=null;
   rerender(view==='tasks'?(activeTask?'plm-task-title':taskLayout==='category'?'plm-layout-category':'plm-project-title'):(selected?'plm-detail-title':'plm-model-category'));
   if(returnAction){
    const opener=[...document.querySelectorAll('.plm-demo [data-action]')].find(el=>Object.entries(returnAction).every(([key,value])=>el.dataset[key]===value));
    opener?.focus();
   }
   return;
  }
  if(action==='review')runUpdate(()=>model.sendForReview(id),'Improvement sent for review.','plm-detail-title');
  if(action==='reopen')runUpdate(()=>model.reopenImprovement(id),'Improvement reopened.','plm-detail-title');
 }

 function inputEvent(element) {
  if(list.input(element))return true;
  if(element.id==='plm-filter-query'){
   filters[view].query=element.value;
   return true;
  }
  if(!draft||element.form?.id!=='plm-demo-draft-form')return false;
  draft.values[element.name]=element.value;
  draft.dirty=true;
  return true;
 }

 function change(element) {
  if(list.change(element))return true;
  if(draft?.kind==='product-new'&&element.form?.id==='plm-demo-draft-form'&&element.name==='category'){
   draft.values.category=element.value;draft.values.code='';draft.dirty=true;rerender(element.id);return true;
  }
  if(inputEvent(element))return true;
  if(element.hasAttribute('data-plm-category')){action({action:'plm-demo-category',category:element.value});return true;}
  if(element.hasAttribute('data-plm-model-category')){
   improvementCategory=element.value;filters.improvements.product='';writeRoute();rerender(element.id);return true;
  }
  const filter=element.dataset.plmFilter;
  if(filter){
   if(filter==='task-product'){product=element.value;writeRoute();}
   else {
    filters[view][filter]=element.type==='checkbox'?element.checked:element.value;
    if(filter==='source'&&element.value!=='project')filters.tasks.type='';
   }
   message='';error='';rerender(element.id);return true;
  }
  if(element.dataset.plmTask){
   const record=element.dataset.record,id=element.dataset.plmTask;
   runUpdate(()=>record?model.setTaskStatus(record,id,element.value,list.actor()):model.setProductTaskStatus(id,element.value,list.actor()),'Task status updated.',element.id);
   return true;
  }
  return false;
 }

 async function actOnFile(action,id,project) {
  try{
   if(action==='download-file'){
    const {name,blob}=await fileStore.getFile(id,project);
    const url=URL.createObjectURL(blob);
    const link=document.createElement('a');
    link.href=url;link.download=name;
    document.body.append(link);link.click();link.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
   }else if(confirmFile===id){
    const removed=await fileStore.removeFile(id,project);
    confirmFile='';message='File removed.';
    logFileActivity(removed.taskId,'Removed file: '+removed.name,list.actor(),'File removed.');
    loadFiles(project,true);rerender('plm-files-heading');
   }
  }catch(e){error=e.message;rerender('plm-demo-error');}
 }

 function logFileActivity(id,summary,actor,result) {
  if(live||!id)return;
  try{model.recordTaskFileActivity(id,summary,actor);}
  catch(e){error=result+' Could not save its activity entry. '+e.message;}
 }

 async function uploadFiles(form) {
  if(fileBusy)return;
  const values=new FormData(form),project=String(values.get('category')||''),id=String(values.get('taskId')||'');
  const files=form.elements.namedItem('files').files;
  const actor=list.actor();
  if(!filesVisible(project)||id&&!projectTasks(model.read()).some(row=>row.category===project&&row.task.id===id))return;
  fileBusy=true;
  const saveButton=form.querySelector('[type="submit"]');
  saveButton.disabled=true;saveButton.textContent='Adding files…';
  try{
   const added=await fileStore.addFiles(project,id,files);
   message=added.length===1?'File added.':`${added.length} files added.`;error='';
   logFileActivity(id,'Attached '+(added.length===1?added[0].name:added.length+' files'),actor,message);
   loadFiles(project,true);
  }catch(e){error=e.message;message='';}
  finally{fileBusy=false;if(filesVisible(project))rerender(error?'plm-demo-error':'plm-files-heading');}
 }

 function submit(event) {
  if(list.submit(event.target))return true;
  if(event.target.id==='plm-demo-file-form'){void uploadFiles(event.target);return true;}
  if(event.target.id==='plm-demo-filter-form'){
   filters[view].query=String(new FormData(event.target).get('query')||'').trim();
   message='';error='';rerender('plm-filter-query');return true;
  }
  if(event.target.id!=='plm-demo-draft-form')return false;
  if(!draft||draft.confirmDiscard||saving||!canWrite())return true;
  const {id,kind}=draft, values=Object.fromEntries(new FormData(event.target));
  draft.values={...draft.values,...values};draft.dirty=true;
  const taskMessage=kind==='comment'?'Comment saved.':kind==='sku-edit'||kind==='product-edit'?'Task updated.':'Task created.';
  runUpdate(async()=>{
   if(kind==='new'){selected=await model.createImprovement(values);if(disposed)return;resetView('improvements');if(improvementCategory)improvementCategory=productCategory(model.read().products,values.code);writeRoute();}
   else if(kind==='task')await model.addTask(id,values,list.actor());
   else if(kind==='comment')await model.applyListAction([id],'comment',values.comment,list.actor());
   else if(kind==='subtask')await model.createSubtask(id,values,list.actor());
   else if(kind==='sku-edit'){
    const source=projectTasks(model.read()).find(row=>row.task.id===id);
    await model.updateSkuTask(source.record.id,id,values,list.actor());
   }
   else if(kind==='product-new'||kind==='product-edit'){
    if(kind==='product-new'){
     const project=id||values.category;
     const created=await model.createProjectTask(project,values,list.actor());
     if(disposed)return;
     category=project;activeTask=created;
     if(taskLayout==='category')taskLayout='list';
    }else await model.updateProductTask(id,values,list.actor());
    if(disposed)return;
    if(product===projectOnly?values.code:product&&product!==values.code)product='';
    filters.tasks=defaults();
    writeRoute(kind==='product-new');
   }
   else await model.closeImprovement(id,values.outcome);
   draft=null;
  },kind==='new'?'Improvement saved.':kind==='outcome'?'Improvement closed.':taskMessage,view==='tasks'?(kind==='product-new'||activeTask?'plm-task-title':'plm-project-title'):'plm-detail-title');
  return true;
 }

 function allowRoute(hash){
  if(disposed||!lastHash||hash===lastHash)return true;
  if(saving||fileBusy||list.busy()||(draft?.dirty&&!window.confirm('Discard the unsaved PLM task form?'))){
   history.replaceState(null,'',lastHash);return false;
  }
  draft=null;return true;
 }
 return {page,action,input:inputEvent,change,submit,route,allowRoute,dispose(){disposed=true;lifetime.abort();fileCache.clear();draft=null;},hasProduct:code=>model.read().products.some(p=>p.code===code)};
}
