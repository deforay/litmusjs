/*! @deforay/litmus v1.3.0 | MIT License */
(function (global) {
'use strict';

/**
 * Declarative form validation with no dependencies.
 *
 * Rules come from three places on each field, in this order of precedence:
 *   1. data-validate="required|email|minLength:3|between:1,10"
 *   2. native attributes: required, type=email|url|number, minlength, maxlength, min, max, pattern
 *   3. legacy classes from deforayValidation.js: isRequired, isEmail, minLength_5, ...
 *
 * See README.md for the full guide.
 */

const version = '1.3.0';
const STYLES = ":root{--lt-error: #c4320a;--lt-error-bg: #fffbfa;--lt-error-ring: rgb(196 50 10 / 0.18);--lt-valid: #079455;--lt-valid-ring: rgb(7 148 85 / 0.18);--lt-ring-width: 3px;--lt-message-size: 0.8125rem;--lt-message-weight: 500;--lt-message-gap: 0.375rem;--lt-icon: url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='M10 1.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17Zm0 11.75a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2ZM10 5a1 1 0 0 0-1 1v5a1 1 0 1 0 2 0V6a1 1 0 0 0-1-1Z'/%3E%3C/svg%3E\");--lt-summary-bg: #fef3f2;--lt-summary-border: #fecdca;--lt-summary-text: #7a271a;--lt-summary-radius: 0.5rem;--lt-speed: 160ms}:is(input,select,textarea,.select2-selection,.ts-control,.chosen-single,.chosen-choices).lt-invalid:not([type=\"checkbox\"],[type=\"radio\"]){border-color: var(--lt-error);background-color: var(--lt-error-bg);transition: border-color var(--lt-speed),box-shadow var(--lt-speed),background-color var(--lt-speed)}:is(input,select,textarea,.select2-selection,.ts-control).lt-invalid:not([type=\"checkbox\"],[type=\"radio\"]):focus,.select2-container--focus .select2-selection.lt-invalid,.select2-container--open .select2-selection.lt-invalid{border-color: var(--lt-error);box-shadow: 0 0 0 var(--lt-ring-width) var(--lt-error-ring);outline: none}:is([type=\"checkbox\"],[type=\"radio\"]).lt-invalid{outline: 2px solid var(--lt-error);outline-offset: 2px}:is(input,select,textarea,.select2-selection,.ts-control).lt-valid:not([type=\"checkbox\"],[type=\"radio\"]){border-color: var(--lt-valid)}:is(input,select,textarea).lt-valid:not([type=\"checkbox\"],[type=\"radio\"]):focus{box-shadow: 0 0 0 var(--lt-ring-width) var(--lt-valid-ring);outline: none}.lt-message{display: flex;align-items: flex-start;gap: 0.375em;margin-top: var(--lt-message-gap);color: var(--lt-error);font-size: var(--lt-message-size);font-weight: var(--lt-message-weight);line-height: 1.4;text-align: start;animation: lt-in var(--lt-speed) ease-out}.lt-message::before{content: \"\";flex: none;width: 1.1em;height: 1.1em;margin-top: 0.1em;background-color: currentColor;-webkit-mask: var(--lt-icon) center / contain no-repeat;mask: var(--lt-icon) center / contain no-repeat}.lt-has-error > label,.lt-has-error .control-label,.lt-has-error .form-label{color: var(--lt-error)}.lt-summary{margin: 0 0 1rem;padding: 0.875rem 1rem;border: 1px solid var(--lt-summary-border);border-radius: var(--lt-summary-radius);background: var(--lt-summary-bg);color: var(--lt-summary-text);font-size: 0.9rem;line-height: 1.5;animation: lt-in var(--lt-speed) ease-out}.lt-summary:focus{outline: 2px solid var(--lt-error);outline-offset: 2px}.lt-summary-title{margin: 0 0 0.25rem;font-weight: 600}.lt-summary ul{margin: 0;padding-inline-start: 1.25rem}.lt-summary a{color: inherit;text-decoration: underline;text-underline-offset: 2px}.lt-summary a:hover{text-decoration-thickness: 2px}@keyframes lt-in{from{opacity: 0;transform: translateY(-3px)}}@media (prefers-reduced-motion: reduce){.lt-message,.lt-summary{animation: none}}.lt-theme-dark{--lt-error: #f97066;--lt-error-bg: rgb(249 112 102 / 0.08);--lt-error-ring: rgb(249 112 102 / 0.25);--lt-valid: #47cd89;--lt-valid-ring: rgb(71 205 137 / 0.25);--lt-summary-bg: rgb(249 112 102 / 0.1);--lt-summary-border: rgb(249 112 102 / 0.35);--lt-summary-text: #fda29b}.lt-theme-legacy{--lt-error: #cf3339;--lt-error-bg: #ffff99;--lt-error-ring: rgb(207 51 57 / 0.2)}:is(button,input,a).lt-disabled{opacity: var(--lt-disabled-opacity,0.55);cursor: not-allowed}:is(button,input,a)[data-lt-disabled=\"submitting\"]{cursor: progress}";

/* ------------------------------------------------------------------ *
 * Small helpers
 * ------------------------------------------------------------------ */

const SKIP_TYPES = new Set(['submit', 'button', 'reset', 'image']);
const FIELD_TAGS = new Set(['INPUT', 'SELECT', 'TEXTAREA']);

const isThenable = (v) => v != null && typeof v.then === 'function';
const isCheckable = (el) => el.type === 'checkbox' || el.type === 'radio';
const charCount = (s) => Array.from(String(s)).length;
const size = (v) => (Array.isArray(v) ? v.length : charCount(v));
const splitClasses = (s) => String(s || '').split(/\s+/).filter(Boolean);
const addClasses = (el, s) => splitClasses(s).forEach((c) => el.classList.add(c));
const removeClasses = (el, s) => splitClasses(s).forEach((c) => el.classList.remove(c));

/** True for null, '', whitespace-only strings and empty arrays (unchecked groups, empty multi-selects). */
function isEmpty(value) {
  if (value == null) return true;
  if (Array.isArray(value)) return !value.some((v) => String(v).trim() !== '');
  return String(value).trim() === '';
}

const NUMBER_RE = /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/;
/** Parses a plain decimal number. Returns NaN for anything else ('0x1A', '12abc', ''). */
function toNumber(value) {
  const s = String(value ?? '').trim();
  return NUMBER_RE.test(s) ? Number(s) : NaN;
}

function resolveElement(target, doc = globalThis.document) {
  if (!target) return null;
  if (typeof target !== 'string') return target;
  const byId = doc.getElementById(target.replace(/^#/, ''));
  if (byId) return byId;
  try {
    return doc.querySelector(target);
  } catch {
    return null;
  }
}

function isVisible(el) {
  const target = widgetFor(el) || el;
  if (typeof target.checkVisibility === 'function') {
    return target.checkVisibility({ visibilityProperty: true, checkVisibilityCSS: true });
  }
  const view = target.ownerDocument.defaultView;
  for (let n = target; n && n.nodeType === 1; n = n.parentElement) {
    if (n.hidden || view.getComputedStyle(n).display === 'none') return false;
  }
  return view.getComputedStyle(target).visibility !== 'hidden';
}

/** The visible replacement that select2, chosen or tom-select draws for a hidden <select>. */
function widgetFor(el) {
  if (el.tomselect && el.tomselect.wrapper) return el.tomselect.wrapper;
  const next = el.nextElementSibling;
  if (next && next.matches('.select2-container, .select2, .chosen-container')) return next;
  return null;
}

function highlightTarget(el) {
  const widget = widgetFor(el);
  if (!widget) return null;
  return widget.querySelector('.select2-selection, .ts-control, .chosen-single, .chosen-choices') || widget;
}

function fieldLabel(el) {
  const doc = el.ownerDocument;
  let text = '';
  if (el.labels && el.labels.length) text = el.labels[0].textContent;
  else if (el.getAttribute('aria-label')) text = el.getAttribute('aria-label');
  else if (el.getAttribute('aria-labelledby')) {
    text = el.getAttribute('aria-labelledby').split(/\s+/)
      .map((id) => doc.getElementById(id)?.textContent || '').join(' ');
  } else if (el.placeholder) text = el.placeholder;
  return text.replace(/\s+/g, ' ').replace(/[\s*:]+$/, '').trim();
}

const warned = new Set();
function warnOnce(key, ...args) {
  if (warned.has(key)) return;
  warned.add(key);
  console.warn('[litmus]', ...args);
}

/* ------------------------------------------------------------------ *
 * Rules and messages
 * ------------------------------------------------------------------ */

const registry = new Map();
const fieldChecks = [];

/**
 * Registers a rule, or replaces one.
 *
 *   addRule('even', (value) => toNumber(value) % 2 === 0, 'Please enter an even number.');
 *   addRule('username', {
 *     validate: async (value) => (await fetch(`/check?u=${value}`)).ok || 'That username is taken.',
 *   });
 *
 * validate(value, args, ctx) returns true (pass), false (fail with the rule's message)
 * or a non-empty string (fail with that message), or a Promise of one of those.
 * value is a string, or an array for checkbox groups and multi-selects.
 * Rules are skipped for empty values unless the definition sets skipEmpty: false.
 */
function addRule(name, definition, message) {
  const def = typeof definition === 'function' ? { validate: definition } : { ...definition };
  if (message !== undefined) def.message = message;
  if (typeof def.validate !== 'function') throw new TypeError(`Rule "${name}" needs a validate function`);
  registry.set(name, { skipEmpty: true, ...def });
  // The rule's own message replaces the default; setMessages() can still change it later.
  if (def.message !== undefined) messages[name] = def.message;
}

/**
 * Adds a check that runs on every field before its rules, whatever rules it has.
 * Return a message to fail the field, or nothing to pass.
 */
function addFieldCheck(fn) {
  fieldChecks.push(fn);
}

/** Default English messages. Placeholders: {0}, {1}, {args}, {label}. */
const messages = {
  invalid: 'Please check this field.',
  required: (args, ctx) => (isCheckable(ctx.el) || ctx.el.tagName === 'SELECT'
    ? 'Please select an option.'
    : 'This field is required.'),
  email: 'Please enter a valid email address.',
  numeric: 'Please enter a valid number.',
  integer: 'Please enter a whole number.',
  digits: 'Please enter digits only.',
  alpha: 'Please use letters only.',
  alphaNum: 'Please use letters and numbers only.',
  minLength: (args, ctx) => (Array.isArray(ctx.value)
    ? 'Please select at least {0}.'
    : 'Please enter at least {0} characters.'),
  maxLength: (args, ctx) => (Array.isArray(ctx.value)
    ? 'Please select no more than {0}.'
    : 'Please enter no more than {0} characters.'),
  exactLength: 'Please enter exactly {0} characters.',
  min: 'Please enter {0} or more.',
  max: 'Please enter {0} or less.',
  between: 'Please enter a value between {0} and {1}.',
  in: 'Please enter one of: {args}.',
  url: 'Please enter a valid web address, starting with http:// or https://.',
  phone: 'Please enter a valid phone number.',
  port: 'Please enter a port number from 1 to 65535.',
  pattern: 'Please match the requested format.',
  match: (args, ctx) => (ctx.el.type === 'password'
    ? 'The passwords do not match.'
    : 'The values do not match.'),
};

/** Overrides default messages, for example to translate them. */
function setMessages(overrides) {
  Object.assign(messages, overrides);
}

const EMAIL_RE = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

function fieldsByName(root, name) {
  return Array.from(root.querySelectorAll('input, select, textarea')).filter((e) => e.name === name);
}

addRule('required', { skipEmpty: false, validate: (v) => !isEmpty(v) });
addRule('email', (v) => EMAIL_RE.test(String(v).trim()));
addRule('numeric', (v) => !Number.isNaN(toNumber(v)));
addRule('integer', (v) => /^[-+]?\d+$/.test(String(v).trim()));
addRule('digits', (v) => /^\d+$/.test(String(v).trim()));
addRule('alpha', (v) => /^[\p{L}\p{M}\s]+$/u.test(v));
addRule('alphaNum', (v) => /^[\p{L}\p{M}\p{N}]+$/u.test(v));
addRule('minLength', (v, [n]) => size(v) >= Number(n));
addRule('maxLength', (v, [n]) => size(v) <= Number(n));
addRule('exactLength', (v, [n]) => size(v) === Number(n));
addRule('min', (v, [n]) => toNumber(v) >= Number(n));
addRule('max', (v, [n]) => toNumber(v) <= Number(n));
addRule('between', (v, [a, b]) => {
  const x = toNumber(v);
  return x >= Number(a) && x <= Number(b);
});
addRule('in', (v, args) => args.map((a) => a.trim().toLowerCase()).includes(String(v).trim().toLowerCase()));
addRule('url', (v) => {
  try {
    const u = new URL(String(v).trim());
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
});
addRule('phone', (v) => {
  const s = String(v).trim();
  const digits = s.replace(/\D/g, '').length;
  return /^\+?[\d\s().-]+$/.test(s) && digits >= 5 && digits <= 15;
});
addRule('port', (v) => /^\d+$/.test(String(v).trim()) && Number(v) >= 1 && Number(v) <= 65535);
addRule('pattern', (v, args, { el }) => {
  // The regex comes from data-pattern or pattern, because | and , in a regex
  // would clash with the data-validate syntax.
  const source = el.getAttribute('data-pattern') ?? el.getAttribute('pattern');
  if (!source) return true;
  try {
    return new RegExp(`^(?:${source})$`, 'u').test(v);
  } catch {
    return new RegExp(`^(?:${source})$`).test(v);
  }
});
addRule('match', (v, [target], { el, root }) => {
  // match:#password or match:password compares with that field.
  // Plain `match` compares with the other fields of the same name (the legacy confirmPassword pattern).
  if (target) {
    let other = null;
    try { other = root.querySelector(target); } catch { /* not a selector */ }
    other = other || fieldsByName(root, target)[0] || resolveElement(target, el.ownerDocument);
    return !other || other.value === v;
  }
  return fieldsByName(root, el.name).every((x) => x === el || x.value === v);
});

/** Parses 'required|minLength:3|in:a,b' into [{ name, args }]. */
function parseRules(spec) {
  const out = [];
  for (const part of String(spec || '').split('|')) {
    const token = part.trim();
    if (!token) continue;
    const i = token.indexOf(':');
    out.push({ name: i < 0 ? token : token.slice(0, i), args: i < 0 ? [] : token.slice(i + 1).split(',') });
  }
  return out;
}

/*
 * Class names that stand for rules. The built-in ones are the classes of deforayValidation.js;
 * projects add their own with addClass().
 *   exact:  class="isRequired"        -> required
 *   prefix: class="minLength_5"       -> minLength:5   (the part after the prefix, split on _, is the args)
 */
const classRules = new Map();
const classPrefixes = new Map();

/**
 * Lets a class name stand for one or more rules.
 *   addClass('isGstNumber', 'gst')
 *   addClass('isPincode', 'digits|exactLength:6')
 *   addClass('isBetween_*', 'between')     // class="isBetween_1_10" -> between:1,10
 */
function addClass(className, spec) {
  if (className.endsWith('_*')) classPrefixes.set(className.slice(0, -1), parseRules(spec)[0].name);
  else classRules.set(className, parseRules(spec));
}

addClass('isRequired', 'required');
addClass('isEmail', 'email');
addClass('isNumeric', 'numeric');
addClass('isAlpha', 'alpha');
addClass('isAlphaNum', 'alphaNum');
addClass('confirmPassword', 'match');
addClass('isMobile', 'phone');
addClass('isPincode', 'digits|exactLength:6');
addClass('isValidPort', 'port');
addClass('isValidSSL', 'in:tls,ssl,starttls,none');
addClass('minLength_*', 'minLength');
addClass('maxLength_*', 'maxLength');
addClass('exactLength_*', 'exactLength');
addClass('isNumericBetween_*', 'between');

function rulesForClass(cls) {
  if (classRules.has(cls)) return classRules.get(cls);
  for (const [prefix, name] of classPrefixes) {
    if (cls.startsWith(prefix) && cls.length > prefix.length) {
      return [{ name, args: cls.slice(prefix.length).split('_') }];
    }
  }
  return [];
}

/* ------------------------------------------------------------------ *
 * Input filters: stop characters that can never be valid as they are typed or pasted.
 * Opt-in per field: data-filter="digits", or a class mapped with addFilterClass().
 * ------------------------------------------------------------------ */

const filters = new Map();
const filterClasses = new Map();

/**
 * Registers a filter. def is a RegExp, or a function, that accepts every value
 * the field may hold while the user is still typing, including partial ones.
 *   addFilter('pincode', /^\d{0,6}$/)
 *   addFilter('upper', (value) => value === value.toUpperCase())
 */
function addFilter(name, def) {
  filters.set(name, typeof def === 'function' ? def : (value) => def.test(value));
}

/** Applies a filter to every field with this class, e.g. addFilterClass('isMobile', 'phone'). */
function addFilterClass(className, filterName) {
  filterClasses.set(className, filterName);
}

addFilter('digits', /^\d*$/);
addFilter('integer', /^[-+]?\d*$/);
addFilter('numeric', /^[-+]?\d*\.?\d*$/);
addFilter('phone', /^\+?[\d\s().-]*$/);
addFilter('alpha', /^[\p{L}\p{M}\s]*$/u);
addFilter('alphaNum', /^[\p{L}\p{M}\p{N}]*$/u);

function filtersFor(el) {
  const names = splitClasses(el.getAttribute('data-filter'));
  for (const cls of el.classList) if (filterClasses.has(cls)) names.push(filterClasses.get(cls));
  return names.filter((n) => {
    if (filters.has(n)) return true;
    warnOnce(`filter:${n}`, `Unknown filter "${n}" on`, el);
    return false;
  });
}

function onBeforeInput(e) {
  const el = e.target;
  if (!el || !FIELD_TAGS.has(el.tagName) || el.tagName === 'SELECT' || e.isComposing) return;
  if (!e.inputType || !e.inputType.startsWith('insert')) return; // deleting is always allowed
  const names = filtersFor(el);
  if (!names.length) return;
  let start;
  let end;
  try {
    start = el.selectionStart;
    end = el.selectionEnd;
  } catch {
    return; // type=email/number have no selection API
  }
  if (start == null) return;
  const data = e.data ?? e.dataTransfer?.getData('text/plain') ?? '';
  const accepts = (text) => {
    const next = el.value.slice(0, start) + text + el.value.slice(end);
    return names.every((n) => filters.get(n)(next, el));
  };
  if (accepts(data)) return;
  e.preventDefault();
  if (e.inputType === 'insertFromPaste' || e.inputType === 'insertFromDrop') {
    // Keep the characters that fit, rather than ignoring the whole paste.
    let kept = '';
    for (const ch of data) if (accepts(kept + ch)) kept += ch;
    if (kept) {
      el.setRangeText(kept, start, end, 'end');
      el.dispatchEvent(new (el.ownerDocument.defaultView.Event)('input', { bubbles: true }));
    }
  }
}

if (globalThis.document && typeof globalThis.document.addEventListener === 'function') {
  globalThis.document.addEventListener('beforeinput', onBeforeInput, true);
}

/* ------------------------------------------------------------------ *
 * Options
 * ------------------------------------------------------------------ */

const defaults = {
  /**
   * Where messages appear. Any of, or an array of:
   *   'inline' | 'summary' | 'alert' | 'native' | 'none'
   *   (errors, { reason, validator }) => void         called with all current errors after every change
   *   { field(element, message, ctx), list(errors, ctx) }   field() is called per field; message is null when fixed
   * Can also be set in HTML: <form data-lt-display="summary inline">
   */
  display: 'inline',
  /** Add classes.invalid / classes.valid to the fields themselves (the red border) */
  highlight: true,
  /** A key of `presets`, e.g. 'bootstrap5' */
  preset: null,
  classes: {
    invalid: 'lt-invalid',
    valid: 'lt-valid',
    message: 'lt-message',
    summary: 'lt-summary',
    container: 'lt-has-error',
    disabled: 'lt-disabled',
  },
  /** Selector for a wrapper that also gets classes.container, e.g. '.form-group' */
  container: null,
  /** Mark fields that pass, too */
  showValid: false,
  /** Re-check fields as the user types, after they have left the field or tried to submit */
  live: true,
  /** Intercept the form's submit event and block it while invalid */
  handleSubmit: true,
  /** Called instead of submitting when the form is valid: (result, event) => void */
  onValid: null,
  /** Called after a failed submit: (result, event) => void */
  onInvalid: null,
  focusInvalid: true,
  scroll: true,
  validateHidden: false,
  validateDisabled: false,
  nativeAttributes: true,
  legacyClasses: true,
  /** Use the field's title attribute as its error message (as the old library did) */
  useTitle: false,
  messages: {},
  /** Rules for this form only: { name: fn | { validate, message, skipEmpty } } */
  rules: {},
  /** Element or selector to put the summary in. Or mark a place in HTML: <div data-lt-summary></div> */
  summaryTarget: null,
  /** Where the summary goes otherwise: 'top' | 'bottom' (inside the form) | 'before' | 'after' (outside it) */
  summaryPosition: 'top',
  /**
   * Opt-in. Make the submit buttons look disabled while the form is invalid.
   *   true:       aria-disabled; the button can still be clicked, and a click shows the errors
   *   'disabled': a real disabled button
   */
  disableWhileInvalid: false,
  /**
   * Opt-in. Disable the submit buttons while async checks run and after a valid submit,
   * so a double click cannot send the form twice. A string also replaces the label: 'Saving…'.
   */
  disableWhileSubmitting: false,
  /** The buttons those two options manage. Default: the form's submit buttons and any [data-lt-submit]. */
  submitButtons: null,
  summaryTitle: 'Please fix the following:',
  alert: (message) => globalThis.alert(message),
  injectStyles: true,
  /** CSP nonce for the injected <style> */
  nonce: null,
};

const presets = {
  bootstrap5: {
    classes: { invalid: 'is-invalid', valid: 'is-valid', message: 'invalid-feedback d-block', summary: 'alert alert-danger', container: '' },
  },
  bootstrap4: {
    classes: { invalid: 'is-invalid', valid: 'is-valid', message: 'invalid-feedback d-block', summary: 'alert alert-danger', container: '' },
  },
  bootstrap3: {
    container: '.form-group',
    classes: { invalid: '', valid: '', message: 'help-block', summary: 'alert alert-danger', container: 'has-error' },
  },
};

function injectStyles(doc, nonce) {
  if (!STYLES || doc.getElementById('lt-styles')) return;
  const style = doc.createElement('style');
  style.id = 'lt-styles';
  if (nonce) style.nonce = nonce;
  style.textContent = STYLES;
  // Prepend, so the page's own stylesheets win at equal specificity.
  (doc.head || doc.documentElement).prepend(style);
}

/* ------------------------------------------------------------------ *
 * Validator
 * ------------------------------------------------------------------ */

const instances = new WeakMap();
let uid = 0;

/**
 * @typedef {{ element: Element, name: string, rule: string, message: string }} FieldError
 * @typedef {{ valid: boolean, errors: FieldError[], first: FieldError|null }} Result
 */

class Validator {
  /**
   * Attaches to a form (or any container of fields). Creating a second Validator
   * for the same element returns the first one, with the new options merged in.
   */
  constructor(target, options = {}) {
    const root = resolveElement(target);
    if (!root) throw new Error(`[litmus] Form not found: ${target}`);
    const existing = instances.get(root);
    if (existing) {
      existing.configure(options);
      return existing;
    }
    this.root = root;
    this.doc = root.ownerDocument;
    this.id = ++uid;
    this._userOptions = {};
    this._messageEls = new WeakMap();
    this._touched = new WeakSet();
    this._errors = new Map();
    this._seq = new WeakMap();
    this._submitted = false;
    this._bypass = false;
    this._off = [];
    this._locks = new Set();
    this._buttonState = new Map();
    this.configure(options);
    instances.set(root, this);
    this._bind();
    this._refreshValidity();
  }

  /** The Validator already attached to a form, or null. */
  static get(target) {
    const root = resolveElement(target);
    return (root && instances.get(root)) || null;
  }

  /** Merges in new options. */
  configure(options = {}) {
    const user = { ...this._userOptions, ...options };
    user.classes = { ...this._userOptions.classes, ...options.classes };
    user.messages = { ...this._userOptions.messages, ...options.messages };
    user.rules = { ...this._userOptions.rules, ...options.rules };
    this._userOptions = user;
    const fromHtml = this._htmlOptions();
    const preset = presets[user.preset ?? fromHtml.preset] || {};
    this.options = {
      ...defaults,
      ...preset,
      ...fromHtml,
      ...user,
      classes: { ...defaults.classes, ...preset.classes, ...user.classes },
      messages: { ...defaults.messages, ...user.messages },
      rules: { ...defaults.rules, ...user.rules },
    };
    if (this.options.injectStyles) injectStyles(this.doc, this.options.nonce);
    if (this.options.handleSubmit && this.root.tagName === 'FORM') this.root.noValidate = true;
    if (this._locks) this._refreshValidity();
    return this;
  }

  /**
   * Options written on the form: data-lt-display, data-lt-highlight, data-lt-live, data-lt-preset,
   * data-lt-summary-position, data-lt-disable-while-invalid, data-lt-disable-while-submitting.
   */
  _htmlOptions() {
    const out = {};
    const attr = (name) => this.root.getAttribute(`data-lt-${name}`);
    const bool = (v) => v !== 'false' && v !== '0' && v !== 'no';
    if (attr('display')) {
      const list = attr('display').split(/[\s,]+/).filter(Boolean);
      out.display = list.length === 1 ? list[0] : list;
    }
    if (attr('highlight') !== null) out.highlight = bool(attr('highlight'));
    if (attr('live') !== null) out.live = bool(attr('live'));
    if (attr('preset')) out.preset = attr('preset');
    if (attr('summary-position')) out.summaryPosition = attr('summary-position');
    if (attr('disable-while-invalid') !== null) {
      const v = attr('disable-while-invalid');
      out.disableWhileInvalid = v === 'disabled' ? 'disabled' : bool(v);
    }
    if (attr('disable-while-submitting') !== null) {
      const v = attr('disable-while-submitting');
      out.disableWhileSubmitting = v === '' || v === 'true' ? true : (bool(v) && v);
    }
    return out;
  }

  /** The fields in the form, in document order. Fields inside [data-lt-ignore] are left out. */
  fields() {
    const list = this.root.tagName === 'FORM'
      ? Array.from(this.root.elements)
      : Array.from(this.root.querySelectorAll('input, select, textarea'));
    return list.filter((el) => FIELD_TAGS.has(el.tagName)
      && !SKIP_TYPES.has(el.type)
      && !el.closest('[data-lt-ignore]'));
  }

  /** The rules that apply to one field: [{ name, args }], with required first. */
  rulesFor(el) {
    const out = [];
    const seen = new Set();
    const add = (name, args = []) => {
      if (seen.has(name)) return;
      seen.add(name);
      out.push({ name, args: args.map(String) });
    };
    for (const r of parseRules(el.getAttribute('data-validate'))) add(r.name, r.args);
    if (this.options.nativeAttributes) {
      if (el.required) add('required');
      if (el.type === 'email') add('email');
      if (el.type === 'url') add('url');
      if (el.type === 'number') add('numeric');
      if (el.hasAttribute('minlength')) add('minLength', [el.getAttribute('minlength')]);
      if (el.hasAttribute('maxlength') && el.maxLength >= 0) add('maxLength', [el.getAttribute('maxlength')]);
      if (el.type === 'number' || el.type === 'range') {
        if (el.getAttribute('min') !== null && el.getAttribute('min') !== '') add('min', [el.getAttribute('min')]);
        if (el.getAttribute('max') !== null && el.getAttribute('max') !== '') add('max', [el.getAttribute('max')]);
      }
      if (el.hasAttribute('pattern')) add('pattern');
    }
    if (this.options.legacyClasses) {
      for (const cls of el.classList) {
        for (const r of rulesForClass(cls)) add(r.name, r.args);
      }
    }
    out.sort((a, b) => (b.name === 'required') - (a.name === 'required'));
    return out;
  }

  /** Checks every field and shows the errors. Resolves to a Result. */
  async validate(opts = {}) {
    const units = this._units();
    const result = await this._run(units, false);
    this._apply(result, units, opts);
    return result;
  }

  /** Like validate(), but synchronous. Async rules are skipped with a warning. */
  validateSync(opts = {}) {
    const units = this._units();
    const result = this._run(units, true);
    this._apply(result, units, opts);
    return result;
  }

  /** Checks without showing anything. Resolves to true or false. */
  async isValid() {
    return (await this._run(this._units(), false)).valid;
  }

  /** Checks one field and updates its message. Resolves to its message, or null. */
  async validateField(target) {
    const el = resolveElement(target, this.doc) || this.root.querySelector(`[name="${target}"]`);
    const unit = el && this._unitFor(el);
    if (!unit) return null;
    const error = await this._check(unit);
    this._renderUnit(unit, error, { neutral: !unit.rules.length });
    this._report('field');
    return error ? error.message : null;
  }

  /**
   * Shows errors you already have, for example from the server.
   *   v.showErrors({ email: 'This email is already registered.' })
   */
  showErrors(errors, opts = {}) {
    const list = Array.isArray(errors)
      ? errors
      : Object.entries(errors).map(([name, message]) => ({ name, message }));
    const units = this._units({ all: true });
    const found = [];
    for (const { name, element, message } of list) {
      const el = element ? resolveElement(element, this.doc) : null;
      const unit = units.find((u) => (el ? u.group.includes(el) : u.el.name === name || u.el.id === name));
      if (!unit) {
        warnOnce(`showErrors:${name}`, `showErrors: no field named "${name}"`);
        continue;
      }
      found.push({ element: unit.el, name: unit.el.name || unit.el.id, rule: 'server', message, unit });
    }
    for (const e of found) this._renderUnit(e.unit, e);
    const result = makeResult(found.map(({ unit, ...e }) => e));
    this._finish(result, { ...opts, reason: 'server' });
    return result;
  }

  /** The errors currently shown, in document order. */
  errors() {
    return this._currentErrors().map(({ element, name, rule, message }) => ({ element, name, rule, message }));
  }

  /** Removes every message and highlight. */
  reset() {
    for (const unit of this._units({ all: true })) this._renderUnit(unit, null, { neutral: true });
    this._errors.clear();
    this._submitted = false;
    this._report('reset');
  }

  /** Removes the errors and every listener. */
  destroy() {
    this.reset();
    this._locks.clear();
    this._updateButtons();
    this._summary?.remove();
    this._off.forEach((off) => off());
    this._off = [];
    instances.delete(this.root);
  }

  /* ---------------- internals ---------------- */

  _shouldValidate(el) {
    if (!this.options.validateDisabled && el.disabled) return false;
    if (!this.options.validateDisabled && el.closest('fieldset[disabled]')) return false;
    if (!this.options.validateHidden && el.type !== 'hidden' && !isVisible(el)) return false;
    return true;
  }

  /** Groups checkbox/radio fields by name; one unit per field otherwise. */
  _units({ all = false } = {}) {
    const fields = this.fields();
    const units = [];
    const groups = new Set();
    for (const el of fields) {
      let group = [el];
      if (isCheckable(el) && el.name) {
        if (groups.has(el.name)) continue;
        groups.add(el.name);
        group = fields.filter((x) => isCheckable(x) && x.name === el.name);
      }
      const active = all ? group : group.filter((x) => this._shouldValidate(x));
      if (!active.length) continue;
      const rules = [];
      let owner = active[0];
      for (const x of active) {
        const own = this.rulesFor(x);
        if (own.length && !rules.length) owner = x;
        for (const r of own) if (!rules.some((y) => y.name === r.name)) rules.push(r);
      }
      rules.sort((a, b) => (b.name === 'required') - (a.name === 'required'));
      if (!all && !rules.length && !fieldChecks.length) continue;
      units.push({ el: owner, group, rules });
    }
    return units;
  }

  _unitFor(el) {
    return this._units({ all: true }).find((u) => u.group.includes(el)) || null;
  }

  _value(unit) {
    const { el } = unit;
    if (isCheckable(el)) return unit.group.filter((x) => x.checked).map((x) => x.value);
    if (el.tagName === 'SELECT' && el.multiple) return Array.from(el.selectedOptions).map((o) => o.value);
    return el.value ?? '';
  }

  /** Returns an error object, null, or a Promise of either. */
  _check(unit) {
    const ctx = { el: unit.el, group: unit.group, root: this.root, form: this.root, validator: this };
    ctx.value = this._value(unit);
    for (const check of fieldChecks) {
      for (const x of unit.group) {
        const m = check(x, ctx);
        if (m) return { rule: 'check', message: String(m) };
      }
    }
    if (!this._shouldValidate(unit.el) && !unit.group.some((x) => this._shouldValidate(x))) return null;
    return this._runRules(unit.rules, 0, ctx, isEmpty(ctx.value));
  }

  /** A rule from options.rules (this form only), else the global registry. */
  _rule(name) {
    const local = this.options.rules?.[name];
    if (local) return typeof local === 'function' ? { validate: local, skipEmpty: true } : { skipEmpty: true, ...local };
    return registry.get(name);
  }

  _runRules(list, start, ctx, empty) {
    for (let i = start; i < list.length; i++) {
      const { name, args } = list[i];
      const rule = this._rule(name);
      if (!rule) {
        warnOnce(`rule:${name}`, `Unknown rule "${name}" on`, ctx.el);
        continue;
      }
      if (empty && rule.skipEmpty) continue;
      let res;
      try {
        res = rule.validate(ctx.value, args, ctx);
      } catch (err) {
        console.error(`[litmus] Rule "${name}" threw`, err);
        continue;
      }
      if (isThenable(res)) {
        return Promise.resolve(res).then(
          (r) => this._outcome(r, list[i], ctx) || this._runRules(list, i + 1, ctx, empty),
          (err) => {
            console.error(`[litmus] Rule "${name}" rejected`, err);
            return this._runRules(list, i + 1, ctx, empty);
          },
        );
      }
      const error = this._outcome(res, list[i], ctx);
      if (error) return error;
    }
    return null;
  }

  _outcome(res, { name, args }, ctx) {
    if (res === false) return { rule: name, message: this._message(name, args, ctx) };
    if (typeof res === 'string' && res !== '') return { rule: name, message: res };
    return null;
  }

  _message(name, args, ctx) {
    const { el } = ctx;
    const key = `msg${name[0].toUpperCase()}${name.slice(1)}`;
    let m = el.dataset[key] ?? el.dataset.msg;
    if (m == null && el.title && (this.options.useTitle || el.classList.contains('useTitle'))) m = el.title;
    if (m == null) m = this.options.messages[name] ?? this.options.rules?.[name]?.message
      ?? messages[name] ?? registry.get(name)?.message ?? messages.invalid;
    if (typeof m === 'function') m = m(args, ctx);
    return String(m)
      .replace(/\{(\d+)\}/g, (_, i) => args[i] ?? '')
      .replace(/\{args\}/g, args.join(', '))
      .replace(/\{label\}/g, fieldLabel(el) || 'This field');
  }

  _run(units, sync, quiet = false) {
    const checks = units.map((u) => this._check(u));
    const finish = (found) => makeResult(found
      .map((error, i) => error && { element: units[i].el, name: units[i].el.name || units[i].el.id, ...error })
      .filter(Boolean));
    if (!checks.some(isThenable)) return finish(checks);
    if (sync) {
      if (!quiet) warnOnce('sync-async', 'An async rule was skipped by validateSync(); use validate() instead.');
      return finish(checks.map((c) => (isThenable(c) ? null : c)));
    }
    return Promise.all(checks).then(finish);
  }

  _display() {
    const d = this.options.display;
    return new Set(Array.isArray(d) ? d : [d]);
  }

  /** Updates the summary and calls display functions with the errors shown now. */
  _report(reason, { summary = true } = {}) {
    const display = this._display();
    const errors = this.errors();
    if (summary) this._renderSummary(display.has('summary') ? errors : []);
    for (const d of display) {
      const fn = typeof d === 'function' ? d : d && typeof d.list === 'function' ? d.list.bind(d) : null;
      if (fn) this._call(() => fn(errors, { reason, validator: this }));
    }
  }

  /** Calls field() on object reporters. message is null when the field is fixed. */
  _reportField(el, message) {
    for (const d of this._display()) {
      if (d && typeof d === 'object' && typeof d.field === 'function') {
        this._call(() => d.field(el, message, { validator: this }));
      }
    }
  }

  _call(fn) {
    try {
      fn();
    } catch (err) {
      console.error('[litmus] display reporter threw', err);
    }
  }

  _apply(result, units, opts = {}) {
    if (opts.render === false) return;
    const byEl = new Map(result.errors.map((e) => [e.element, e]));
    const seen = new Set();
    for (const unit of units) {
      seen.add(unit.el);
      this._renderUnit(unit, byEl.get(unit.el) || null, { neutral: !unit.rules.length });
    }
    // Fields that are now hidden or disabled lose any old error.
    for (const unit of this._units({ all: true })) {
      if (!seen.has(unit.el) && this._errors.has(unit.el)) this._renderUnit(unit, null, { neutral: true });
    }
    this._finish(result, opts);
  }

  _finish(result, opts) {
    if (this.options.disableWhileInvalid) {
      if (result.valid && !this._errors.size) this._locks.delete('invalid');
      else this._locks.add('invalid');
      this._updateButtons();
    }
    const display = this._display();
    this._report(opts.reason || 'validate');
    if (result.first && display.has('alert') && opts.alert !== false) this.options.alert(result.first.message);
    if (result.first && this.options.focusInvalid && opts.focus !== false) {
      if (display.has('summary') && this._summary?.isConnected && !this._summary.hidden) this._focus(this._summary);
      else this._focus(result.first.element);
    }
    if (result.first && display.has('native') && opts.focus !== false) {
      const el = result.first.element;
      if (typeof el.reportValidity === 'function') el.reportValidity();
    }
    this.root.dispatchEvent(new (this.doc.defaultView.CustomEvent)('litmus:validated', { bubbles: true, detail: result }));
  }

  _focus(el) {
    const target = (widgetFor(el) && highlightTarget(el)) || el;
    try {
      target.focus({ preventScroll: true });
    } catch { /* not focusable */ }
    if (this.options.scroll && typeof target.scrollIntoView === 'function') {
      const reduce = this.doc.defaultView.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    }
  }

  _renderUnit(unit, error, { neutral = false } = {}) {
    const { classes } = this.options;
    const display = this._display();
    const targets = [];
    for (const x of unit.group) {
      targets.push(x);
      const h = highlightTarget(x);
      if (h) targets.push(h);
    }
    const { highlight } = this.options;
    const container = this.options.container ? unit.el.closest(this.options.container) : null;
    const wasInvalid = this._errors.has(unit.el);

    if (error) {
      this._errors.set(unit.el, { element: unit.el, name: unit.el.name || unit.el.id, ...error });
      if (highlight) {
        for (const t of targets) {
          removeClasses(t, classes.valid);
          addClasses(t, classes.invalid);
        }
        if (container) addClasses(container, classes.container);
      }
      unit.group.forEach((x) => {
        x.setAttribute('aria-invalid', 'true');
        if (display.has('native')) x.setCustomValidity?.(error.message);
      });
      if (display.has('inline')) {
        const msg = this._messageEl(unit);
        msg.textContent = error.message;
        for (const x of unit.group) {
          const ids = splitClasses(x.getAttribute('aria-describedby'));
          if (!ids.includes(msg.id)) x.setAttribute('aria-describedby', [...ids, msg.id].join(' '));
        }
      } else {
        this._removeMessage(unit);
      }
      this._reportField(unit.el, error.message);
      if (!wasInvalid) unit.el.dispatchEvent(new (this.doc.defaultView.CustomEvent)('litmus:invalid', { bubbles: true, detail: error }));
      return;
    }

    this._errors.delete(unit.el);
    for (const t of targets) {
      removeClasses(t, classes.invalid);
      if (highlight && this.options.showValid && !neutral) addClasses(t, classes.valid);
      else removeClasses(t, classes.valid);
    }
    unit.group.forEach((x) => {
      x.removeAttribute('aria-invalid');
      x.setCustomValidity?.('');
    });
    if (container) removeClasses(container, classes.container);
    this._removeMessage(unit);
    if (wasInvalid) {
      this._reportField(unit.el, null);
      unit.el.dispatchEvent(new (this.doc.defaultView.CustomEvent)('litmus:valid', { bubbles: true }));
    }
  }

  _messageEl(unit) {
    let msg = this._messageEls.get(unit.el);
    if (msg && msg.isConnected) {
      msg.className = '';
      addClasses(msg, this.options.classes.message);
      return msg;
    }
    msg = this.doc.createElement('div');
    addClasses(msg, this.options.classes.message);
    msg.id = `lt-msg-${this.id}-${++uid}`;
    msg.setAttribute('data-lt-message', '');

    const slot = this._messageSlot(unit);
    if (slot) {
      slot.appendChild(msg);
    } else {
      const last = unit.group[unit.group.length - 1];
      const anchor = widgetFor(last)
        || (isCheckable(last) && last.closest('.form-check, .checkbox, .radio, label'))
        || last.closest('.input-group')
        || last;
      anchor.insertAdjacentElement('afterend', msg);
    }
    this._messageEls.set(unit.el, msg);
    return msg;
  }

  /** An explicit place for the message: data-lt-message="#sel" on the field, or [data-lt-message-for="name"]. */
  _messageSlot(unit) {
    const sel = unit.el.getAttribute('data-lt-message');
    if (sel) return resolveElement(sel, this.doc);
    const key = unit.el.name || unit.el.id;
    if (!key) return null;
    return Array.from(this.doc.querySelectorAll('[data-lt-message-for]'))
      .find((n) => n.getAttribute('data-lt-message-for') === key) || null;
  }

  _removeMessage(unit) {
    const msg = this._messageEls.get(unit.el);
    if (!msg) return;
    for (const x of unit.group) {
      const ids = splitClasses(x.getAttribute('aria-describedby')).filter((id) => id !== msg.id);
      if (ids.length) x.setAttribute('aria-describedby', ids.join(' '));
      else x.removeAttribute('aria-describedby');
    }
    msg.remove();
    this._messageEls.delete(unit.el);
  }

  _renderSummary(errors) {
    if (!errors.length) {
      if (this._summary) this._summary.hidden = true;
      return;
    }
    let box = this._summary;
    if (!box) {
      box = this.doc.createElement('div');
      box.setAttribute('role', 'alert');
      box.tabIndex = -1;
      this._summary = box;
    }
    this._placeSummary(box);
    box.className = '';
    addClasses(box, this.options.classes.summary);
    box.hidden = false;
    box.replaceChildren();
    if (this.options.summaryTitle) {
      const title = this.doc.createElement('p');
      title.className = 'lt-summary-title';
      title.textContent = this.options.summaryTitle;
      box.appendChild(title);
    }
    const list = this.doc.createElement('ul');
    for (const e of errors) {
      const li = this.doc.createElement('li');
      const a = this.doc.createElement('a');
      a.href = e.element.id ? `#${e.element.id}` : '#';
      const label = fieldLabel(e.element);
      a.textContent = label ? `${label}: ${e.message}` : e.message;
      a.addEventListener('click', (ev) => {
        ev.preventDefault();
        this._focus(e.element);
      });
      li.appendChild(a);
      list.appendChild(li);
    }
    box.appendChild(list);
  }

  /** summaryTarget, else a [data-lt-summary] placeholder, else summaryPosition. */
  _placeSummary(box) {
    const target = (this.options.summaryTarget && resolveElement(this.options.summaryTarget, this.doc))
      || this._summarySlot();
    if (target) {
      if (box.parentNode !== target) target.appendChild(box);
      return;
    }
    const { root } = this;
    switch (this.options.summaryPosition) {
      case 'bottom': if (root.lastElementChild !== box) root.append(box); break;
      case 'before': if (root.previousElementSibling !== box) root.before(box); break;
      case 'after': if (root.nextElementSibling !== box) root.after(box); break;
      default: if (root.firstElementChild !== box) root.prepend(box);
    }
  }

  /** <div data-lt-summary> inside the form, or <div data-lt-summary="formId"> anywhere. */
  _summarySlot() {
    const id = this.root.id;
    return Array.from(this.doc.querySelectorAll('[data-lt-summary]')).find((n) => {
      const v = n.getAttribute('data-lt-summary').replace(/^#/, '');
      return v ? v === id : this.root.contains(n);
    }) || null;
  }

  /* ---------------- submit buttons ---------------- */

  _buttons() {
    const sel = this.options.submitButtons;
    if (sel) {
      if (typeof sel === 'string') return Array.from(this.doc.querySelectorAll(sel));
      return sel.length !== undefined ? Array.from(sel) : [sel];
    }
    const submit = 'button:not([type]), button[type="submit"], input[type="submit"], input[type="image"]';
    const list = Array.from(this.root.querySelectorAll(`${submit}, [data-lt-submit]`));
    const id = this.root.id;
    if (id) {
      for (const b of this.doc.querySelectorAll('[form], [data-lt-submit]')) {
        if (list.includes(b)) continue;
        if ((b.getAttribute('form') === id && b.matches(submit))
          || (b.getAttribute('data-lt-submit') || '').replace(/^#/, '') === id) list.push(b);
      }
    }
    return list;
  }

  /** Checks silently (sync rules only) and updates the 'invalid' lock on the buttons. */
  _refreshValidity() {
    if (!this.options.disableWhileInvalid) {
      if (this._locks.delete('invalid')) this._updateButtons();
      return;
    }
    const result = this._run(this._units(), true, true);
    if (result.valid) this._locks.delete('invalid');
    else this._locks.add('invalid');
    this._updateButtons();
  }

  _scheduleValidity() {
    if (!this.options.disableWhileInvalid || this._validityTimer) return;
    this._validityTimer = setTimeout(() => {
      this._validityTimer = null;
      this._refreshValidity();
    }, 60);
  }

  _lockSubmitting() {
    if (!this.options.disableWhileSubmitting) return;
    this._locks.add('submitting');
    // Wait a tick: a disabled submitter would drop its name/value from the data being sent.
    setTimeout(() => this._updateButtons(), 0);
  }

  /** Re-enables the submit buttons after a submit, e.g. when an AJAX save fails. */
  enableSubmit() {
    if (this._locks.delete('submitting')) this._updateButtons();
  }

  _updateButtons() {
    const submitting = this._locks.has('submitting');
    const invalid = this._locks.has('invalid');
    const hard = submitting || (invalid && this.options.disableWhileInvalid === 'disabled');
    const label = submitting && typeof this.options.disableWhileSubmitting === 'string'
      ? this.options.disableWhileSubmitting : null;
    const { disabled: cls } = this.options.classes;
    const current = this._buttons();
    // Buttons no longer managed (removed, or the option turned off) get their own state back.
    for (const [b, st] of this._buttonState) {
      if (!current.includes(b) || (!submitting && !invalid)) this._restoreButton(b, st);
    }
    if (!submitting && !invalid) return;
    for (const b of current) {
      let st = this._buttonState.get(b);
      if (!st) {
        st = { disabled: b.disabled, ariaDisabled: b.getAttribute('aria-disabled'), label: null };
        this._buttonState.set(b, st);
      }
      b.disabled = hard || st.disabled;
      b.setAttribute('aria-disabled', 'true');
      b.setAttribute('data-lt-disabled', submitting ? 'submitting' : 'invalid');
      addClasses(b, cls);
      if (label) {
        if (st.label === null) st.label = b.tagName === 'INPUT' ? b.value : b.innerHTML;
        if (b.tagName === 'INPUT') b.value = label;
        else b.textContent = label;
      } else if (st.label !== null) {
        if (b.tagName === 'INPUT') b.value = st.label;
        else b.innerHTML = st.label;
        st.label = null;
      }
    }
  }

  _restoreButton(b, st) {
    b.disabled = st.disabled;
    if (st.ariaDisabled === null) b.removeAttribute('aria-disabled');
    else b.setAttribute('aria-disabled', st.ariaDisabled);
    b.removeAttribute('data-lt-disabled');
    removeClasses(b, this.options.classes.disabled);
    if (st.label !== null) {
      if (b.tagName === 'INPUT') b.value = st.label;
      else b.innerHTML = st.label;
    }
    this._buttonState.delete(b);
  }

  /** Errors on screen now, in document order. */
  _currentErrors() {
    return Array.from(this._errors.values()).sort((a, b) => (
      a.element.compareDocumentPosition(b.element) & 4 ? -1 : 1));
  }

  _live(el) {
    if (!this.options.live || !el || !FIELD_TAGS.has(el.tagName)) return;
    const unit = this._units().find((u) => u.group.includes(el));
    if (!unit) return;
    const seq = (this._seq.get(unit.el) || 0) + 1;
    this._seq.set(unit.el, seq);
    const done = (error) => {
      if (this._seq.get(unit.el) !== seq) return; // a newer check has started
      const before = this._errors.get(unit.el)?.message;
      this._renderUnit(unit, error, { neutral: !unit.rules.length });
      if (before === (error ? error.message : undefined)) return; // nothing changed
      // Keep an open summary up to date, but don't open one while the user is typing.
      this._report('live', { summary: !!this._summary && !this._summary.hidden });
    };
    const res = this._check(unit);
    if (isThenable(res)) res.then(done);
    else done(res);
  }

  _bind() {
    const on = (type, fn, capture = false) => {
      this.root.addEventListener(type, fn, capture);
      this._off.push(() => this.root.removeEventListener(type, fn, capture));
    };
    const isActive = (el) => this._errors.has(el) || this._submitted
      || (isCheckable(el) && el.name && [...this._errors.keys()].some((k) => k.name === el.name));

    on('input', (e) => {
      this._touched.add(e.target);
      if (isActive(e.target)) this._live(e.target);
      this._scheduleValidity();
    });
    on('change', () => this._scheduleValidity());

    // Back button: the page comes back from the cache with its buttons still disabled.
    const view = this.doc.defaultView;
    const onShow = (e) => { if (e.persisted) this.enableSubmit(); };
    view.addEventListener('pageshow', onShow);
    this._off.push(() => view.removeEventListener('pageshow', onShow));
    // Leaving a field by clicking a button inside the form: a message shown on blur would push
    // the button down between mousedown and mouseup, and the click would be lost.
    // Hold blur checks until the pointer is released and the click has fired.
    const held = new Set();
    let pressing = false;
    const release = () => {
      pressing = false;
      setTimeout(() => {
        held.forEach((el) => this._live(el));
        held.clear();
      }, 0);
    };
    on('pointerdown', () => {
      pressing = true;
      this.doc.addEventListener('pointerup', release, { once: true });
      this.doc.addEventListener('pointercancel', release, { once: true });
    }, true);
    on('focusout', (e) => {
      if (!this._touched.has(e.target)) return;
      if (pressing) held.add(e.target);
      else this._live(e.target);
    });
    on('change', (e) => {
      const el = e.target;
      this._touched.add(el);
      // Typed fields are checked on blur instead (below); a change event also fires then.
      const picked = isCheckable(el) || el.tagName === 'SELECT' || el.type === 'file';
      if (!picked && !isActive(el)) return;
      if (pressing && !picked) held.add(el);
      else this._live(el);
    });

    // select2 and other jQuery plugins fire change through jQuery, which native listeners never see.
    const $ = this.doc.defaultView.jQuery;
    if ($) {
      const ns = `change.litmus${this.id}`;
      $(this.root).on(ns, 'select, input', (e) => {
        if (!e.originalEvent) {
          this._live(e.target);
          this._scheduleValidity();
        }
      });
      this._off.push(() => $(this.root).off(ns));
    }

    if (this.root.tagName === 'FORM') on('submit', (e) => this._onSubmit(e), true);
  }

  _onSubmit(e) {
    if (!this.options.handleSubmit) return;
    if (this._bypass) {
      this._bypass = false;
      return;
    }
    this._submitted = true;
    const units = this._units();
    const pending = this._run(units, false);

    const decide = (result, deferred) => {
      this._apply(result, units);
      if (!result.valid) {
        if (!deferred) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
        this.enableSubmit();
        this.options.onInvalid?.(result, e);
        return;
      }
      if (this.options.onValid) {
        if (!deferred) e.preventDefault();
        this._lockSubmitting();
        const out = this.options.onValid(result, e);
        // An AJAX save that returns a Promise keeps the buttons disabled until it settles.
        if (isThenable(out)) Promise.resolve(out).finally(() => this.enableSubmit());
        else setTimeout(() => this.enableSubmit(), 0);
        return;
      }
      if (deferred) {
        // The buttons were disabled while checking; the submitter must be enabled to be sent.
        this._locks.delete('submitting');
        this._updateButtons();
        this._resubmit(e.submitter);
      }
      this._lockSubmitting();
    };

    if (!isThenable(pending)) {
      decide(pending, false);
      return;
    }
    // An async rule is running: hold the submit, then send it again once it passes.
    e.preventDefault();
    e.stopImmediatePropagation();
    if (this.options.disableWhileSubmitting) {
      this._locks.add('submitting');
      this._updateButtons();
    }
    pending.then((result) => decide(result, true));
  }

  _resubmit(submitter) {
    this._bypass = true;
    const form = this.root;
    if (typeof form.requestSubmit === 'function') {
      if (submitter && submitter.form === form) form.requestSubmit(submitter);
      else form.requestSubmit();
    } else {
      this._bypass = false;
      form.submit();
    }
  }
}

function makeResult(errors) {
  return { valid: errors.length === 0, errors, first: errors[0] || null };
}

/** Same as new Validator(target, options). */
function attach(target, options) {
  return new Validator(target, options);
}

/** Validates once and shows the errors. Resolves to a Result. */
function validate(target, options = {}) {
  return new Validator(target, { handleSubmit: false, ...options }).validate();
}

/** All registered rules, by name. */
const rules = registry;

let legacyApi = null;
const pendingLegacyDefaults = {};

/**
 * Adds a project's own rules, class names, filters, messages and settings in one call.
 * Load the plugin after Litmus and before forms are set up. See README "Extending Litmus".
 *
 *   Litmus.use({
 *     name: 'myproject',
 *     rules:    { smtpHost: (v) => /^[\w.-]+$/.test(v) },
 *     messages: { smtpHost: 'Please enter a valid host name.' },
 *     classes:  { isSmtpHost: 'smtpHost' },
 *     filters:  { hostname: /^[\w.-]*$/ },
 *     filterClasses: { isSmtpHost: 'hostname' },
 *     checks:   [(el) => ...],
 *     presets:  { adminlte: { ... } },
 *     defaults: { display: 'inline' },          // every new Validator
 *     legacy:   { display: 'inline' },          // every deforayValidator.init()
 *     setup(Litmus) { ... },                    // anything else
 *   });
 *
 * A plain function also works: Litmus.use((Litmus) => { Litmus.addRule(...) }).
 */
function use(plugin) {
  const api = getApi();
  if (typeof plugin === 'function') {
    plugin(api);
    return api;
  }
  const p = plugin || {};
  for (const [name, def] of Object.entries(p.rules || {})) addRule(name, def);
  if (p.messages) setMessages(p.messages);
  for (const [cls, spec] of Object.entries(p.classes || {})) addClass(cls, spec);
  for (const [name, def] of Object.entries(p.filters || {})) addFilter(name, def);
  for (const [cls, name] of Object.entries(p.filterClasses || {})) addFilterClass(cls, name);
  for (const fn of p.checks || []) addFieldCheck(fn);
  Object.assign(presets, p.presets || {});
  if (p.defaults) {
    const { classes, messages: msgs, rules: localRules, ...rest } = p.defaults;
    Object.assign(defaults, rest);
    if (classes) defaults.classes = { ...defaults.classes, ...classes };
    if (msgs) defaults.messages = { ...defaults.messages, ...msgs };
    if (localRules) defaults.rules = { ...defaults.rules, ...localRules };
  }
  if (p.legacy) {
    Object.assign(pendingLegacyDefaults, p.legacy);
    if (legacyApi) Object.assign(legacyApi.defaults, p.legacy);
  }
  if (typeof p.setup === 'function') p.setup(api);
  if (p.name) plugins.add(p.name);
  return api;
}

/** Names of the plugins added with use(), e.g. Litmus.plugins.has('myproject'). */
const plugins = new Set();

function getApi() {
  return {
    version, Validator, attach, validate, use, plugins,
    addRule, addClass, addFilter, addFilterClass, addFieldCheck, setMessages, parseRules,
    rules, messages, presets, defaults, isEmpty, toNumber, installLegacy,
  };
}

/* ------------------------------------------------------------------ *
 * Backward compatibility with deforayValidation.js
 * ------------------------------------------------------------------ */

/**
 * Defines window.deforayValidator and the old global helper functions, so pages
 * written for deforayValidation.js keep working unchanged:
 *
 *   if (deforayValidator.init({ formId: 'userForm' })) form.submit();
 *
 * Change how every old form looks with one line, before or after the first init():
 *   deforayValidator.defaults.display = 'inline';
 */
function installLegacy(global = globalThis) {
  const doc = global.document;

  const api = {
    version,
    defaults: {
      display: 'alert',
      useTitle: true,
      handleSubmit: false,
      nativeAttributes: false,
      validateHidden: true,
      validateDisabled: true,
      ...pendingLegacyDefaults,
    },
    settings: null,
    form: null,

    /** Validates the form and reports the first error. Returns true or false, synchronously. */
    init(settings = {}) {
      const v = this._validator(settings);
      if (!v) return false;
      const { valid } = v.validateSync();
      // The page submits the form itself after init() returns true.
      if (valid) v._lockSubmitting();
      return valid;
    },

    /** Re-enables the last form's buttons after disableWhileSubmitting, e.g. when an AJAX save fails. */
    enableSubmit() {
      if (this.form) Validator.get(this.form)?.enableSubmit();
    },

    /** Validates and highlights, without the alert. Returns the first message, or ''. */
    validate() {
      const v = this._validator(this.settings || {});
      if (!v) return '';
      const result = v.validateSync({ alert: false, focus: false });
      return result.first ? result.first.message : '';
    },

    /** Shows an error message. Replace it to use your own dialog. */
    printError(error) {
      global.alert(error, 'err');
      return false;
    },

    _validator(settings) {
      this.settings = settings;
      const { formId, useTitle, ...rest } = settings;
      this.form = formId ? doc.getElementById(formId) : null;
      if (!this.form) {
        console.error(`[litmus] deforayValidator: no element with id "${formId}"`);
        return null;
      }
      // Settings written on the form itself (data-lt-display etc.) win over these defaults.
      const base = { ...this.defaults };
      const camel = (k) => k.replace(/-(\w)/g, (_, c) => c.toUpperCase());
      for (const key of ['display', 'highlight', 'live', 'preset', 'summary-position',
        'disable-while-invalid', 'disable-while-submitting']) {
        if (this.form.hasAttribute(`data-lt-${key}`)) delete base[camel(key)];
      }
      return new Validator(this.form, {
        ...base,
        useTitle: useTitle !== false && this.defaults.useTitle !== false,
        alert: (message) => api.printError(message),
        ...rest,
      });
    },
  };

  global.deforayValidator = api;
  legacyApi = api;

  // Old forms only get a Validator on the first init() call. Forms that ask for
  // disable-while-invalid need one from the start, so their buttons are right on load.
  const attachMarked = () => {
    for (const form of doc.querySelectorAll('[data-lt-disable-while-invalid][id]')) {
      if (!Validator.get(form)) api._validator({ ...(api.settings || {}), formId: form.id });
    }
  };
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', attachMarked, { once: true });
  else attachMarked();

  // Old helpers that some pages call directly. Same signatures and results as before.
  const empty = (s) => s == null || String(s).length === 0;
  const helpers = {
    isRequired: (s) => empty(s),
    isEmail: (s, required) => (empty(s) ? !required : registry.get('email').validate(String(s))),
    isNumeric: (s, required) => (empty(s) ? !required : registry.get('numeric').validate(String(s))),
    isAlpha: (s, required) => (empty(s) ? !required : registry.get('alpha').validate(String(s))),
    isAlphaNum: (s, required) => (empty(s) ? !required : registry.get('alphaNum').validate(String(s))),
    minLength: (s, n) => !empty(s) && charCount(s) >= Number(n),
    maxLength: (s, n) => !empty(s) && charCount(s) <= Number(n),
    exactLength: (s, n) => !empty(s) && charCount(s) === Number(n),
    confirmPassword: (name) => {
      const els = doc.getElementsByName(name);
      return els.length < 2 || els[0].value === els[1].value;
    },
    isRequiredCheckBox: (name) => Array.from(doc.getElementsByName(name)).some((x) => x.checked),
    hasClassName: (el, cls) => !!(el && el.classList)
      && Array.from(el.classList).some((c) => c.toUpperCase() === String(cls).toUpperCase()),
  };
  for (const [name, fn] of Object.entries(helpers)) {
    if (typeof global[name] === 'undefined') global[name] = fn;
  }
  return api;
}

global.Litmus = { version, isEmpty, toNumber, addRule, addFieldCheck, messages, setMessages, parseRules, addClass, addFilter, addFilterClass, defaults, presets, Validator, attach, validate, rules, use, plugins, installLegacy };
installLegacy(global);
})(typeof window !== 'undefined' ? window : globalThis);
