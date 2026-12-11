import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const bundles = {
  modern: readFileSync(new URL(`../dist/litmus${process.env.LITMUS_MIN ? '.min' : ''}.js`, import.meta.url), 'utf8'),
  legacy: readFileSync(new URL(`../dist/litmus.legacy${process.env.LITMUS_MIN ? '.min' : ''}.js`, import.meta.url), 'utf8'),
};

/** A fresh page with the built bundle loaded. Returns the window; alerts are recorded in window.alerts. */
export function page(html, { bundle = 'modern', before, plugins = [] } = {}) {
  const dom = new JSDOM(`<!DOCTYPE html><html><head></head><body>${html}</body></html>`, {
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  const { window } = dom;
  window.alerts = [];
  window.alert = (msg) => window.alerts.push(msg);
  window.HTMLElement.prototype.scrollIntoView = function () {};
  if (before) before(window);
  window.eval(bundles[bundle]);
  for (const name of plugins) {
    window.eval(readFileSync(new URL(`../examples/plugins/${name}.js`, import.meta.url), 'utf8'));
  }
  return window;
}

export const $ = (w, sel) => w.document.querySelector(sel);
export const $$ = (w, sel) => Array.from(w.document.querySelectorAll(sel));

export function type(w, sel, value) {
  const el = typeof sel === 'string' ? $(w, sel) : sel;
  el.value = value;
  el.dispatchEvent(new w.Event('input', { bubbles: true }));
  el.dispatchEvent(new w.Event('change', { bubbles: true }));
}

/** Dispatches a submit event like a click on a submit button would. Returns true if it went through. */
export function submit(w, sel) {
  const form = $(w, sel);
  const ev = new w.SubmitEvent('submit', { bubbles: true, cancelable: true });
  form.dispatchEvent(ev);
  return !ev.defaultPrevented;
}

export const tick = () => new Promise((r) => setTimeout(r, 0));
