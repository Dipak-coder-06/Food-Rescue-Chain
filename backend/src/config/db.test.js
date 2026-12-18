import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getMongoUri } from './mongoUri.js';

test('uses the local Food Rescue database when MONGO_URI is unset', () => {
    const previousUri = process.env.MONGO_URI;
    delete process.env.MONGO_URI;

    try {
        assert.equal(getMongoUri(), 'mongodb://localhost:27017/food-rescue');
    } finally {
        if (previousUri === undefined) delete process.env.MONGO_URI;
        else process.env.MONGO_URI = previousUri;
    }
});

test('uses MONGO_URI when it is configured', () => {
    const previousUri = process.env.MONGO_URI;
    process.env.MONGO_URI = 'mongodb://db.example.test/food-rescue';

    try {
        assert.equal(getMongoUri(), 'mongodb://db.example.test/food-rescue');
    } finally {
        if (previousUri === undefined) delete process.env.MONGO_URI;
        else process.env.MONGO_URI = previousUri;
    }
});
