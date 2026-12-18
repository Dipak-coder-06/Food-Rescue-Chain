import User from '../models/User.js';
import { generateToken } from '../utils/generateToken.js';

// @desc  Register user
// @route POST /api/auth/register
export const register = async (req, res) => {
    try {
        const { name, email, password, role, organization, phone } = req.body || {};

        if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' ||
            !email.trim() || typeof password !== 'string' || !password || !role) {
            return res
                .status(400)
                .json({ success: false, message: 'All fields are required' });
        }

        if (!['donor', 'ngo'].includes(role)) {
            return res.status(400).json({ success: false, message: 'Role must be donor or ngo.' });
        }
        if (password.length < 6) {
            return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
        }
        const normalizedEmail = email.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
            return res.status(400).json({ success: false, message: 'A valid email address is required.' });
        }

        const userExists = await User.findOne({ email: normalizedEmail });
        if (userExists) {
            return res
                .status(400)
                .json({ success: false, message: 'Email already registered' });
        }

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password,
            role,
            organization: organization || '',
            phone: phone || '',
        });

        const token = generateToken(user._id);

        res.status(201).json({
            success: true,
            token,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                organization: user.organization,
                phone: user.phone,
                location: user.location,
                totalDonations: user.totalDonations,
                totalPickups: user.totalPickups,
                totalFoodSaved: user.totalFoodSaved,
                reliabilityScore: user.reliabilityScore,
            },
        });
    } catch (error) {
        console.error('Register error:', error);
        if (error.code === 11000) {
            return res.status(409).json({ success: false, message: 'Email already registered.' });
        }
        if (error.name === 'ValidationError') {
            return res.status(400).json({ success: false, message: error.message });
        }
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

// @desc  Login user
// @route POST /api/auth/login
export const login = async (req, res) => {
    try {
        const { email, password } = req.body || {};

        if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
            return res
                .status(400)
                .json({ success: false, message: 'Email and password are required' });
        }

        const user = await User.findOne({ email: email.trim().toLowerCase() });
        if (!user || !(await user.matchPassword(password))) {
            return res
                .status(401)
                .json({ success: false, message: 'Invalid email or password' });
        }

        const token = generateToken(user._id);

        res.json({
            success: true,
            token,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                organization: user.organization,
                phone: user.phone,
                location: user.location,
                totalDonations: user.totalDonations,
                totalPickups: user.totalPickups,
                totalFoodSaved: user.totalFoodSaved,
                reliabilityScore: user.reliabilityScore,
            },
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

// @desc  Get current user profile
// @route GET /api/auth/me
export const getMe = async (req, res) => {
    res.json({ success: true, user: req.user });
};

// @desc  Update user location
// @route PUT /api/auth/location
export const updateLocation = async (req, res) => {
    try {
        const { lat, lng } = req.body || {};
        const latitude = Number(lat);
        const longitude = Number(lng);

        if (lat === undefined || lat === null || lat === '' || lng === undefined || lng === null || lng === '' ||
            !Number.isFinite(latitude) || latitude < -90 || latitude > 90 ||
            !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
            return res
                .status(400)
                .json({ success: false, message: 'lat and lng are required' });
        }

        const user = await User.findByIdAndUpdate(
            req.user._id,
            {
                location: {
                    type: 'Point',
                    coordinates: [longitude, latitude],
                },
                locationUpdatedAt: new Date(),
            },
            { new: true }
        ).select('-password');

        res.json({ success: true, user });
    } catch (error) {
        console.error('Update location error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};
