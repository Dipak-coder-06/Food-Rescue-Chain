import { createHash, randomBytes } from 'crypto';

export const createPickupToken = () => randomBytes(32).toString('hex');

export const hashPickupToken = (token) =>
    createHash('sha256').update(token).digest('hex');
