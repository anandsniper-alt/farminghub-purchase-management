import {createHash, randomUUID} from 'node:crypto';
import {RuleError, UPLOAD_EXTENSIONS, canCreate, canProductApprove, scopeAllowed} from '../shared/domain.mjs';
import {createPlmImprovementWorkflow} from '../shared/plm-improvements-workflow.mjs';
import {imageType} from './development-requests.mjs';
import {canonicalRequest} from './store.mjs';
import {readPlmForecast} from './lae-plm-forecast.mjs';

const maxFiles = 8;
const maxBytes = 10 * 1024 * 1024;
export const PLM_UPLOAD_BODY_LIMIT = maxFiles * Math.ceil(maxBytes / 3) * 4 + 65536;
const fileColumns = 'id, category, task_id AS taskId, name, size, added_at AS addedAt, added_by AS addedBy';
const businessDate = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Kolkata', year:'numeric', month:'2-digit', day:'2-digit'});
const fail = message => { throw new RuleError(message); };
const canWrite = actor => canCreate(actor, 'LAE_IMPORT') || canProductApprove(actor);

export function assertPlmWorkAccess(actor, write = false) {
  if (!scopeAllowed(actor, 'LAE_IMPORT') || (write && !canWrite(actor))) {
    throw new RuleError('LAE Import ' + (write ? 'edit permission' : 'access') + ' is required.', 'FORBIDDEN');
  }
}

function ensureSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS lae_plm_work (
      id INTEGER PRIMARY KEY CHECK(id = 1), revision INTEGER NOT NULL, payload TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS lae_plm_work_events (
      revision INTEGER PRIMARY KEY, actor_id TEXT NOT NULL, actor_name TEXT NOT NULL, at TEXT NOT NULL,
      request_id TEXT NOT NULL, digest TEXT NOT NULL, access TEXT NOT NULL, method TEXT NOT NULL,
      details TEXT NOT NULL, result TEXT NOT NULL, UNIQUE(actor_id, request_id)
    );
    CREATE TRIGGER IF NOT EXISTS lae_plm_work_events_no_update BEFORE UPDATE ON lae_plm_work_events
      BEGIN SELECT RAISE(ABORT, 'PLM events are append-only'); END;
    CREATE TRIGGER IF NOT EXISTS lae_plm_work_events_no_delete BEFORE DELETE ON lae_plm_work_events
      BEGIN SELECT RAISE(ABORT, 'PLM events are append-only'); END;
    CREATE TABLE IF NOT EXISTS lae_plm_work_files (
      id TEXT PRIMARY KEY, category TEXT NOT NULL, task_id TEXT NOT NULL, name TEXT NOT NULL,
      size INTEGER NOT NULL, sha256 TEXT NOT NULL, added_at TEXT NOT NULL, added_by TEXT NOT NULL,
      body BLOB NOT NULL, removed_at TEXT
    );
    CREATE INDEX IF NOT EXISTS lae_plm_work_files_project ON lae_plm_work_files(category) WHERE removed_at IS NULL;
    CREATE INDEX IF NOT EXISTS lae_plm_work_files_task ON lae_plm_work_files(task_id) WHERE removed_at IS NULL;
  `);
}

function hasSchema(db) {
  return Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='lae_plm_work'").get());
}

function savedWorkspace(db) {
  const row = hasSchema(db) && db.prepare('SELECT revision, payload FROM lae_plm_work WHERE id=1').get();
  return row ? {revision:row.revision, payload:JSON.parse(row.payload)} : {revision:0, payload:undefined};
}

function context(store, actor, saved, at = new Date()) {
  const forecast = readPlmForecast(store, actor.id);
  const products = forecast.items.map(({code, name, category}) => ({code, name, category}));
  // Read only the user directory from the purchase workspace. Login email and credentials stay private.
  const users = store.db.prepare(`SELECT j.value AS profile FROM workspace w, json_each(w.payload,'$.users') j
    JOIN accounts a ON a.id = json_extract(j.value,'$.id') AND a.active=1 WHERE w.id=1`).all()
    .map(({profile}) => JSON.parse(profile)).filter(user => scopeAllowed(user, 'LAE_IMPORT'));
  const people = users.map(({id, name}) => ({id, name}));
  const owners = users.filter(canWrite).map(user => user.id);
  const canReview = canProductApprove(actor);
  const workflow = createPlmImprovementWorkflow({payload:saved.payload, products, owners, actor:actor.id,
    canReview, today:() => businessDate.format(at), now:() => at.toISOString()});
  return {workflow, products, people, owners, canReview, catalogRevision:forecast.revision};
}

function execute(workflow, method, args) {
  if (!Array.isArray(args)) fail('Provide command arguments.');
  try { return workflow.execute(method, args) ?? null; }
  catch (error) {
    if (error instanceof RuleError) throw error;
    throw new RuleError(error.message || 'Invalid PLM command.', error.status === 403 || error.code === 'FORBIDDEN' ? 'FORBIDDEN' : 'VALIDATION');
  }
}

function projectTasks(state, products) {
  const result = new Map(state.productTasks.map(task => [task.id, task.category]));
  const categories = new Map(products.map(product => [product.code, product.category]));
  for (const item of state.improvements) {
    for (const task of item.tasks) result.set(task.id, categories.get(item.code) ?? item.category ?? '');
  }
  return result;
}

function projectName(category) {
  if (typeof category !== 'string' || !category.trim() || category.length > 240) fail('Select a valid project.');
  return category;
}

function decodedFiles(files) {
  if (!Array.isArray(files) || !files.length || files.length > maxFiles) fail('Select between 1 and 8 files.');
  return files.map(file => {
    const name = file?.name, base64 = file?.base64;
    if (typeof name !== 'string' || !name.isWellFormed() || !name.trim() || name !== name.trim() || name.length > 180 ||
        /[<>:"/\\|?*\u0000-\u001f\u007f]/u.test(name) || /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/iu.test(name) ||
        !name.includes('.') || !UPLOAD_EXTENSIONS.includes(name.split('.').at(-1).toLowerCase())) fail('Unsupported attachment filename.');
    if (typeof base64 !== 'string' || !base64 || base64.length > Math.ceil(maxBytes / 3) * 4 || base64.length % 4 ||
        !/^[A-Za-z0-9+/]*={0,2}$/.test(base64)) fail('Provide a nonempty file up to 10 MiB with valid base64 encoding.');
    const bytes = Buffer.from(base64, 'base64');
    if (bytes.length > maxBytes || bytes.toString('base64') !== base64) fail('Invalid file size or encoding.');
    const extension = name.split('.').at(-1).toLowerCase();
    if (['png','jpg','jpeg','webp'].includes(extension) && imageType(bytes) !== 'image/' + (extension === 'jpg' ? 'jpeg' : extension)) {
      fail('An attachment does not match its image format.');
    }
    return {name, bytes, sha256:createHash('sha256').update(bytes).digest('hex')};
  });
}

export class PlmWorkStore {
  constructor(store) { this.store = store; this.db = store.db; }

  actor(id, write = false) {
    const actor = this.store.userProfile(id);
    if (!this.db.prepare('SELECT 1 FROM accounts WHERE id=? AND active=1').get(id)) {
      throw new RuleError('Active account required.', 'FORBIDDEN');
    }
    assertPlmWorkAccess(actor, write);
    return actor;
  }

  workspace(id) {
    const actor = this.actor(id);
    const saved = savedWorkspace(this.db);
    const {workflow, ...directory} = context(this.store, actor, saved);
    const fileProjects = saved.revision ? this.db.prepare(`SELECT DISTINCT category FROM lae_plm_work_files
      WHERE task_id='' AND removed_at IS NULL ORDER BY category`).all().map(row => row.category) : [];
    return {revision:saved.revision, ...directory, fileProjects, actor:id, canWrite:canWrite(actor), state:workflow.read()};
  }

  change(id, input, requestId, method, details, apply) {
    if (typeof requestId !== 'string' || !/^[a-zA-Z0-9_-]{12,120}$/.test(requestId)) fail('A valid request ID is required.');
    if (!Number.isSafeInteger(input?.expectedRevision) || input.expectedRevision < 0) fail('The current workspace revision is required.');
    const digest = createHash('sha256').update(canonicalRequest([method, details])).digest('hex');
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const actor = this.actor(id, true);
      const access = JSON.stringify([actor.role, [...actor.scopes].sort()]);
      ensureSchema(this.db);
      const prior = this.db.prepare('SELECT revision, digest, access, result FROM lae_plm_work_events WHERE actor_id=? AND request_id=?').get(id, requestId);
      if (prior) {
        if (digest !== prior.digest) throw new RuleError('This request ID was used for different content.', 'CONFLICT');
        if (access !== prior.access) throw new RuleError('Account permissions changed. Refresh the workspace.', 'FORBIDDEN');
        this.db.exec('COMMIT');
        return {revision:prior.revision, result:JSON.parse(prior.result), replayed:true};
      }
      const saved = savedWorkspace(this.db);
      if (saved.revision !== input.expectedRevision) throw new RuleError('The PLM workspace changed. Refresh before saving.', 'CONFLICT');
      const at = new Date(), model = context(this.store, actor, saved, at);
      if (input.expectedCatalogRevision !== undefined && model.catalogRevision !== input.expectedCatalogRevision) {
        throw new RuleError('The PLM forecast catalog changed. Refresh before saving.', 'CONFLICT');
      }
      const result = apply(model, at.toISOString());
      const revision = saved.revision + 1;
      this.db.prepare(`INSERT INTO lae_plm_work(id, revision, payload) VALUES(1,?,?)
        ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,payload=excluded.payload`).run(revision, JSON.stringify(model.workflow.snapshot()));
      this.db.prepare('INSERT INTO lae_plm_work_events VALUES(?,?,?,?,?,?,?,?,?,?)').run(revision, id, actor.name, at.toISOString(),
        requestId, digest, access, method, JSON.stringify(details), JSON.stringify(result));
      this.db.exec('COMMIT');
      return {revision, result};
    } catch (error) { this.db.exec('ROLLBACK'); throw error; }
  }

  command(id, input, key) {
    this.actor(id, true);
    if (typeof input?.method !== 'string' || input.method === 'recordTaskFileActivity' || !Array.isArray(input.args)) fail('Invalid task command.');
    return this.change(id, input, key, 'command:' + input.method, input.args,
      ({workflow}) => execute(workflow, input.method, input.args));
  }

  upload(id, input, key) {
    this.actor(id, true);
    const category = projectName(input?.category), taskId = input?.taskId;
    if (typeof taskId !== 'string' || taskId.length > 120) fail('Select a valid task.');
    const files = decodedFiles(input.files);
    const details = {category, taskId, files:files.map(({name, sha256}) => ({name, sha256}))};
    return this.change(id, input, key, 'files:add', details, ({workflow, products}, addedAt) => {
      if (!taskId && !products.some(product => product.category === category)) fail('Select a current forecast project.');
      if (taskId && projectTasks(workflow.read(), products).get(taskId) !== category) fail('Select an active task in this project.');
      const insert = this.db.prepare(`INSERT INTO lae_plm_work_files(id,category,task_id,name,size,sha256,added_at,added_by,body)
        VALUES(?,?,?,?,?,?,?,?,?)`);
      return files.map(({name, bytes, sha256}) => {
        const fileId = randomUUID(), size = bytes.length;
        insert.run(fileId, category, taskId, name, size, sha256, addedAt, id, bytes);
        if (taskId) execute(workflow, 'recordTaskFileActivity', [taskId, 'Added file: ' + name, fileId]);
        return {id:fileId, category, taskId, name, size, addedAt, addedBy:id};
      });
    });
  }

  listFiles(id, category) {
    const actor = this.actor(id);
    projectName(category);
    if (!hasSchema(this.db)) return [];
    const {workflow, products} = context(this.store, actor, savedWorkspace(this.db));
    const taskIds = [...projectTasks(workflow.read(), products)].filter(([, project]) => project === category).map(([taskId]) => taskId);
    return this.db.prepare(`SELECT ${fileColumns} FROM lae_plm_work_files
      WHERE removed_at IS NULL AND ((task_id='' AND category=?) OR task_id IN (SELECT value FROM json_each(?)))
      ORDER BY added_at DESC, name, id`).all(category, JSON.stringify(taskIds)).map(row => ({...row, category}));
  }

  fileMetadata(fileId, category, model) {
    projectName(category);
    const row = hasSchema(this.db) && this.db.prepare(`SELECT ${fileColumns} FROM lae_plm_work_files WHERE id=? AND removed_at IS NULL`).get(fileId);
    if (!row || (row.taskId ? projectTasks(model.workflow.read(), model.products).get(row.taskId) : row.category) !== category) {
      throw new RuleError('File unavailable in this project.', 'NOT_FOUND');
    }
    return {...row, category};
  }

  download(id, fileId, category) {
    const actor = this.actor(id);
    const row = this.fileMetadata(fileId, category, context(this.store, actor, savedWorkspace(this.db)));
    const {body} = this.db.prepare('SELECT body FROM lae_plm_work_files WHERE id=?').get(fileId);
    return {...row, bytes:Buffer.from(body)};
  }

  remove(id, input, key) {
    this.actor(id, true);
    const category = projectName(input?.category), fileId = input?.id;
    if (typeof fileId !== 'string' || fileId.length > 100) fail('Select a file.');
    return this.change(id, input, key, 'files:remove', {category, id:fileId}, (model, at) => {
      const row = this.fileMetadata(fileId, category, model);
      if (row.taskId) execute(model.workflow, 'recordTaskFileActivity', [row.taskId, 'Removed file: ' + row.name, fileId]);
      this.db.prepare('UPDATE lae_plm_work_files SET removed_at=? WHERE id=?').run(at, fileId);
      return row;
    });
  }
}
