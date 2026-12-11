import { test } from 'node:test';
import assert from 'node:assert/strict';
import { page, $, $$, type, submit, tick } from './helpers.mjs';

const FORM = `
<form id="f">
  <label for="name">Name</label><input id="name" name="name" class="isRequired">
  <label for="email">Email</label><input id="email" name="email" type="email">
  <button id="save" name="action" value="save"><b>Save</b></button>
</form>
<button id="outside" form="f">Save from outside</button>
<button id="other" type="button">Not managed</button>`;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const isSoftDisabled = (b) => b.getAttribute('aria-disabled') === 'true' && b.classList.contains('lt-disabled') && !b.disabled;

test('buttons are left alone by default', () => {
  const w = page(FORM);
  new w.Litmus.Validator('#f');
  assert.equal($(w, '#save').hasAttribute('aria-disabled'), false);
  submit(w, '#f');
  assert.equal($(w, '#save').hasAttribute('aria-disabled'), false);
});

test('disableWhileInvalid: buttons look disabled from the start but stay clickable', async () => {
  const w = page(FORM);
  new w.Litmus.Validator('#f', { disableWhileInvalid: true });
  assert.ok(isSoftDisabled($(w, '#save')));
  assert.ok(isSoftDisabled($(w, '#outside')), 'includes a button outside the form with form="f"');
  assert.equal($(w, '#other').hasAttribute('aria-disabled'), false);
  assert.equal($$(w, '.lt-message').length, 0, 'no errors shown before the user does anything');

  type(w, '#name', 'Amit');
  await wait(100);
  assert.equal($(w, '#save').hasAttribute('aria-disabled'), false, 'enabled once valid');
  assert.equal($(w, '#save').disabled, false);

  type(w, '#email', 'bad');
  await wait(100);
  assert.ok(isSoftDisabled($(w, '#save')), 'disabled again when a field becomes invalid');
});

test('disableWhileInvalid: clicking the soft-disabled button shows the errors', () => {
  const w = page(FORM);
  new w.Litmus.Validator('#f', { disableWhileInvalid: true });
  assert.equal(submit(w, '#f'), false);
  assert.equal($(w, '.lt-message').textContent, 'This field is required.');
});

test("disableWhileInvalid: 'disabled' uses a real disabled button", async () => {
  const w = page(FORM);
  new w.Litmus.Validator('#f', { disableWhileInvalid: 'disabled' });
  assert.equal($(w, '#save').disabled, true);
  type(w, '#name', 'Amit');
  await wait(100);
  assert.equal($(w, '#save').disabled, false);
});

test('a button that was disabled to begin with stays disabled', async () => {
  const w = page(FORM.replace('<button id="save"', '<button id="save" disabled'));
  new w.Litmus.Validator('#f', { disableWhileInvalid: 'disabled' });
  type(w, '#name', 'Amit');
  await wait(100);
  assert.equal($(w, '#save').disabled, true);
});

test('disableWhileSubmitting: disabled with a new label after a valid submit, after the data is sent', async () => {
  const w = page(FORM);
  new w.Litmus.Validator('#f', { disableWhileSubmitting: 'Saving…' });
  type(w, '#name', 'Amit');
  let sentWhileEnabled = null;
  $(w, '#f').addEventListener('submit', (e) => { sentWhileEnabled = !$(w, '#save').disabled; e.preventDefault(); });
  submit(w, '#f');
  assert.equal(sentWhileEnabled, true, 'the submitter is still enabled while the form data is built');
  await tick();
  assert.equal($(w, '#save').disabled, true);
  assert.equal($(w, '#save').textContent, 'Saving…');
  assert.equal($(w, '#save').getAttribute('data-lt-disabled'), 'submitting');
  w.Litmus.Validator.get('#f').enableSubmit();
  assert.equal($(w, '#save').disabled, false);
  assert.equal($(w, '#save').innerHTML, '<b>Save</b>', 'the original label comes back, markup and all');
});

test('disableWhileSubmitting: an invalid submit does not disable anything', async () => {
  const w = page(FORM);
  new w.Litmus.Validator('#f', { disableWhileSubmitting: true });
  submit(w, '#f');
  await tick();
  assert.equal($(w, '#save').disabled, false);
});

test('disableWhileSubmitting: stays disabled until an onValid promise settles', async () => {
  const w = page(FORM);
  let finish;
  new w.Litmus.Validator('#f', {
    disableWhileSubmitting: true,
    onValid: () => new Promise((r) => { finish = r; }),
  });
  type(w, '#name', 'Amit');
  submit(w, '#f');
  await tick();
  assert.equal($(w, '#save').disabled, true);
  finish();
  await tick();
  assert.equal($(w, '#save').disabled, false);
});

test('disableWhileSubmitting: disabled during an async check, enabled again if it fails', async () => {
  const w = page(`<form id="f"><input name="u" value="taken" data-validate="unique"><button id="save">Go</button></form>`);
  w.Litmus.addRule('unique', (v) => new Promise((r) => setTimeout(() => r(v !== 'taken'), 20)));
  new w.Litmus.Validator('#f', { disableWhileSubmitting: true });
  submit(w, '#f');
  assert.equal($(w, '#save').disabled, true, 'disabled while checking');
  await wait(40);
  assert.equal($(w, '#save').disabled, false, 'enabled again after the check failed');
});

test('disableWhileSubmitting: coming back with the Back button re-enables the buttons', async () => {
  const w = page(FORM);
  new w.Litmus.Validator('#f', { disableWhileSubmitting: true });
  type(w, '#name', 'Amit');
  $(w, '#f').addEventListener('submit', (e) => e.preventDefault());
  submit(w, '#f');
  await tick();
  assert.equal($(w, '#save').disabled, true);
  w.dispatchEvent(new w.PageTransitionEvent('pageshow', { persisted: true }));
  assert.equal($(w, '#save').disabled, false);
});

test('legacy: init() returning true disables [data-lt-submit] buttons', async () => {
  const w = page(`<form id="f" data-lt-disable-while-submitting="Saving…"><input name="a" class="isRequired" value="x">
    <button type="button" id="go" data-lt-submit onclick="validateNow()">Save</button></form>`, { bundle: 'legacy' });
  assert.equal(w.deforayValidator.init({ formId: 'f' }), true);
  await tick();
  assert.equal($(w, '#go').disabled, true);
  assert.equal($(w, '#go').textContent, 'Saving…');
  w.deforayValidator.enableSubmit();
  assert.equal($(w, '#go').textContent, 'Save');
});

test('legacy: data-lt-disable-while-invalid works from page load', async () => {
  const w = page(`<form id="f" data-lt-disable-while-invalid><input name="a" class="isRequired">
    <button type="button" id="go" data-lt-submit>Save</button></form>`, { bundle: 'legacy' });
  if (w.document.readyState === 'loading') await new Promise((r) => w.document.addEventListener('DOMContentLoaded', r));
  assert.ok(isSoftDisabled($(w, '#go')));
});

test('destroy gives the buttons back their own state', () => {
  const w = page(FORM);
  const v = new w.Litmus.Validator('#f', { disableWhileInvalid: 'disabled' });
  v.destroy();
  assert.equal($(w, '#save').disabled, false);
  assert.equal($(w, '#save').hasAttribute('aria-disabled'), false);
});

// ---------------- summary placement ----------------

const where = (w) => {
  const box = $(w, '.lt-summary');
  const form = $(w, '#f');
  if (box.parentElement === form) return form.firstElementChild === box ? 'top' : form.lastElementChild === box ? 'bottom' : 'inside';
  if (form.previousElementSibling === box) return 'before';
  if (form.nextElementSibling === box) return 'after';
  return box.parentElement.id;
};

for (const pos of ['top', 'bottom', 'before', 'after']) {
  test(`summaryPosition: ${pos}`, () => {
    const w = page(`<div id="wrap">${FORM}</div>`);
    new w.Litmus.Validator('#f', { display: 'summary', summaryPosition: pos });
    submit(w, '#f');
    assert.equal(where(w), pos);
  });
}

test('summaryPosition from HTML', () => {
  const w = page(FORM.replace('<form id="f">', '<form id="f" data-lt-display="summary" data-lt-summary-position="bottom">'));
  new w.Litmus.Validator('#f');
  submit(w, '#f');
  assert.equal(where(w), 'bottom');
});

test('a [data-lt-summary] placeholder inside the form', () => {
  const w = page(FORM.replace('<button id="save"', '<div id="slot" data-lt-summary></div><button id="save"'));
  new w.Litmus.Validator('#f', { display: 'summary' });
  submit(w, '#f');
  assert.equal(where(w), 'slot');
});

test('a [data-lt-summary="formId"] placeholder anywhere on the page', () => {
  const w = page(`<aside><div id="side" data-lt-summary="f"></div></aside><div id="not-mine" data-lt-summary="other"></div>${FORM}`);
  new w.Litmus.Validator('#f', { display: 'summary' });
  submit(w, '#f');
  assert.equal(where(w), 'side');
});

test('summaryTarget wins over placeholders', () => {
  const w = page(`<div id="mine"></div>${FORM.replace('<button id="save"', '<div data-lt-summary></div><button id="save"')}`);
  new w.Litmus.Validator('#f', { display: 'summary', summaryTarget: '#mine' });
  submit(w, '#f');
  assert.equal(where(w), 'mine');
});

test('changing summaryPosition later moves the summary', () => {
  const w = page(FORM);
  const v = new w.Litmus.Validator('#f', { display: 'summary' });
  submit(w, '#f');
  assert.equal(where(w), 'top');
  v.configure({ summaryPosition: 'after' });
  submit(w, '#f');
  assert.equal(where(w), 'after');
  assert.equal($$(w, '.lt-summary').length, 1);
});

test('legacy forms can place the summary in HTML', () => {
  const w = page(`<div data-lt-summary="userForm" id="top-errors"></div><form id="userForm" data-lt-display="summary"><input name="a" class="isRequired" title="Fill a"></form>`, { bundle: 'legacy' });
  w.deforayValidator.init({ formId: 'userForm' });
  assert.equal($(w, '#top-errors .lt-summary a').textContent, 'Fill a');
  assert.deepEqual(w.alerts, []);
});
