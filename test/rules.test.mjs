import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rules, isEmpty, toNumber } from '../dist/litmus.esm.js';

const ctx = (el = { type: 'text', getAttribute: () => null }) => ({ el });
const check = (name, value, args = []) => rules.get(name).validate(value, args, ctx());

test('isEmpty treats whitespace and empty arrays as empty', () => {
  for (const v of [null, undefined, '', '   ', [], ['', ' ']]) assert.equal(isEmpty(v), true, JSON.stringify(v));
  for (const v of ['0', 'a', ['x']]) assert.equal(isEmpty(v), false, JSON.stringify(v));
});

test('email accepts + addressing and long TLDs (the old regex did not)', () => {
  for (const v of ['a+b@x.com', 'x@y.technology', 'first.last@sub.example.org', ' a@b.co ']) assert.equal(check('email', v), true, v);
  for (const v of ['a@b', 'a@@b.com', 'a b@c.com', '@b.com', 'a@b.']) assert.equal(check('email', v), false, v);
});

test('numeric accepts plain numbers only (old code accepted "0x1A")', () => {
  for (const v of ['12', '-3.5', '+.5', ' 12 ', '1e3']) assert.equal(check('numeric', v), true, v);
  for (const v of ['0x1A', '12abc', 'Infinity', '1,000', '.']) assert.equal(check('numeric', v), false, v);
  assert.ok(Number.isNaN(toNumber('')));
});

test('alpha means letters only, including accented letters', () => {
  assert.equal(check('alpha', 'Amélie Ngozi'), true);
  assert.equal(check('alpha', 'abc123!'), false); // the old isAlpha accepted this
  assert.equal(check('alphaNum', 'Abc123'), true);
  assert.equal(check('alphaNum', 'abc 123'), false);
});

test('length rules count characters, and items for arrays', () => {
  assert.equal(check('minLength', 'abc', ['3']), true);
  assert.equal(check('minLength', 'ab', ['3']), false);
  assert.equal(check('maxLength', 'héllo', ['5']), true);
  assert.equal(check('exactLength', '123456', ['6']), true);
  assert.equal(check('minLength', ['a', 'b'], ['2']), true);
});

test('numeric range rules', () => {
  assert.equal(check('between', '5', ['1', '10']), true);
  assert.equal(check('between', '11', ['1', '10']), false);
  assert.equal(check('between', 'x', ['1', '10']), false);
  assert.equal(check('min', '0', ['1']), false);
  assert.equal(check('max', '10', ['10']), true);
  assert.equal(check('port', '65535'), true);
  assert.equal(check('port', '0'), false);
});

test('phone, url and in', () => {
  for (const v of ['+91 98765 43210', '(020) 555-1234', '9876543210']) assert.equal(check('phone', v), true, v);
  for (const v of ['12', 'call me', '+1234567890123456']) assert.equal(check('phone', v), false, v);
  assert.equal(check('url', 'https://deforay.com/x'), true);
  assert.equal(check('url', 'javascript:alert(1)'), false);
  assert.equal(check('in', ' TLS ', ['tls', 'ssl']), true);
  assert.equal(check('in', 'smtp', ['tls', 'ssl']), false);
});
