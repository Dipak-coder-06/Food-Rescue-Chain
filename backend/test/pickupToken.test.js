import test from 'node:test';
import assert from 'node:assert/strict';
import { createPickupToken, hashPickupToken } from '../src/utils/pickupToken.js';

test('pickup token has 256 bits of entropy encoded as 64 lowercase hex characters', () => {
    const token = createPickupToken();
    assert.match(token, /^[a-f0-9]{64}$/);
});

test('pickup tokens are unique and hashes are deterministic SHA-256 digests', () => {
    const first = createPickupToken();
    const second = createPickupToken();
    assert.notEqual(first, second);
    assert.match(hashPickupToken(first), /^[a-f0-9]{64}$/);
    assert.equal(hashPickupToken(first), hashPickupToken(first));
    assert.notEqual(hashPickupToken(first), hashPickupToken(second));
});
