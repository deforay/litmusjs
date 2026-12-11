import { test } from 'node:test';
import assert from 'node:assert/strict';
import { page, $, type } from './helpers.mjs';

function insert(w, el, text, inputType = 'insertText') {
  const ev = new w.InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType, data: text });
  el.focus();
  if (el.dispatchEvent(ev)) el.setRangeText(text, el.selectionStart, el.selectionEnd, 'end');
  return el.value;
}

test('india: mobile, PIN, PAN and GSTIN on an old page', () => {
  const w = page(`<form id="f">
    <input id="m" name="m" class="isMobile" value="12345">
    <input id="p" name="p" class="isPincode" value="012345">
    <input id="pan" name="pan" class="isPan" value="ABCDE1234F">
    <input id="g" name="g" class="isGstin" value="27AAPFU0939F1ZV">
  </form>`, { bundle: 'legacy', plugins: ['india'] });
  assert.equal(w.deforayValidator.init({ formId: 'f', useTitle: false }), false);
  assert.deepEqual(w.alerts, ['Please enter a 10-digit mobile number.']);
  type(w, '#m', '+91 98765 43210');
  w.alerts.length = 0;
  w.deforayValidator.init({ formId: 'f', useTitle: false });
  assert.deepEqual(w.alerts, ['Please enter a 6-digit PIN code.']);
  type(w, '#p', '411001');
  assert.equal(w.deforayValidator.init({ formId: 'f', useTitle: false }), true);
});

test('india: the old keypress filters', () => {
  const w = page(`<input id="m" class="isMobile"><input id="p" class="isPincode"><input id="n" class="isNumber">`, { bundle: 'legacy', plugins: ['india'] });
  assert.equal(insert(w, $(w, '#m'), '+91a'), '');
  assert.equal(insert(w, $(w, '#m'), '+91'), '+91');
  assert.equal(insert(w, $(w, '#p'), '4110012', 'insertFromPaste'), '411001');
  assert.equal(insert(w, $(w, '#n'), '1.5'), '');
});

test('bootstrap3: old forms switch to inline Bootstrap 3 messages', () => {
  const w = page(`<form id="f"><div class="form-group"><input id="a" name="a" class="form-control isRequired" title="Please enter the sample code"></div></form>`, {
    bundle: 'legacy',
    plugins: ['bootstrap3'],
    before: (win) => { win.litmusMessages = { required: 'Ce champ est obligatoire.' }; },
  });
  assert.equal(w.deforayValidator.init({ formId: 'f' }), false);
  assert.deepEqual(w.alerts, []);
  assert.ok($(w, '.form-group').classList.contains('has-error'));
  assert.equal($(w, '.help-block').textContent, 'Please enter the sample code');
  w.deforayValidator.init({ formId: 'f', useTitle: false });
  assert.equal($(w, '.help-block').textContent, 'Ce champ est obligatoire.');
});

test('mail-server: host name rule and errors in a Bootstrap alert', () => {
  const w = page(`<div class="content-wrapper"><form id="f">
    <input id="h" name="h" class="isRequired isHostname" value="not a host">
    <input id="port" name="port" class="isValidPort" value="70000">
  </form></div>`, { bundle: 'legacy', plugins: ['mail-server'] });
  assert.equal(w.deforayValidator.init({ formId: 'f', useTitle: false }), false);
  assert.deepEqual(w.alerts, []);
  const box = $(w, '#lt-alerts');
  assert.ok(box.classList.contains('alert-danger'));
  assert.match(box.textContent, /Please enter a host name/);
  assert.equal(insert(w, $(w, '#port'), 'x'), '70000', 'port only takes digits');
});
