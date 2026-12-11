import { test } from 'node:test';
import assert from 'node:assert/strict';
import { page, $, $$, type } from './helpers.mjs';

// Markup in the style of pages written for deforayValidation.js.
const FORM = `
<form id="userForm" name="userForm" method="post">
  <input type="text" id="userName" name="userName" class="form-control isRequired" title="Please enter user name">
  <input type="text" id="email" name="email" class="form-control isEmail" title="Please enter a valid email">
  <input type="text" id="phone" name="phone" class="form-control isMobile">
  <input type="text" id="count" name="count" class="form-control isNumeric">
  <input type="password" id="password" name="password" class="form-control isRequired" title="Please enter password">
  <input type="password" id="confirmPassword" name="password" class="form-control confirmPassword" title="Passwords must match">
  <select id="role" name="role" class="form-control isRequired" title="Please choose a role"><option value="">--</option><option value="1">Admin</option></select>
</form>`;

test('init() returns false, alerts the first title message, and highlights fields', () => {
  const w = page(FORM, { bundle: 'legacy' });
  const flag = w.deforayValidator.init({ formId: 'userForm' });
  assert.equal(flag, false);
  assert.deepEqual(w.alerts, ['Please enter user name']);
  assert.ok($(w, '#userName').classList.contains('lt-invalid'));
  assert.ok($(w, '#role').classList.contains('lt-invalid'));
  assert.equal($$(w, '.lt-message').length, 0, 'legacy default shows an alert, not inline messages');
});

test('init() returns true for a valid form', () => {
  const w = page(FORM, { bundle: 'legacy' });
  type(w, '#userName', 'amit');
  type(w, '#password', 'secret');
  type(w, '#confirmPassword', 'secret');
  $(w, '#role').value = '1';
  assert.equal(w.deforayValidator.init({ formId: 'userForm' }), true);
  assert.deepEqual(w.alerts, []);
});

test('empty optional isNumeric fields pass (some old copies returned undefined and failed them)', () => {
  const w = page(`<form id="f"><input name="n" class="isNumeric"></form>`, { bundle: 'legacy' });
  assert.equal(w.deforayValidator.init({ formId: 'f' }), true);
});

test('confirmPassword compares the two fields named "password"', () => {
  const w = page(FORM, { bundle: 'legacy' });
  type(w, '#userName', 'amit');
  type(w, '#password', 'secret');
  type(w, '#confirmPassword', 'other');
  $(w, '#role').value = '1';
  assert.equal(w.deforayValidator.init({ formId: 'userForm' }), false);
  assert.deepEqual(w.alerts, ['Passwords must match']);
});

test('useTitle: false uses the built-in messages', () => {
  const w = page(FORM, { bundle: 'legacy' });
  w.deforayValidator.init({ formId: 'userForm', useTitle: false });
  assert.deepEqual(w.alerts, ['This field is required.']);
});

test('isMobile and isNumeric legacy classes still apply', () => {
  const w = page(FORM, { bundle: 'legacy' });
  type(w, '#userName', 'amit');
  type(w, '#password', 'secret');
  type(w, '#confirmPassword', 'secret');
  $(w, '#role').value = '1';
  type(w, '#phone', 'abc');
  w.deforayValidator.init({ formId: 'userForm' });
  assert.deepEqual(w.alerts, ['Please enter a valid phone number.']);
});

test('one line switches every old form to inline messages', () => {
  const w = page(FORM, { bundle: 'legacy' });
  w.deforayValidator.defaults.display = 'inline';
  assert.equal(w.deforayValidator.init({ formId: 'userForm' }), false);
  assert.deepEqual(w.alerts, []);
  assert.equal($(w, '#userName').nextElementSibling.textContent, 'Please enter user name');
  assert.equal(w.document.activeElement, $(w, '#userName'));
});

test('per-call options also work: init({ formId, display })', () => {
  const w = page(FORM, { bundle: 'legacy' });
  w.deforayValidator.init({ formId: 'userForm', display: 'summary' });
  assert.ok($(w, '.lt-summary'));
});

test('a replaced printError receives the message', () => {
  const w = page(FORM, { bundle: 'legacy' });
  const got = [];
  w.deforayValidator.printError = (msg) => got.push(msg);
  w.deforayValidator.init({ formId: 'userForm' });
  assert.deepEqual(got, ['Please enter user name']);
  assert.deepEqual(w.alerts, []);
});

test('validate() returns the first message without alerting', () => {
  const w = page(FORM, { bundle: 'legacy' });
  w.deforayValidator.settings = { formId: 'userForm' };
  assert.equal(w.deforayValidator.validate(), 'Please enter user name');
  assert.deepEqual(w.alerts, []);
});

test('the highlight clears as soon as the user fixes the field', () => {
  const w = page(FORM, { bundle: 'legacy' });
  w.deforayValidator.init({ formId: 'userForm' });
  type(w, '#userName', 'amit');
  assert.equal($(w, '#userName').classList.contains('lt-invalid'), false);
});

test('hidden fields are still validated, as before', () => {
  const w = page(`<form id="f"><div style="display:none"><input name="a" class="isRequired"></div></form>`, { bundle: 'legacy' });
  assert.equal(w.deforayValidator.init({ formId: 'f' }), false);
});

test('a project check added with addFieldCheck stops old forms', () => {
  const w = page(`<form id="f"><input id="d" name="d" value="31/31/2024"></form>`, { bundle: 'legacy' });
  w.Litmus.addFieldCheck((el) => (el.id === 'd' ? 'Please enter a real date' : ''));
  assert.equal(w.deforayValidator.init({ formId: 'f' }), false);
  assert.deepEqual(w.alerts, ['Please enter a real date']);
});

test('old global helpers keep their signatures and results', () => {
  const w = page('', { bundle: 'legacy' });
  assert.equal(w.isRequired(''), true); // true means "empty" in the old API
  assert.equal(w.isRequired('x'), false);
  assert.equal(w.isNumeric('', false), true);
  assert.equal(w.isNumeric('', true), false);
  assert.equal(w.isNumeric('12.5', false), true);
  assert.equal(w.isEmail('a@b.co', false), true);
  assert.equal(w.minLength('', 3), false);
  assert.equal(w.hasClassName({ classList: ['IsRequired'] }, 'isrequired'), true);
});

test('does not overwrite helpers the page already defines', () => {
  const w = page('', { bundle: 'legacy', before: (win) => { win.isNumeric = () => 'mine'; } });
  assert.equal(w.isNumeric('1'), 'mine');
});

test('a missing form logs an error and returns false', () => {
  const w = page('', { bundle: 'legacy' });
  const orig = console.error;
  console.error = () => {};
  try {
    assert.equal(w.deforayValidator.init({ formId: 'nope' }), false);
  } finally {
    console.error = orig;
  }
});

test('the modern bundle does not define legacy globals', () => {
  const w = page('');
  assert.equal(typeof w.deforayValidator, 'undefined');
  assert.equal(typeof w.isRequired, 'undefined');
  assert.equal(typeof w.Litmus.Validator, 'function');
});

test('an old page can pick its display in HTML, overriding the legacy alert', () => {
  const w = page(FORM.replace('<form id="userForm"', '<form id="userForm" data-lt-display="inline"'), { bundle: 'legacy' });
  assert.equal(w.deforayValidator.init({ formId: 'userForm' }), false);
  assert.deepEqual(w.alerts, []);
  assert.equal($(w, '#userName').nextElementSibling.textContent, 'Please enter user name');
});

test('legacy defaults can use a display function too', () => {
  const w = page(FORM, { bundle: 'legacy' });
  const got = [];
  w.deforayValidator.defaults.display = (errors) => got.push(errors.length);
  w.deforayValidator.init({ formId: 'userForm' });
  assert.deepEqual(got, [3]);
  assert.deepEqual(w.alerts, []);
});
