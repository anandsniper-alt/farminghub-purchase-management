import {REVIEW_MODULES,stripReviewModule} from './review-sources.mjs';
import {reviewBundle} from './review-bundle.mjs';
import {GUIDE_POSES} from '../web/guide-poses.mjs';
import {readFileSync,writeFileSync,copyFileSync,mkdirSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {APP_VERSION} from '../shared/domain.mjs';
import {domesticPreviewState} from './prepare-domestic-preview.mjs';
import {readdirSync} from 'node:fs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),read=p=>readFileSync(join(root,p),'utf8');
if(JSON.parse(read('package.json')).version!==APP_VERSION)throw new Error('package.json and shared APP_VERSION must match before issuing a build.');
const strip=stripReviewModule;
const js=reviewBundle(REVIEW_MODULES,read).code;
const safe=s=>s.replace(/<\/script/gi,'<\\/script');
const domesticImages=Object.fromEntries(readdirSync(join(root,'web/assets/domestic-bom')).filter(n=>n.endsWith('.png')).map(n=>[n,'data:image/png;base64,'+readFileSync(join(root,'web/assets/domestic-bom',n)).toString('base64')]));
const domesticPreview=process.argv.includes('--domestic-preview');
const template=readFileSync(join(root,'templates/LAE_Item_Master_Upload_Template_v0.1.xlsx')).toString('base64');
const logo=readFileSync(join(root,'web/assets/farming-hub-logo.png')).toString('base64');
const logoData='data:image/png;base64,'+logo;
const guidePoses=structuredClone(GUIDE_POSES);for(const p of Object.values(guidePoses))p.src='data:image/png;base64,'+readFileSync(join(root,'web'+p.src)).toString('base64');
const html=`<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#204321"><title>Farming Hub · Purchase Management · PLM + Shipping + LAE Import clean review</title><link rel="icon" type="image/png" href="${logoData}"><style>${read('web/styles.css')}\n${read('web/theme.css')}\n${read('web/purchase-hubs.css')}\n${read('web/support.css')}\n${read('web/domestic.css')}
${read('web/scm.css')}</style></head><body><div id="app"><div class="boot">Preparing Farming Hub Purchase Management…</div></div><div id="modal-root"></div><div id="toast-root" aria-live="polite"></div><script>window.FH_GUIDE_POSES=${JSON.stringify(guidePoses)};window.FH_MODE='clean';window.FH_TEMPLATE_BASE64='${template}';window.FH_LOGO_URL='${logoData}';</script><script>${safe(read('web/jszip.min.js'))}</script><script>${safe(read('web/vendor/gsap-3.15.0.min.js'))}</script><script type="module">${safe(js)}</script></body></html>`;
const domesticBoot='window.FH_DOMESTIC_PRICE_TEMPLATE='+JSON.stringify(readFileSync(join(root,'templates/Domestic_Price_List_Template.xlsx')).toString('base64'))+';'+'window.FH_DOMESTIC_IMAGES='+safe(JSON.stringify(domesticImages))+';'+(domesticPreview?'window.FH_INITIAL_STATE='+safe(JSON.stringify(domesticPreviewState()))+';window.FH_REVIEW_STORE="fh-domestic-preview-v1";':'');
const scmPreview=process.argv.includes('--scm-preview');
let scmBoot='';
if(scmPreview){
 const {scmPreviewState}=await import('./prepare-scm-preview.mjs');
 const base=safe(JSON.stringify(scmPreviewState()));
 const cycles=safe(JSON.stringify(scmPreviewState(undefined,{tenCycles:true})));
 scmBoot='window.FH_SCM_CYCLES=location.pathname.endsWith("/index.html");window.FH_INITIAL_STATE=window.FH_SCM_CYCLES?'+cycles+':'+base+';window.FH_REVIEW_STORE=window.FH_SCM_CYCLES?"fh-import-scm-ten-cycles-v1":"fh-import-scm-preview-v2";';
}
const outputHtml=html.replace('<script>window.FH_GUIDE_POSES=', '<script>'+domesticBoot+scmBoot+'window.FH_GUIDE_POSES=');
const out=join(root,scmPreview?'test-output/LAE_Import_SCM_Preview.html':domesticPreview?'test-output/Domestic_BOM_Preview.html':'Farming_Hub_Purchase_Management_Clean_Review.html');mkdirSync(dirname(out),{recursive:true});writeFileSync(out,outputHtml);console.log('Built '+out+' ('+Buffer.byteLength(outputHtml)+' bytes)');if(process.argv.includes('--deliver'))copyFileSync(out,resolve(root,'..',`Farming_Hub_Purchase_Management_Clean_v${APP_VERSION}.html`));
