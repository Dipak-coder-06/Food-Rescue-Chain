export const isWithinRadius = (firstCoordinates, secondCoordinates, radiusMeters = 5000) => {
    if (!Array.isArray(firstCoordinates) || firstCoordinates.length !== 2 ||
        !Array.isArray(secondCoordinates) || secondCoordinates.length !== 2 ||
        !firstCoordinates.every(Number.isFinite) || !secondCoordinates.every(Number.isFinite)) {
        return false;
    }

    const [firstLongitude, firstLatitude] = firstCoordinates;
    const [secondLongitude, secondLatitude] = secondCoordinates;
    const radians = (degrees) => degrees * (Math.PI / 180);
    const deltaLatitude = radians(secondLatitude - firstLatitude);
    const deltaLongitude = radians(secondLongitude - firstLongitude);
    const a = Math.sin(deltaLatitude / 2) ** 2 +
        Math.cos(radians(firstLatitude)) * Math.cos(radians(secondLatitude)) *
        Math.sin(deltaLongitude / 2) ** 2;

    return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) <= radiusMeters;
};
