import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import path from 'path';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ─── Inline schemas (to keep seed self-contained) ─────────────────────────────

const userSchema = new mongoose.Schema({
    name: String, email: String, password: String, role: String,
    organization: String, phone: String,
    location: { type: { type: String, default: 'Point' }, coordinates: [Number] },
    locationUpdatedAt: Date,
    totalDonations: { type: Number, default: 0 },
    totalPickups: { type: Number, default: 0 },
    totalFoodSaved: { type: Number, default: 0 },
    reliabilityScore: { type: Number, default: 100 },
}, { timestamps: true });
userSchema.index({ location: '2dsphere' });

const donationSchema = new mongoose.Schema({
    donor: mongoose.Schema.Types.ObjectId,
    donorName: String, donorOrg: String,
    foodType: String, description: String,
    quantity: Number, unit: String,
    cookedAt: Date, expiresAt: Date,
    imageUrl: String,
    location: { type: { type: String, default: 'Point' }, coordinates: [Number] },
    address: String,
    seedKey: { type: String, select: false },
    status: { type: String, default: 'available' },
    claimedBy: mongoose.Schema.Types.ObjectId,
    claimedAt: Date, pickedUpAt: Date,
    qrCode: String, qrToken: String, verifiedPickup: Boolean,
}, { timestamps: true });
donationSchema.index({ location: '2dsphere' });

const User = mongoose.model('User', userSchema);
const Donation = mongoose.model('Donation', donationSchema);

// ─── Seed data ─────────────────────────────────────────────────────────────────

// Bangalore coordinates (for demo)
const BANGALORE_CENTER = { lat: 12.9716, lng: 77.5946 };

function nearby(lat, lng, radiusKm = 3) {
    const r = radiusKm / 111;
    return {
        lat: lat + (Math.random() - 0.5) * r * 2,
        lng: lng + (Math.random() - 0.5) * r * 2,
    };
}

const DEMO_DONORS = [
    { name: 'Rajesh Kumar', email: 'donor@demo.com', password: 'demo123', role: 'donor', organization: 'The Grand Palace Hotel', phone: '+91 9876543210', totalDonations: 24 },
    { name: 'Priya Sharma', email: 'priya.donor@demo.com', password: 'demo123', role: 'donor', organization: 'Spice Garden Restaurant', phone: '+91 9876543211', totalDonations: 18 },
    { name: 'Arjun Mehta', email: 'arjun.donor@demo.com', password: 'demo123', role: 'donor', organization: 'The Taj Catering', phone: '+91 9876543212', totalDonations: 31 },
];

const DEMO_NGOS = [
    { name: 'Kavitha Nair', email: 'ngo@demo.com', password: 'demo123', role: 'ngo', organization: 'Feeding India Foundation', phone: '+91 9876543220', totalPickups: 42, totalFoodSaved: 380, reliabilityScore: 98 },
    { name: 'Suresh Babu', email: 'suresh.ngo@demo.com', password: 'demo123', role: 'ngo', organization: 'Robin Hood Army', phone: '+91 9876543221', totalPickups: 31, totalFoodSaved: 270, reliabilityScore: 95 },
    { name: 'Meera Patel', email: 'meera.ngo@demo.com', password: 'demo123', role: 'ngo', organization: 'Akshaya Patra', phone: '+91 9876543222', totalPickups: 28, totalFoodSaved: 245, reliabilityScore: 97 },
];

const FOOD_ITEMS = [
    { foodType: 'Vegetable Biryani', description: 'Fresh biryani from lunch banquet, 30 portions available', quantity: 15, unit: 'kg' },
    { foodType: 'Dal Makhani', description: 'Rich dal makhani with basmati rice, freshly made', quantity: 8, unit: 'kg' },
    { foodType: 'Paneer Butter Masala', description: '20 portions of paneer curry from hotel kitchen', quantity: 20, unit: 'plates' },
    { foodType: 'Mixed Veg Curry', description: 'Assorted vegetables curry, suitable for 15 people', quantity: 12, unit: 'kg' },
    { foodType: 'Chapati & Sabzi', description: '50 chapatis with mixed vegetable curry', quantity: 50, unit: 'plates' },
    { foodType: 'Rice & Sambar', description: 'South Indian meal set, just made for afternoon service', quantity: 35, unit: 'plates' },
    { foodType: 'Khichdi', description: 'Comforting khichdi, mild spiced, good for all ages', quantity: 10, unit: 'kg' },
    { foodType: 'Pulao & Raita', description: 'Peas pulao with fresh raita, from corporate lunch', quantity: 18, unit: 'kg' },
];

async function seed() {
    console.log('\n🌱 Food Rescue Network — Database Seeder');
    console.log('━'.repeat(50));

    try {
        await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/food-rescue');
        console.log('✅ Connected to MongoDB');

        console.log('🔒 Preserving existing users and donations');

        // Hash password helper
        const hashPwd = async (pwd) => bcrypt.hash(pwd, 10);

        // Create donors
        const donors = [];
        for (const d of DEMO_DONORS) {
            const loc = nearby(BANGALORE_CENTER.lat, BANGALORE_CENTER.lng, 2);
            let user = await User.findOne({ email: d.email.toLowerCase() });
            if (!user) {
                user = await User.create({
                    ...d,
                    email: d.email.toLowerCase(),
                    password: await hashPwd(d.password),
                    location: { type: 'Point', coordinates: [loc.lng, loc.lat] },
                    locationUpdatedAt: new Date(),
                });
            }
            donors.push(user);
            console.log(`  👤 Donor: ${d.name} (${d.email})`);
        }

        // Create NGOs
        const ngos = [];
        for (const n of DEMO_NGOS) {
            const loc = nearby(BANGALORE_CENTER.lat, BANGALORE_CENTER.lng, 3);
            let user = await User.findOne({ email: n.email.toLowerCase() });
            if (!user) {
                user = await User.create({
                    ...n,
                    email: n.email.toLowerCase(),
                    password: await hashPwd(n.password),
                    location: { type: 'Point', coordinates: [loc.lng, loc.lat] },
                    locationUpdatedAt: new Date(),
                });
            }
            ngos.push(user);
            console.log(`  🤝 NGO: ${n.name} (${n.email})`);
        }

        // Create active (available) donations
        const now = new Date();
        const donations = [];

        for (let i = 0; i < FOOD_ITEMS.length; i++) {
            const item = FOOD_ITEMS[i];
            const donor = donors[i % donors.length];
            const cookedHoursAgo = Math.random() * 2.5; // 0–2.5 hours ago (always valid)
            const cookedAt = new Date(now.getTime() - cookedHoursAgo * 3600000);
            const expiresAt = new Date(cookedAt.getTime() + 4 * 3600000);
            const loc = nearby(BANGALORE_CENTER.lat, BANGALORE_CENTER.lng, 3.5);

            const donation = await Donation.findOneAndUpdate({ seedKey: `active-${i}` }, { $setOnInsert: {
                seedKey: `active-${i}`,
                donor: donor._id,
                donorName: donor.name,
                donorOrg: donor.organization,
                ...item,
                cookedAt,
                expiresAt,
                location: { type: 'Point', coordinates: [loc.lng, loc.lat] },
                address: `Near ${['MG Road', 'Koramangala', 'Indiranagar', 'Whitefield', 'Jayanagar', 'Marathahalli', 'Electronic City', 'HSR Layout'][i]}, Bangalore`,
                status: 'available',
            } }, { upsert: true, new: true, setDefaultsOnInsert: true });
            donations.push(donation);
        }
        console.log(`\n✅ Created ${donations.length} active donations`);

        // Create some completed donations (for impact stats)
        const addresses = ['Ulsoor', 'Banashankari', 'Rajajinagar', 'Malleswaram', 'Hebbal'];
        for (let i = 0; i < 15; i++) {
            const donor = donors[i % donors.length];
            const ngo = ngos[i % ngos.length];
            const daysAgo = Math.floor(Math.random() * 30);
            const cookedAt = new Date(now.getTime() - daysAgo * 86400000 - 2 * 3600000);
            const expiresAt = new Date(cookedAt.getTime() + 4 * 3600000);
            const pickedUpAt = new Date(cookedAt.getTime() + 1.5 * 3600000);
            const loc = nearby(BANGALORE_CENTER.lat, BANGALORE_CENTER.lng, 4);
            const qty = Math.floor(Math.random() * 20) + 5;

            await Donation.findOneAndUpdate({ seedKey: `completed-${i}` }, { $setOnInsert: {
                seedKey: `completed-${i}`,
                donor: donor._id,
                donorName: donor.name,
                donorOrg: donor.organization,
                foodType: FOOD_ITEMS[i % FOOD_ITEMS.length].foodType,
                description: 'Historical pickup',
                quantity: qty,
                unit: 'kg',
                cookedAt,
                expiresAt,
                location: { type: 'Point', coordinates: [loc.lng, loc.lat] },
                address: `${addresses[i % addresses.length]}, Bangalore`,
                status: 'picked_up',
                claimedBy: ngo._id,
                claimedAt: new Date(cookedAt.getTime() + 30 * 60000),
                pickedUpAt,
                verifiedPickup: true,
            } }, { upsert: true, new: true, setDefaultsOnInsert: true });
        }
        console.log(`✅ Created 15 completed pickups for dashboard stats`);

        console.log('\n┌─────────────────────────────────────────────────┐');
        console.log('│             DEMO LOGIN CREDENTIALS              │');
        console.log('├─────────────────────────────────────────────────┤');
        console.log('│  DONOR  →  donor@demo.com     / demo123         │');
        console.log('│  NGO    →  ngo@demo.com       / demo123         │');
        console.log('└─────────────────────────────────────────────────┘');
        console.log('\n✨ Seeding complete! Ready for demo.\n');

    } catch (err) {
        console.error('❌ Seed error:', err.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
}

seed();
