import mongoose from 'mongoose';

const donationSchema = new mongoose.Schema(
    {
        donor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        donorName: { type: String, required: true },
        donorOrg: { type: String },
        foodType: {
            type: String,
            required: [true, 'Food type is required'],
            trim: true,
        },
        description: {
            type: String,
            trim: true,
        },
        quantity: {
            type: Number,
            required: [true, 'Quantity is required'],
            min: [0.1, 'Quantity must be positive'],
        },
        unit: {
            type: String,
            enum: ['kg', 'plates', 'boxes', 'liters'],
            default: 'kg',
        },
        cookedAt: {
            type: Date,
            required: [true, 'Cooked time is required'],
        },
        expiresAt: {
            type: Date,
            required: true,
        },
        imageUrl: {
            type: String,
        },
        location: {
            type: {
                type: String,
                enum: ['Point'],
                default: 'Point',
            },
            coordinates: {
                type: [Number],
                required: true, // [lng, lat]
            },
        },
        address: {
            type: String,
        },
        status: {
            type: String,
            enum: ['available', 'claimed', 'picked_up', 'expired'],
            default: 'available',
        },
        claimedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null,
        },
        claimedAt: {
            type: Date,
            default: null,
        },
        pickedUpAt: {
            type: Date,
            default: null,
        },
        qrCode: {
            type: String, // base64 QR code
        },
        // SHA-256 digest of the one-time bearer token. Legacy qrToken values
        // remain readable during migration and are cleared after redemption.
        qrTokenHash: { type: String, select: false },
        qrToken: { type: String, select: false },
        verifiedPickup: {
            type: Boolean,
            default: false,
        },
    },
    { timestamps: true }
);

donationSchema.index({ location: '2dsphere' });
donationSchema.index({ status: 1, expiresAt: 1 });

const Donation = mongoose.model('Donation', donationSchema);
export default Donation;
