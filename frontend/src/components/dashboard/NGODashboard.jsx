import { useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useDonations } from '../../context/DonationContext';
import { formatDistanceToNow } from 'date-fns';
import { Package, CheckCircle, Leaf, Star, MapPin, QrCode } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function NGODashboard() {
    const { user } = useAuth();
    const { claimedDonations, stats, fetchClaimedDonations, fetchStats } = useDonations();

    useEffect(() => {
        fetchClaimedDonations();
        fetchStats();
    }, []);

    const myStats = {
        total: claimedDonations.length,
        active: claimedDonations.filter((d) => d.status === 'claimed').length,
        completed: claimedDonations.filter((d) => d.status === 'picked_up').length,
        totalKg: claimedDonations.filter(d => d.status === 'picked_up').reduce((s, d) => s + (d.quantity || 0), 0),
        co2: claimedDonations.filter(d => d.status === 'picked_up').reduce((s, d) => s + ((d.quantity || 0) * 2.5), 0),
    };

    return (
        <div style={{ maxWidth: 900, margin: '0 auto', padding: '32px 16px' }}>
            {/* Header */}
            <div style={{ marginBottom: 32, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
                <div>
                    <p style={{ color: 'var(--text-muted)', fontSize: 13, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 6 }}>
                        NGO Dashboard
                    </p>
                    <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--text-primary)' }}>
                        {user?.name} 🤝
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>
                        {user?.organization || 'Food Rescue NGO'}
                    </p>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                    <Link to="/ngo">
                        <button className="btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px', fontSize: 13 }}>
                            <MapPin size={14} /> Live Map
                        </button>
                    </Link>
                    <Link to="/ngo/scanner">
                        <button className="btn-glow" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <QrCode size={16} /> Scan QR
                        </button>
                    </Link>
                </div>
            </div>

            {/* Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 32 }}>
                {[
                    { icon: <Package size={22} color="#00d97e" />, label: 'Total Claims', value: myStats.total, color: '#00d97e', bg: 'rgba(0,217,126,0.08)' },
                    { icon: <CheckCircle size={22} color="#4f8ef7" />, label: 'Pickups Done', value: myStats.completed, color: '#4f8ef7', bg: 'rgba(79,142,247,0.08)' },
                    { icon: <Leaf size={22} color="#8b5cf6" />, label: 'Food Rescued (kg)', value: myStats.totalKg.toFixed(1), color: '#8b5cf6', bg: 'rgba(139,92,246,0.08)' },
                    { icon: <Star size={22} color="#ffd700" />, label: 'CO₂ Saved (kg)', value: myStats.co2.toFixed(1), color: '#ffd700', bg: 'rgba(255,215,0,0.08)' },
                ].map(({ icon, label, value, color, bg }) => (
                    <div key={label} className="stat-card">
                        <div style={{ width: 44, height: 44, borderRadius: 12, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                            {icon}
                        </div>
                        <p style={{ fontSize: 28, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 2 }}>{value}</p>
                        <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{label}</p>
                    </div>
                ))}
            </div>

            {/* Reliability score */}
            <div className="glass-card" style={{ padding: 20, marginBottom: 24, display: 'flex', alignItems: 'center', gap: 20 }}>
                <div style={{
                    width: 70, height: 70, borderRadius: '50%',
                    background: 'conic-gradient(#00d97e 0% 95%, var(--border-subtle) 95%)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: '0 0 20px rgba(0,217,126,0.2)',
                }}>
                    <div style={{
                        width: 56, height: 56, borderRadius: '50%', background: 'var(--bg-card)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                        <span style={{ fontSize: 16, fontWeight: 800, color: 'var(--accent-green)' }}>
                            {user?.reliabilityScore || 100}
                        </span>
                    </div>
                </div>
                <div>
                    <p style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>Reliability Score</p>
                    <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                        Your pickup reliability across all donations. Maintain above 80 to stay in good standing.
                    </p>
                </div>
                <div style={{ marginLeft: 'auto', textAlign: 'right' }}>
                    <span style={{ background: 'rgba(0,217,126,0.15)', color: 'var(--accent-green)', padding: '4px 12px', borderRadius: 20, fontSize: 13, fontWeight: 700 }}>
                        ● Excellent
                    </span>
                </div>
            </div>

            {/* Claims list */}
            <div>
                <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>
                    My Claimed Donations
                </h2>

                {claimedDonations.length === 0 ? (
                    <div className="glass-card" style={{ padding: 40, textAlign: 'center' }}>
                        <div style={{ fontSize: 48, marginBottom: 12 }}>🗺️</div>
                        <p style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>No claims yet</p>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: 20, fontSize: 14 }}>Go to the live map to find and claim food donations nearby</p>
                        <Link to="/ngo">
                            <button className="btn-glow">Open Live Map</button>
                        </Link>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {claimedDonations.map((d) => (
                            <div key={d._id} className="glass-card" style={{ padding: '16px 20px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                                    <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                                        <div style={{
                                            width: 46, height: 46, borderRadius: 12,
                                            background: d.status === 'picked_up'
                                                ? 'rgba(79,142,247,0.15)'
                                                : 'rgba(0,217,126,0.1)',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22,
                                        }}>
                                            {d.status === 'picked_up' ? '✅' : '🥗'}
                                        </div>
                                        <div>
                                            <p style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>{d.foodType}</p>
                                            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                                {d.quantity} {d.unit} · {d.donorName} · {formatDistanceToNow(new Date(d.claimedAt || d.createdAt), { addSuffix: true })}
                                            </p>
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                        <span className={`badge-${d.status === 'picked_up' ? 'picked' : d.status}`}>
                                            {d.status === 'picked_up' ? 'Picked Up' : 'Claimed'}
                                        </span>
                                        {d.status === 'claimed' && d.qrCode && (
                                            <button
                                                onClick={() => {
                                                    const w = window.open('', '_blank');
                                                    w.document.write(`<img src="${d.qrCode}" style="width:300px;height:300px;" />`);
                                                }}
                                                className="btn-secondary"
                                                style={{ padding: '6px 12px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}
                                            >
                                                <QrCode size={12} /> Show QR
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
