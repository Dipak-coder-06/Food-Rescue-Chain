import express from 'express';
import mongoose from 'mongoose';
import {
    createDonation,
    getNearbyDonations,
    getMyDonations,
    getMyClaimedDonations,
    claimDonation,
    verifyPickup,
    getStats,
    getDonation,
} from '../controllers/donationController.js';
import { protect, requireRole } from '../middleware/auth.js';
import { upload, validateImageContent } from '../middleware/upload.js';

const router = express.Router();

router.param('id', (req, res, next, id) => {
    if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ success: false, message: 'Invalid donation ID.' });
    }
    next();
});

// Public
router.get('/stats', getStats);

// Protected
router.use(protect);

router.get('/nearby', requireRole('ngo'), getNearbyDonations);
router.get('/my', requireRole('donor'), getMyDonations);
router.get('/claimed', requireRole('ngo'), getMyClaimedDonations);

router.post('/', requireRole('donor'), upload.single('image'), validateImageContent, createDonation);

router.get('/:id', getDonation);
router.post('/:id/claim', requireRole('ngo'), claimDonation);
router.post('/:id/verify-qr', verifyPickup);

export default router;
