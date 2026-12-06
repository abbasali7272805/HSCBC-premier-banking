import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { authenticateUser, sha256Hex } from './auth';

test('sha256Hex matches Node crypto SHA-256 output', () => {
  const samples = ['', 'abc', 'hsbc-sim-v1:test:1234'];
  for (const s of samples) {
    const expected = crypto.createHash('sha256').update(s).digest('hex');
    assert.equal(sha256Hex(s), expected);
  }
});

test('authenticateUser rejects empty username, empty password, and wrong credentials', () => {
  assert.equal(authenticateUser('', 'anything').valid, false);
  assert.equal(authenticateUser('shivg562', '').valid, false);
  assert.equal(authenticateUser('wronguser', 'wrongpass').valid, false);
  assert.equal(authenticateUser('shivg562', 'wrongpass').valid, false);
});

test('authenticateUser accepts valid trimmed username and matching password', () => {
  const res = authenticateUser('  shivg562  ', 'Shiv@yy5');
  assert.equal(res.valid, true);
});
