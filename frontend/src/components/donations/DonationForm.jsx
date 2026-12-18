import { useEffect, useState, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useDonations } from '../../context/DonationContext';
import toast from 'react-hot-toast';
import { Upload, MapPin, Clock, Utensils, ChevronRight, X, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const foodTypes = ['Cooked Rice', 'Dal / Curry', 'Bread / Roti', 'Biryani', 'Snacks', 'Salad', 'Dessert', 'Mixed Meal', 'Beverages', 'Other'];

export default function DonationForm() {
    const { detectLocation } = useAuth();
    const { createDonation } = useDonations();
    const navigate = useNavigate();

    const [form, setForm] = useState({
        foodType: '', description: '', quantity: '', unit: 'kg', cookedAt: '', lat: '', lng: '', address: '',
    });
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [loading, setLoading] = useState(false);
    const [locating, setLocating] = useState(false);
    const [step, setStep] = useState(1); // 2-step form
    const [customFoodType, setCustomFoodType] = useState('');
    const fileRef = useRef();

    useEffect(() => {
        if (!imagePreview) return undefined;
        return () => URL.revokeObjectURL(imagePreview);
    }, [imagePreview]);

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
            toast.error('Choose a JPEG, PNG, or WEBP image.');
            e.target.value = '';
            return;
        }
        if (file.size > 5 * 1024 * 1024) {
            toast.error('Image too large. Max 5MB');
            e.target.value = '';
            return;
        }
        setImageFile(file);
        setImagePreview(URL.createObjectURL(file));
    };

    const handleLocate = async () => {
        setLocating(true);
        try {
            const loc = await detectLocation();
            setForm((current) => ({ ...current, lat: loc.lat, lng: loc.lng, address: `${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}` }));
            toast.success('Location detected! 📍');
        } catch (e) {
            toast.error('Could not get location');
        } finally {
            setLocating(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (form.lat === '' || form.lng === '') {
            toast.error('Please detect your location first');
            return;
        }

        const cookedAt = new Date(form.cookedAt);
        const ageHours = (Date.now() - cookedAt.getTime()) / 3600000;
        const foodType = form.foodType === 'Other' ? customFoodType.trim() : form.foodType.trim();
        if (!foodType || !Number.isFinite(Number(form.quantity)) || Number(form.quantity) < 0.1 ||
            !Number.isFinite(cookedAt.getTime()) || ageHours < 0 || ageHours > 4) {
            toast.error('Check the food type, quantity, and cook time. Food must be no more than 4 hours old.');
            return;
        }

        setLoading(true);
        try {
            const formData = new FormData();
            Object.entries({ ...form, foodType, cookedAt: cookedAt.toISOString() }).forEach(([k, v]) => formData.append(k, v));
            if (imageFile) formData.append('image', imageFile);

            await createDonation(formData);
            toast.success('🎉 Donation posted! NGOs nearby will be notified.');
            navigate('/donor/my-donations');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to post donation');
        } finally {
            setLoading(false);
        }
    };

    // Set default cooked time to now
    const now = new Date();
    const localNow = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

    return (
        <div style={{ maxWidth: 640, margin: '0 auto', padding: '32px 16px' }}>
            <div style={{ marginBottom: 28 }}>
                <h1 style={{ fontSize: 26, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 6 }}>
                    Post Food Donation 🥗
                </h1>
                <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
                    Food cooked within the last 4 hours can be donated. Fill in the details below.
                </p>
            </div>

            {/* Progress */}
            <div style={{ display: 'flex', gap: 12, marginBottom: 28, alignItems: 'center' }}>
                {[1, 2].map((s) => (
                    <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 8, flex: s === 1 ? 1 : 1 }}>
                        <div style={{
                            width: 28, height: 28, borderRadius: '50%',
                            background: step >= s ? 'linear-gradient(135deg, #00d97e, #00b865)' : 'var(--bg-card)',
                            border: step >= s ? 'none' : '1px solid var(--border-subtle)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 12, fontWeight: 700, color: step >= s ? '#050914' : 'var(--text-muted)',
                            transition: 'all 0.3s', boxShadow: step >= s ? '0 0 12px rgba(0,217,126,0.3)' : 'none',
                        }}>
                            {s}
                        </div>
                        <span style={{ fontSize: 13, fontWeight: 600, color: step >= s ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                            {s === 1 ? 'Food Details' : 'Location & Submit'}
                        </span>
                        {s < 2 && <div style={{ flex: 1, height: 1, background: step > s ? 'var(--accent-green)' : 'var(--border-subtle)', marginLeft: 4, transition: 'background 0.3s' }} />}
                    </div>
                ))}
            </div>

            <form onSubmit={handleSubmit}>
                <div className="glass-card" style={{ padding: 28 }}>

                    {step === 1 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }} className="animate-fade-in-up">
                            {/* Food Type */}
                            <div>
                                <label style={{ display: 'block', marginBottom: 8, fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
                                    <Utensils size={13} style={{ display: 'inline', marginRight: 6 }} />
                                    Food Type *
                                </label>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(90px, 1fr))', gap: 8 }}>
                                    {foodTypes.map((ft) => (
                                        <button
                                            key={ft} type="button"
                                            onClick={() => {
                                                setForm((current) => ({ ...current, foodType: ft }));
                                                if (ft === 'Other') setCustomFoodType('');
                                            }}
                                            style={{
                                                padding: '8px 10px', borderRadius: 8, border: `1px solid ${form.foodType === ft ? 'var(--accent-green)' : 'var(--border-subtle)'}`,
                                                background: form.foodType === ft ? 'rgba(0,217,126,0.1)' : 'rgba(255,255,255,0.02)',
                                                color: form.foodType === ft ? 'var(--accent-green)' : 'var(--text-muted)',
                                                fontSize: 12, fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s', textAlign: 'center',
                                            }}
                                        >
                                            {ft}
                                        </button>
                                    ))}
                                </div>
                                {(form.foodType === 'Other' || !foodTypes.includes(form.foodType)) && (
                                    <input
                                        type="text" className="input-field" style={{ marginTop: 8 }}
                                        placeholder="Or type custom food name..."
                                        maxLength={100}
                                        value={form.foodType === 'Other' ? customFoodType : form.foodType}
                                        onChange={(e) => form.foodType === 'Other'
                                            ? setCustomFoodType(e.target.value)
                                            : setForm((current) => ({ ...current, foodType: e.target.value }))}
                                    />
                                )}
                            </div>

                            {/* Description */}
                            <div>
                                <label style={{ display: 'block', marginBottom: 8, fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
                                    Description
                                </label>
                                <textarea
                                    className="input-field"
                                    style={{ resize: 'vertical', minHeight: 80 }}
                                    placeholder="E.g., 20 plates of vegetarian biryani from today's event..."
                                    value={form.description}
                                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                                />
                            </div>

                            {/* Quantity & Unit */}
                            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
                                <div>
                                    <label style={{ display: 'block', marginBottom: 8, fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
                                        Quantity *
                                    </label>
                                    <input
                                        type="number" className="input-field"
                                        placeholder="e.g., 25"
                                        min="0.1" step="0.1"
                                        value={form.quantity}
                                        onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                                        required
                                    />
                                </div>
                                <div>
                                    <label style={{ display: 'block', marginBottom: 8, fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
                                        Unit
                                    </label>
                                    <select className="input-field" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                                        <option value="kg">kg</option>
                                        <option value="plates">plates</option>
                                        <option value="boxes">boxes</option>
                                        <option value="liters">liters</option>
                                    </select>
                                </div>
                            </div>

                            {/* Cooked At */}
                            <div>
                                <label style={{ display: 'block', marginBottom: 8, fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
                                    <Clock size={13} style={{ display: 'inline', marginRight: 6 }} />
                                    When was it cooked? *
                                </label>
                                <input
                                    type="datetime-local" className="input-field"
                                    max={localNow}
                                    value={form.cookedAt}
                                    onChange={(e) => setForm({ ...form, cookedAt: e.target.value })}
                                    required
                                />
                                <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 5 }}>
                                    ⚠️ Only food cooked within the last 4 hours is accepted
                                </p>
                            </div>

                            {/* Image Upload */}
                            <div>
                                <label style={{ display: 'block', marginBottom: 8, fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
                                    <Upload size={13} style={{ display: 'inline', marginRight: 6 }} />
                                    Food Photo (optional)
                                </label>
                                <input type="file" accept="image/jpeg,image/png,image/webp" ref={fileRef} onChange={handleImageChange} style={{ display: 'none' }} />
                                {imagePreview ? (
                                    <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden' }}>
                                        <img src={imagePreview} alt="preview" style={{ width: '100%', height: 160, objectFit: 'cover' }} />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setImageFile(null);
                                                setImagePreview(null);
                                                if (fileRef.current) fileRef.current.value = '';
                                            }}
                                            style={{
                                                position: 'absolute', top: 8, right: 8, background: 'rgba(0,0,0,0.7)',
                                                border: 'none', borderRadius: 6, width: 28, height: 28, display: 'flex',
                                                alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#fff',
                                            }}
                                        >
                                            <X size={14} />
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => fileRef.current.click()}
                                        style={{
                                            width: '100%', height: 120, border: '2px dashed var(--border-subtle)',
                                            borderRadius: 12, background: 'rgba(255,255,255,0.02)', cursor: 'pointer',
                                            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                                            gap: 8, color: 'var(--text-muted)', transition: 'all 0.2s',
                                        }}
                                        onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--accent-green)'}
                                        onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border-subtle)'}
                                    >
                                        <Upload size={22} />
                                        <span style={{ fontSize: 13 }}>Click to upload photo</span>
                                        <span style={{ fontSize: 11 }}>JPG, PNG, WEBP up to 5MB</span>
                                    </button>
                                )}
                            </div>

                            <button
                                type="button"
                                className="btn-glow"
                                disabled={!(form.foodType === 'Other' ? customFoodType.trim() : form.foodType) || !form.quantity || !form.cookedAt}
                                onClick={() => setStep(2)}
                                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                            >
                                Next: Set Location <ChevronRight size={16} />
                            </button>
                        </div>
                    )}

                    {step === 2 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }} className="animate-fade-in-up">
                            <div>
                                <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 4, color: 'var(--text-primary)' }}>
                                    Set Pickup Location
                                </h3>
                                <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                                    We'll use your location to show this donation to nearby NGOs within 5km
                                </p>
                            </div>

                            {/* Detect location */}
                            <button
                                type="button"
                                className={form.lat ? 'btn-secondary' : 'btn-glow'}
                                onClick={handleLocate}
                                disabled={locating}
                                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                            >
                                {locating ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <MapPin size={16} />}
                                {locating ? 'Detecting...' : form.lat ? `📍 ${parseFloat(form.lat).toFixed(4)}, ${parseFloat(form.lng).toFixed(4)}` : 'Detect My Location'}
                            </button>

                            {/* Address label */}
                            <div>
                                <label style={{ display: 'block', marginBottom: 8, fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
                                    Address / Landmark (optional)
                                </label>
                                <input
                                    type="text" className="input-field"
                                    placeholder="e.g., Near Central Park, Main Street"
                                    value={form.address}
                                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                                />
                            </div>

                            {/* Summary */}
                            <div style={{ background: 'rgba(0,217,126,0.05)', border: '1px solid rgba(0,217,126,0.15)', borderRadius: 12, padding: 16 }}>
                                <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-green)', marginBottom: 10 }}>📋 Donation Summary</p>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                    {[
                                        ['Food', form.foodType],
                                        ['Quantity', `${form.quantity} ${form.unit}`],
                                        ['Cooked At', form.cookedAt ? new Date(form.cookedAt).toLocaleTimeString() : '-'],
                                        ['Expires', form.cookedAt ? new Date(new Date(form.cookedAt).getTime() + 4 * 3600000).toLocaleTimeString() : '-'],
                                    ].map(([k, v]) => (
                                        <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                                            <span style={{ color: 'var(--text-muted)' }}>{k}</span>
                                            <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{v}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: 12 }}>
                                <button type="button" className="btn-secondary" onClick={() => setStep(1)} style={{ flex: 1 }}>
                                    ← Back
                                </button>
                                <button
                                    type="submit"
                                    className="btn-glow"
                                    disabled={loading || !form.lat}
                                    style={{ flex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                                >
                                    {loading ? (
                                        <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> Posting...</>
                                    ) : '🚀 Post Donation'}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </form>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );
}
