import { Link } from 'react-router-dom';
import { Leaf, MapPin, Zap, QrCode, BarChart3, Shield, ArrowRight, CheckCircle } from 'lucide-react';

const features = [
    {
        icon: <MapPin size={22} color="#00d97e" />,
        title: 'Geo-Fenced Discovery',
        desc: 'NGOs see only donations within 5km, sorted by proximity. Powered by MongoDB 2dsphere indexing.',
        color: '#00d97e',
    },
    {
        icon: <Zap size={22} color="#4f8ef7" />,
        title: 'Real-Time Sync',
        desc: 'Socket.io pushes live updates the moment food is posted or claimed. Zero page refresh needed.',
        color: '#4f8ef7',
    },
    {
        icon: <Shield size={22} color="#8b5cf6" />,
        title: 'Atomic Claim Lock',
        desc: 'MongoDB findOneAndUpdate prevents race conditions. First-come-first-served, always fair.',
        color: '#8b5cf6',
    },
    {
        icon: <QrCode size={22} color="#ff6b35" />,
        title: 'QR Pickup Handshake',
        desc: 'Every claim generates a unique QR code. Scan at pickup to verify and log the rescue.',
        color: '#ff6b35',
    },
    {
        icon: <BarChart3 size={22} color="#ffd700" />,
        title: 'Impact Dashboard',
        desc: 'Track food saved, CO₂ reduced, and rescue rates in real-time. Data that motivates action.',
        color: '#ffd700',
    },
    {
        icon: <Leaf size={22} color="#00d97e" />,
        title: 'Expiry Validation',
        desc: 'Only food cooked within 4 hours is accepted. Automatic countdown timers. Safety first.',
        color: '#00d97e',
    },
];

const stats = [
    { value: '< 60s', label: 'From post to notification' },
    { value: '5km', label: 'Geo-matching radius' },
    { value: '0', label: 'Race conditions possible' },
    { value: '4hrs', label: 'Max food age allowed' },
];

const steps = [
    { n: '01', title: 'Donor Posts Food', desc: 'Hotel fills form with food type, quantity, photo, and location. Expired food is auto-rejected.' },
    { n: '02', title: 'NGOs Get Notified', desc: 'All NGOs within 5km instantly receive a live push notification. No polling, no delays.' },
    { n: '03', title: 'Claim & Lock', desc: 'First NGO to claim gets it — atomically. A QR code is generated and sent to their dashboard.' },
    { n: '04', title: 'QR Pickup Verify', desc: 'NGO arrives, scans donor\'s QR. System marks as picked_up and updates all dashboards live.' },
];

export default function LandingPage() {
    return (
        <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', overflowX: 'hidden' }}>

            {/* Nav */}
            <nav className="landing-nav" style={{
                padding: '0 40px', height: 64, display: 'flex', alignItems: 'center',
                justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)',
                position: 'sticky', top: 0, zIndex: 100,
                background: 'rgba(5, 9, 20, 0.95)', backdropFilter: 'blur(20px)',
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                        width: 36, height: 36, borderRadius: 10,
                        background: 'linear-gradient(135deg, #00d97e, #00b865)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        boxShadow: '0 0 20px rgba(0,217,126,0.4)',
                    }}>
                        <Leaf size={18} color="#050914" strokeWidth={2.5} />
                    </div>
                    <span style={{ fontWeight: 800, fontSize: 16, fontFamily: "'Space Grotesk', sans-serif" }}>
                        <span className="gradient-text">Food Rescue</span>
                        <span style={{ color: 'var(--text-muted)', fontWeight: 400, fontSize: 12, marginLeft: 4 }}>Network</span>
                    </span>
                </div>
                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <Link to="/login">
                        <button className="btn-secondary" style={{ padding: '8px 20px', fontSize: 14 }}>Sign In</button>
                    </Link>
                    <Link to="/register">
                        <button className="btn-glow" style={{ padding: '8px 20px', fontSize: 14 }}>Get Started →</button>
                    </Link>
                </div>
            </nav>

            {/* Hero */}
            <section className="landing-hero" style={{
                padding: '100px 40px 80px',
                textAlign: 'center',
                position: 'relative',
                overflow: 'hidden',
            }}>
                {/* Background blobs */}
                <div style={{
                    position: 'absolute', top: '10%', left: '15%', width: 500, height: 500,
                    borderRadius: '50%', background: 'radial-gradient(circle, rgba(0,217,126,0.07) 0%, transparent 70%)',
                    pointerEvents: 'none',
                }} />
                <div style={{
                    position: 'absolute', top: '20%', right: '10%', width: 400, height: 400,
                    borderRadius: '50%', background: 'radial-gradient(circle, rgba(79,142,247,0.06) 0%, transparent 70%)',
                    pointerEvents: 'none',
                }} />

                {/* Badge */}
                <div style={{
                    display: 'inline-flex', alignItems: 'center', gap: 8,
                    background: 'rgba(0,217,126,0.1)', border: '1px solid rgba(0,217,126,0.25)',
                    borderRadius: 20, padding: '6px 16px', marginBottom: 28,
                }}>
                    <span className="countdown-ring" />
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-green)', letterSpacing: '0.5px' }}>
                        LIVE PLATFORM — REAL-TIME GEO MATCHING
                    </span>
                </div>

                <h1 style={{
                    fontSize: 'clamp(40px, 6vw, 72px)', fontWeight: 900, lineHeight: 1.1,
                    fontFamily: "'Space Grotesk', sans-serif", marginBottom: 24,
                    color: 'var(--text-primary)',
                }}>
                    Rescue Food.<br />
                    <span className="gradient-text">Feed Communities.</span><br />
                    Save the Planet.
                </h1>

                <p style={{
                    fontSize: 'clamp(16px, 2vw, 20px)', color: 'var(--text-secondary)',
                    maxWidth: 580, margin: '0 auto 40px', lineHeight: 1.7,
                }}>
                    A real-time platform connecting surplus food donors with NGOs within 5km.
                    Live geo-matching, atomic claims, QR verification — all in one seamless flow.
                </p>

                <div style={{ display: 'flex', gap: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
                    <Link to="/register">
                        <button className="btn-glow" style={{ padding: '14px 32px', fontSize: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
                            Start Rescuing Food <ArrowRight size={18} />
                        </button>
                    </Link>
                    <Link to="/login">
                        <button className="btn-secondary" style={{ padding: '14px 32px', fontSize: 16 }}>
                            View Demo
                        </button>
                    </Link>
                </div>

                {/* Demo flow pills */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 48, flexWrap: 'wrap' }}>
                    {['Donor Posts', '→', 'NGO Notified', '→', 'Claim', '→', 'QR Scan', '→', 'Impact Logged'].map((s, i) => (
                        s === '→'
                            ? <ArrowRight key={i} size={14} color="var(--text-muted)" />
                            : <span key={i} style={{
                                background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-subtle)',
                                borderRadius: 20, padding: '5px 14px', fontSize: 12, fontWeight: 600,
                                color: 'var(--text-secondary)',
                            }}>{s}</span>
                    ))}
                </div>
            </section>

            {/* Stats bar */}
            <section style={{
                borderTop: '1px solid var(--border-subtle)', borderBottom: '1px solid var(--border-subtle)',
                background: 'rgba(0,217,126,0.03)',
            }}>
                <div className="landing-stats" style={{ maxWidth: 900, margin: '0 auto', padding: '32px 40px', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 24 }}>
                    {stats.map(({ value, label }) => (
                        <div key={label} style={{ textAlign: 'center' }}>
                            <p style={{ fontSize: 28, fontWeight: 800, color: 'var(--text-primary)', fontFamily: "'Space Grotesk', sans-serif" }}>{value}</p>
                            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>{label}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* How it works */}
            <section style={{ padding: '80px 40px' }}>
                <div style={{ maxWidth: 900, margin: '0 auto' }}>
                    <div style={{ textAlign: 'center', marginBottom: 56 }}>
                        <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-green)', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: 12 }}>
                            THE FLOW
                        </p>
                        <h2 style={{ fontSize: 'clamp(28px, 4vw, 42px)', fontWeight: 800, color: 'var(--text-primary)', fontFamily: "'Space Grotesk', sans-serif" }}>
                            How Food Rescue Works
                        </h2>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 20 }}>
                        {steps.map(({ n, title, desc }) => (
                            <div
                                key={n}
                                className="glass-card"
                                style={{ padding: 24, position: 'relative', overflow: 'hidden' }}
                            >
                                <div style={{
                                    position: 'absolute', top: -10, right: -10, fontSize: 64,
                                    fontWeight: 900, color: 'rgba(0,217,126,0.05)',
                                    fontFamily: "'Space Grotesk', sans-serif", lineHeight: 1,
                                }}>
                                    {n}
                                </div>
                                <div style={{
                                    fontSize: 12, fontWeight: 800, color: 'var(--accent-green)',
                                    letterSpacing: '1px', marginBottom: 12,
                                }}>
                                    STEP {n}
                                </div>
                                <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>
                                    {title}
                                </h3>
                                <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Features */}
            <section style={{ padding: '0 40px 80px' }}>
                <div style={{ maxWidth: 960, margin: '0 auto' }}>
                    <div style={{ textAlign: 'center', marginBottom: 56 }}>
                        <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-green)', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: 12 }}>
                            BUILT FOR SCALE
                        </p>
                        <h2 style={{ fontSize: 'clamp(28px, 4vw, 42px)', fontWeight: 800, color: 'var(--text-primary)', fontFamily: "'Space Grotesk', sans-serif" }}>
                            Production-Grade Features
                        </h2>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
                        {features.map(({ icon, title, desc, color }) => (
                            <div
                                key={title}
                                className="glass-card glass-card-hover"
                                style={{ padding: 24 }}
                            >
                                <div style={{
                                    width: 44, height: 44, borderRadius: 12,
                                    background: `${color}15`,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    marginBottom: 16,
                                }}>
                                    {icon}
                                </div>
                                <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>{title}</h3>
                                <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Roles */}
            <section style={{ padding: '0 40px 80px' }}>
                <div style={{ maxWidth: 800, margin: '0 auto', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                    {[
                        {
                            role: 'Donor', emoji: '🍽️',
                            color: '#00d97e', bg: 'rgba(0,217,126,0.05)',
                            points: ['Post surplus food in 60 seconds', 'Auto location detection', 'Watch NGOs claim live', 'Track your total impact'],
                        },
                        {
                            role: 'NGO / Volunteer', emoji: '🤝',
                            color: '#4f8ef7', bg: 'rgba(79,142,247,0.05)',
                            points: ['Live map of food near you', 'Instant push notifications', 'One-tap claim with QR', 'Build your rescue record'],
                        },
                    ].map(({ role, emoji, color, bg, points }) => (
                        <div
                            key={role}
                            className="glass-card"
                            style={{ padding: 28, border: `1px solid ${color}25`, background: bg }}
                        >
                            <div style={{ fontSize: 36, marginBottom: 12 }}>{emoji}</div>
                            <h3 style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 16 }}>{role}</h3>
                            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
                                {points.map((p) => (
                                    <li key={p} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: 'var(--text-secondary)' }}>
                                        <CheckCircle size={14} color={color} style={{ flexShrink: 0 }} />
                                        {p}
                                    </li>
                                ))}
                            </ul>
                            <Link to="/register" style={{ display: 'block', marginTop: 20 }}>
                                <button
                                    style={{
                                        width: '100%', padding: '10px', borderRadius: 10, border: `1px solid ${color}40`,
                                        background: `${color}10`, color: color, fontWeight: 700, fontSize: 13,
                                        cursor: 'pointer', transition: 'all 0.2s', fontFamily: "'Inter', sans-serif",
                                    }}
                                    onMouseEnter={e => e.currentTarget.style.background = `${color}20`}
                                    onMouseLeave={e => e.currentTarget.style.background = `${color}10`}
                                >
                                    Join as {role} →
                                </button>
                            </Link>
                        </div>
                    ))}
                </div>
            </section>

            {/* CTA */}
            <section style={{ padding: '60px 40px 100px' }}>
                <div style={{ maxWidth: 600, margin: '0 auto', textAlign: 'center' }}>
                    <div className="glass-card gradient-border" style={{ padding: '48px 40px' }}>
                        <h2 style={{ fontSize: 'clamp(24px, 3vw, 36px)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: 12, fontFamily: "'Space Grotesk', sans-serif" }}>
                            Ready to rescue food?
                        </h2>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: 28, lineHeight: 1.6 }}>
                            Join hundreds of donors and NGOs already using the platform. Every meal shared is a step toward zero hunger.
                        </p>
                        <Link to="/register">
                            <button className="btn-glow" style={{ padding: '14px 36px', fontSize: 16, display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                                Start for Free <ArrowRight size={18} />
                            </button>
                        </Link>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer style={{
                borderTop: '1px solid var(--border-subtle)',
                padding: '24px 40px',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                flexWrap: 'wrap', gap: 12,
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Leaf size={16} color="var(--accent-green)" />
                    <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Food Rescue Network © 2024</span>
                </div>
                <div style={{ display: 'flex', gap: 20 }}>
                    {['React', 'Node.js', 'MongoDB', 'Socket.io', 'Mapbox'].map((tech) => (
                        <span key={tech} style={{ fontSize: 12, color: 'var(--text-muted)' }}>{tech}</span>
                    ))}
                </div>
            </footer>
        </div>
    );
}
