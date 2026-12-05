const taskCostCentres = [
  {id:'ALL', name:'All'},
  {id:'TN_B2B', name:'TN B2B'},
  {id:'TN_B2C', name:'TN B2C'},
  {id:'HYD', name:'HYD'},
  {id:'KARNAL', name:'KARNAL'}
];
// Tasks in the original register used the PO destination codes.
const previousTaskCentres = [
  {id:'TN', name:'Tamil Nadu', historical:true},
  {id:'AP', name:'Andhra Pradesh', historical:true},
  {id:'HR', name:'Haryana', historical:true}
];

const priorities = ['High', 'Normal', 'Low'];
const improvementStatuses = ['Open', 'In progress', 'In review', 'Closed'];
const taskStatuses = ['Open', 'In progress', 'Done', 'Deferred'];
const projectTaskTypes = ['general', 'requirement', 'improvement'];

function requiredText(value, label, maxLength) {
  const result = String(value ?? '').trim();
  if (!result || result.length > maxLength) throw new Error(label + ' is required and must be at most ' + maxLength + ' characters.');
  return result;
}

function option(value, choices, label) {
  if (!choices.includes(value)) throw new Error('Select a valid ' + label + '.');
  return value;
}

function taskCostCentre(value, previous) {
  if (taskCostCentres.some(centre => centre.id === value)) return value;
  if (value === previous && (value === '' || previousTaskCentres.some(centre => centre.id === value))) return value;
  throw new Error('Select a cost centre for this task.');
}

function dateValue(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Enter a due date.');
  const date = new Date(value + 'T00:00:00Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw new Error('Enter a valid due date.');
  return value;
}

// Old task records have no author or edit time. Supply empty fields for display
// without attributing a legacy record to the person currently viewing the record.
function taskMetadata(task = {}) {
  return {
    parentId:null, creator:null, updatedAt:null, participants:[], observers:[], tags:[],
    personal:{}, activity:[], important:false, reviewRequired:false, reviewState:null, reviewRequestedBy:null, ...task
  };
}

// Both the local preview and the authenticated service use these state transitions.
export function createTaskOperations({
  store, products, owners, today, now, save, persistence, defaultActor,
  authenticated = false, actorId, canReview = false,
  selfReviewError = 'A different authorized reviewer must review this request.'
}) {
  function requireReviewer() {
    if (authenticated && !canReview) {
      const error = new Error('An authorized reviewer must perform this action.');
      error.status = 403;
      throw error;
    }
  }
  function historyEvent(date, text, actor, at) {
    return authenticated ? {date, at:at ?? now(), actor, text} : {date,text};
  }
  function find(id) {
    const improvement = store.improvements.find(item => item.id === id);
    if (!improvement) throw new Error('Improvement not found.');
    return improvement;
  }
  function record(improvement, text, actor) {
    improvement.updated = today();
    improvement.history.push(historyEvent(improvement.updated, text, actor));
    save();
  }
  function requireEditable(improvement) {
    if (!['Open', 'In progress'].includes(improvement.status)) throw new Error('Reopen the improvement before updating tasks.');
  }
  function read() {
    const projectTask = task => {
      const row = taskMetadata(task);
      if (authenticated) row.personal = actorId && row.personal && Object.hasOwn(row.personal,actorId) ? {[actorId]:row.personal[actorId]} : {};
      return row;
    };
    const visible = tasks => tasks.filter(task => task && !task.deletedAt).map(projectTask);
    const improvements = store.improvements.map(item => ({...item,tasks:visible(item.tasks)}));
    const entries = taskEntries();
    const trashedTasks = entries.filter(({task}) => task.deletedAt).map(({task,item}) => ({
      ...projectTask(task), improvementId:item?.id ?? null, code:item?.code ?? task.code,
      category:item ? products.find(product => product.code === item.code)?.category ?? item.category ?? '' : task.category
    }));
    const usedCentres = new Set(entries.map(({task}) => task.costCenterId));
    const historical = previousTaskCentres.filter(c => usedCentres.has(c.id));
    return structuredClone({improvements, productTasks:visible(store.productTasks), trashedTasks, products, owners, costCentres:[...taskCostCentres,...historical],
      persistence:persistence()});
  }
  function taskDetails(value) {
    const details = String(value ?? '').trim();
    if (details.length > 1200) throw new Error('Task details must be at most 1200 characters.');
    return details;
  }
  function productTaskFields(category, input, previousCentre) {
    const code = input.code ?? '';
    if (code !== '' && !products.some(product => product.category === category && product.code === code)) {
      throw new Error('Select a product in this category.');
    }
    return {
      code,
      title:requiredText(input.title, 'Task title', 100),
      owner:option(input.owner, owners, 'owner'),
      costCenterId:taskCostCentre(input.costCenterId, previousCentre),
      due:dateValue(input.due),
      type:option(input.type, projectTaskTypes, 'task type'),
      details:taskDetails(input.details)
    };
  }
  function findProductTask(id) {
    const task = store.productTasks.find(entry => entry?.id === id && !entry.deletedAt);
    if (!task) throw new Error('Product task not found.');
    return task;
  }
  function stamp(task, action, text, actor, at, context = {}) {
    task.updatedAt = at;
    task.activity ??= [];
    task.activity.push({at,actor,action,text,...context});
  }
  function newTask(fields, actor) {
    option(actor, owners, 'user');
    const task = taskMetadata({...fields,creator:actor,status:'Open'});
    stamp(task, 'create', 'Created task', actor, now());
    return task;
  }
  function nextTaskId(item = null) {
    const prefix = item ? 'T-' + Number(item.id.slice(4)) + '-' : 'PT-';
    let largest = 0n;
    for (const {task} of taskEntries()) {
      if (!task.id?.startsWith(prefix)) continue;
      const suffix = task.id.slice(prefix.length);
      if (/^\d+$/.test(suffix)) {
        const number = BigInt(suffix);
        if (number > largest) largest = number;
      }
    }
    return prefix + String(largest + 1n).padStart(item ? 1 : 4,'0');
  }
  function createProjectTask(category, input, actor = defaultActor) {
    option(category, products.map(product => product.category), 'category');
    const fields = productTaskFields(category, input);
    const id = nextTaskId();
    store.productTasks.push(newTask({id, category, ...fields},actor));
    save();
    return id;
  }
  function updateProductTask(id, input, actor = defaultActor) {
    const task = findProductTask(id);
    option(actor, owners, 'user');
    const previousCentre = task.costCenterId ?? '';
    const costCenterId = Object.hasOwn(input, 'costCenterId') ? input.costCenterId : previousCentre;
    Object.assign(task, productTaskFields(task.category, {...input, costCenterId}, previousCentre));
    stamp(task, 'edit', 'Edited task details', actor, now());
    save();
  }
  function setProductTaskStatus(id, status, actor = defaultActor) {
    findProductTask(id);
    applyListAction([id], 'status', status, actor);
  }
  function createImprovement(input, actor = defaultActor) {
    const item = {
      id:'IMP-' + String(store.nextImprovement).padStart(4, '0'),
      code:option(input.code, products.map(product => product.code), 'product'),
      title:requiredText(input.title, 'Title', 100),
      description:requiredText(input.description, 'Description', 1500),
      proposedChange:requiredText(input.proposedChange, 'Proposed change', 1500),
      owner:option(input.owner, owners, 'owner'),
      priority:option(input.priority, priorities, 'priority'),
      due:dateValue(input.due), status:'Open', updated:today(), history:[], tasks:[]
    };
    // Keep the original project association if a later forecast removes this SKU.
    if (authenticated) item.category = products.find(product => product.code === item.code).category;
    store.nextImprovement++;
    store.improvements.push(item);
    record(item, 'Improvement recorded.', actor);
    return item.id;
  }
  function addTask(improvementId, input, actor = defaultActor) {
    const item = find(improvementId);
    requireEditable(item);
    const task = newTask({
      id:nextTaskId(item),
      title:requiredText(input.title, 'Task title', 100),
      details:taskDetails(input.details),
      owner:option(input.owner, owners, 'owner'),
      costCenterId:taskCostCentre(input.costCenterId),
      due:dateValue(input.due)
    },actor);
    item.tasks.push(task);
    record(item, 'Task added: ' + task.title, actor);
    return task.id;
  }
  function setTaskStatus(improvementId, taskId, status, actor = defaultActor) {
    const item = find(improvementId);
    requireEditable(item);
    const task = item.tasks.find(entry => entry.id === taskId && !entry.deletedAt);
    if (!task) throw new Error('Task not found.');
    applyListAction([taskId], 'status', status, actor);
  }
  function sendForReview(id, actor = defaultActor) {
    const item = find(id);
    requireEditable(item);
    const activeTasks = item.tasks.filter(task => !task.deletedAt);
    if (!activeTasks.length || activeTasks.some(task => task.status !== 'Done')) throw new Error('Complete all tasks before sending for review.');
    item.status = 'In review';
    if (authenticated) item.reviewRequestedBy = actor;
    record(item, 'All tasks completed. Sent for review.', actor);
  }
  function closeImprovement(id, outcome, actor = defaultActor) {
    const item = find(id);
    if (item.status !== 'In review') throw new Error('Send the improvement for review before closing it.');
    requireReviewer();
    if (authenticated && item.reviewRequestedBy === actor) throw new Error(selfReviewError);
    item.outcome = requiredText(outcome, 'Review outcome', 1500);
    item.status = 'Closed';
    record(item, 'Closed. ' + item.outcome, actor);
  }
  function reopenImprovement(id, actor = defaultActor) {
    const item = find(id);
    if (!['Closed', 'In review'].includes(item.status)) throw new Error('Only improvements in review or closed can be reopened.');
    requireReviewer();
    item.status = 'In progress';
    delete item.reviewRequestedBy;
    delete item.outcome;
    record(item, 'Reopened for further work.', actor);
  }
  function taskEntries() {
    return [
      ...store.productTasks.filter(Boolean).map(task => ({task,item:null})),
      ...store.improvements.flatMap(item => item.tasks.map(task => ({task,item})))
    ];
  }
  function sourceIndex() {
    const entries = new Map();
    for (const entry of taskEntries()) {
      if (entries.has(entry.task.id)) throw new Error('Duplicate task ID: ' + entry.task.id);
      entries.set(entry.task.id, entry);
    }
    return entries;
  }
  function activeEntry(entries, id) {
    const entry = entries.get(id);
    if (!entry || entry.task.deletedAt) throw new Error('Task not found: ' + id);
    return entry;
  }
  function updateSkuTask(improvementId, taskId, input, actor = defaultActor) {
    option(actor, owners, 'user');
    const item = find(improvementId);
    requireEditable(item);
    const task = item.tasks.find(entry => entry.id === taskId && !entry.deletedAt);
    if (!task) throw new Error('Task not found.');
    const merged = {...task,...input};
    Object.assign(task,{
      title:requiredText(merged.title,'Task title',100), owner:option(merged.owner,owners,'owner'),
      due:dateValue(merged.due), costCenterId:taskCostCentre(merged.costCenterId ?? '', task.costCenterId ?? ''), details:taskDetails(merged.details)
    });
    stamp(task,'edit','Edited task details',actor,now());
    record(item,actor + ' edited task: ' + task.title,actor);
  }
  function createSubtask(parentId, input, actor = defaultActor) {
    const {task:parent,item} = activeEntry(sourceIndex(),parentId);
    if (item) requireEditable(item);
    const fields = {
      parentId, details:taskDetails(input.details), title:requiredText(input.title,'Task title',100),
      owner:option(input.owner ?? parent.owner,owners,'owner'), due:dateValue(input.due ?? parent.due),
      costCenterId:taskCostCentre(input.costCenterId ?? parent.costCenterId)
    };
    if (!item) Object.assign(fields,{category:parent.category,code:parent.code,type:parent.type});
    const id = nextTaskId(item);
    const task = newTask({id,...fields},actor);
    (item ? item.tasks : store.productTasks).push(task);
    stamp(parent,'subtask','Added subtask ' + id + ': ' + task.title,actor,task.updatedAt);
    if (item) record(item,actor + ' added subtask ' + id + ' to ' + parentId + ': ' + task.title,actor);
    else save();
    return id;
  }
  function recordTaskFileActivity(id, summary, actor = defaultActor, fileId) {
    option(actor,owners,'user');
    const {task,item} = activeEntry(sourceIndex(),id);
    if (authenticated && item) requireEditable(item);
    const text = requiredText(summary,'File activity',1500);
    stamp(task,'file',text,actor,now(),fileId ? {fileId} : {});
    if (item) record(item,actor + ' · ' + task.id + ' · ' + text,actor);
    else save();
  }
  // Walk a selection once. Keep independent deletions in the recycle bin when
  // a parent is subsequently deleted and restored.
  function selectTree(entries, ids, action) {
    const children = new Map();
    for (const {task} of entries.values()) {
      if (!task.parentId) continue;
      if (!children.has(task.parentId)) children.set(task.parentId,[]);
      children.get(task.parentId).push(task.id);
    }
    const selected = new Map();
    function visit(id, rootId) {
      if (selected.has(id)) return;
      selected.set(id,rootId);
      const task = entries.get(id).task;
      for (const childId of children.get(id) ?? []) {
        const child = entries.get(childId).task;
        if (action === 'delete' && child.deletedAt) continue;
        if (action === 'restore' && (!child.deletedAt || child.deletedRootId !== task.deletedRootId)) continue;
        visit(childId,rootId);
      }
    }
    const requested = new Set(ids);
    // Visit ancestors first even when the UI selection order lists a child first.
    function depth(id) {
      let parentId = entries.get(id).task.parentId;
      const ancestors = new Set([id]);
      while (parentId && entries.has(parentId)) {
        if (ancestors.has(parentId)) throw new Error('The saved task hierarchy contains a cycle.');
        ancestors.add(parentId);
        parentId = entries.get(parentId).task.parentId;
      }
      return ancestors.size;
    }
    for (const id of [...requested].sort((left,right) => depth(left) - depth(right))) visit(id,id);
    return selected;
  }
  function statusChange(task, status, actor) {
    option(status,taskStatuses,'task status');
    if (task.status === status && task.reviewState !== 'Pending') return null;
    if (status === 'Done' && task.reviewRequired) {
      if (task.reviewState === 'Pending') return null;
      return {fields:{status:'In progress',reviewState:'Pending',reviewRequestedBy:actor},text:'Requested completion review'};
    }
    return {fields:{status,reviewState:null,reviewRequestedBy:null},text:'Task ' + status.toLowerCase() + ': ' + task.title};
  }
  function listChange(task, item, action, value, actor, at, rootId) {
    if (['pin','favorite','mute'].includes(action)) {
      if (typeof value !== 'boolean') throw new Error('Select an on or off value.');
      const flags = task.personal?.[actor] ?? {};
      if (Boolean(flags[action]) === value) return null;
      return {private:true, fields:{personal:{...task.personal,[actor]:{...flags,[action]:value}}}};
    }
    if (item) requireEditable(item);
    if (action === 'status') return statusChange(task,value,actor);
    if (action === 'comment') return {fields:{},text:requiredText(value,'Comment',1000)};
    if (action === 'approve' || action === 'reject') {
      requireReviewer();
      if (task.reviewState !== 'Pending') throw new Error('Request completion review first.');
      if (task.reviewRequestedBy === actor) throw new Error(selfReviewError);
      const accepted = action === 'approve';
      return {fields:{reviewState:accepted ? 'Approved' : 'Rejected',status:accepted ? 'Done' : 'In progress'},
        text:accepted ? 'Approved completion' : 'Returned task for further work'};
    }
    if (['important','reviewRequired'].includes(action)) {
      if (typeof value !== 'boolean') throw new Error('Select an on or off value.');
      if (Boolean(task[action]) === value) return null;
      if (action === 'reviewRequired' && !value) requireReviewer();
      if (action === 'reviewRequired' && value && task.status === 'Done') throw new Error('Reopen the completed task before requiring a review.');
      const label = action === 'important' ? 'Important' : 'Completion review';
      const fields = {[action]:value};
      if (action === 'reviewRequired' && !value) Object.assign(fields,{reviewState:null,reviewRequestedBy:null});
      return {fields,text:label + (value ? ' enabled' : ' disabled')};
    }
    if (action === 'participant' || action === 'observer' || action === 'tags') {
      let additions;
      if (action === 'tags') {
        if (!Array.isArray(value) && typeof value !== 'string') throw new Error('Enter one or more tags.');
        additions = (Array.isArray(value) ? value : value.split(',')).map(tag => requiredText(tag,'Tag',60));
        if (!additions.length) throw new Error('Enter one or more tags.');
      } else {
        additions = [option(value,owners,action)];
      }
      const field = action === 'tags' ? action : action + 's';
      const previous = task[field] ?? [];
      const added = [...new Set(additions)].filter(entry => !previous.includes(entry));
      return added.length ? {fields:{[field]:[...previous,...added]},text:'Added ' + action + ': ' + added.join(', ')} : null;
    }
    if (action === 'delete') return {fields:{deletedAt:at,deletedBy:actor,deletedRootId:rootId},text:'Moved to recycle bin'};
    if (action === 'restore') return {fields:{deletedAt:null,deletedBy:null,deletedRootId:null},text:'Restored from recycle bin'};
    if (action === 'ping') return {fields:{},text:'Pinged ' + task.owner,context:{recipient:task.owner}};
    let field = action;
    let result;
    switch (action) {
      case 'owner':
      case 'creator':
        result = option(value,owners,action);
        break;
      case 'due':
        result = dateValue(value);
        break;
      case 'shift': {
        if (!/^[+-]?\d+$/.test(String(value)) || !Number.isSafeInteger(Number(value))) throw new Error('Enter a whole number of days.');
        const date = new Date(dateValue(task.due) + 'T00:00:00Z');
        date.setUTCDate(date.getUTCDate() + Number(value));
        if (!Number.isFinite(date.getTime()) || date.getUTCFullYear() < 0 || date.getUTCFullYear() > 9999) throw new Error('Deadline is outside the supported date range.');
        result = dateValue(date.toISOString().slice(0,10));
        field = 'due';
        break;
      }
      case 'project':
        if (item) throw new Error('SKU improvement tasks stay with their improvement.');
        result = option(value,products.map(product => product.category),'project');
        if (task.category !== result && task.deletedAt) throw new Error('Restore deleted subtasks before moving this project task.');
        if (task.code && !products.some(product => product.code === task.code && product.category === result)) {
          throw new Error('The linked SKU belongs to a different project.');
        }
        field = 'category';
        break;
      default:
        throw new Error('Unknown task action.');
    }
    return task[field] === result ? null : {fields:{[field]:result},text:'Changed ' + field + ' from ' + (task[field] || 'unassigned') + ' to ' + result};
  }
  function applyListAction(ids, action, value, actor = defaultActor) {
    option(actor,owners,'user');
    if (!Array.isArray(ids) || !ids.length) throw new Error('Select one or more tasks.');
    const entries = sourceIndex();
    for (const id of ids) {
      const entry = entries.get(id);
      if (!entry || Boolean(entry.task.deletedAt) !== (action === 'restore')) throw new Error('Task is unavailable: ' + id);
    }
    const selection = ['delete','restore','project'].includes(action)
      ? selectTree(entries,ids,action) : new Map(ids.map(id => [id,id]));
    const at = now();
    const changes = [];
    for (const [id,rootId] of selection) {
      const {task,item} = entries.get(id);
      const parent = entries.get(task.parentId)?.task;
      if (action === 'restore' && parent?.deletedAt && !selection.has(parent.id)) throw new Error('Restore the parent task first.');
      if (action === 'project' && parent && !selection.has(parent.id) && parent.category !== value) throw new Error('Move the parent and its subtasks together.');
      const change = listChange(task,item,action,value,actor,at,rootId);
      if (change) changes.push({task,item,...change});
    }
    // Nothing above mutates stored rows. Rejected mixed-source selections never
    // partially update their earlier entries or append misleading history.
    for (const {task,item,fields,text,context,private:personal} of changes) {
      Object.assign(task,fields);
      if (personal) continue;
      stamp(task,action,text,actor,at,context);
      if (item) {
        if (item.status === 'Open' && fields.status && fields.status !== 'Open') item.status = 'In progress';
        item.updated = today();
        item.history.push(historyEvent(item.updated,actor + ' · ' + task.id + ' · ' + text,actor,at));
      }
    }
    if (changes.length) save();
    return changes.map(({task}) => task.id);
  }
  return {
    read, createImprovement, addTask, setTaskStatus, sendForReview, closeImprovement, reopenImprovement,
    createProjectTask, updateProductTask, setProductTaskStatus, updateSkuTask, applyListAction, createSubtask, recordTaskFileActivity
  };
}

// Arity is part of the wire contract. Callers cannot append a user identity.
const commandArity = Object.freeze({
  createImprovement:1, addTask:2, setTaskStatus:3, sendForReview:1, closeImprovement:2,
  reopenImprovement:1, createProjectTask:2, updateProductTask:2, setProductTaskStatus:2,
  updateSkuTask:3, applyListAction:3, createSubtask:2, recordTaskFileActivity:3
});

function validateWorkspace(payload) {
  const invalid = () => { throw new Error('The saved PLM workspace is invalid.'); };
  if (!payload || !Array.isArray(payload.improvements) || !Array.isArray(payload.productTasks)
      || !Number.isSafeInteger(payload.nextImprovement) || payload.nextImprovement < 1) invalid();
  const improvementIds = new Set(), taskIds = new Set();
  const checkTask = task => {
    if (!task || typeof task.id !== 'string' || !task.id || taskIds.has(task.id) || !taskStatuses.includes(task.status)) invalid();
    taskIds.add(task.id);
  };
  payload.productTasks.forEach(checkTask);
  for (const item of payload.improvements) {
    if (!item || typeof item.id !== 'string' || !/^IMP-\d+$/.test(item.id) || Number(item.id.slice(4)) >= payload.nextImprovement
        || improvementIds.has(item.id) || !improvementStatuses.includes(item.status)
        || !Array.isArray(item.tasks) || !Array.isArray(item.history)) invalid();
    improvementIds.add(item.id);
    item.tasks.forEach(checkTask);
  }
}

// A backend transaction owns durable storage and revision checks. The model
// never mutates its inputs or exposes a partially applied command.
export function createPlmImprovementWorkflow({payload, products, owners, actor, canReview = false, today, now}) {
  if (!Array.isArray(products) || !Array.isArray(owners)) throw new Error('A product catalogue and user directory are required.');
  let state = payload == null ? {nextImprovement:1,improvements:[],productTasks:[]} : structuredClone(payload);
  validateWorkspace(state);
  const operations = store => createTaskOperations({
    store, products, owners, today, now, save:() => {}, persistence:() => 'server',
    authenticated:true, actorId:actor, defaultActor:actor, canReview:canReview === true
  });
  return {
    read:() => operations(state).read(),
    snapshot:() => structuredClone(state),
    execute(method,args) {
      if (!actor || !owners.includes(actor)) throw new Error('An active workspace user is required.');
      if (typeof method !== 'string' || !Object.hasOwn(commandArity,method)) throw new Error('Unknown PLM command.');
      if (!Array.isArray(args) || args.length !== commandArity[method]) throw new Error('Invalid PLM command arguments.');
      if (typeof today !== 'function' || typeof now !== 'function') throw new Error('A service clock is required.');
      const draft = structuredClone(state);
      const commands = operations(draft);
      let result;
      if (method === 'recordTaskFileActivity') {
        const [id,summary,fileId] = args;
        if (typeof fileId !== 'string' || !fileId.trim() || fileId.length > 160) throw new Error('A valid file ID is required.');
        result = commands.recordTaskFileActivity(id,summary,actor,fileId);
      } else {
        result = commands[method](...args,actor);
      }
      state = draft;
      return result;
    }
  };
}
