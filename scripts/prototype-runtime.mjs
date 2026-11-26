// Loads the original UR GURU admin prototype app from
// PROTOTYPE/MergedScreens2.html into JSDOM so their real rendering code can be
// snapshotted and their clicks recorded. Used by generate-exact-screens.mjs.
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { JSDOM, VirtualConsole } from 'jsdom';

export const root = resolve(import.meta.dirname, '..');
export const prototypeRoot = resolve(root, '..', 'PROTOTYPE');

const PAYLOADS = {
  admin: /<script type="application\/octet-stream" id="admin-html">([\s\S]*?)<\/script>/,
};

const J = JSON.stringify;

/** How the prototype app is driven. */
export const ROLES = {
  admin: {
    // Signing out shows the login screen without resetting `page`, so check what is visible.
    current: "(!session||!document.getElementById('login-screen').classList.contains('hidden'))?'AD-LOGIN':page",
    // 'roles' (Roles & Permissions) is fully designed in the prototype (renderRoles) but its allowed()
    // check blocks it from every role, so it is opened by rendering the page directly.
    go: (id) =>
      id === 'AD-LOGIN' ? 'showLogin()'
      : id === 'roles' ? `(role='super',session||showWorkspace(),navigate('overview',false),page='roles',renderNav(),renderPage(),notifyAdmin(),document.getElementById('toasts').innerHTML='')`
      : `(role='super',session||showWorkspace(),navigate(${J(id)},false))`,
    backFns: ['adminGoBack'],
  },
};

let merged;
const sources = {};
export async function roleSource(role) {
  merged ??= await readFile(resolve(prototypeRoot, 'MergedScreens2.html'), 'utf8');
  if (!sources[role]) {
    const payload = merged.match(PAYLOADS[role])?.[1]?.trim();
    if (!payload) throw new Error(`${role} payload missing from MergedScreens2.html`);
    sources[role] = Buffer.from(payload, 'base64').toString('utf8');
  }
  return sources[role];
}

/** The merged shell's window.urGuruDemo helper, which the admin app calls via parent. */
function shellDemoHelper() {
  const start = merged.indexOf('const demoKey=');
  const end = merged.indexOf('</script>', start);
  if (start < 0 || end < 0) throw new Error('urGuruDemo helper missing from MergedScreens2.html');
  return merged.slice(start, end).replace('window.urGuruDemo=', 'fakeParent.urGuruDemo=');
}

const harness = (start) => `<script>
window.__UR_GURU_LANGUAGE__='en';window.__UR_GURU_MODE__='desktop';window.__UR_GURU_START_SCREEN__=${J(start)};window.__UR_GURU_EMBEDDED__=true;
window.__msgs=[];
(function(){
  var fakeParent={postMessage:function(d){window.__msgs.push(d)}};
  ${shellDemoHelper()}
  try{Object.defineProperty(window,'parent',{configurable:true,get:function(){return fakeParent}})}catch(e){}
  var FIXED=Date.parse('2026-11-26T09:41:00+05:30'),RealDate=Date;
  var FixedDate=function(){var a=[].slice.call(arguments);if(!(this instanceof FixedDate))return new RealDate(FIXED).toString();return a.length?new (Function.prototype.bind.apply(RealDate,[null].concat(a)))():new RealDate(FIXED)};
  FixedDate.prototype=RealDate.prototype;FixedDate.now=function(){return FIXED};FixedDate.parse=RealDate.parse;FixedDate.UTC=RealDate.UTC;window.Date=FixedDate;
  var seed=20261126;Math.random=function(){seed=(seed*1664525+1013904223)%4294967296;return seed/4294967296};
  var timers=new Map(),next=1;
  window.setTimeout=function(fn,d){var a=[].slice.call(arguments,2);var id=next++;timers.set(id,{fn:fn,a:a,d:+d||0});return id};
  window.clearTimeout=function(id){timers.delete(id)};
  window.setInterval=function(){return 0};window.clearInterval=function(){};
  window.requestAnimationFrame=function(fn){return window.setTimeout(fn,16)};window.cancelAnimationFrame=window.clearTimeout;
  window.__clearTimers=function(){timers.clear()};
  window.__flush=function(){for(var n=0;n<60&&timers.size;n++){var best=null;timers.forEach(function(t,id){if(!best||t.d<best[1].d)best=[id,t]});timers.delete(best[0]);if(best[1].d>8000)continue;try{typeof best[1].fn==='function'&&best[1].fn.apply(null,best[1].a)}catch(e){}}};
  window.alert=function(){};window.confirm=function(){return true};window.prompt=function(){return ''};
  window.scrollTo=function(){};Element.prototype.scrollIntoView=function(){};Element.prototype.scrollTo=function(){};
  if(!window.matchMedia)window.matchMedia=function(q){return{matches:false,media:q,addListener:function(){},removeListener:function(){},addEventListener:function(){},removeEventListener:function(){}}};
  if(window.HTMLDialogElement){var D=HTMLDialogElement.prototype;
    D.showModal=function(){this.setAttribute('data-modal','');this.setAttribute('open','')};
    D.show=function(){this.setAttribute('open','')};
    D.close=function(v){if(!this.hasAttribute('open'))return;this.removeAttribute('open');this.removeAttribute('data-modal');if(v!==undefined)this.returnValue=String(v);this.dispatchEvent(new Event('close'))};
  }
  var marks=new WeakSet(),orig=EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener=function(t){
    // URL-driven navigation fires asynchronously and would be credited to whichever click runs next;
    // the Angular host handles URLs itself, so the prototype's listeners are not installed.
    if((t==='hashchange'||t==='popstate')&&this===window)return;
    if(t==='click'&&this&&this.nodeType===1&&this!==document.body&&this!==document.documentElement)marks.add(this);return orig.apply(this,arguments)};
  window.__hasClick=function(el){return marks.has(el)};
  // File exports: record that a download was produced instead of navigating.
  window.__downloaded=false;
  if(window.URL){URL.createObjectURL=function(){window.__downloaded=true;return 'blob:prototype-export'};URL.revokeObjectURL=function(){}}
  var aClick=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.hasAttribute('download')){window.__downloaded=true;return}return aClick.apply(this,arguments)};
})();
</script>`;

const tick = () => new Promise((done) => setImmediate(done));

/** A fresh prototype instance showing `screenId`, with all <script> elements removed from the DOM. */
export async function openInstance(role, screenId) {
  const source = await roleSource(role);
  const html = source.replace(/<head([^>]*)>/i, (m) => m + harness(screenId));
  const virtualConsole = new VirtualConsole(); // keep prototype console noise out of the build log
  const dom = new JSDOM(html, {
    runScripts: 'dangerously',
    resources: 'usable',
    pretendToBeVisual: true,
    virtualConsole,
    // No ?embed: the merged shell loads each app via srcdoc, so its desktop mode never gets the embed-mobile frame.
    url: `file:///${resolve(prototypeRoot, `${role}.html`).replaceAll('\\', '/')}`,
  });
  const w = dom.window;
  if (w.document.readyState !== 'complete') await new Promise((done) => w.addEventListener('load', done));
  await tick();
  w.__clearTimers();
  // Wrap "back" functions so a click that goes back is recorded as such.
  w.__backCalled = false;
  for (const fn of ROLES[role].backFns) {
    if (typeof w[fn] === 'function') {
      const original = w[fn];
      w[fn] = function (...args) { w.__backCalled = true; return original.apply(this, args); };
    }
  }
  const inst = { role, dom, w, screen: null };
  await navigate(inst, screenId);
  for (const s of [...w.document.querySelectorAll('script')]) s.remove();
  return inst;
}

export async function navigate(inst, screenId) {
  const { w } = inst;
  w.__clearTimers();
  w.eval(ROLES[inst.role].go(screenId));
  await tick();
  w.__clearTimers();
  inst.screen = currentScreen(inst);
  w.__msgs.length = 0;
  w.__backCalled = false;
}

export function currentScreen(inst) {
  try { return inst.w.eval(ROLES[inst.role].current); } catch { return null; }
}

/** Serialisable view of the rendered document: <html>/<body> attributes and body markup. */
export function snapshot(inst) {
  const d = inst.w.document;
  const htmlAttrs = {};
  for (const a of d.documentElement.attributes) htmlAttrs[a.name] = a.value;
  const bodyAttrs = {};
  for (const a of d.body.attributes) bodyAttrs[a.name] = a.value;
  return { htmlAttrs, bodyAttrs, markup: d.body.innerHTML };
}

export function close(inst) { inst.w.close(); }
