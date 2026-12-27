/* Offline tests: load the actual entry point; DOM/storage/cookies/navigation
   are mocked. Never imports the live tag or transmits a request. */
const assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(process.argv[2]||__dirname+'/../scripts/analytics.js','utf8');
const key='granthana.analytics-consent.v1', denyKey=key+'.denied';
function fixture({prefs=new Map(), tab=new Map(), localWrite=true, localRemove=true, localRead=true, tabWrite=true, tabRemove=true, href='https://callmekessblanco.github.io/granthana/?utm_source=linkedin&utm_medium=social&other=ordinary#section'}={}){
  const tree=[],hits=[],writes=[],reloads=[],events={};
  const create=tag=>{const obj={tag,textContent:'',style:{},setAttribute(k,v){this[k]=v},focus(){},append(){},addEventListener(k,f){this[k]=f}};tree.push(obj);return obj;};
  const main=create('main');main.before=()=>{};
  const location=new URL(href);location.reload=()=>{reloads.push(true)};
  const storage=(data,read,write,remove)=>({
    getItem(k){if(!(typeof read==='function'?read():read))throw Error('read unavailable');return data.get(k)??null},
    setItem(k,v){if(!(typeof write==='function'?write():write))throw Error('write unavailable');data.set(k,v)},
    removeItem(k){if(!(typeof remove==='function'?remove():remove))throw Error('remove unavailable');data.delete(k)}
  });
  const localStorage=storage(prefs,localRead,localWrite,localRemove), sessionStorage=storage(tab,true,tabWrite,tabRemove);
  const document={
    createElement:create,createTextNode(){},referrer:'https://example.org/normal?other=ordinary',
    querySelector(s){return s==='main'?main:null},head:{append:n=>hits.push(n)},body:create('body'),
    get cookie(){return 'granthana_ga=fixture; granthana_ga_FIXTURE=fixture; unrelated=fixture'},
    set cookie(v){writes.push(v)}
  };
  const window={addEventListener:(k,f)=>{events[k]=f}};
  const context={URL,location,document,window,localStorage,sessionStorage};
  vm.runInNewContext(source,context,{filename:'analytics.js'});
  return {hits,writes,reloads,events,localStorage,sessionStorage,
    get disabled(){return Object.entries(window).find(([k])=>k.startsWith('ga-disable-'))?.[1]},
    get notice(){return tree.find(t=>t.role==='status')?.textContent},
    get queue(){return (window.dataLayer||[]).map(a=>Array.from(a))},
    act:t=>tree.find(x=>x.tag==='button'&&x.textContent===t).click(),
    slot:(key,area=localStorage)=>events.storage({key,storageArea:area})};
}
const fresh=fixture();
assert.equal(fresh.hits.length,0);assert.equal(fresh.disabled,true);
fresh.act('Allow analytics');assert.equal(fresh.hits.length,1);
assert.equal(fresh.hits[0].referrerPolicy,'no-referrer');
assert.equal(fresh.queue.find(a=>a[0]==='set')[1].page_location,'https://callmekessblanco.github.io/granthana/?utm_source=linkedin&utm_medium=social');
assert.equal(fresh.queue.find(a=>a[0]==='set')[1].page_referrer,'https://example.org/');
fresh.act('Decline analytics');assert.equal(fresh.localStorage.getItem(key),'no');assert.equal(fresh.disabled,true);
assert.equal(fresh.reloads.length,1);assert.deepEqual(fresh.writes,[
  'granthana_ga=; Max-Age=0; Path=/granthana/; Secure; SameSite=Lax',
  'granthana_ga_FIXTURE=; Max-Age=0; Path=/granthana/; Secure; SameSite=Lax'
]);
{
 const prefs=new Map([[key,'yes']]); let writable=true; const page=fixture({prefs,localWrite:()=>writable});
 assert.equal(page.hits.length,1);writable=false;page.act('Decline analytics');assert.equal(prefs.has(key),false);assert.equal(page.reloads.length,1);
 assert.equal(fixture({prefs,localWrite:false}).hits.length,0);
}
{
 const prefs=new Map([[key,'yes']]), tab=new Map();const failure={prefs,localWrite:false,localRemove:false};
 let writable=true;const page=fixture({prefs,tab,localWrite:()=>writable,localRemove:()=>writable});
 assert.equal(page.hits.length,1);writable=false;page.act('Decline analytics');
 assert.equal(page.disabled,true);assert.equal(page.reloads.length,0);assert.equal(tab.get(denyKey),'1');assert.match(page.notice,/off in this tab/);
 assert.equal(fixture({...failure,tab}).hits.length,0);
 assert.equal(fixture(failure).hits.length,0); // a fresh context fails closed while storage remains read-only
 assert.equal(fixture({prefs}).hits.length,1); // only the hard case: storage recovered elsewhere but old permission was never removed
 const restored=fixture({prefs,tab});restored.act('Allow analytics');assert.equal(tab.has(denyKey),false);assert.equal(restored.hits.length,1);
}
{
 const prefs=new Map([[key,'yes']]), tab=new Map();
 let writable=true;const page=fixture({prefs,tab,localWrite:()=>writable,localRemove:()=>writable,tabWrite:false});
 assert.equal(page.hits.length,1);writable=false;page.act('Decline analytics');assert.equal(page.disabled,true);assert.equal(page.reloads.length,0);assert.equal(tab.size,0);
 assert.match(page.notice,/off on this page/);assert.equal(prefs.get(key),'yes'); // stale data remains; page warns instead of silently reloading
}
{
 const page=fixture({localWrite:false});page.act('Allow analytics');
 assert.equal(page.hits.length,0);assert.equal(page.disabled,true);assert.match(page.notice,/did not save/);
 const noRead=fixture({prefs:new Map([[key,'yes']]),localRead:false});assert.equal(noRead.hits.length,0);
}
{
 const prefs=new Map([[key,'yes']]);const left=fixture({prefs}), right=fixture({prefs});
 right.slot(key,right.sessionStorage);right.slot(key+'.check.synthetic');assert.equal(right.reloads.length,0);
 assert.deepEqual([...prefs.keys()],[key]); // no probe persisted on normal storage
 left.act('Decline analytics');right.slot(key);
 assert.equal(right.disabled,true);assert.equal(right.reloads.length,1);assert.equal(fixture({prefs}).hits.length,0);
}
{
 const prefs=new Map([[key,'yes']]);let readable=true;
 const background=fixture({prefs,localRead:()=>readable});
 assert.equal(background.hits.length,1);
 readable=false;background.slot(key);
 assert.equal(background.disabled,true);assert.equal(background.reloads.length,0);
 assert.match(background.notice,/did not confirm/);
}
console.log('PASS: normal opt-in/withdrawal; prefix cookie cleanup; current URL/referrer redaction unchanged; verified stale yes removal; tab-only negative fallback and fresh-context read-only boot guard; all-storage failure with no reload; opt-in write/read failures; cross-tab withdrawal event.');

{
 const url='https://callmekessblanco.github.io/granthana/pages/lab-diaries/a-letter-from-next-year.html?utm_source=instagram&utm_medium=social';
 const ig=fixture({href:url+'&igsh=discard#letter'});
 assert.equal(ig.hits.length,0);
 ig.act('Allow analytics');
 assert.equal(ig.queue.find(a=>a[0]==='set')[1].page_location,url);
}
