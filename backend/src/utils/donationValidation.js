const MAX_FOOD_AGE_HOURS = 4;
const ALLOWED_UNITS = new Set(['kg', 'plates', 'boxes', 'liters']);

export const validateDonationPayload = (payload, now = new Date()) => {
    const { foodType, quantity, unit, cookedAt, lat, lng, description, address } = payload || {};
    const cookedTime = new Date(cookedAt);
    const currentTime = now instanceof Date ? now : new Date(now);
    const ageHours = (currentTime.getTime() - cookedTime.getTime()) / 3600000;
    const latitude = Number(lat);
    const longitude = Number(lng);
    const amount = Number(quantity);

    if (typeof foodType !== 'string' || !foodType.trim() || foodType.trim().length > 100 ||
        !Number.isFinite(cookedTime.getTime()) || cookedTime > currentTime) {
        return { error: 'A food type and valid cook time in the past are required.' };
    }
    if (ageHours > MAX_FOOD_AGE_HOURS) {
        return { error: `Food was cooked ${ageHours.toFixed(1)} hours ago. Only food cooked within ${MAX_FOOD_AGE_HOURS} hours is accepted.` };
    }
    if (lat === undefined || lat === null || lat === '' || lng === undefined || lng === null || lng === '' ||
        !Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
        !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
        return { error: 'Valid latitude and longitude are required.' };
    }
    if (!Number.isFinite(amount) || amount < 0.1) {
        return { error: 'Quantity must be at least 0.1.' };
    }
    if (unit && !ALLOWED_UNITS.has(unit)) {
        return { error: 'Unit must be kg, plates, boxes, or liters.' };
    }
    if ((description && (typeof description !== 'string' || description.length > 2000)) ||
        (address && (typeof address !== 'string' || address.length > 500))) {
        return { error: 'Description must be at most 2000 characters and address at most 500 characters.' };
    }

    return {
        value: {
            foodType: foodType.trim(),
            quantity: amount,
            unit: unit || 'kg',
            cookedTime,
            latitude,
            longitude,
            description: description || '',
            address: address || '',
        },
    };
};
