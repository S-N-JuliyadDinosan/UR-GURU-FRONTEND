// Generates exact, interactive snapshots of every prototype screen for the Angular app.
//
// For each admin screen it:
//   1. renders the screen with the prototype's own code (JSDOM, see prototype-runtime.mjs),
//   2. clicks every interactive element with the prototype's own handlers and records the outcome
//      (navigate, go back, re-render into another state, or a short-lived message),
//   3. writes public/exact/admin/<screen>.json with the states and a click map, and
//      public/exact/admin.css with the prototype stylesheet rewritten for a Shadow DOM host.
//
// Usage: node scripts/generate-exact-screens.mjs [--only=ID,ID] [--jobs=N]
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, posix, resolve } from 'node:path';
import postcss from 'postcss';
import { JSDOM } from 'jsdom';
import { ROLES, close, currentScreen, navigate, openInstance, prototypeRoot, roleSource, root, snapshot } from './prototype-runtime.mjs';
import { fillMissingActions } from './exact-postprocess.mjs';

const MAX_STATES = 160; // per screen
const MAX_DEPTH = 3; // clicks away from the screen's default state
// Served by both apps (see the assets entry in angular.json).
const OUT = resolve(root, 'libs', 'shared-ui', 'src', 'prototype', 'generated');
const APPS = [OUT];

const CLICKABLE = [
  'button', 'a[href]', '[onclick]', '[role=button]', '[role=tab]', '[role=option]', '[role=radio]', '[role=checkbox]', '[role=switch]',
  'summary', 'label', 'input[type=checkbox]', 'input[type=radio]',
  '[data-nav]', '[data-open]', '[data-action]', '[data-decision]', '[data-page-num]', '[data-toggle]', '[data-notification]',
  '[data-choice]', '[data-multi]', '[data-kind]',
].join(',');
const NOT_FILLABLE = new Set(['hidden', 'checkbox', 'radio', 'button', 'submit', 'reset', 'file', 'image', 'range', 'color']);
const AGREE = /agree|terms|accept|confirm|consent/i;

const args = process.argv.slice(2);
const only = new Set((args.find((a) => a.startsWith('--only='))?.slice(7) ?? '').split(',').filter(Boolean));
const roles = args.filter((a) => !a.startsWith('--'));
const metadata = JSON.parse(await readFile(resolve(OUT, 'prototype-data.json'), 'utf8'));

const tick = () => new Promise((done) => setImmediate(done));
const hash = (text) => createHash('sha1').update(text).digest('hex');

// ---------------------------------------------------------------------------------------------
// Snapshot helpers

/** Body clone plus a parallel list of the live elements (same order as the clone's elements). */
function prunedView(inst) {
  const body = inst.w.document.body;
  const clone = body.cloneNode(true);
  const live = [...body.querySelectorAll('*')];
  const elements = [...clone.querySelectorAll('*')].map((copy, i) => ({ live: live[i], copy }));
  return { clone, elements };
}

function capture(inst) {
  const { htmlAttrs, bodyAttrs } = snapshot(inst);
  const { clone } = prunedView(inst);
  const state = { html: htmlAttrs, body: bodyAttrs, markup: clone.innerHTML };
  return { state, key: hash(JSON.stringify(state)) };
}

// ---------------------------------------------------------------------------------------------
// Form filling (kept in sync with ExactPrototypeScreenComponent.isFilled)

function fillables(scope) {
  return [...scope.querySelectorAll('input,textarea,select')].filter((el) => !el.disabled && !el.readOnly && !(el.tagName === 'INPUT' && NOT_FILLABLE.has((el.type || 'text').toLowerCase())));
}
function agreeBoxes(scope) {
  return [...scope.querySelectorAll('input[type=checkbox]')].filter((el) => !el.disabled && (el.required || AGREE.test(el.closest('label')?.textContent ?? el.getAttribute('aria-label') ?? '')));
}
function sampleValue(el) {
  const type = (el.type || 'text').toLowerCase();
  const hint = `${el.name} ${el.id} ${el.placeholder} ${el.getAttribute('aria-label') ?? ''} ${el.closest('label')?.textContent ?? ''}`.toLowerCase();
  if (el.maxLength === 1) return '1';
  if (type === 'email' || /e-?mail/.test(hint) && !/mobile|phone|contact/.test(hint)) return 'learner@urguru.lk';
  if (type === 'tel' || /mobile|phone|contact/.test(hint)) return '0771234567';
  if (type === 'password' || /password/.test(hint)) return 'UrGuru@2026';
  if (type === 'number') return el.min && +el.min > 1 ? el.min : '1';
  if (type === 'date') return '2026-12-01';
  if (type === 'time') return '10:00';
  if (/otp|code|pin/.test(hint)) return '123456';
  if (/name/.test(hint)) return 'Kavindu Perera';
  return 'Sample answer for this field';
}
function fillScope(el, doc) {
  const scope = el.closest('form') ?? doc.body;
  for (const field of fillables(scope)) {
    if (field.tagName === 'SELECT') { if (!field.value) field.value = [...field.options].find((o) => o.value)?.value ?? ''; }
    else if (!field.value) field.value = sampleValue(field);
    field.dispatchEvent(new field.ownerDocument.defaultView.Event('input', { bubbles: true }));
  }
  for (const box of agreeBoxes(scope)) box.checked = true;
}
// Only real form submits (inside a <form>) or validating handlers depend on what the user typed. Note: a <button>
// without a type attribute reports type 'submit' even outside a form, so el.type is not used here.
const isFormish = (el) => !!el.closest('form') || /\battempt\(|validate/i.test(el.getAttribute('onclick') ?? '');

// ---------------------------------------------------------------------------------------------
// Exploration

async function explore(role, id) {
  const states = []; // { state, key, path, leaf }
  const actions = [];
  const byKey = new Map();
  let inst = await openInstance(role, id);
  const shown = currentScreen(inst);

  const addState = (cap, path, leaf = false) => {
    if (byKey.has(cap.key)) return byKey.get(cap.key);
    if (states.length >= MAX_STATES) return null;
    // Beyond MAX_DEPTH the result is still recorded (so e.g. "Confirm decision" works) but not explored further;
    // exact-postprocess.mjs wires its controls by matching them with controls in other states.
    if (path.length > MAX_DEPTH) leaf = true;
    states.push({ ...cap, path, leaf });
    actions.push({});
    byKey.set(cap.key, states.length - 1);
    return states.length - 1;
  };
  addState(capture(inst), []);

  let dirty = false;
  let mismatches = 0;
  const ensure = async (n) => {
    if (!dirty) return;
    if (n === 0) {
      await navigate(inst, id);
      if (capture(inst).key === states[0].key) { dirty = false; return; }
    }
    close(inst);
    inst = await openInstance(role, id);
    for (const step of states[n].path) await perform(inst, step);
    dirty = false;
    const replayed = capture(inst);
    if (replayed.key !== states[n].key) {
      // The state was first reached on an instance carrying hidden state from earlier trials. Record the
      // clean replay instead, so the click map (built on this DOM) lines up with the stored markup.
      mismatches++;
      if (process.env.DEBUG) console.warn(`  ! ${id} state ${n} did not replay exactly; using the clean replay`);
      states[n] = { ...states[n], ...replayed };
      byKey.set(replayed.key, n);
    }
  };

  const perform = async (target, step) => {
    const { elements } = prunedView(target);
    const el = elements[step.index]?.live;
    if (!el) return;
    if (step.select !== undefined) {
      el.value = step.select;
      el.dispatchEvent(new target.w.Event('input', { bubbles: true }));
      el.dispatchEvent(new target.w.Event('change', { bubbles: true }));
    } else {
      if (step.fill) fillScope(el, target.w.document);
      if (typeof el.click === 'function') el.click();
      else el.dispatchEvent(new target.w.MouseEvent('click', { bubbles: true, cancelable: true }));
    }
    await tick();
    target.w.__flush();
    await tick();
    target.w.__flush();
  };

  /** Performs one interaction from state n and classifies what happened. */
  const trial = async (n, step) => {
    await ensure(n);
    const before = currentScreen(inst);
    inst.w.__clearTimers();
    inst.w.__msgs.length = 0;
    inst.w.__backCalled = false;
    inst.w.__downloaded = false;
    const { elements } = prunedView(inst);
    const el = elements[step.index]?.live;
    if (!el) return null;
    const text = (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim();
    if (step.select !== undefined) {
      el.value = step.select;
      el.dispatchEvent(new inst.w.Event('input', { bubbles: true }));
      el.dispatchEvent(new inst.w.Event('change', { bubbles: true }));
    } else {
      if (step.fill) fillScope(el, inst.w.document);
      if (typeof el.click === 'function') el.click();
      else el.dispatchEvent(new inst.w.MouseEvent('click', { bubbles: true, cancelable: true }));
    }
    await tick();
    const pre = capture(inst);
    inst.w.__flush();
    await tick();
    inst.w.__flush();
    const post = capture(inst);
    const after = currentScreen(inst);
    const back = inst.w.__backCalled;
    const changed = post.key !== states[n].key || pre.key !== states[n].key || after !== before;
    if (changed || inst.w.__downloaded) dirty = true;
    if (inst.w.__downloaded) return { export: text.replace(/^export\s*/i, '') || 'export' };


    if (back) return { back: 1, fallback: after !== before ? after : undefined };
    if (after !== before && after) return { nav: after };
    if (post.key !== states[n].key) {
      const k = addState(post, [...states[n].path, step]);
      return k === null ? null : { state: k };
    }
    if (pre.key !== states[n].key) {
      const k = addState(pre, [...states[n].path, step], true);
      return k === null ? null : { flash: k };
    }
    return null;
  };

  // Identical elements (e.g. sidebar links) that navigate do so from every state of the screen.
  const navBySignature = new Map();
  const reusable = (o) => o && ('nav' in o || 'back' in o);

  for (let n = 0; n < states.length; n++) {
    if (states[n].leaf) continue;
    await ensure(n);
    const { elements } = prunedView(inst);
    const candidates = [];
    elements.forEach(({ live }, index) => {
      if (live.disabled || live.closest('[disabled]')) return;
      if (live.tagName === 'SELECT') candidates.push({ index, select: true, options: [...live.options].map((o) => o.value) });
      else if (live.matches(CLICKABLE) || inst.w.__hasClick(live)) candidates.push({ index, formish: isFormish(live), signature: hash(live.outerHTML) });
    });
    for (const c of candidates) {
      if (c.select) {
        const byValue = {};
        for (const value of c.options) {
          const outcome = await trial(n, { index: c.index, select: value });
          if (outcome) byValue[value] = outcome;
        }
        if (Object.keys(byValue).length) actions[n][c.index] = { select: byValue };
        continue;
      }
      if (!c.formish && navBySignature.has(c.signature)) { actions[n][c.index] = navBySignature.get(c.signature); continue; }
      const empty = await trial(n, { index: c.index });
      if (!c.formish && reusable(empty)) navBySignature.set(c.signature, empty);
      let outcome = empty;
      if (c.formish) {
        const filled = await trial(n, { index: c.index, fill: true });
        if (JSON.stringify(filled) !== JSON.stringify(empty)) outcome = { form: { empty, filled } };
      }
      if (outcome) actions[n][c.index] = outcome;
    }
  }

  close(inst);

  // Tag elements that have an action so the Angular host can find them after re-parsing.
  const out = states.map(({ state }, n) => {
    const doc = new JSDOM(`<!doctype html><body>${state.markup}</body>`).window.document;
    const els = [...doc.body.querySelectorAll('*')];
    for (const index of Object.keys(actions[n])) els[index]?.setAttribute('data-ux', index);
    // The prototype's inline handlers would throw in the Angular host (their globals don't exist there);
    // every outcome they produce is already captured in `actions`.
    for (const el of els) {
      for (const attr of [...el.attributes]) {
        if (/^on/i.test(attr.name) || (attr.name === 'href' && /^\s*javascript:/i.test(attr.value))) el.removeAttribute(attr.name);
      }
    }
    return { ...state, markup: doc.body.innerHTML };
  });
  return { role, id, shown, states: out, actions, mismatches };
}

// ---------------------------------------------------------------------------------------------
// Stylesheet: prototype CSS rewritten for <ug-html>/<ug-body> inside a size container.

const WIDTH_MEDIA = /^\s*(?:(?:only\s+)?screen\s+and\s+)?\((?:min|max)-(?:width|height)\s*:[^)]+\)(?:\s+and\s+\((?:min|max)-(?:width|height)\s*:[^)]+\))*\s*$/i;

function rewriteSelector(selector) {
  return selector
    .replace(/(^|[\s>+~,(])html(?=$|[\s.#[:>+~,)])/g, '$1ug-html')
    .replace(/(^|[\s>+~,(])body(?=$|[\s.#[:>+~,)])/g, '$1ug-body')
    .replace(/:root\b/g, '.ug-root');
}

async function buildCss(role, assets) {
  const source = await roleSource(role);
  const doc = new JSDOM(source).window.document;
  const sheets = [];
  for (const node of doc.querySelectorAll('style, link[rel~=stylesheet]')) {
    if (node.tagName === 'STYLE') sheets.push({ css: node.textContent ?? '', base: '' });
    else {
      const href = node.getAttribute('href');
      const file = resolve(prototypeRoot, href);
      if (existsSync(file)) sheets.push({ css: await readFile(file, 'utf8'), base: posix.dirname(href) });
    }
  }
  const parts = [];
  for (const { css, base } of sheets) {
    const tree = postcss.parse(css);
    tree.walkRules((rule) => {
      if (rule.parent?.type === 'atrule' && /keyframes/i.test(rule.parent.name)) return;
      rule.selector = rewriteSelector(rule.selector);
    });
    tree.walkAtRules('media', (at) => {
      if (WIDTH_MEDIA.test(at.params)) {
        at.name = 'container';
        at.params = `ug-frame ${at.params.replace(/^\s*(?:only\s+)?screen\s+and\s+/i, '')}`;
      }
    });
    tree.walkDecls((decl) => {
      decl.value = decl.value.replace(/(-?\d*\.?\d+)(d|s|l)?v(h|w|min|max)\b/g, (_, n, _k, unit) => `${n}cq${unit}`);
      decl.value = decl.value.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (match, quote, url) => {
        if (/^(data:|https?:|#|\/)/.test(url)) return match;
        const rel = posix.normalize(posix.join(base, url));
        assets.add(rel);
        return `url(${quote}/${rel}${quote})`;
      });
    });
    parts.push(tree.toString());
  }
  const baseCss = `ug-html{display:block;height:100%;overflow:auto;font-size:16px;line-height:normal}ug-body{display:block;margin:8px}`;
  return `/* Generated by scripts/generate-exact-screens.mjs from PROTOTYPE/MergedScreens2.html (${role}). Do not edit. */\n${baseCss}\n${parts.join('\n')}`;
}

// ---------------------------------------------------------------------------------------------

const jobsArg = args.find((a) => a.startsWith('--jobs='));
const shardArg = args.find((a) => a.startsWith('--shard='));
const [shard, shards] = shardArg ? shardArg.slice(8).split('/').map(Number) : [0, 1];
const selectedRoles = roles.length ? roles : Object.keys(ROLES);
const dirFor = (out, role) => resolve(out, 'exact', role);

async function writeScreen(role, result) {
  const screen = { states: result.states, actions: result.actions };
  fillMissingActions(screen);
  for (const app of APPS) {
    await mkdir(dirFor(app, role), { recursive: true });
    await writeFile(resolve(dirFor(app, role), `${encodeURIComponent(result.id)}.json`), JSON.stringify(screen), 'utf8');
  }
}
async function copyAssets(assets) {
  for (const app of APPS) for (const asset of assets) {
    const from = resolve(prototypeRoot, asset);
    const to = resolve(app, asset);
    if (existsSync(from)) { await mkdir(dirname(to), { recursive: true }); await copyFile(from, to); }
  }
}

if (!shardArg) {
  // Coordinator: stylesheet per role, then screens (in parallel worker processes when --jobs > 1).
  const started = Date.now();
  for (const role of selectedRoles) {
    const assets = new Set();
    const css = await buildCss(role, assets);
    for (const app of APPS) {
      if (!only.size) await rm(dirFor(app, role), { recursive: true, force: true });
      await mkdir(dirFor(app, role), { recursive: true });
      await writeFile(resolve(dirFor(app, role), '..', `${role}.css`), css, 'utf8');
    }
    await copyAssets(assets);
  }
  const jobs = Math.max(1, Number(jobsArg?.slice(7) ?? Math.min(10, availableParallelism() - 2)));
  const passThrough = args.filter((a) => !a.startsWith('--jobs='));
  const failures = await Promise.all(Array.from({ length: jobs }, (_, i) => new Promise((done) => {
    const child = spawn(process.execPath, [import.meta.filename, ...passThrough, `--shard=${i}/${jobs}`], { stdio: 'inherit' });
    child.on('exit', (code) => done(code === 0 ? 0 : 1));
  })));
  const failed = failures.reduce((a, b) => a + b, 0);
  console.log(`Generated ${selectedRoles.join(', ')} in ${Math.round((Date.now() - started) / 1000)}s${failed ? ` — ${failed} worker(s) failed` : ''}.`);
  process.exit(failed ? 1 : 0);
}

// Worker: explores its share of the screens.
const work = selectedRoles.flatMap((role) => metadata[role].screens.map((s) => ({ role, id: s.id }))).filter(({ id }) => !only.size || only.has(id));
const assets = new Set();
for (const [i, { role, id }] of work.entries()) {
  if (i % shards !== shard) continue;
  try {
    const result = await explore(role, id);
    for (const state of result.states) for (const m of state.markup.matchAll(/(?:src|href)="(assets\/[^"]+)"/g)) assets.add(m[1]);
    await writeScreen(role, result);
    const count = result.actions.reduce((sum, a) => sum + Object.keys(a).length, 0);
    console.log(`${role} ${id}${result.shown !== id ? ` (shows ${result.shown})` : ''}: ${result.states.length} states, ${count} actions${result.mismatches ? `, ${result.mismatches} replay mismatches` : ''}`);
  } catch (error) {
    console.error(`${role} ${id}: FAILED — ${error.stack ?? error}`);
    process.exitCode = 1;
  }
}
await copyAssets(assets);
