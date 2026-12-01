// Fills in click actions the explorer could not record (it stops at MAX_STATES / MAX_DEPTH per screen):
//   1. an untagged element inherits the action of an identical element (same markup) in another state
//      of the same screen — e.g. sidebar links, "View details", "Notifications" inside an open drawer;
//   2. remaining close-type controls (Close, Cancel, Dismiss, ×, backdrop) get { close: 1 }, which
//      returns to the state that was showing before the current one;
//   3. remaining "Back" controls get { back: 1 }, and "Export …" controls get { export: name }.
// Run on its own to update existing files: node scripts/exact-postprocess.mjs
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const INTERACTIVE = 'button,a[href],[role=button],[role=tab],[data-nav],[data-open],[data-action],[data-decision],[data-page-num],[data-toggle],[data-notification]';
const CLOSE_TEXT = /^(close|close details|close panel|close dialog|cancel|dismiss|done|×|✕|x)$/i;
const CLOSE_HINT = /\b(close|dismiss|cancel)\b/i;
const BACK_TEXT = /^(‹|←|<)?\s*back$|^‹$|^←$/i;

const signature = (el) => el.outerHTML.replace(/\sdata-ux="\d+"/g, '').replace(/\s+/g, ' ');
const label = (el) => (el.getAttribute('aria-label') || el.getAttribute('title') || el.textContent || '').replace(/\s+/g, ' ').trim();
/** Ignores presentation-only differences (classes, aria-expanded/pressed, counters in badges). */
const looseSignature = (el) => [el.tagName, ...[...el.attributes].filter((a) => a.name.startsWith('data-') && a.name !== 'data-ux').map((a) => `${a.name}=${a.value}`).sort(), label(el).replace(/\d+/g, '#')].join('|');

function isCloseControl(el) {
  const text = label(el);
  if (CLOSE_TEXT.test(text) || CLOSE_HINT.test(el.getAttribute('aria-label') ?? '')) return true;
  if (/(^|\s)(backdrop|overlay|scrim|modal-backdrop|drawer-backdrop)(\s|$)/.test(el.className ?? '')) return true;
  return el.hasAttribute('data-close') || /close|dismiss/.test(el.getAttribute('data-action') ?? '');
}

export function fillMissingActions(screen) {
  const docs = screen.states.map((s) => new JSDOM(`<!doctype html><body>${s.markup}</body>`).window.document);
  const known = new Map(); // signature -> action, preferring the default state
  const knownLoose = new Map(); // loose signature -> navigation-type action
  docs.forEach((doc, n) => {
    const els = [...doc.body.querySelectorAll('*')];
    for (const [index, action] of Object.entries(screen.actions[n])) {
      const el = els[index];
      if (!el || !action || 'state' in action || 'flash' in action) continue;
      const sig = signature(el);
      if (!known.has(sig)) known.set(sig, action);
      const loose = looseSignature(el);
      if (('nav' in action || 'back' in action) && !knownLoose.has(loose)) knownLoose.set(loose, action);
    }
  });
  // State-changing actions are only safe to copy when the element is identical AND they lead somewhere
  // other than the state being viewed; collect them separately.
  const knownState = new Map();
  docs.forEach((doc, n) => {
    const els = [...doc.body.querySelectorAll('*')];
    for (const [index, action] of Object.entries(screen.actions[n])) {
      const el = els[index];
      if (!el || !action || !('state' in action)) continue;
      const sig = signature(el);
      if (!knownState.has(sig)) knownState.set(sig, action);
    }
  });

  let added = 0;
  docs.forEach((doc, n) => {
    const els = [...doc.body.querySelectorAll('*')];
    els.forEach((el, index) => {
      if (screen.actions[n][index] || !el.matches(INTERACTIVE) || el.disabled || el.closest('[data-ux]')) return;
      const sig = signature(el);
      let action = known.get(sig);
      if (!action && knownState.has(sig) && knownState.get(sig).state !== n) action = knownState.get(sig);
      if (!action && n !== 0 && (isCloseControl(el) || el.getAttribute('aria-expanded') === 'true')) action = { close: 1 };
      if (!action) action = knownLoose.get(looseSignature(el));
      if (!action) {
        // Same control in another state that opens an overlay (e.g. "Notifications" while another panel is open).
        const loose = looseSignature(el);
        for (const [i, d] of docs.entries()) {
          if (i === n) continue;
          const other = [...d.body.querySelectorAll('[data-ux]')].find((o) => looseSignature(o) === loose);
          const candidate = other && screen.actions[i][other.getAttribute('data-ux')];
          if (candidate && 'state' in candidate && candidate.state !== n) { action = candidate; break; }
        }
      }
      if (!action) {
        // Last resort for controls deep inside drawers/modals beyond the explorer's limits (e.g. "Approve
        // application" for another row): reuse what a control with the same label does on this screen.
        const text = label(el);
        for (const [i, d] of docs.entries()) {
          if (i === n || !text) continue;
          const other = [...d.body.querySelectorAll('[data-ux]')].find((o) => o.tagName === el.tagName && label(o) === text);
          const candidate = other && screen.actions[i][other.getAttribute('data-ux')];
          if (candidate && !('flash' in candidate) && !('state' in candidate && candidate.state === n)) { action = candidate; break; }
        }
      }
      if (!action && BACK_TEXT.test(label(el))) action = { back: 1 };
      // Exports download a file in the prototype; the host builds the CSV from the tables on screen.
      if (!action && /^export\b/i.test(label(el))) action = { export: label(el).replace(/^export\s*/i, '') || 'export' };
      if (!action) return;
      screen.actions[n][index] = action;
      el.setAttribute('data-ux', String(index));
      added++;
    });
    screen.states[n] = { ...screen.states[n], markup: doc.body.innerHTML };
  });
  return added;
}

if (import.meta.filename === process.argv[1]) {
  const root = resolve(import.meta.dirname, '..');
  for (const app of ['shared']) {
    const dir = resolve(root, 'libs', 'shared-ui', 'src', 'prototype', 'generated', 'exact', 'admin');
    let total = 0;
    for (const file of await readdir(dir)) {
      const screen = JSON.parse(await readFile(resolve(dir, file), 'utf8'));
      const added = fillMissingActions(screen);
      total += added;
      await writeFile(resolve(dir, file), JSON.stringify(screen), 'utf8');
    }
    console.log(`${app}: filled ${total} missing click actions`);
  }
}
