import Donation from '../models/Donation.js';
import User from '../models/User.js';
import QRCode from 'qrcode';
import mongoose from 'mongoose';
import { createPickupToken, hashPickupToken } from '../utils/pickupToken.js';

const MAX_FOOD_AGE_HOURS = 4;
const GEO_RADIUS_METERS = 5000; // 5km

// @desc  Create donation
// @route POST /api/donations
export const createDonation = async (req, res) => {
    try {
        const {
            foodType,
            description,
            quantity,
            unit,
            cookedAt,
            lat,
            lng,
            address,
        } = req.body;

        const latitude = Number(lat);
        const longitude = Number(lng);
        const foodQuantity = Number(quantity);
        if (typeof foodType !== 'string' || !foodType.trim() || lat == null || lng == null || !cookedAt || !Number.isFinite(foodQuantity) || foodQuantity <= 0 ||
            !Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
            return res.status(400).json({ success: false, message: 'Provide food type, valid quantity, cooked time, and valid coordinates.' });
        }

        // Validate expiry: reject if cooked > 4 hours ago
        const cookedTime = new Date(cookedAt);
        const now = new Date();
        const ageHours = (now - cookedTime) / (1000 * 60 * 60);

        if (!Number.isFinite(cookedTime.getTime()) || ageHours < 0) {
            return res.status(400).json({ success: false, message: 'Cooked time must be a valid time in the past.' });
        }

        if (ageHours > MAX_FOOD_AGE_HOURS) {
            return res.status(400).json({
                success: false,
                message: `Food was cooked ${ageHours.toFixed(1)} hours ago. Only food cooked within ${MAX_FOOD_AGE_HOURS} hours is accepted.`,
            });
        }

        const expiresAt = new Date(cookedTime.getTime() + MAX_FOOD_AGE_HOURS * 60 * 60 * 1000);

        const imageUrl = req.file
            ? `/uploads/${req.file.filename}`
            : null;

        const donation = await Donation.create({
            donor: req.user._id,
            donorName: req.user.name,
            donorOrg: req.user.organization || '',
            foodType,
            description: description || '',
            quantity: foodQuantity,
            unit: unit || 'kg',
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

        // Update donor stats
        await User.findByIdAndUpdate(req.user._id, {
            $inc: { totalDonations: 1 },
        });

        // Send donation details only to authenticated NGOs within the same
        // discovery radius as the nearby-donations API.
        const io = req.app.get('io');
        if (io) {
            User.find({
                role: 'ngo',
                location: {
                    $near: {
                        $geometry: donation.location,
                        $maxDistance: GEO_RADIUS_METERS,
                    },
                },
            }).select('_id').then((nearbyNgos) => {
                for (const ngo of nearbyNgos) {
                    io.to(`user:${ngo._id}`).emit('donation:new', donation);
                }
            }).catch((error) => console.error('Failed to notify nearby NGOs:', error));
        }

        res.status(201).json({ success: true, donation });
    } catch (error) {
        console.error('Create donation error:', error);
        res.status(500).json({ success: false, message: 'Could not create donation.' });
    }
};

// @desc  Get nearby donations (for NGOs, within 5km)
// @route GET /api/donations/nearby?lat=&lng=
export const getNearbyDonations = async (req, res) => {
    try {
        const { lat, lng } = req.query;

        const latitude = Number(lat);
        const longitude = Number(lng);
        if (lat === undefined || lng === undefined || !Number.isFinite(latitude) || !Number.isFinite(longitude) ||
            latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
            return res.status(400).json({
                success: false,
                message: 'lat and lng query params are required',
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
                        coordinates: [longitude, latitude],
                    },
                    $maxDistance: GEO_RADIUS_METERS,
                },
            },
        }).populate('donor', 'name organization phone').limit(100);

        res.json({ success: true, donations, count: donations.length });
    } catch (error) {
        console.error('Get nearby error:', error);
        res.status(500).json({ success: false, message: 'Could not load nearby donations.' });
    }
};

// @desc  Get donations by donor (My Donations)
// @route GET /api/donations/my
export const getMyDonations = async (req, res) => {
    try {
        const donations = await Donation.find({ donor: req.user._id })
            .sort({ createdAt: -1 })
            .limit(50);

        res.json({ success: true, donations });
    } catch (error) {
        console.error('Get donations error:', error);
        res.status(500).json({ success: false, message: 'Could not load donations.' });
    }
};

// @desc  Get claimed donations by NGO
// @route GET /api/donations/claimed
export const getMyClaimedDonations = async (req, res) => {
    try {
        const donations = await Donation.find({ claimedBy: req.user._id })
            .sort({ claimedAt: -1 })
            .limit(50);

        res.json({ success: true, donations });
    } catch (error) {
        console.error('Get claimed donations error:', error);
        res.status(500).json({ success: false, message: 'Could not load claimed donations.' });
    }
};

// @desc  Claim a donation (atomic)
// @route POST /api/donations/:id/claim
export const claimDonation = async (req, res) => {
    try {
        const donationId = req.params.id;
        if (!mongoose.isValidObjectId(donationId)) {
            return res.status(400).json({ success: false, message: 'Invalid donation ID.' });
        }

        // A 256-bit opaque bearer token is generated once and only its digest
        // is persisted. Generate the QR before claiming so failures do not
        // strand a donation in the claimed state without a usable code.
        const qrToken = createPickupToken();
        const qrTokenHash = hashPickupToken(qrToken);
        const qrPayload = JSON.stringify({ version: 1, donationId, token: qrToken });
        const qrCode = await QRCode.toDataURL(qrPayload, {
            width: 300, margin: 4, errorCorrectionLevel: 'H',
            color: { dark: '#1a1a2e', light: '#ffffff' },
        });

        const donation = await Donation.findOneAndUpdate(
            {
                _id: donationId,
                status: 'available',
                expiresAt: { $gt: new Date() },
            },
            {
                $set: {
                    status: 'claimed', claimedBy: req.user._id, claimedAt: new Date(),
                    qrTokenHash, qrCode, verifiedPickup: false,
                },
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
            io.to('role:ngo').emit('donation:claimed', {
                donationId: donation._id,
                claimedBy: req.user.name,
                status: 'claimed',
            });
            io.to(`user:${donation.donor}`).emit('donation:claimed', {
                donationId: donation._id,
                claimedBy: req.user.name,
                status: 'claimed',
            });
        }

        const donationData = donation.toObject();
        const ownsDonation = String(donation.donor?._id || donation.donor) === String(req.user._id);
        const claimedByUser = String(donation.claimedBy?._id || donation.claimedBy) === String(req.user._id);
        if (!ownsDonation && !claimedByUser) delete donationData.qrCode;
        res.json({ success: true, donation: donationData });
    } catch (error) {
        console.error('Claim error:', error);
        res.status(500).json({ success: false, message: 'Could not claim donation.' });
    }
};

// @desc  Verify QR and mark as picked up
// @route POST /api/donations/:id/verify-qr
export const verifyPickup = async (req, res) => {
    try {
        const { token } = req.body;
        if (!mongoose.isValidObjectId(req.params.id) || typeof token !== 'string' ||
            token.length < 32 || token.length > 256) {
            return res.status(400).json({ success: false, message: 'Invalid pickup QR payload.' });
        }

        const now = new Date();
        // The status transition is the redemption lock: only one request can
        // move claimed -> picked_up, even when scans arrive concurrently.
        // Legacy UUID tokens are accepted only for existing unredeemed claims.
        const donation = await Donation.findOneAndUpdate({
            _id: req.params.id,
            claimedBy: req.user._id,
            status: 'claimed',
            expiresAt: { $gt: now },
            $or: [
                { qrTokenHash: hashPickupToken(token) },
                { qrToken: token },
            ],
        }, {
            $set: { status: 'picked_up', pickedUpAt: now, verifiedPickup: true },
            $unset: { qrTokenHash: 1, qrToken: 1, qrCode: 1 },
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
                totalFoodSaved: donation.quantity,
            },
        });

        // Notify all connected clients
        const io = req.app.get('io');
        if (io) {
            const event = {
                donationId: donation._id,
                status: 'picked_up',
                quantity: donation.quantity,
                unit: donation.unit,
            };
            io.to('role:ngo').emit('donation:pickedup', event);
            io.to(`user:${donation.donor}`).emit('donation:pickedup', event);
        }

        const donationData = donation.toObject();
        const ownsDonation = String(donation.donor?._id || donation.donor) === String(req.user._id);
        const claimedByUser = String(donation.claimedBy?._id || donation.claimedBy) === String(req.user._id);
        if (!ownsDonation && !claimedByUser) delete donationData.qrCode;
        res.json({ success: true, donation: donationData });
    } catch (error) {
        console.error('Verify QR error:', error);
        res.status(500).json({ success: false, message: 'Pickup verification could not be completed.' });
    }
};

// @desc  Get platform-wide impact stats
// @route GET /api/donations/stats
export const getStats = async (req, res) => {
    try {
        const [totalDonations, impactRows, claimed, activeDonations] = await Promise.all([
            Donation.countDocuments(),
            Donation.aggregate([
                { $match: { status: 'picked_up' } },
                { $group: { _id: null, totalPickups: { $sum: 1 }, totalFoodSaved: { $sum: '$quantity' } } },
            ]),
            Donation.countDocuments({ status: 'claimed' }),
            Donation.countDocuments({ status: 'available', expiresAt: { $gt: new Date() } }),
        ]);

        const totalFoodSaved = impactRows[0]?.totalFoodSaved || 0;
        const totalPickups = impactRows[0]?.totalPickups || 0;
        // CO2 estimate: ~2.5 kg CO2 per kg food waste avoided
        const co2Reduced = (totalFoodSaved * 2.5).toFixed(1);

        // NGO leaderboard
        const topNGOs = await User.find({ role: 'ngo' })
            .sort({ totalPickups: -1, reliabilityScore: -1 })
            .limit(5)
            .select('name organization totalPickups totalFoodSaved reliabilityScore');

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
        res.status(500).json({ success: false, message: 'Could not load impact statistics.' });
    }
};

// @desc  Get single donation
// @route GET /api/donations/:id
export const getDonation = async (req, res) => {
    try {
        const donation = await Donation.findById(req.params.id).populate(
            'donor claimedBy',
            'name organization phone email'
        );

        if (!donation) {
            return res.status(404).json({ success: false, message: 'Donation not found' });
        }

        const ownsDonation = String(donation.donor?._id || donation.donor) === String(req.user._id);
        const claimedByUser = String(donation.claimedBy?._id || donation.claimedBy) === String(req.user._id);
        if (!ownsDonation && !claimedByUser) {
            return res.status(404).json({ success: false, message: 'Donation not found' });
        }

        const donationData = donation.toObject();
        res.json({ success: true, donation: donationData });
    } catch (error) {
        console.error('Get donation error:', error);
        res.status(500).json({ success: false, message: 'Could not load donation.' });
    }
};
