import Donation from '../models/Donation.js';
import User from '../models/User.js';
import QRCode from 'qrcode';
import { v4 as uuidv4 } from 'uuid';
import { unlink } from 'node:fs/promises';
import { validateDonationPayload } from '../utils/donationValidation.js';
import { isWithinRadius } from '../utils/geo.js';

const GEO_RADIUS_METERS = 5000; // 5km

const rejectDonation = async (req, res, message, status = 400) => {
    if (req.file?.path) await unlink(req.file.path).catch(() => {});
    return res.status(status).json({ success: false, message });
};

// @desc  Create donation
// @route POST /api/donations
export const createDonation = async (req, res) => {
    let donationCreated = false;
    try {
        const now = new Date();
        const validation = validateDonationPayload(req.body, now);
        if (validation.error) return rejectDonation(req, res, validation.error);
        const { foodType, description, quantity, unit, cookedTime, latitude, longitude, address } = validation.value;
        const donorCoordinates = req.user.location?.coordinates;
        if (!req.user.locationUpdatedAt || !Array.isArray(donorCoordinates) ||
            !Number.isFinite(donorCoordinates[0]) || !Number.isFinite(donorCoordinates[1]) ||
            Math.abs(donorCoordinates[1] - latitude) > 0.00001 ||
            Math.abs(donorCoordinates[0] - longitude) > 0.00001) {
            return rejectDonation(req, res, 'Update your location before posting a donation.', 403);
        }
        const expiresAt = new Date(cookedTime.getTime() + 4 * 60 * 60 * 1000);

        const imageUrl = req.file
            ? `/uploads/${req.file.filename}`
            : null;

        const donation = await Donation.create({
            donor: req.user._id,
            donorName: req.user.name,
            donorOrg: req.user.organization || '',
            foodType: foodType.trim(),
            description: description || '',
            quantity,
            unit,
            cookedAt: cookedTime,
            expiresAt,
            imageUrl,
            location: {
                type: 'Point',
                coordinates: [longitude, latitude],
            },
            address: address || '',
            status: 'available',
        });
        donationCreated = true;

        // Update donor stats
        await User.findByIdAndUpdate(req.user._id, {
            $inc: { totalDonations: 1 },
        }).catch((error) => console.error('Donation saved but donor counter update failed:', error));

        // Emit to all connected NGOs via socket
        const io = req.app.get('io');
        if (io) {
            for (const socket of io.sockets.sockets.values()) {
                if (socket.data.role === 'ngo' && socket.data.hasUpdatedLocation &&
                    isWithinRadius(donation.location.coordinates, socket.data.coordinates)) {
                    io.to(socket.id).emit('donation:new', donation);
                }
            }
            io.emit('stats:updated');
        }

        res.status(201).json({ success: true, donation });
    } catch (error) {
        console.error('Create donation error:', error);
        if (!donationCreated && req.file?.path) await unlink(req.file.path).catch(() => {});
        res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// @desc  Get nearby donations (for NGOs, within 5km)
// @route GET /api/donations/nearby?lat=&lng=
export const getNearbyDonations = async (req, res) => {
    try {
        const latitude = Number(req.query.lat);
        const longitude = Number(req.query.lng);

        if (req.query.lat === undefined || req.query.lat === '' || req.query.lng === undefined || req.query.lng === '' ||
            !Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
            !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
            return res.status(400).json({
                success: false,
                message: 'lat and lng query params are required',
            });
        }

        const savedCoordinates = req.user.location?.coordinates;
        if (!req.user.locationUpdatedAt || !Array.isArray(savedCoordinates) ||
            !Number.isFinite(savedCoordinates[0]) || !Number.isFinite(savedCoordinates[1]) ||
            Math.abs(savedCoordinates[1] - latitude) > 0.00001 ||
            Math.abs(savedCoordinates[0] - longitude) > 0.00001) {
            return res.status(403).json({
                success: false,
                message: 'Update your location before searching nearby donations.',
            });
        }

        const now = new Date();

        const donations = await Donation.find({
            status: 'available',
            expiresAt: { $gt: now },
            location: {
                $near: {
                    $geometry: {
                        type: 'Point',
                        coordinates: savedCoordinates,
                    },
                    $maxDistance: GEO_RADIUS_METERS,
                },
            },
        }).populate('donor', 'name organization phone');

        res.json({ success: true, donations, count: donations.length });
    } catch (error) {
        console.error('Get nearby error:', error);
        res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// @desc  Get donations by donor (My Donations)
// @route GET /api/donations/my
export const getMyDonations = async (req, res) => {
    try {
        const now = new Date();
        const [donations, summaries] = await Promise.all([
            Donation.find({ donor: req.user._id })
            .sort({ createdAt: -1 })
            .limit(50),
            Donation.aggregate([
                { $match: { donor: req.user._id } },
                { $group: {
                    _id: null,
                    total: { $sum: 1 },
                    active: { $sum: { $cond: [{ $and: [{ $eq: ['$status', 'available'] }, { $gt: ['$expiresAt', now] }] }, 1, 0] } },
                    claimed: { $sum: { $cond: [{ $eq: ['$status', 'claimed'] }, 1, 0] } },
                    completed: { $sum: { $cond: [{ $eq: ['$status', 'picked_up'] }, 1, 0] } },
                    savedKg: { $sum: { $cond: [{ $and: [{ $eq: ['$status', 'picked_up'] }, { $eq: ['$unit', 'kg'] }] }, '$quantity', 0] } },
                } },
                { $project: { _id: 0 } },
            ]),
        ]);

        res.json({ success: true, donations, summary: summaries[0] || { total: 0, active: 0, claimed: 0, completed: 0, savedKg: 0 } });
    } catch (error) {
        console.error('Get my donations error:', error);
        res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// @desc  Get claimed donations by NGO
// @route GET /api/donations/claimed
export const getMyClaimedDonations = async (req, res) => {
    try {
        const now = new Date();
        const [donations, summaries] = await Promise.all([
            Donation.find({ claimedBy: req.user._id }).sort({ claimedAt: -1 }).limit(50),
            Donation.aggregate([
                { $match: { claimedBy: req.user._id } },
                { $group: {
                    _id: null,
                    total: { $sum: 1 },
                    active: { $sum: { $cond: [{ $and: [{ $eq: ['$status', 'claimed'] }, { $gt: ['$expiresAt', now] }] }, 1, 0] } },
                    completed: { $sum: { $cond: [{ $eq: ['$status', 'picked_up'] }, 1, 0] } },
                    savedKg: { $sum: { $cond: [{ $and: [{ $eq: ['$status', 'picked_up'] }, { $eq: ['$unit', 'kg'] }] }, '$quantity', 0] } },
                } },
                { $project: { _id: 0 } },
            ]),
        ]);

        res.json({ success: true, donations, summary: summaries[0] || { total: 0, active: 0, completed: 0, savedKg: 0 } });
    } catch (error) {
        console.error('Get claimed donations error:', error);
        res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// @desc  Claim a donation (atomic)
// @route POST /api/donations/:id/claim
export const claimDonation = async (req, res) => {
    try {
        const qrToken = uuidv4();
        const qrCode = await QRCode.toDataURL(JSON.stringify({
            donationId: req.params.id,
            token: qrToken,
            claimedBy: req.user._id,
        }), {
            width: 300,
            margin: 2,
            color: { dark: '#1a1a2e', light: '#ffffff' },
        });

        // Generate the QR before claiming so generation errors cannot leave
        // a donation claimed without a usable pickup code.
        const donation = await Donation.findOneAndUpdate(
            {
                _id: req.params.id,
                status: 'available',
                expiresAt: { $gt: new Date() },
            },
            {
                status: 'claimed',
                claimedBy: req.user._id,
                claimedAt: new Date(),
                qrCode,
                qrToken,
            },
            { new: true }
        );

        if (!donation) {
            return res.status(409).json({
                success: false,
                message: 'This donation has already been claimed or is no longer available.',
            });
        }

        // Notify all connected clients
        const io = req.app.get('io');
        if (io) {
            io.to('ngo').to(`donor:${donation.donor}`).emit('donation:claimed', {
                donationId: donation._id,
                donorId: donation.donor,
                status: 'claimed',
            });
        }

        res.json({ success: true, donation });
    } catch (error) {
        console.error('Claim error:', error);
        res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// @desc  Verify QR and mark as picked up
// @route POST /api/donations/:id/verify-qr
export const verifyPickup = async (req, res) => {
    try {
        const { token } = req.body || {};

        if (req.user.role !== 'ngo') {
            return res.status(403).json({ success: false, message: 'Only NGOs can verify pickups.' });
        }
        if (typeof token !== 'string' || !token) {
            return res.status(400).json({ success: false, message: 'QR token is required.' });
        }

        const donation = await Donation.findOneAndUpdate({
            _id: req.params.id,
            qrToken: token,
            status: 'claimed',
            claimedBy: req.user._id,
            expiresAt: { $gt: new Date() },
        }, {
            $set: { status: 'picked_up', pickedUpAt: new Date(), verifiedPickup: true },
        }, { new: true });

        if (!donation) {
            return res.status(400).json({
                success: false,
                message: 'Invalid QR code or donation already processed.',
            });
        }

        // Update NGO stats
        await User.findByIdAndUpdate(donation.claimedBy, {
            $inc: {
                totalPickups: 1,
                totalFoodSaved: donation.unit === 'kg' ? donation.quantity : 0,
            },
        }).catch((error) => console.error('Pickup verified but NGO counter update failed:', error));

        // Notify all connected clients
        const io = req.app.get('io');
        if (io) {
            io.to(`donor:${donation.donor}`).to(`ngo:${donation.claimedBy}`).emit('donation:pickedup', {
                donationId: donation._id,
                status: 'picked_up',
                quantity: donation.quantity,
                unit: donation.unit,
            });
            io.emit('stats:updated');
        }

        res.json({ success: true, donation });
    } catch (error) {
        console.error('Verify QR error:', error);
        res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// @desc  Get platform-wide impact stats
// @route GET /api/donations/stats
export const getStats = async (req, res) => {
    try {
        const now = new Date();
        const [donationStats, claimed, activeDonations] = await Promise.all([
            Donation.aggregate([
                { $group: {
                    _id: null,
                    totalDonations: { $sum: 1 },
                    totalPickups: { $sum: { $cond: [{ $eq: ['$status', 'picked_up'] }, 1, 0] } },
                    totalFoodSaved: { $sum: { $cond: [{ $and: [{ $eq: ['$status', 'picked_up'] }, { $eq: ['$unit', 'kg'] }] }, '$quantity', 0] } },
                } },
            ]),
            Donation.countDocuments({ status: 'claimed', expiresAt: { $gt: now } }),
            Donation.countDocuments({ status: 'available', expiresAt: { $gt: now } }),
        ]);
        const { totalDonations = 0, totalPickups = 0, totalFoodSaved = 0 } = donationStats[0] || {};
        // CO2 estimate: ~2.5 kg CO2 per kg food waste avoided
        const co2Reduced = (totalFoodSaved * 2.5).toFixed(1);

        // Derive leaderboard totals from completed donations so they do not
        // drift when a user-stat update fails after a pickup is recorded.
        const topNGOs = await User.aggregate([
            { $match: { role: 'ngo' } },
            { $lookup: {
                from: Donation.collection.name,
                let: { ngoId: '$_id' },
                pipeline: [
                    { $match: { $expr: { $and: [
                        { $eq: ['$claimedBy', '$$ngoId'] },
                        { $eq: ['$status', 'picked_up'] },
                    ] } } },
                    { $group: {
                        _id: null,
                        totalPickups: { $sum: 1 },
                        totalFoodSaved: { $sum: { $cond: [{ $eq: ['$unit', 'kg'] }, '$quantity', 0] } },
                    } },
                ],
                as: 'impact',
            } },
            { $set: {
                totalPickups: { $ifNull: [{ $arrayElemAt: ['$impact.totalPickups', 0] }, 0] },
                totalFoodSaved: { $ifNull: [{ $arrayElemAt: ['$impact.totalFoodSaved', 0] }, 0] },
            } },
            { $sort: { totalPickups: -1, reliabilityScore: -1 } },
            { $limit: 5 },
            { $project: { name: 1, organization: 1, totalPickups: 1, totalFoodSaved: 1, reliabilityScore: 1 } },
        ]);

        res.json({
            success: true,
            stats: {
                totalDonations,
                totalPickups,
                totalFoodSaved: totalFoodSaved.toFixed(1),
                co2Reduced,
                activeDonations,
                claimedDonations: claimed,
            },
            topNGOs,
        });
    } catch (error) {
        console.error('Get stats error:', error);
        res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

// @desc  Get single donation
// @route GET /api/donations/:id
export const getDonation = async (req, res) => {
    try {
        const donation = await Donation.findById(req.params.id)
            .select('-qrToken')
            .populate('donor', 'name organization phone')
            .populate('claimedBy', 'name organization');

        if (!donation) {
            return res.status(404).json({ success: false, message: 'Donation not found' });
        }

        const isDonor = donation.donor._id.equals(req.user._id);
        const isClaimingNGO = donation.claimedBy?._id.equals(req.user._id);
        const isNearbyNGO = req.user.role === 'ngo' && donation.status === 'available' &&
            req.user.locationUpdatedAt && isWithinRadius(
                donation.location.coordinates,
                req.user.location?.coordinates
            );
        if (!isDonor && !isClaimingNGO && !isNearbyNGO) {
            return res.status(403).json({ success: false, message: 'You cannot view this donation.' });
        }

        res.json({ success: true, donation });
    } catch (error) {
        console.error('Get donation error:', error);
        res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};
