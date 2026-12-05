import {createPlmImprovementsDemoUI} from './plm-improvements-demo.mjs';

const apiRoot='/lae-plm';
const methods={
  createImprovement:1, createProjectTask:2, updateProductTask:2, setProductTaskStatus:2,
  addTask:2, setTaskStatus:3, updateSkuTask:3, createSubtask:2, applyListAction:3,
  sendForReview:1, closeImprovement:2, reopenImprovement:1,
};

function encodeFile(file) {
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onerror=()=>reject(new Error('Could not read '+file.name+'. Choose the file again.'));
    reader.onload=()=>resolve({name:file.name,base64:String(reader.result).split(',')[1]});
    reader.readAsDataURL(file);
  });
}

export function createLivePlmSource({api,account,currentAccount,onAuthError,fetchFile=globalThis.fetch,requestId=()=>crypto.randomUUID()}) {
  let workspace=null, version=0, pending=null, uncertain=null, stale=false, disposed=false;
  const accountHeaders={'X-PLM-Account':account};
  const valid=()=>!disposed && currentAccount()===account;
  function check() {
    if (!valid()) throw new Error('The signed-in account changed. Reopen Task Manager.');
  }
  function handleAuth(e) {
    if ([401,403].includes(e.status) && valid()) {
      // A revoked role or expired session must invalidate all cached task and file data.
      workspace=null;
      onAuthError?.(e);
    }
    return e;
  }
  async function load() {
    check();
    const ticket=++version;
    let next;
    try {next=await api(apiRoot+'/workspace',{cache:'no-store',headers:accountHeaders});}
    catch(e){throw handleAuth(e);}
    check();
    if (next.actor!==account) {
      const error=new Error('The signed-in account changed. Reopen Task Manager.');
      error.status=401;
      throw handleAuth(error);
    }
    if (!Number.isSafeInteger(next.revision)||!Array.isArray(next.state?.productTasks)||!Array.isArray(next.state?.improvements)||
        !Array.isArray(next.state?.products)||!Array.isArray(next.state?.owners)||!Array.isArray(next.state?.costCentres)) {
      throw new Error('The server returned an incomplete PLM workspace. Refresh to try again.');
    }
    if(ticket===version){workspace=next;stale=false;}
    return next;
  }
  async function write(path,fields) {
    check();
    if (!workspace?.canWrite) throw new Error('Your account has read-only access.');
    if (pending) throw new Error('A PLM save is in progress.');
    const body=JSON.stringify({expectedRevision:workspace.revision,expectedCatalogRevision:workspace.catalogRevision,...fields});
    if (uncertain && (uncertain.path!==path||uncertain.body!==body))
      throw new Error('Retry the previous save with the same entries, or refresh and check the shared record.');
    if (stale) throw new Error('Refresh the shared workspace and check the current record before editing.');
    const attempt=uncertain||{path,body,id:requestId()};
    pending=attempt;
    try {
      let receipt;
      try {
        receipt=await api(apiRoot+path,{method:'POST',headers:{...accountHeaders,'Idempotency-Key':attempt.id},body,timeoutMs:45000});
      } catch(e) {
        check();
        if (!e.status || e.status>=500) {
          uncertain=attempt;
          throw new Error('The save could not be confirmed. Retry with the same entries, or refresh and check the shared record.');
        }
        uncertain=null;
        if (e.status===409) {
          stale=true;
          throw new Error('Another change was saved first. Your entries are still here. Refresh and review the current record before saving again.');
        }
        throw handleAuth(e);
      }
      check();
      uncertain=null;
      try {await load();}
      catch(e){
        check();
        if(!workspace)throw e;
        stale=true;
        // The POST receipt confirms the save. Do not turn a refresh failure into a second write.
        workspace={...workspace,revision:receipt.revision};
      }
      return receipt.result;
    } finally {pending=null;}
  }
  const model={read:()=>workspace.state};
  for (const [method,count] of Object.entries(methods))
    model[method]=(...args)=>write('/commands',{method,args:args.slice(0,count)});
  const fileStore={
    async list(category){
      check();
      try{
        const r=await api(apiRoot+'/files?'+new URLSearchParams({category}),{cache:'no-store',headers:accountHeaders});
        check();
        return r.files;
      }catch(e){throw handleAuth(e);}
    },
    async getFile(id,category){
      check();
      const response=await fetchFile('/api'+apiRoot+'/files/'+encodeURIComponent(id)+'?'+new URLSearchParams({category}),
        {credentials:'same-origin',cache:'no-store',headers:accountHeaders});
      check();
      if (!response.ok) {
        const e=new Error('File download failed ('+response.status+'). Refresh the file list.');
        e.status=response.status;
        throw handleAuth(e);
      }
      const disposition=response.headers.get('Content-Disposition')||'';
      const encoded=disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
      let name=disposition.match(/filename="([^"]+)"/i)?.[1]||'attachment';
      if(encoded)try{name=decodeURIComponent(encoded);}catch{}
      const blob=await response.blob();
      check();
      return {name,blob};
    },
    async addFiles(category,taskId,selected){
      const files=Array.from(selected);
      if(!files.length||files.length>8||files.some(f=>!f.size||f.size>10*1024*1024))
        throw new Error('Choose 1–8 nonempty files of up to 10 MB each.');
      if(files.some(f=>!/[.](pdf|png|jpe?g|webp|txt|docx|xlsx|csv|eml)$/i.test(f.name)))
        throw new Error('Choose a supported file type.');
      const payload=await Promise.all(files.map(encodeFile));
      return write('/files',{category,taskId,files:payload});
    },
    removeFile:(id,category)=>write('/files/remove',{category,id}),
  };
  return {
    model,fileStore,load,
    async refresh(){await load();uncertain=null;},
    policy:()=>workspace,stale:()=>stale,busy:()=>Boolean(pending),
    dispose(){disposed=true;version++;workspace=null;uncertain=null;},
  };
}

export async function openLivePlmWorkspace(options) {
  const source=createLivePlmSource(options);
  await source.load();
  const view=createPlmImprovementsDemoUI({...options, model:source.model,fileStore:source.fileStore,
    policy:source.policy,refreshSource:source.refresh,stale:source.stale});
  return {...view,dispose(){view.dispose();source.dispose();}};
}
