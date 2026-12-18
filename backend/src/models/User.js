import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Name is required'],
            trim: true,
        },
        email: {
            type: String,
            required: [true, 'Email is required'],
            unique: true,
            lowercase: true,
            trim: true,
        },
        password: {
            type: String,
            required: [true, 'Password is required'],
            minlength: 6,
        },
        role: {
            type: String,
            enum: ['donor', 'ngo'],
            required: [true, 'Role is required'],
        },
        organization: {
            type: String,
            trim: true,
        },
        phone: {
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
                default: [0, 0], // [lng, lat]
            },
        },
        locationUpdatedAt: { type: Date, default: null },
        // Impact stats
        totalDonations: { type: Number, default: 0 },
        totalPickups: { type: Number, default: 0 },
        totalFoodSaved: { type: Number, default: 0 }, // in kg
        reliabilityScore: { type: Number, default: 100 },
    },
    { timestamps: true }
);

userSchema.index({ location: '2dsphere' });

// Hash password before save
userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) return next();
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

// Compare passwords
userSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', userSchema);
export default User;
