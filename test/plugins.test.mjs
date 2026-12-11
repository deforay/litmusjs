import { test } from 'node:test';
import assert from 'node:assert/strict';
import { page, $, $$, type, submit } from './helpers.mjs';

/** Simulates typing or pasting through beforeinput, as a browser does. Returns the new value. */
function insert(w, el, text, inputType = 'insertText') {
  const ev = new w.InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType, data: text });
  el.focus();
  if (el.dispatchEvent(ev)) el.setRangeText(text, el.selectionStart, el.selectionEnd, 'end');
  return el.value;
}

test('use() adds rules, class names and messages in one call', () => {
  const w = page(`<form id="f"><input name="gst" class="isGstNumber" value="bad"><input name="r" class="isBetween_1_5" value="9"></form>`);
  w.Litmus.use({
    name: 'india',
    rules: { gst: (v) => /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(v) },
    messages: { gst: 'Please enter a valid GSTIN.' },
    classes: { isGstNumber: 'gst', 'isBetween_*': 'between' },
  });
  const v = new w.Litmus.Validator('#f');
  assert.equal(submit(w, '#f'), false);
  assert.deepEqual(Array.from(v.errors(), (e) => e.message), ['Please enter a valid GSTIN.', 'Please enter a value between 1 and 5.']);
  assert.ok(w.Litmus.plugins.has('india'));
});

test('a class can stand for several rules', async () => {
  const w = page(`<form id="f"><input name="p" class="isPin" value="12345a"></form>`);
  w.Litmus.addClass('isPin', 'digits|exactLength:6');
  const r = await new w.Litmus.Validator('#f').validate();
  assert.equal(r.first.rule, 'digits');
});

test('a plugin can replace a built-in rule, e.g. a stricter phone check', async () => {
  const w = page(`<form id="f"><input name="m" class="isMobile" value="+44 20 7946 0958"></form>`);
  w.Litmus.use({ rules: { phone: { validate: (v) => /^(\+91)?[6-9]\d{9}$/.test(v.replace(/\s/g, '')), message: 'Please enter a 10-digit mobile number.' } } });
  const r = await new w.Litmus.Validator('#f').validate();
  assert.equal(r.first.message, 'Please enter a 10-digit mobile number.');
});

test('rules can belong to one form only', async () => {
  const w = page(`<form id="a"><input name="x" data-validate="even" value="3"></form><form id="b"><input name="x" data-validate="even" value="3"></form>`);
  const orig = console.warn;
  console.warn = () => {};
  try {
    const a = await new w.Litmus.Validator('#a', { rules: { even: { validate: (v) => Number(v) % 2 === 0, message: 'Even only.' } } }).validate();
    const b = await new w.Litmus.Validator('#b').validate();
    assert.equal(a.first.message, 'Even only.');
    assert.equal(b.valid, true, 'the other form does not know the rule');
  } finally {
    console.warn = orig;
  }
});

test('a plugin can set defaults for every new form', async () => {
  const w = page(`<form id="f"><input name="a" class="isRequired"></form>`);
  w.Litmus.use({ defaults: { display: 'summary', classes: { summary: 'alert alert-danger' } } });
  new w.Litmus.Validator('#f');
  submit(w, '#f');
  assert.ok($(w, '.alert.alert-danger'));
  assert.equal(w.Litmus.defaults.classes.invalid, 'lt-invalid', 'other classes are kept');
});

test('a plugin can set legacy defaults, before or after the legacy API is installed', () => {
  const w = page(`<form id="f"><input name="a" class="isRequired" title="Fill a"></form>`, { bundle: 'legacy' });
  w.Litmus.use({ legacy: { display: 'inline' } });
  w.deforayValidator.init({ formId: 'f' });
  assert.deepEqual(w.alerts, []);
  assert.equal($(w, '.lt-message').textContent, 'Fill a');
});

test('checks run on every field', async () => {
  const w = page(`<form id="f"><input name="d" value="2099-01-01"></form>`);
  w.Litmus.use({ checks: [(el) => (el.value > '2030' ? 'Dates cannot be in the future.' : '')] });
  const r = await new w.Litmus.Validator('#f').validate();
  assert.equal(r.first.message, 'Dates cannot be in the future.');
});

test('a function plugin gets the API', () => {
  const w = page('');
  let got = null;
  w.Litmus.use((L) => { got = L; });
  assert.equal(typeof got.addRule, 'function');
  assert.equal(got.Validator, w.Litmus.Validator);
});

test('filters block characters as they are typed', () => {
  const w = page(`<input id="pin" data-filter="digits"><input id="free">`);
  const pin = $(w, '#pin');
  assert.equal(insert(w, pin, '12'), '12');
  assert.equal(insert(w, pin, 'a'), '12');
  assert.equal(insert(w, $(w, '#free'), 'a'), 'a', 'fields without a filter are untouched');
});

test('pasting keeps the characters that fit', () => {
  const w = page(`<input id="pin" data-filter="digits">`);
  assert.equal(insert(w, $(w, '#pin'), '12-34 5', 'insertFromPaste'), '12345');
});

test('the phone filter allows + only at the start', () => {
  const w = page(`<input id="m" data-filter="phone">`);
  const m = $(w, '#m');
  insert(w, m, '+91');
  assert.equal(insert(w, m, '+'), '+91');
  assert.equal(insert(w, m, ' 98'), '+91 98');
});

test('filter classes and custom filters', () => {
  const w = page(`<input id="m" class="isMobile"><input id="pin" class="isPincode">`);
  w.Litmus.use({
    filters: { pincode: /^\d{0,6}$/ },
    filterClasses: { isMobile: 'phone', isPincode: 'pincode' },
  });
  assert.equal(insert(w, $(w, '#m'), 'x'), '');
  assert.equal(insert(w, $(w, '#pin'), '1234567', 'insertFromPaste'), '123456');
});

test('filters are opt-in: legacy classes do not filter on their own', () => {
  const w = page(`<input id="m" class="isMobile">`, { bundle: 'legacy' });
  assert.equal(insert(w, $(w, '#m'), 'x'), 'x');
});
