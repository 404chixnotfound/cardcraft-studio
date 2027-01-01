import assert from 'node:assert/strict';
import test from 'node:test';
import { afterLogin, expiryTime, getRoute, storedToken } from '../src/lib/access.js';

test('signed-out private links prompt before rendering any workspace component', () => {
  for (const hash of ['#dashboard', '#studio', '#profile', '#my-cards']) {
    assert.deepEqual(getRoute(hash, false), { view: 'home', hash, requiresLogin: true });
    assert.deepEqual(getRoute(hash, true), { view: hash.slice(1), hash });
  }
});

test('signed-in visitors cannot navigate back to the marketing page', () => {
  for (const hash of ['', '#home', '#how-it-works', '#unknown']) {
    assert.deepEqual(getRoute(hash, true), { view: 'dashboard', hash: '#dashboard' });
    assert.equal(getRoute(hash, false).view, 'home');
  }
  assert.equal(getRoute('#templates', true).view, 'templates');
  assert.equal(getRoute('#templates', false).view, 'home');
});

test('legacy guest flags and cached names never grant access', () => {
  for (const value of [null, 'broken', '{}', '{"token":true}', '{"user":{"name":"Guest"}}',
    '{"token":"old","user":{"guest":true}}']) assert.equal(storedToken(value), null);
  assert.equal(storedToken('{"token":"candidate","user":{"name":"Cached"}}'), 'candidate');
});

test('the expiry timer uses milliseconds and tolerates malformed input', () => {
  const data = Buffer.from(JSON.stringify({exp: 1800000000})).toString('base64url');
  assert.equal(expiryTime('test.' + data + '.test'), 1800000000000);
  assert.equal(expiryTime('invalid'), null);
});

test('sign-in goes to Dashboard unless a private link or template was selected', () => {
  for (const hash of ['', '#home', '#templates', '#how-it-works']) {
    assert.equal(afterLogin(hash), '#dashboard');
    assert.equal(afterLogin(hash, 'meridian'), '#studio');
  }
  for (const hash of ['#dashboard', '#my-cards', '#profile', '#studio']) {
    assert.equal(afterLogin(hash), hash);
  }
});
