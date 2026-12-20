import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, safeHref } from '../services/telegram-html.js';
import { createRateLimiter } from '../services/rate-limit.js';

test('escapeHtml neutralises markup in untrusted fields', () => {
  assert.equal(escapeHtml('<b>A&B</b> "x"'), '&lt;b&gt;A&amp;B&lt;/b&gt; &quot;x&quot;');
  assert.equal(escapeHtml(undefined), '');
});

test('safeHref accepts only http(s) and escapes quotes', () => {
  assert.equal(safeHref('javascript:alert(1)'), null);
  assert.equal(safeHref('tg://resolve?domain=x'), null);
  assert.equal(safeHref('not a url'), null);
  assert.equal(safeHref(null), null);
  assert.equal(safeHref('https://www.google.com/maps/search/?api=1&query=1,2'),
    'https://www.google.com/maps/search/?api=1&amp;query=1,2');
  assert.ok(!safeHref('https://a.example/"><script>').includes('"'));
});

test('rate limiter blocks after max, per key, and recovers', () => {
  const rl = createRateLimiter({ max: 2, windowMs: 1000 });
  assert.ok(rl.allow('a', 0));
  assert.ok(rl.allow('a', 10));
  assert.ok(!rl.allow('a', 20));
  assert.ok(rl.allow('b', 20));
  assert.ok(rl.allow('a', 1500));
});

test('rate limiter bounds memory', () => {
  const rl = createRateLimiter({ max: 1, windowMs: 1000, maxKeys: 3 });
  for (const k of ['a', 'b', 'c']) assert.ok(rl.allow(k, 0));
  assert.ok(!rl.allow('d', 10));
  assert.ok(rl.allow('d', 5000));
  assert.ok(rl.size() <= 3);
});
