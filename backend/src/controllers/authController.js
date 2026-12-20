import User from '../models/User.js';
import { generateToken } from '../utils/generateToken.js';

// @desc  Register user
// @route POST /api/auth/register
export const register = async (req, res) => {
    try {
        const { name, email, password, role, organization, phone } = req.body;

        if (!name || !email || !password || !role || !['donor', 'ngo'].includes(role)) {
            return res
                .status(400)
                .json({ success: false, message: 'Provide a name, email, password, and valid role (donor or ngo).' });
        }

        if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
            return res.status(400).json({ success: false, message: 'Password must be between 8 and 128 characters.' });
        }

        const userExists = await User.findOne({ email });
        if (userExists) {
            return res
                .status(400)
                .json({ success: false, message: 'Email already registered' });
        }

        const user = await User.create({
            name,
            email,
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
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

// @desc  Login user
// @route POST /api/auth/login
export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res
                .status(400)
                .json({ success: false, message: 'Email and password are required' });
        }

        const user = await User.findOne({ email });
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
        const { lat, lng } = req.body;

        const latitude = Number(lat);
        const longitude = Number(lng);
        if (lat == null || lng == null || !Number.isFinite(latitude) || !Number.isFinite(longitude) ||
            latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
            return res
                .status(400)
                .json({ success: false, message: 'Valid latitude and longitude are required.' });
        }

        const user = await User.findByIdAndUpdate(
            req.user._id,
            {
                location: {
                    type: 'Point',
                    coordinates: [longitude, latitude],
                },
            },
            { new: true }
        ).select('-password');

        res.json({ success: true, user });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
};
