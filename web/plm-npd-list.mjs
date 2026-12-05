const listStorageKey = 'fh-plm-npd-list-v1';
const taskStates = ['Open', 'In progress', 'Deferred', 'Done'];
const typeNames = {general:'General task', requirement:'New requirement', improvement:'Improvement follow-up', unclassified:'Unclassified'};
const roleNames = {all:'All tasks', assigned:'Assigned to me', creator:'Set by me', assisting:'Assisting', following:'Following'};
const deadlineNames = {late:'Overdue', today:'Due today', week:'Next 7 days', none:'No deadline'};
const groupNames = {flat:'Flat list', tree:'Subtasks under parent', project:'By project', projectTree:'By project and parent'};
const columnNames = {title:'Task name', status:'Status', due:'Deadline', owner:'Assignee', activity:'Activity', project:'Project', code:'Item code', creator:'Creator', type:'Task type', cost:'Requested for', participants:'Participants', observers:'Observers', tags:'Tags', id:'Task ID', important:'Priority', reviewRequired:'Check upon completion', reviewState:'Completion review'};
const startColumns = ['title', 'status', 'due', 'owner', 'activity'];
const baseFilters = () => ({role:'all', query:'', status:'', deadline:'', owner:'', code:'', cost:'', type:'', source:'', preset:''});
const baseView = () => ({...baseFilters(), columns:[...startColumns], sort:'activity', direction:'desc', grouping:'flat'});
const bulkCommands = {
  status:'Change status', complete:'Complete', approve:'Approve completion', reject:'Return for further work', due:'Set deadline', shift:'Shift deadline', owner:'Change assignee', creator:'Change creator',
  participant:'Add participant', observer:'Add observer', project:'Set project', tags:'Add tags', ping:'Log a local ping',
  important:'Set high priority', normal:'Set normal priority', pin:'Pin', unpin:'Unpin', favorite:'Add to favorites',
  unfavorite:'Remove from favorites', mute:'Mute', unmute:'Unmute', reviewRequired:'Require completion check', noReview:'Disable completion check', delete:'Move to recycle bin'
};
const toggleCommands = {pin:['pin',true],unpin:['pin',false],favorite:['favorite',true],unfavorite:['favorite',false],mute:['mute',true],unmute:['mute',false],important:['important',true],normal:['important',false],reviewRequired:['reviewRequired',true],noReview:['reviewRequired',false],complete:['status','Done']};
const comparison = new Intl.Collator(undefined, {numeric:true, sensitivity:'base'});
const owns = (obj, key) => Object.hasOwn(obj, key);
const activeSource = row => row.record || row.task.improvementId ? 'sku' : 'npd';
const lastActivity = task => task.updatedAt || '';
const choices = items => items.map(item => [item, item]);
const numberOf = (n, noun) => n+' '+noun+(n===1?'':'s');

function cleanView(raw = {}) {
  const result = baseView();
  for (const key of Object.keys(result)) {
    if (typeof raw?.[key] === 'string' && key !== 'columns') result[key] = raw[key];
  }
  if (Array.isArray(raw?.columns)) {
    result.columns = [...new Set(raw.columns.filter(key => owns(columnNames,key)))];
    if (!result.columns.includes('title')) result.columns.unshift('title');
  }
  if (!owns(roleNames,result.role)) result.role='all';
  if (!owns(groupNames,result.grouping)) result.grouping='flat';
  if (!owns(columnNames,result.sort)) result.sort='activity';
  if (result.direction !== 'asc') result.direction='desc';
  return result;
}

export function createNpdTaskList({esc,dt,today,storage,model,render,policy,person=id=>id,signal,onOpenTask,onOpenSku,onOpenProject,onCreateSubtask,onFiles,onEdit}) {
  let stored = {};
  try { stored = JSON.parse(storage?.getItem(listStorageKey) || '{}') || {}; } catch { /* Preferences can be session-only. */ }
  let identity = policy?.()?.actor || (typeof stored.actor === 'string' ? stored.actor : 'Product Manager');
  const canWrite=()=>!policy||Boolean(policy()?.canWrite);
  const canReview=()=>!policy||Boolean(policy()?.canReview);
  const people=()=>source.owners.map(id=>[id,person(id)]);
  let saving=false;
  let profiles = Array.isArray(stored.profiles) ? stored.profiles : [];
  const profile = () => profiles.find(p => p?.actor === identity);
  let view = cleanView(profile()?.view);
  let scope = null, panel = '', rowMenu = '', bin = false, pageIndex = 0, command = '', parameter = '', confirmation = null;
  let rowsById = new Map(), renderedIds = [], matchedIds = [], selected = new Set(), collapsed = new Set();
  let source = {}, selectableProjects = [], notice = '', error = '', savedName = '';
  const id = name => 'npd-list-'+name;
  const flags = task => task.personal?.[identity] || {};
  const recent = task => (task.activity || []).reduce((last,e) => !last || e.at >= last.at ? e : last,null);
  const myPing = task => flags(task).mute ? null : (task.activity||[]).reduce((last,event) => event.action==='ping' && event.recipient===identity && (!last || event.at>=last.at) ? event : last,null);
  const labelType = row => activeSource(row)==='sku' ? 'SKU improvement task' : typeNames[row.type] || 'Unclassified';
  const opt = (pairs, value) => pairs.map(([key,label]) => `<option value="${esc(key)}"${key===value?' selected':''}>${esc(label)}</option>`).join('');
  const button = (text, action, attrs='', css='') => `<button type="button" class="npd-button ${css}" data-action="plm-demo-list-${action}" ${attrs}>${esc(text)}</button>`;
  const metaSelect = (key,label,pairs,value) => `<label class="npd-field" for="${id(key)}"><span>${esc(label)}</span><select id="${id(key)}" data-npd-field="${key}">${opt(pairs,value)}</select></label>`;
  const named = (key,text) => `id="${id(key)}" aria-label="${esc(text)}" title="${esc(text)}"`;
  const fieldData = key => `data-key="${esc(key)}"`;
  const persist = () => {
    const saved = profile()?.saved || [];
    profiles = [...profiles.filter(p => p?.actor !== identity), {actor:identity,view:cleanView(view),saved}];
    try { storage?.setItem(listStorageKey,JSON.stringify({actor:identity,profiles})); } catch { /* Keep this session usable. */ }
  };
  function refresh(focus='') {
    if(signal?.aborted)return;
    const doc=globalThis.document;
    const old=doc?.activeElement, target=focus || old?.id;
    const scroll=doc?.getElementById(id('scroll'))?.scrollLeft || 0;
    const cursor=old?.type==='search' && old.id===target ? [old.selectionStart,old.selectionEnd] : null;
    render();
    const region=doc?.getElementById(id('scroll'));
    if (region) region.scrollLeft=scroll;
    const pageBox=doc?.getElementById(id('select-page'));
    if (pageBox) pageBox.indeterminate=pageBox.getAttribute('aria-checked')==='mixed';
    const element=target && doc?.getElementById(target);
    element?.focus?.({preventScroll:true});
    if (cursor && element?.setSelectionRange) element.setSelectionRange(...cursor);
  }
  function clearSelection() { selected.clear(); command=''; parameter=''; confirmation=null; rowMenu=''; }
  function resetScope() {
    clearSelection(); collapsed.clear(); pageIndex=0; bin=false; panel=''; notice=''; error='';
  }
  function changeView(focus) {
    clearSelection(); pageIndex=0; notice=''; error=''; persist(); refresh(focus);
  }
  function roleMatch(task,role) {
    if (role==='assigned') return task.owner===identity;
    if (role==='creator') return task.creator===identity;
    if (role==='assisting') return task.participants?.includes(identity);
    if (role==='following') return task.observers?.includes(identity);
    return true;
  }
  function cellValue(row,key) {
    const t=row.task;
    switch(key) {
      case 'activity': return lastActivity(t);
      case 'project': return row.category;
      case 'type': return labelType(row);
      case 'code': return row.code;
      case 'cost': return source.costCentres?.find(c=>c.id===t.costCenterId)?.name || '';
      case 'participants': case 'observers': return (t[key]||[]).map(person).join(', ');
      case 'owner': case 'creator': return person(t[key])||'';
      case 'tags': return (t.tags||[]).join(', ');
      case 'important': return t.important?'High':'Normal';
      case 'reviewRequired': return t.reviewRequired?'Required':'Off';
      default: return t[key]||'';
    }
  }
  function matches(row,date,until,terms) {
    const t=row.task, f=flags(t), late=t.status!=='Done' && t.due && t.due<date;
    if (view.status && t.status!==view.status || view.owner && t.owner!==view.owner || view.cost && t.costCenterId!==view.cost) return false;
    if (view.code && (view.code==='@project'?Boolean(row.code):view.code!==row.code)) return false;
    if (view.type && (activeSource(row)==='sku' || row.type!==view.type) || view.source && activeSource(row)!==view.source) return false;
    if (view.preset && !(view.preset==='important'?t.important:view.preset==='open'?t.status!=='Done':view.preset==='pending'?t.reviewState==='Pending':view.preset==='pings'?myPing(t):f[view.preset])) return false;
    if (view.deadline==='late' && !late || view.deadline==='today' && t.due!==date || view.deadline==='none' && t.due) return false;
    if (view.deadline==='week' && !(t.due>=date && t.due<=until)) return false;
    if (!terms.length) return true;
    const words=[t.id,t.title,t.details,row.category,row.code,row.record?.title,person(t.owner),person(t.creator),labelType(row),...(t.participants||[]).map(person),...(t.observers||[]).map(person),...(t.tags||[])].join(' ').toLowerCase();
    return terms.every(word=>words.includes(word));
  }
  function order(a,b) {
    const pin=Number(Boolean(flags(b.task).pin))-Number(Boolean(flags(a.task).pin));
    const x=cellValue(a,view.sort),y=cellValue(b,view.sort);
    if (pin) return pin;
    if (Boolean(x)!==Boolean(y)) return x ? -1 : 1;
    return comparison.compare(x,y)*(view.direction==='asc'?1:-1) || comparison.compare(a.task.id,b.task.id);
  }
  function entries(rows) {
    const projectGroups=view.grouping==='project'||view.grouping==='projectTree';
    const tree=view.grouping==='tree'||view.grouping==='projectTree';
    const groups=new Map(), result=[];
    for (const row of rows) {
      const project=projectGroups?row.category:'';
      if (!groups.has(project)) groups.set(project,[]);
      groups.get(project).push(row);
    }
    for (const [project,items] of [...groups].sort(([a],[b])=>comparison.compare(a,b))) {
      const ids=new Set(items.map(row=>row.task.id)), children=new Map(), visited=new Set();
      for (const row of items) {
        if (!tree || !ids.has(row.task.parentId)) continue;
        if (!children.has(row.task.parentId)) children.set(row.task.parentId,[]);
        children.get(row.task.parentId).push(row);
      }
      function append(row,depth) {
        if (visited.has(row.task.id)) return;
        visited.add(row.task.id);
        const sub=children.get(row.task.id)||[];
        result.push({row,depth,childCount:sub.length,project});
        if (!collapsed.has(row.task.id)) sub.forEach(child=>append(child,depth+1));
      }
      items.filter(row=>!tree || !ids.has(row.task.parentId)).forEach(row=>append(row,0));
    }
    return result;
  }
  function filtersPanel() {
    const projectsProducts=source.products.filter(p=>!scope||p.category===scope);
    const all=(label,pairs)=>[['',label],...pairs];
    return `<div class="npd-panel"><div class="npd-fields">
      ${metaSelect('status','Status',all('Any status',choices(taskStates)),view.status)}
      ${metaSelect('deadline','Deadline',all('Any deadline',Object.entries(deadlineNames)),view.deadline)}
      ${metaSelect('preset','Show',all('Any task',[['open','Unfinished'],['pending','Awaiting completion review'],['pings',policy?'Pings for me':'Local pings for me'],['favorite','Favorites'],['pin','Pinned'],['mute','Muted'],['important','High priority']]),view.preset)}
      ${metaSelect('owner','Assignee',all('Any assignee',people()),view.owner)}
      ${metaSelect('code','Item code',all('All item codes',[['@project','Project level'],...projectsProducts.map(p=>[p.code,p.code+' · '+p.name])]),view.code)}
      ${metaSelect('source','Task source',all('All sources',[['npd','NPD task'],['sku','SKU improvement task']]),view.source)}
      ${metaSelect('type','NPD task type',all('All types',Object.entries(typeNames)),view.type)}
      ${metaSelect('cost','Requested for',all('All cost centres',source.costCentres.map(c=>[c.id,c.name])),view.cost)}
    </div>${button('Clear filters','clear', '', 'npd-link')}</div>`;
  }
  function settingsPanel() {
    return `<div class="npd-panel"><div class="npd-fields npd-settings">
      ${metaSelect('grouping','Group tasks',Object.entries(groupNames),view.grouping)}
      ${policy?'':metaSelect('identity','Demo identity',people(),identity)}
    </div><fieldset class="npd-columns"><legend>Visible columns</legend>
      ${Object.entries(columnNames).map(([key,label])=>`<label><input type="checkbox" id="${id('col-'+key)}" data-npd-column="${key}"${view.columns.includes(key)?' checked':''}${key==='title'?' disabled':''}> ${esc(label)}</label>`).join('')}
    </fieldset>${button('Restore default layout','layout-default','','npd-link')}</div>`;
  }
  function viewsPanel() {
    return `<div class="npd-panel"><form id="${id('save')}" class="npd-inline-form"><label for="${id('view-name')}">${policy?'Save this view for this visit':'Save this view'}</label><input id="${id('view-name')}" name="name" maxlength="60" required placeholder="View name" value="${esc(savedName)}"><button class="npd-button" type="submit">Save view</button></form>
    <div class="npd-saved">${(profile()?.saved||[]).map((s,i)=>`<span>${button(s.name,'load-view',fieldData(i))}${button('×','remove-view',`data-key="${i}" aria-label="Remove ${esc(s.name)}"`)}</span>`).join('')||'<small>No saved views for this identity.</small>'}</div></div>`;
  }
  function displayValue(row,key) {
    const t=row.task, value=cellValue(row,key);
    if (key==='status') return `<span class="plm-demo-pill" data-kind="${esc(t.status)}">${esc(t.status)}</span>${t.reviewState==='Pending'?'<small>Awaiting review</small>':''}`;
    if (key==='due') {
      const late=t.status!=='Done' && value && value<today();
      const editable=canWrite() && !bin && !['In review','Closed'].includes(row.record?.status);
      const dateLabel=value?dt(value):'Set deadline';
      return (editable ? button(dateLabel,'deadline',`data-id="${esc(t.id)}" aria-label="Change deadline for ${esc(t.title)}" title="Change deadline"`,'npd-date'+(late?' npd-late':'')) : `<span class="${late?'npd-late':''}">${esc(value?dt(value):'—')}</span>`)+(late?'<small class="npd-late">Overdue</small>':'');
    }
    if (key==='activity') {
      const e=view.preset==='pings'?myPing(t):recent(t);
      if (view.preset==='pings' && e) return `<time datetime="${esc(e.at)}">${esc(dt(e.at))}</time><small>Ping from ${esc(person(e.actor))}</small>`;
      return value ? `<time datetime="${esc(value)}" title="${esc(value)}">${esc(dt(value))}</time>${e?.text?`<small class="npd-truncate" title="${esc(e.text)}">${esc(e.text)}</small>`:''}` : '<span class="npd-muted">No activity</span>';
    }
    if (key==='code' && value) return `<span class="plm-demo-code">${esc(value)}</span>`;
    return esc(value||'—');
  }
  function taskTitle({row,depth,childCount}) {
    const t=row.task, f=flags(t);
    const hints=[row.category,row.code || 'Project level'];
    if (t.parentId && !depth) hints.push('Subtask');
    if (activeSource(row)==='sku') hints.push('SKU improvement');
    const marks=[t.important?'High priority':'',f.pin?'Pinned':'',f.favorite?'Favorite':'',f.mute?'Muted':''].filter(Boolean);
    return `<div class="npd-task-cell" style="--npd-depth:${Math.min(depth,5)}">
      ${childCount?button(collapsed.has(t.id)?'▸':'▾','expand',`data-id="${esc(t.id)}" ${named('expand-'+t.id,'Toggle '+numberOf(childCount,'subtask'))} aria-expanded="${!collapsed.has(t.id)}"`,'npd-square'):''}
      <div>${bin?`<strong>${esc(t.title)}</strong>`:button(t.title,'open',`data-id="${esc(t.id)}" id="${id('open-'+esc(t.id))}"`,'npd-title')}
      <small class="npd-subtitle">${esc(hints.join(' · '))}</small>
      ${marks.length?`<small class="npd-marks">${esc(marks.join(' · '))}</small>`:''}</div></div>`;
  }
  function commandsFor(row) {
    if (!canWrite()) return {};
    if (bin) return {restore:'Restore to project'};
    const commands=policy?{...bulkCommands,ping:'Ping assignee'}:{...bulkCommands};
    if(!canReview()){delete commands.approve;delete commands.reject;delete commands.noReview;}
    if (!row) return commands;
    const t=row.task, f=flags(t), locked=['In review','Closed'].includes(row.record?.status);
    const keys=[f.pin?'unpin':'pin',f.favorite?'unfavorite':'favorite',f.mute?'unmute':'mute'];
    if (canReview() && !locked && t.reviewState==='Pending' && t.reviewRequestedBy!==identity) keys.push('approve','reject');
    if (!locked) keys.push(t.important?'normal':'important','ping', 'status','due','shift','owner','creator','participant','observer','tags',t.reviewRequired?'noReview':'reviewRequired',...(activeSource(row)==='npd'?['project']:[]),'delete');
    return Object.fromEntries(keys.filter(k=>owns(commands,k)).map(k=>[k,commands[k]]));
  }
  function parameterInput() {
    let pairs, label='', type='text';
    if (command==='status') {pairs=choices(taskStates);label='Status';}
    if (['owner','creator','participant','observer'].includes(command)) {pairs=people();label='Person';}
    if (command==='project') {pairs=choices(selectableProjects);label='Project';}
    if (command==='due') {type='date';label='Deadline';}
    if (command==='shift') {type='number';label='Days (+ or −)';}
    if (command==='tags') label='Tags (comma separated)';
    if (!label) return '';
    const input=pairs?`<select id="${id('parameter')}" name="value" data-npd-param required>${opt([['','Choose…'],...pairs],parameter)}</select>`:`<input id="${id('parameter')}" name="value" data-npd-param type="${type}" value="${esc(parameter)}" required ${type==='number'?'step="1"':''}>`;
    return `<label for="${id('parameter')}" class="npd-field"><span>${esc(label)}</span>${input}</label>`;
  }
  function commandForm(row) {
    if(!canWrite())return '';
    const actions=commandsFor(row), count=row?1:selected.size;
    if (confirmation) return `<div class="npd-confirm" role="group" aria-label="Confirm action"><strong>${esc(actions[confirmation.command] || confirmation.command)} · ${numberOf(count,'task')}</strong>
      ${confirmation.value?`<span>${esc(String(confirmation.value))}</span>`:''}
      ${confirmation.command==='delete'?'<span>Subtasks also move to the recycle bin.</span>':confirmation.command==='project'?'<span>Subtasks also move with their parent.</span>':confirmation.command==='restore'?'<span>Subtasks deleted with their parent will also be restored.</span>':''}
      ${button('Continue','confirm',named('confirm','Confirm action'),'npd-primary')}${button('Cancel','cancel-confirm')}</div>`;
    return `<form id="${id('command-form')}" class="npd-command"><label class="npd-field" for="${id('command')}"><span>${row?'Task action':'Group action'}</span>
      <select id="${id('command')}" data-npd-field="command" required>${opt([['','Choose action…'],...Object.entries(actions)],command)}</select></label>
      ${parameterInput()}<button type="submit" class="npd-button npd-primary" ${!command?'disabled':''}>Apply</button></form>`;
  }
  function rowActions(row) {
    const t=row.task, attrs=`data-id="${esc(t.id)}"`, locked=['In review','Closed'].includes(row.record?.status);
    return `<div class="npd-row-tools" role="region" aria-label="Actions for ${esc(t.title)}">${!bin?`<div class="npd-links">
      ${button('Open task','open',attrs,'npd-link')}${canWrite()&&!locked?button('Edit','edit',attrs,'npd-link'):''}
      ${canWrite()&&!locked?button('Add subtask','subtask',attrs,'npd-link'):''}${row.record?button('Open SKU improvement','sku',attrs,'npd-link'):''}
      ${onOpenProject?button('Open project','project',attrs,'npd-link'):''}${button('Files','files',attrs,'npd-link')}</div>`:''}
      ${commandForm(row)}</div>`;
  }
  async function apply(ids,key,value) {
    if(saving||!canWrite())return;
    saving=true;
    const [field,arg]=toggleCommands[key]||[key,value];
    try {
      const result=await model.applyListAction(ids,field,arg,identity);
      clearSelection(); error='';
      notice=key==='ping'?`${policy?'Ping':'Local ping'} recorded for ${numberOf(result.length,'task')}.`:`${(key==='restore'?'Restore':bulkCommands[key])} · ${numberOf(result.length,'task')} updated.`;
      refresh(id('feedback'));
    } catch(e) {error=e.message;notice='';confirmation=null;refresh(id('feedback'));}
    finally{saving=false;}
  }
  function renderTable(visible) {
    const count=view.columns.length+2;
    const heads=view.columns.map(key=>`<th scope="col" class="npd-c-${key}"${key===view.sort?` aria-sort="${view.direction==='asc'?'ascending':'descending'}"`:''}>
      ${button(columnNames[key]+(view.sort===key?(view.direction==='asc'?' ↑':' ↓'):''),'sort',`${fieldData(key)} ${named('sort-'+key,'Sort by '+columnNames[key])}`,'npd-sort')}</th>`).join('');
    let group='';
    const body=visible.map(entry=>{
      const {row,project}=entry,t=row.task, checked=selected.has(t.id);
      const heading=project && group!==project?`<tr class="npd-group"><th colspan="${count}" scope="colgroup">${esc(project)}</th></tr>`:'';
      group=project;
      return heading+`<tr data-npd-row="${esc(t.id)}"${checked?' class="npd-selected"':''}><td class="npd-check"><label><input id="${id('check-'+esc(t.id))}" aria-label="Select ${esc(t.title)}" data-npd-select="${esc(t.id)}" type="checkbox"${checked?' checked':''}></label></td>
        ${view.columns.map(key=>`<td class="npd-c-${key}">${key==='title'?taskTitle(entry):displayValue(row,key)}</td>`).join('')}
        <td class="npd-more">${button('•••','menu',`data-id="${esc(t.id)}" ${named('menu-'+t.id,'Actions for '+t.title)} aria-expanded="${rowMenu===t.id}"`,'npd-square')}</td></tr>
        ${rowMenu===t.id?`<tr><td class="npd-row-tools-cell" colspan="${count}">${rowActions(row)}</td></tr>`:''}`;
    }).join('');
    const checked=visible.length && visible.every(({row})=>selected.has(row.task.id));
    const partial=!checked && visible.some(({row})=>selected.has(row.task.id));
    return `<div class="npd-scroll" role="region" aria-label="${bin?'Deleted tasks':'Task list'}" tabindex="0" id="${id('scroll')}"><table class="npd-grid">
      <thead><tr><th scope="col" class="npd-check"><label><input type="checkbox" id="${id('select-page')}" data-npd-select-page aria-label="Select all visible tasks" ${checked?'checked':''} ${partial?'aria-checked="mixed"':''} ${!visible.length?'disabled':''}></label></th>
      ${heads}<th scope="col" class="npd-more"><span class="npd-sr">Actions</span></th></tr></thead><tbody>${body||`<tr><td colspan="${count}" class="npd-empty">${bin?'No deleted tasks match this view.':'No tasks match this view.'} ${button('Clear filters','clear','','npd-link')}</td></tr>`}</tbody></table></div>`;
  }
  function page(rows,data,category='',product='') {
    source=data;
    if (scope!==category) {resetScope();scope=category;}
    if (!policy && !source.owners.includes(identity)) {identity=source.owners[0];view=cleanView(profile()?.view);}
    selectableProjects=[...new Set(source.products.map(p=>p.category))].sort(comparison.compare);
    const trash=(data.trashedTasks||[]).filter(t=>(!scope||t.category===scope)&&(!product||(product==='@project'?!t.code:t.code===product)));
    const raw=bin?trash.map(t=>({task:t,code:t.code,category:t.category,type:t.type,record:data.improvements.find(r=>r.id===t.improvementId)})):rows;
    const date=today(), end=new Date(date+'T12:00:00Z'); end.setUTCDate(end.getUTCDate()+6);
    const terms=view.query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const base=raw.filter(row=>matches(row,date,end.toISOString().slice(0,10),terms));
    const matched=base.filter(row=>roleMatch(row.task,view.role)).sort(order);
    rowsById=new Map(matched.map(row=>[row.task.id,row]));
    matchedIds=[...rowsById.keys()];
    selected=new Set([...selected].filter(key=>rowsById.has(key)));
    const arranged=entries(matched), limit=25;
    pageIndex=Math.max(0,Math.min(pageIndex,Math.ceil(arranged.length/limit)-1));
    const visible=arranged.slice(pageIndex*limit,(pageIndex+1)*limit);
    renderedIds=visible.map(({row})=>row.task.id);
    if (!renderedIds.includes(rowMenu)) rowMenu='';
    const filtersCount=Object.keys(baseFilters()).filter(k=>!['query','role'].includes(k)&&view[k]).length;
    const tab=(key,text,target=key)=>button(text,'panel',`id="${id(key)}" data-key="${target}" aria-expanded="${panel===target}"`,panel===target?'npd-active':'');
    const controls=`<div class="npd-toolbar"><div class="npd-search"><span aria-hidden="true"></span><input id="${id('query')}" type="search" aria-label="Search tasks" data-npd-query value="${esc(view.query)}" placeholder="Search tasks"></div>
      ${tab('filters','Filters'+(filtersCount?' ('+filtersCount+')':''))}${tab('views','Saved views')}${tab('settings','List settings')}
      ${button(bin?'Back to active tasks':'Recycle bin'+(trash.length?' ('+trash.length+')':''),'bin',`id="${id('bin')}" aria-pressed="${bin}"`,'npd-bin')}</div>`;
    const feedback=notice||error?`<p class="npd-feedback${error?' npd-error':''}" tabindex="-1" id="${id('feedback')}" role="${error?'alert':'status'}">${esc(error||notice)}</p>`:'';
    return `<section class="npd-list" aria-label="NPD task list"><div class="npd-roles" role="group" aria-label="Task role">
      ${Object.entries(roleNames).map(([key,label])=>`<button type="button" id="${id('role-'+key)}" data-action="plm-demo-list-role" data-key="${key}" aria-pressed="${key===view.role}">${esc(label)}<span>${base.filter(row=>roleMatch(row.task,key)).length}</span></button>`).join('')}</div>
      ${controls}${panel==='filters'?filtersPanel():panel==='settings'?settingsPanel():panel==='views'?viewsPanel():''}
      ${bin?'<div class="npd-trash-heading"><strong>Recycle bin</strong></div>':''}
      ${selected.size?`<div class="npd-bulk"><div class="npd-selection"><strong>${selected.size} selected</strong>${matched.length>selected.size?button('Select all '+matched.length+' matching','select-all','','npd-link'):''}${button('Clear selection','deselect','','npd-link')}</div>${commandForm()}</div>`:''}
      ${feedback}${renderTable(visible)}
      <div class="npd-footer"><span>${arranged.length?`${pageIndex*limit+1}–${pageIndex*limit+visible.length} of `:''}${numberOf(matched.length,'task')}${arranged.length<matched.length?' · '+(matched.length-arranged.length)+' collapsed':''}</span>
      <span>${policy?'Signed in as':'Demo identity'} · ${esc(person(identity))}</span>${arranged.length>limit?`<span>${button('Previous','prev',pageIndex===0?'disabled':'')}${button('Next','next',(pageIndex+1)*limit>=arranged.length?'disabled':'')}</span>`:''}</div></section>`;
  }
  function action(dataset) {
    const prefix='plm-demo-list-';
    if (!dataset.action?.startsWith(prefix)) return false;
    const op=dataset.action.slice(prefix.length), key=dataset.key, row=rowsById.get(dataset.id);
    const go={open:onOpenTask,sku:onOpenSku,subtask:onCreateSubtask,edit:onEdit,files:onFiles};
    if (owns(go,op)) {if(row) go[op]?.(row);return true;}
    if (op==='project') {if(row) onOpenProject?.(row.category);return true;}
    if (op==='sort' && owns(columnNames,key)) {
      view.direction=view.sort===key && view.direction==='asc'?'desc':view.sort===key?'asc':key==='activity'?'desc':'asc';
      view.sort=key;pageIndex=0;persist();refresh(id('sort-'+key));return true;
    }
    if (op==='role' && owns(roleNames,key)) {view.role=key;changeView(id('role-'+key));return true;}
    if (op==='confirm' && confirmation) {const c=confirmation;apply(c.ids,c.command,c.value);return true;}
    if (op==='clear') {Object.assign(view,baseFilters());changeView(id('query'));return true;}
    if (op==='load-view') {
      const saved=profile()?.saved?.[Number(key)];if(saved) view=cleanView(saved.view);
      panel='';changeView(id('views'));return true;
    }
    if (op==='panel') {panel=panel===key?'':key;refresh(id(key));return true;}
    if (op==='menu' && row) {
      const next=rowMenu===dataset.id?'':dataset.id;
      clearSelection();rowMenu=next;notice='';error='';refresh(id(next?'command':'menu-'+dataset.id));return true;
    }
    if (op==='deadline' && row) {clearSelection();rowMenu=row.task.id;command='due';parameter=row.task.due||'';notice='';error='';refresh(id('parameter'));return true;}
    if (op==='expand' && row) {if(collapsed.has(dataset.id)) collapsed.delete(dataset.id);else collapsed.add(dataset.id);refresh(id('expand-'+dataset.id));return true;}
    if (op==='bin') {clearSelection();bin=!bin;pageIndex=0;panel='';error='';notice='';refresh(id('bin'));return true;}
    if (op==='layout-default') {
      const d=baseView();Object.assign(view,{columns:d.columns,sort:d.sort,direction:d.direction,grouping:d.grouping});persist();refresh(id('settings'));return true;
    }
    if (op==='remove-view') {profile()?.saved?.splice(Number(key),1);persist();refresh(id('views'));return true;}
    if (op==='select-all') {selected=new Set(matchedIds);confirmation=null;refresh(id('command'));return true;}
    if (op==='deselect') {clearSelection();refresh(id('select-page'));return true;}
    if (op==='cancel-confirm') {confirmation=null;refresh(id('command'));return true;}
    if (op==='prev'||op==='next') {pageIndex+=op==='prev'?-1:1;rowMenu='';confirmation=null;refresh(id('scroll'));return true;}
    return true;
  }
  function input(el) {
    if (el.hasAttribute('data-npd-query')) {view.query=el.value;changeView(id('query'));return true;}
    if (el.hasAttribute('data-npd-param')) {parameter=el.value;return true;}
    if (el.id===id('view-name')) {savedName=el.value;return true;}
    return false;
  }
  function change(el) {
    const field=el.dataset.npdField, col=el.dataset.npdColumn;
    if (field==='command') {command=el.value;parameter='';confirmation=null;refresh(id('command'));return true;}
    if (field==='identity' && !policy && source.owners.includes(el.value)) {identity=el.value;view=cleanView(profile()?.view);savedName='';changeView(id('identity'));return true;}
    if (field && owns(view,field)) {view[field]=el.value;changeView(el.id);return true;}
    if (col && owns(columnNames,col) && col!=='title') {
      view.columns=el.checked?[...new Set([...view.columns,col])]:view.columns.filter(k=>k!==col);
      persist();refresh(el.id);return true;
    }
    if (el.dataset.npdSelect || el.hasAttribute('data-npd-select-page')) {
      const ids=el.dataset.npdSelect?[el.dataset.npdSelect]:renderedIds;
      for(const key of ids) {if(el.checked) selected.add(key);else selected.delete(key);}
      rowMenu='';confirmation=null;error='';notice='';command='';parameter='';refresh(el.id);return true;
    }
    if(el.hasAttribute('data-npd-param')) {parameter=el.value;return true;}
    return false;
  }
  function submit(arg) {
    const form=arg.target || arg;
    if (form.id===id('save')) {
      const name=String(new FormData(form).get('name')||'').trim().slice(0,60);
      if(!name) return true;
      persist();const p=profile();
      p.saved=[...p.saved.filter(s=>s.name!==name),{name,view:cleanView(view)}];
      savedName='';persist();notice='View saved.';error='';refresh(id('view-name'));return true;
    }
    if (form.id!==id('command-form')) return false;
    const ids=rowMenu?[rowMenu]:[...selected], value=String(new FormData(form).get('value')||'').trim();
    if (!ids.length || !command) return true;
    if (!rowMenu || ['delete','project','restore'].includes(command)) {confirmation={ids,command,value};refresh(id('confirm'));return true;}
    apply(ids,command,value);return true;
  }
  // Keep the native scrolling gesture. Only a stationary touch or a context-menu
  // request reveals row commands. All commands remain reachable with a keyboard.
  const doc=globalThis.document;
  if (doc) {
    let touch=null, timer=0, suppressClick=null;
    const stop=()=>{clearTimeout(timer);touch=null;};
    function openMenu(key) {
      if (!rowsById.has(key)) return;
      clearSelection();rowMenu=key;error='';notice='';refresh(id('command'));
    }
    const taskRow=element=>element?.closest?.('.npd-list [data-npd-row]');
    doc.addEventListener('pointerdown',event=>{
      stop();
      if (event.pointerType!=='touch' || !event.isPrimary || event.target.closest('input,select,label,.npd-square')) return;
      const tr=taskRow(event.target);
      if (!tr) return;
      touch={key:tr.dataset.npdRow,x:event.clientX,y:event.clientY};
      timer=setTimeout(()=>{if (!touch) return;suppressClick={key:touch.key,until:Date.now()+1200};openMenu(touch.key);stop();},600);
    },{passive:true,signal});
    doc.addEventListener('pointermove',event=>{
      if (touch && Math.hypot(event.clientX-touch.x,event.clientY-touch.y)>8) stop();
    },{passive:true,signal});
    doc.addEventListener('pointercancel',stop,{passive:true,signal});
    doc.addEventListener('pointerup',stop,{passive:true,signal});
    doc.addEventListener('scroll',stop,{capture:true,passive:true,signal});
    doc.addEventListener('contextmenu',event=>{
      const tr=taskRow(event.target);if(!tr) return;
      event.preventDefault();stop();
      suppressClick={key:tr.dataset.npdRow,until:Date.now()+800};openMenu(tr.dataset.npdRow);
    },{signal});
    doc.addEventListener('click',event=>{
      if(suppressClick && Date.now()<suppressClick.until && taskRow(event.target)?.dataset.npdRow===suppressClick.key) {
        event.preventDefault();event.stopImmediatePropagation();suppressClick=null;
      }
    },{capture:true,signal});
    doc.addEventListener('keydown',event=>{
      if (event.key==='Escape' && event.target.closest?.('.npd-list') && (panel || rowMenu || confirmation)) {
        event.preventDefault();
        if (confirmation) {confirmation=null;refresh(id('command'));return;}
        if (rowMenu) {const key=rowMenu;clearSelection();refresh(id('menu-'+key));return;}
        const target=panel;panel='';refresh(id(target));
      }
    },{signal});
    signal?.addEventListener('abort',stop,{once:true});
  }
  function startCategory(){Object.assign(view,baseFilters());resetScope();persist();}
  return {page,action,change,input,submit,resetScope,startCategory,busy:()=>saving,actor:()=>identity};
}
