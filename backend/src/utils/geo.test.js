import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isWithinRadius } from './geo.js';

test('matches the five kilometer discovery radius using longitude-latitude order', () => {
    const bangalore = [77.5946, 12.9716];
    assert.equal(isWithinRadius(bangalore, [77.62, 12.9716]), true);
    assert.equal(isWithinRadius(bangalore, [77.68, 12.9716]), false);
    assert.equal(isWithinRadius(bangalore, [77.62]), false);
});
