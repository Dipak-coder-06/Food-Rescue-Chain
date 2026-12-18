import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateDonationPayload } from './donationValidation.js';

const now = new Date('2026-12-18T12:00:00.000Z');
const validPayload = {
    foodType: 'Rice',
    quantity: '2.5',
    unit: 'kg',
    cookedAt: '2026-12-18T10:00:00.000Z',
    lat: '12.9',
    lng: '77.5',
};

test('accepts a valid donation payload and normalizes values', () => {
    const result = validateDonationPayload(validPayload, now);
    assert.equal(result.error, undefined);
    assert.equal(result.value.quantity, 2.5);
    assert.deepEqual([result.value.latitude, result.value.longitude], [12.9, 77.5]);
});

test('rejects future or invalid cook times', () => {
    assert.match(validateDonationPayload({ ...validPayload, cookedAt: 'not-a-date' }, now).error, /cook time/);
    assert.match(validateDonationPayload({ ...validPayload, cookedAt: '2026-12-18T12:01:00.000Z' }, now).error, /cook time/);
});

test('rejects food older than four hours and invalid amounts or coordinates', () => {
    assert.match(validateDonationPayload({ ...validPayload, cookedAt: '2026-12-18T07:59:59.000Z' }, now).error, /4 hours/);
    assert.match(validateDonationPayload({ ...validPayload, quantity: '0' }, now).error, /at least 0.1/);
    assert.match(validateDonationPayload({ ...validPayload, quantity: '0.01' }, now).error, /at least 0.1/);
    assert.match(validateDonationPayload({ ...validPayload, lat: '91' }, now).error, /latitude/);
    assert.match(validateDonationPayload({ ...validPayload, lng: '' }, now).error, /latitude/);
});
