import User from '../models/User.js';
import { generateToken } from '../utils/generateToken.js';

// @desc  Register user
// @route POST /api/auth/register
export const register = async (req, res) => {
    try {
        const { name, email, password, role, organization, phone } = req.body;

        if (!name || !email || !password || !role) {
            return res
                .status(400)
                .json({ success: false, message: 'All fields are required' });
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

        if (!lat || !lng) {
            return res
                .status(400)
                .json({ success: false, message: 'lat and lng are required' });
        }

        const user = await User.findByIdAndUpdate(
            req.user._id,
            {
                location: {
                    type: 'Point',
                    coordinates: [parseFloat(lng), parseFloat(lat)],
                },
            },
            { new: true }
        ).select('-password');

        res.json({ success: true, user });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
};
