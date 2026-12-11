import { test } from 'node:test';
import assert from 'node:assert/strict';
import { page, $, $$, type, submit, tick } from './helpers.mjs';

const FORM = `
<form id="f">
  <label for="name">Full name *</label>
  <input id="name" name="name" data-validate="required|minLength:3">
  <label for="email">Email</label>
  <input id="email" name="email" type="email">
  <input id="age" name="age" data-validate="numeric|between:0,120">
  <input id="notes" name="notes" class="maxLength_5">
  <button>Save</button>
</form>`;

test('blocks submit and shows inline messages with ARIA links', () => {
  const w = page(FORM);
  new w.Litmus.Validator('#f');
  type(w, '#email', 'not-an-email');
  type(w, '#age', '200');
  assert.equal(submit(w, '#f'), false);

  const name = $(w, '#name');
  assert.equal(name.getAttribute('aria-invalid'), 'true');
  assert.ok(name.classList.contains('lt-invalid'));
  const msg = w.document.getElementById(name.getAttribute('aria-describedby'));
  assert.equal(msg.textContent, 'This field is required.');
  assert.equal(name.nextElementSibling, msg);

  const messages = $$(w, '.lt-message').map((m) => m.textContent);
  assert.deepEqual(messages, [
    'This field is required.',
    'Please enter a valid email address.',
    'Please enter a value between 0 and 120.',
  ]);
  assert.equal(w.document.activeElement, name, 'focuses the first invalid field');
  assert.ok($(w, '#lt-styles'), 'injects the default theme');
});

test('optional fields with format rules pass when empty (old code failed them)', async () => {
  const w = page(FORM);
  const v = new w.Litmus.Validator('#f');
  type(w, '#name', 'Amit');
  const result = await v.validate();
  assert.equal(result.valid, true, JSON.stringify(result.errors.map((e) => e.message)));
  assert.equal(submit(w, '#f'), true);
});

test('live re-validation clears an error once the field is fixed', () => {
  const w = page(FORM);
  new w.Litmus.Validator('#f');
  submit(w, '#f');
  assert.equal($$(w, '.lt-message').length, 1);
  type(w, '#name', 'Am');
  assert.equal($(w, '.lt-message').textContent, 'Please enter at least 3 characters.');
  type(w, '#name', 'Amit');
  assert.equal($$(w, '.lt-message').length, 0);
  assert.equal($(w, '#name').hasAttribute('aria-invalid'), false);
});

test('does not nag before the user has typed or submitted', () => {
  const w = page(FORM);
  new w.Litmus.Validator('#f');
  $(w, '#name').dispatchEvent(new w.FocusEvent('focusout', { bubbles: true }));
  assert.equal($$(w, '.lt-message').length, 0);
});

test('summary display lists labelled errors with links', () => {
  const w = page(FORM);
  new w.Litmus.Validator('#f', { display: 'summary' });
  submit(w, '#f');
  const box = $(w, '.lt-summary');
  assert.equal(box.getAttribute('role'), 'alert');
  assert.equal(box.querySelector('a').textContent, 'Full name: This field is required.');
  assert.equal(box.querySelector('a').getAttribute('href'), '#name');
  assert.equal($$(w, '.lt-message').length, 0);
  assert.equal(w.document.activeElement, box);
});

test('message overrides: data-msg-<rule>, data-msg, setMessages and {label}', async () => {
  const w = page(`<form id="f">
    <label for="a">Code</label><input id="a" name="a" data-validate="required" data-msg-required="Code please">
    <input id="b" name="b" data-validate="required" data-msg="Fill b">
    <label for="c">Village</label><input id="c" name="c" data-validate="required">
  </form>`);
  w.Litmus.setMessages({ required: '{label} is mandatory.' });
  const r = await new w.Litmus.Validator('#f').validate();
  assert.deepEqual(Array.from(r.errors, (e) => e.message), ['Code please', 'Fill b', 'Village is mandatory.']);
});

test('checkbox and radio groups are validated once, as a group', async () => {
  const w = page(`<form id="f">
    <div class="form-check"><input type="radio" name="sex" value="m" class="isRequired"></div>
    <div class="form-check"><input type="radio" name="sex" value="f" class="isRequired"></div>
    <input type="checkbox" name="tests[]" value="vl" data-validate="minLength:2">
    <input type="checkbox" name="tests[]" value="eid">
    <input type="checkbox" name="tests[]" value="cov">
  </form>`);
  const v = new w.Litmus.Validator('#f');
  let r = await v.validate();
  assert.deepEqual(Array.from(r.errors, (e) => e.message), ['Please select an option.']);
  assert.equal($$(w, '.lt-message').length, 1);
  assert.equal($$(w, '.form-check')[1].nextElementSibling.className, 'lt-message', 'message goes after the last option');

  $$(w, '[name=sex]')[1].checked = true;
  $$(w, '[name="tests[]"]')[0].checked = true;
  r = await v.validate();
  assert.deepEqual(Array.from(r.errors, (e) => e.message), ['Please select at least 2.']);
});

test('hidden and disabled fields are skipped; hidden inputs with rules are not', async () => {
  const w = page(`<form id="f">
    <div style="display:none"><input name="a" class="isRequired"></div>
    <input name="b" class="isRequired" disabled>
    <fieldset disabled><input name="c" class="isRequired"></fieldset>
    <input type="hidden" name="d" class="isRequired">
  </form>`);
  const r = await new w.Litmus.Validator('#f').validate();
  assert.deepEqual(Array.from(r.errors, (e) => e.name), ['d']);
});

test('native attributes work and stop the browser bubbles', async () => {
  const w = page(`<form id="f"><input name="a" required minlength="2"><input name="n" type="number" min="1" max="5" value="9"><input name="p" pattern="[A-Z]{3}" value="ab"></form>`);
  const v = new w.Litmus.Validator('#f');
  assert.equal($(w, '#f').noValidate, true);
  const r = await v.validate();
  assert.deepEqual(Array.from(r.errors, (e) => e.rule), ['required', 'max', 'pattern']);
});

test('async rules hold the submit, then send it again once they pass', async () => {
  const w = page(`<form id="f"><input name="u" value="taken" data-validate="required|unique"><button>Go</button></form>`);
  const { addRule, Validator } = w.Litmus;
  addRule('unique', (value) => new Promise((r) => setTimeout(() => r(value === 'taken' ? 'That username is taken.' : true), 5)));
  new Validator('#f');
  let sent = 0;
  $(w, '#f').addEventListener('submit', (e) => { e.preventDefault(); sent++; });

  assert.equal(submit(w, '#f'), false);
  await new Promise((r) => setTimeout(r, 20));
  assert.equal($(w, '.lt-message').textContent, 'That username is taken.');
  assert.equal(sent, 0);

  type(w, '[name=u]', 'free');
  submit(w, '#f');
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(sent, 1, 'the form is submitted again after the async check passes');
});

test('onValid replaces the submit, e.g. for AJAX forms', () => {
  const w = page(FORM);
  let got = null;
  new w.Litmus.Validator('#f', { onValid: (result) => { got = result; } });
  type(w, '#name', 'Amit');
  assert.equal(submit(w, '#f'), false);
  assert.equal(got.valid, true);
});

test('showErrors displays errors from the server', () => {
  const w = page(FORM);
  const v = new w.Litmus.Validator('#f');
  const r = v.showErrors({ email: 'This email is already registered.' });
  assert.equal(r.valid, false);
  assert.equal($(w, '#email').nextElementSibling.textContent, 'This email is already registered.');
  v.reset();
  assert.equal($$(w, '.lt-message').length, 0);
});

test('presets swap in framework classes', () => {
  const w = page(`<form id="f"><div class="form-group"><input name="a" class="form-control isRequired"></div></form>`);
  new w.Litmus.Validator('#f', { preset: 'bootstrap3' });
  submit(w, '#f');
  assert.ok($(w, '.form-group').classList.contains('has-error'));
  assert.equal($(w, '.help-block').textContent, 'This field is required.');
});

test('select2: highlights the visible widget and puts the message after it', async () => {
  const w = page(`<form id="f">
    <select name="s" class="isRequired select2-hidden-accessible"><option value=""></option><option>x</option></select>
    <span class="select2 select2-container"><span class="select2-selection" tabindex="0"></span></span>
  </form>`);
  await new w.Litmus.Validator('#f').validate();
  assert.ok($(w, '.select2-selection').classList.contains('lt-invalid'));
  assert.equal($(w, '.select2-container').nextElementSibling.className, 'lt-message');
  assert.equal(w.document.activeElement, $(w, '.select2-selection'));
});

test('dispatches litmus:invalid, litmus:valid and litmus:validated events', async () => {
  const w = page(FORM);
  const seen = [];
  for (const t of ['litmus:invalid', 'litmus:valid', 'litmus:validated']) $(w, '#f').addEventListener(t, (e) => seen.push(e.type));
  const v = new w.Litmus.Validator('#f');
  await v.validate();
  type(w, '#name', 'Amit');
  assert.deepEqual(seen, ['litmus:invalid', 'litmus:validated', 'litmus:valid']);
});

test('the same form gets the same Validator back; destroy removes everything', () => {
  const w = page(FORM);
  const { Validator } = w.Litmus;
  const a = new Validator('#f');
  assert.equal(new Validator('#f', { display: 'summary' }), a);
  assert.equal(a.options.display, 'summary');
  submit(w, '#f');
  a.destroy();
  assert.equal(Validator.get('#f'), null);
  assert.equal($$(w, '.lt-invalid').length, 0);
  assert.equal(submit(w, '#f'), true, 'no longer intercepts submit');
});

test('messages are text, never HTML', async () => {
  const w = page(`<form id="f"><input name="a" class="isRequired" data-msg="<img src=x onerror=alert(1)>"></form>`);
  await new w.Litmus.Validator('#f').validate();
  assert.equal($(w, '.lt-message img'), null);
});

test('blur checks wait while the pointer is down, so the click on Submit is not lost', async () => {
  const w = page(FORM);
  new w.Litmus.Validator('#f');
  const name = $(w, '#name');
  type(w, name, 'Am');
  $(w, 'button').dispatchEvent(new w.Event('pointerdown', { bubbles: true }));
  name.dispatchEvent(new w.FocusEvent('focusout', { bubbles: true }));
  assert.equal($$(w, '.lt-message').length, 0, 'nothing moves while the button is pressed');
  w.document.dispatchEvent(new w.Event('pointerup', { bubbles: true }));
  await tick();
  assert.equal($(w, '.lt-message').textContent, 'Please enter at least 3 characters.');
});

test('display: summary only, so nothing appears next to the fields', () => {
  const w = page(FORM);
  new w.Litmus.Validator('#f', { display: 'summary' });
  submit(w, '#f');
  assert.equal($$(w, '.lt-message').length, 0);
  assert.ok($(w, '.lt-summary'));
  assert.ok($(w, '#name').classList.contains('lt-invalid'), 'fields are still highlighted');
});

test('highlight: false leaves the fields unstyled but keeps aria-invalid', () => {
  const w = page(FORM);
  new w.Litmus.Validator('#f', { highlight: false });
  submit(w, '#f');
  const name = $(w, '#name');
  assert.equal(name.classList.contains('lt-invalid'), false);
  assert.equal(name.getAttribute('aria-invalid'), 'true');
  assert.equal($$(w, '.lt-message').length, 1, 'messages still show');
});

test('display: none with highlight: false shows nothing at all', () => {
  const w = page(FORM);
  const v = new w.Litmus.Validator('#f', { display: 'none', highlight: false });
  assert.equal(submit(w, '#f'), false, 'still blocks the submit');
  assert.equal($$(w, '.lt-message, .lt-summary, .lt-invalid').length, 0);
  assert.equal(v.errors().length, 1);
});

test('a display function gets every change: submit, live fixes, server errors, reset', () => {
  const w = page(FORM);
  const calls = [];
  const v = new w.Litmus.Validator('#f', {
    display: (errors, { reason }) => calls.push([reason, Array.from(errors, (e) => e.name)]),
  });
  submit(w, '#f');
  type(w, '#name', 'Amit');
  v.showErrors({ email: 'Taken' });
  v.reset();
  assert.deepEqual(calls, [
    ['validate', ['name']],
    ['live', []],
    ['server', ['email']],
    ['reset', []],
  ]);
  assert.equal($$(w, '.lt-message').length, 0, 'a function on its own replaces the inline messages');
});

test('an object reporter gets field() calls, e.g. for tooltips', () => {
  const w = page(FORM);
  const seen = [];
  new w.Litmus.Validator('#f', {
    display: ['inline', { field: (el, message) => seen.push([el.id, message]) }],
  });
  submit(w, '#f');
  type(w, '#name', 'Amit');
  assert.deepEqual(seen, [['name', 'This field is required.'], ['name', null]]);
  assert.equal($$(w, '.lt-message').length, 0, 'inline message removed after the fix');
});

test('display: native uses the browser bubble via setCustomValidity', () => {
  const w = page(FORM);
  let reported = null;
  w.HTMLInputElement.prototype.reportValidity = function () { reported = this; return false; };
  new w.Litmus.Validator('#f', { display: 'native' });
  submit(w, '#f');
  assert.equal($(w, '#name').validationMessage, 'This field is required.');
  assert.equal(reported, $(w, '#name'));
  type(w, '#name', 'Amit');
  assert.equal($(w, '#name').validationMessage, '');
});

test('options can be written on the form in HTML', () => {
  const w = page(FORM.replace('<form id="f">', '<form id="f" data-lt-display="summary" data-lt-highlight="false">'));
  const v = new w.Litmus.Validator('#f');
  submit(w, '#f');
  assert.ok($(w, '.lt-summary'));
  assert.equal($$(w, '.lt-message, .lt-invalid').length, 0);
  v.configure({ display: 'inline' });
  assert.equal(v.options.display, 'inline', 'JavaScript options win over HTML');
});

test('a display function that throws does not break validation', () => {
  const w = page(FORM);
  const orig = console.error;
  console.error = () => {};
  try {
    new w.Litmus.Validator('#f', { display: ['inline', () => { throw new Error('boom'); }] });
    assert.equal(submit(w, '#f'), false);
    assert.equal($$(w, '.lt-message').length, 1);
  } finally {
    console.error = orig;
  }
});
