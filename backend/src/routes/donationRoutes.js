import express from 'express';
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
import { upload } from '../middleware/upload.js';

const router = express.Router();

// Public
router.get('/stats', getStats);

// Protected
router.use(protect);

router.get('/nearby', requireRole('ngo'), getNearbyDonations);
router.get('/my', requireRole('donor'), getMyDonations);
router.get('/claimed', requireRole('ngo'), getMyClaimedDonations);

router.post('/', requireRole('donor'), upload.single('image'), createDonation);

router.get('/:id', getDonation);
router.post('/:id/claim', requireRole('ngo'), claimDonation);
router.post('/:id/verify-qr', requireRole('ngo'), verifyPickup);

export default router;
