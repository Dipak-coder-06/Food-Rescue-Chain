import Donation from '../models/Donation.js';
import User from '../models/User.js';
import QRCode from 'qrcode';
import { v4 as uuidv4 } from 'uuid';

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

        // Validate expiry: reject if cooked > 4 hours ago
        const cookedTime = new Date(cookedAt);
        const now = new Date();
        const ageHours = (now - cookedTime) / (1000 * 60 * 60);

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
            quantity: parseFloat(quantity),
            unit: unit || 'kg',
            cookedAt: cookedTime,
            expiresAt,
            imageUrl,
            location: {
                type: 'Point',
                coordinates: [parseFloat(lng), parseFloat(lat)],
            },
            address: address || '',
            status: 'available',
        });

        // Update donor stats
        await User.findByIdAndUpdate(req.user._id, {
            $inc: { totalDonations: 1 },
        });

        // Emit to all connected NGOs via socket
        const io = req.app.get('io');
        if (io) {
            io.emit('donation:new', donation);
        }

        res.status(201).json({ success: true, donation });
    } catch (error) {
        console.error('Create donation error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc  Get nearby donations (for NGOs, within 5km)
// @route GET /api/donations/nearby?lat=&lng=
export const getNearbyDonations = async (req, res) => {
    try {
        const { lat, lng } = req.query;

        if (!lat || !lng) {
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
                        coordinates: [parseFloat(lng), parseFloat(lat)],
                    },
                    $maxDistance: GEO_RADIUS_METERS,
                },
            },
        }).populate('donor', 'name organization phone');

        res.json({ success: true, donations, count: donations.length });
    } catch (error) {
        console.error('Get nearby error:', error);
        res.status(500).json({ success: false, message: error.message });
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
        res.status(500).json({ success: false, message: error.message });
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
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc  Claim a donation (atomic)
// @route POST /api/donations/:id/claim
export const claimDonation = async (req, res) => {
    try {
        // Atomic findOneAndUpdate to prevent race conditions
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
            },
            { new: true }
        );

        if (!donation) {
            return res.status(409).json({
                success: false,
                message: 'This donation has already been claimed or is no longer available.',
            });
        }

        // Generate QR code token
        const qrToken = uuidv4();
        const qrPayload = JSON.stringify({
            donationId: donation._id,
            token: qrToken,
            claimedBy: req.user._id,
        });

        const qrCode = await QRCode.toDataURL(qrPayload, {
            width: 300,
            margin: 2,
            color: { dark: '#1a1a2e', light: '#ffffff' },
        });

        donation.qrCode = qrCode;
        donation.qrToken = qrToken;
        await donation.save();

        // Notify all connected clients
        const io = req.app.get('io');
        if (io) {
            io.emit('donation:claimed', {
                donationId: donation._id,
                claimedBy: req.user.name,
                status: 'claimed',
            });
        }

        res.json({ success: true, donation });
    } catch (error) {
        console.error('Claim error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc  Verify QR and mark as picked up
// @route POST /api/donations/:id/verify-qr
export const verifyPickup = async (req, res) => {
    try {
        const { token } = req.body;

        const donation = await Donation.findOne({
            _id: req.params.id,
            qrToken: token,
            status: 'claimed',
        });

        if (!donation) {
            return res.status(400).json({
                success: false,
                message: 'Invalid QR code or donation already processed.',
            });
        }

        donation.status = 'picked_up';
        donation.pickedUpAt = new Date();
        donation.verifiedPickup = true;
        await donation.save();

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
            io.emit('donation:pickedup', {
                donationId: donation._id,
                status: 'picked_up',
                quantity: donation.quantity,
                unit: donation.unit,
            });
        }

        res.json({ success: true, donation });
    } catch (error) {
        console.error('Verify QR error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// @desc  Get platform-wide impact stats
// @route GET /api/donations/stats
export const getStats = async (req, res) => {
    try {
        const [totalDonations, pickedUp, claimed] = await Promise.all([
            Donation.countDocuments(),
            Donation.find({ status: 'picked_up' }),
            Donation.countDocuments({ status: 'claimed' }),
        ]);

        const totalFoodSaved = pickedUp.reduce((sum, d) => sum + (d.quantity || 0), 0);
        const totalPickups = pickedUp.length;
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
                activeDonations: await Donation.countDocuments({ status: 'available' }),
                claimedDonations: claimed,
            },
            topNGOs,
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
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

        res.json({ success: true, donation });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
};
