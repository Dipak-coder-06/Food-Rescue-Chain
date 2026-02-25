import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { Mail, Lock, Eye, EyeOff, Leaf } from 'lucide-react';

export default function Login() {
    const [form, setForm] = useState({ email: '', password: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const user = await login(form.email, form.password);
            toast.success(`Welcome back, ${user.name}! 👋`);
            navigate(user.role === 'donor' ? '/donor' : '/ngo');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Login failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            className="min-h-screen flex items-center justify-center relative"
            style={{
                background: 'radial-gradient(ellipse at 20% 50%, rgba(0,217,126,0.08) 0%, transparent 50%), radial-gradient(ellipse at 80% 20%, rgba(79,142,247,0.08) 0%, transparent 50%), var(--bg-primary)',
            }}
        >
            {/* Animated background orbs */}
            <div
                style={{
                    position: 'absolute', top: '15%', left: '10%', width: 300, height: 300,
                    borderRadius: '50%', background: 'radial-gradient(circle, rgba(0,217,126,0.06) 0%, transparent 70%)',
                    animation: 'float 6s ease-in-out infinite',
                }}
            />
            <div
                style={{
                    position: 'absolute', bottom: '15%', right: '10%', width: 250, height: 250,
                    borderRadius: '50%', background: 'radial-gradient(circle, rgba(79,142,247,0.06) 0%, transparent 70%)',
                    animation: 'float 8s ease-in-out infinite reverse',
                }}
            />

            <div className="w-full max-w-md px-4 animate-fade-in-up relative z-10">
                {/* Logo */}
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
                                Food Rescue
                            </h1>
                            <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '2px', textTransform: 'uppercase' }}>
                                NETWORK
                            </p>
                        </div>
                    </div>
                    <h2 style={{ fontSize: 26, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>
                        Welcome back
                    </h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
                        Sign in to continue your mission
                    </p>
                </div>

                {/* Card */}
                <div className="glass-card" style={{ padding: 32 }}>
                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                        {/* Email */}
                        <div>
                            <label style={{ display: 'block', marginBottom: 8, fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
                                Email Address
                            </label>
                            <div style={{ position: 'relative' }}>
                                <Mail size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }} />
                                <input
                                    type="email"
                                    className="input-field"
                                    style={{ paddingLeft: 42 }}
                                    placeholder="you@example.com"
                                    value={form.email}
                                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                                    required
                                />
                            </div>
                        </div>

                        {/* Password */}
                        <div>
                            <label style={{ display: 'block', marginBottom: 8, fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>
                                Password
                            </label>
                            <div style={{ position: 'relative' }}>
                                <Lock size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }} />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    className="input-field"
                                    style={{ paddingLeft: 42, paddingRight: 42 }}
                                    placeholder="••••••••"
                                    value={form.password}
                                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                                >
                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>

                        <button type="submit" className="btn-glow" disabled={loading} style={{ marginTop: 6 }}>
                            {loading ? (
                                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                                    <div style={{ width: 16, height: 16, border: '2px solid rgba(5,9,20,0.3)', borderTop: '2px solid #050914', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                                    Signing in...
                                </span>
                            ) : 'Sign In'}
                        </button>
                    </form>

                    <div style={{ textAlign: 'center', marginTop: 20, fontSize: 14, color: 'var(--text-secondary)' }}>
                        Don't have an account?{' '}
                        <Link to="/register" style={{ color: 'var(--accent-green)', fontWeight: 600, textDecoration: 'none' }}>
                            Create one →
                        </Link>
                    </div>
                </div>

                {/* Demo credentials */}
                <div className="glass-card" style={{ marginTop: 16, padding: '14px 20px' }}>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 8 }}>
                        Demo Accounts
                    </p>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                        {[
                            { role: 'Donor', email: 'donor@demo.com' },
                            { role: 'NGO', email: 'ngo@demo.com' },
                        ].map((d) => (
                            <button
                                key={d.role}
                                onClick={() => setForm({ email: d.email, password: 'demo123' })}
                                style={{
                                    background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-subtle)',
                                    borderRadius: 8, padding: '8px 12px', cursor: 'pointer', textAlign: 'left',
                                    transition: 'all 0.2s',
                                }}
                                onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--accent-green)'}
                                onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border-subtle)'}
                            >
                                <p style={{ fontSize: 11, color: 'var(--accent-green)', fontWeight: 700 }}>{d.role}</p>
                                <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>{d.email}</p>
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
        </div>
    );
}
