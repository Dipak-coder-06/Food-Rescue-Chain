import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Mail, Lock, User, Building, Phone, Leaf, ChevronRight } from 'lucide-react';

const roles = [
    {
        id: 'donor',
        label: 'Food Donor',
        desc: 'Hotels, restaurants, caterers with surplus food',
        icon: '🍽️',
    },
    {
        id: 'ngo',
        label: 'NGO / Volunteer',
        desc: 'Organizations that collect and distribute food',
        icon: '🤝',
    },
];

export default function Register() {
    const [form, setForm] = useState({
        name: '', email: '', password: '', role: 'donor', organization: '', phone: '',
    });
    const [loading, setLoading] = useState(false);
    const { register } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (form.password.length < 6) {
            toast.error('Password must be at least 6 characters');
            return;
        }
        setLoading(true);
        try {
            const user = await register(form);
            toast.success(`Welcome to Food Rescue Network, ${user.name}! 🎉`);
            navigate(user.role === 'donor' ? '/donor' : '/ngo');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            className="min-h-screen flex items-center justify-center py-8"
            style={{
                background: 'radial-gradient(ellipse at 80% 50%, rgba(0,217,126,0.06) 0%, transparent 50%), radial-gradient(ellipse at 20% 80%, rgba(79,142,247,0.06) 0%, transparent 50%), var(--bg-primary)',
            }}
        >
            <div className="w-full max-w-lg px-4 animate-fade-in-up">
                {/* Header */}
                <div className="text-center mb-8">
                    <div className="flex items-center justify-center gap-3 mb-4">
                        <div style={{
                            width: 52, height: 52, borderRadius: 14,
                            background: 'linear-gradient(135deg, #00d97e, #00b865)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            boxShadow: '0 0 30px rgba(0,217,126,0.4)',
                        }}>
                            <Leaf size={26} color="#050914" strokeWidth={2.5} />
                        </div>
                        <div>
                            <h1 className="gradient-text" style={{ fontSize: 22, fontWeight: 800, fontFamily: "'Space Grotesk', sans-serif" }}>
                                Food Rescue Network
                            </h1>
                        </div>
                    </div>
                    <h2 style={{ fontSize: 26, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>
                        Join the mission
                    </h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
                        Together we can reduce food waste and hunger
                    </p>
                </div>

                <div className="glass-card" style={{ padding: 32 }}>
                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>

                        {/* Role selector */}
                        <div>
                            <label style={{ display: 'block', marginBottom: 10, fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
                                I am a...
                            </label>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                                {roles.map((r) => (
                                    <button
                                        key={r.id}
                                        type="button"
                                        onClick={() => setForm({ ...form, role: r.id })}
                                        style={{
                                            background: form.role === r.id ? 'rgba(0,217,126,0.1)' : 'rgba(255,255,255,0.03)',
                                            border: `1px solid ${form.role === r.id ? 'var(--accent-green)' : 'var(--border-subtle)'}`,
                                            borderRadius: 12, padding: '14px 12px', cursor: 'pointer',
                                            textAlign: 'left', transition: 'all 0.2s',
                                            boxShadow: form.role === r.id ? '0 0 15px rgba(0,217,126,0.15)' : 'none',
                                        }}
                                    >
                                        <div style={{ fontSize: 20, marginBottom: 4 }}>{r.icon}</div>
                                        <div style={{ fontSize: 13, fontWeight: 700, color: form.role === r.id ? 'var(--accent-green)' : 'var(--text-primary)' }}>
                                            {r.label}
                                        </div>
                                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{r.desc}</div>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Name */}
                        <div>
                            <label style={{ display: 'block', marginBottom: 8, fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>Full Name</label>
                            <div style={{ position: 'relative' }}>
                                <User size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }} />
                                <input
                                    type="text" className="input-field" style={{ paddingLeft: 42 }}
                                    placeholder="John Doe"
                                    value={form.name}
                                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                                    required
                                />
                            </div>
                        </div>

                        {/* Organization */}
                        <div>
                            <label style={{ display: 'block', marginBottom: 8, fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
                                {form.role === 'donor' ? 'Restaurant / Hotel Name' : 'NGO / Organization Name'}
                            </label>
                            <div style={{ position: 'relative' }}>
                                <Building size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }} />
                                <input
                                    type="text" className="input-field" style={{ paddingLeft: 42 }}
                                    placeholder={form.role === 'donor' ? 'The Grand Hotel' : 'Feeding India'}
                                    value={form.organization}
                                    onChange={(e) => setForm({ ...form, organization: e.target.value })}
                                />
                            </div>
                        </div>

                        {/* Email */}
                        <div>
                            <label style={{ display: 'block', marginBottom: 8, fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>Email Address</label>
                            <div style={{ position: 'relative' }}>
                                <Mail size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }} />
                                <input
                                    type="email" className="input-field" style={{ paddingLeft: 42 }}
                                    placeholder="you@example.com"
                                    value={form.email}
                                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                                    required
                                />
                            </div>
                        </div>

                        {/* Phone */}
                        <div>
                            <label style={{ display: 'block', marginBottom: 8, fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>Phone Number</label>
                            <div style={{ position: 'relative' }}>
                                <Phone size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }} />
                                <input
                                    type="tel" className="input-field" style={{ paddingLeft: 42 }}
                                    placeholder="+91 9876543210"
                                    value={form.phone}
                                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                                />
                            </div>
                        </div>

                        {/* Password */}
                        <div>
                            <label style={{ display: 'block', marginBottom: 8, fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>Password</label>
                            <div style={{ position: 'relative' }}>
                                <Lock size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }} />
                                <input
                                    type="password" className="input-field" style={{ paddingLeft: 42 }}
                                    placeholder="Min 6 characters"
                                    value={form.password}
                                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                                    required
                                    minLength={6}
                                />
                            </div>
                        </div>

                        <button type="submit" className="btn-glow" disabled={loading} style={{ marginTop: 6 }}>
                            {loading ? (
                                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                                    <div style={{ width: 16, height: 16, border: '2px solid rgba(5,9,20,0.3)', borderTop: '2px solid #050914', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                                    Creating account...
                                </span>
                            ) : (
                                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                                    Create Account <ChevronRight size={16} />
                                </span>
                            )}
                        </button>
                    </form>

                    <div style={{ textAlign: 'center', marginTop: 20, fontSize: 14, color: 'var(--text-secondary)' }}>
                        Already have an account?{' '}
                        <Link to="/login" style={{ color: 'var(--accent-green)', fontWeight: 600, textDecoration: 'none' }}>
                            Sign in →
                        </Link>
                    </div>
                </div>
            </div>

            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );
}
