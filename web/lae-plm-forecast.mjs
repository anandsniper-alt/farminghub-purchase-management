export function createLaePlmForecastUI({context,api,esc,head,button,render}){
 let request=null;

 function clear(){request=null;}

 function load(account){
  const current={account,status:'loading'};
  request=current;
  current.promise=api('/lae-plm-forecast').then(data=>{
   if(request!==current)return;
   if(!Array.isArray(data.items)||(!data.source&&data.items.length))throw new Error('The forecast response is incomplete.');
   current.data=data;
   current.status='ready';
  }).catch(error=>{
   if(request!==current)return;
   current.status='error';
   current.message=error.message;
  }).finally(()=>{
   if(request===current&&['lae-plm','plm-complaints'].includes(context().ui.view))render();
  });
 }

 function page(){
  const {ui,user,state,sandbox,plmImprovementsDemo}=context();
  const tracker=plmImprovementsDemo?'<a class="button primary" href="#/plm-improvements">Task Manager</a>':'';
  const heading=head('LAE Division','PLM','Browse the forecast model register and open technical product records.',tracker+'<a class="button" href="#/plm">Technical products</a><a class="button" href="#/plm-complaints">Product complaints</a>');
  const refresh=sandbox?'':button('Refresh forecast','plm-forecast-refresh',{},'small ghost');
  let catalog;
  if(sandbox){
   catalog=globalThis.window?.FH_PLM_FORECAST_CATALOG;
   if(!catalog)return heading+'<p class="panel">The forecast register is available in the signed-in purchase application.</p>';
  }else{
   const account=JSON.stringify([user.id,user.role,user.scopes]);
   if(request?.account!==account)load(account);
   if(request.status==='loading')return heading+'<p role="status">Loading forecast models…</p>';
   if(request.status==='error')return heading+'<div class="panel"><h2>Forecast unavailable</h2><p role="alert">'+esc(request.message)+'</p>'+refresh+'</div>';
   catalog=request.data;
  }
  const {source,items}=catalog;
  if(!source)return heading+'<div class="panel"><h2>Forecast models</h2><p>No forecast workbook has been loaded.</p>'+refresh+'</div>';
  const query=(ui.search||'').trim().toLowerCase();
  const fields=['code','name','category','engine','grade','skuStatus'];
  const rows=query?items.filter(item=>fields.some(key=>String(item[key]??'').toLowerCase().includes(query))):items;
  const byCode=new Map();
  for(const base of state.bases){
   if(base.scope==='LAE_IMPORT'&&base.code&&!(sandbox&&base.demo))byCode.set(base.code,byCode.has(base.code)?null:base);
  }
  function product(item){
   const taskLink=plmImprovementsDemo&&(sandbox?plmImprovementsDemo.hasProduct(item.code):Boolean(item.category&&item.code))?`<a class="small" href="#/plm-improvements?product=${esc(encodeURIComponent(item.code))}">NPD tasks</a>`:'';
   const base=byCode.get(item.code);
   const complaintLink='<a class="small" href="#/plm-complaints?'+(base?'base='+esc(encodeURIComponent(base.id)):'code='+esc(encodeURIComponent(item.code)))+'">Complaints</a>';
   const technicalLink=base?'<a href="#/product/'+esc(encodeURIComponent(base.id))+'">Open technical product</a>':byCode.has(item.code)?'Multiple technical matches':sandbox?'No local technical match':'Forecast only';
   return technicalLink+(taskLink?'<div>'+taskLink+'</div>':'')+'<div>'+complaintLink+'</div>';
  }
  const headers=['Model code','Model name','Product category','Engine / specification','Grade','Source SKU status','Source row','Technical product'];
  const value=v=>v==null||v===''?'—':esc(String(v));
  return heading+'<section class="panel"><div class="toolbar"><div><h2>Forecast models</h2><p class="sub">'+esc(source.fileName)+' · '+esc(source.sheet)+'</p></div>'+refresh+'</div>'+
   '<div class="toolbar"><label class="filters">Search forecast models <input id="view-search" type="search" value="'+esc(ui.search||'')+'" placeholder="Code, name, category, engine, grade or SKU status"></label><span role="status">'+rows.length+' of '+items.length+' models</span></div>'+
   '<div class="table-wrap" role="region" aria-label="Forecast model register" tabindex="0"><table><thead><tr>'+headers.map(label=>'<th scope="col">'+label+'</th>').join('')+'</tr></thead><tbody>'+
   (rows.map(item=>'<tr>'+[...fields,'sourceRow'].map(key=>'<td>'+value(item[key])+'</td>').join('')+'<td>'+product(item)+'</td></tr>').join('')||'<tr><td colspan="8">'+(items.length?'No models match your search.':'The source sheet contains no models.')+'</td></tr>')+
   '</tbody></table></div></section>';
 }
 function catalog(){
  const {sandbox,user}=context();
  if(sandbox)return globalThis.window?.FH_PLM_FORECAST_CATALOG;
  const account=JSON.stringify([user.id,user.role,user.scopes]);
  if(request?.account!==account)load(account);
  return request?.data;
 }
 async function loadCatalog(){
  const {sandbox,user}=context();
  if(sandbox)return globalThis.window?.FH_PLM_FORECAST_CATALOG;
  const account=JSON.stringify([user.id,user.role,user.scopes]);
  if(request?.account!==account||request.status==='error')load(account);
  const current=request;
  await current.promise;
  if(request!==current)throw new Error('Reopen the product list for the current account.');
  if(current.status!=='ready')throw new Error(current.message||'The forecast register is unavailable.');
  return current.data;
 }
 return {page,clear,catalog,loadCatalog};
}
