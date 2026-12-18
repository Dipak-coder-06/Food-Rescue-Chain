import { useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useDonations } from '../../context/DonationContext';
import { Link } from 'react-router-dom';
import { TrendingUp, Package, Award, Leaf, PlusCircle, ChevronRight, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

export default function DonorDashboard() {
    const { user } = useAuth();
    const { myDonations, myDonationsSummary, loadingMyDonations, myDonationsError, stats, fetchMyDonations, fetchStats } = useDonations();

    useEffect(() => {
        fetchMyDonations();
        fetchStats();
    }, [fetchMyDonations, fetchStats]);

    const myStats = {
        total: myDonationsSummary.total,
        active: myDonationsSummary.active,
        claimed: myDonationsSummary.claimed,
        completed: myDonationsSummary.completed,
        totalKg: myDonationsSummary.savedKg,
    };

    const recentDonations = [...myDonations].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);

    return (
        <div style={{ maxWidth: 900, margin: '0 auto', padding: '32px 16px' }}>
            {/* Welcome */}
            <div style={{ marginBottom: 32, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
                <div>
                    <p style={{ color: 'var(--text-muted)', fontSize: 13, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 6 }}>
                        Welcome back
                    </p>
                    <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--text-primary)' }}>
                        {user?.name} 👋
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>
                        {user?.organization || 'Food Donor'} · Making a difference one meal at a time
                    </p>
                </div>
                <Link to="/donor/donate">
                    <button className="btn-glow" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <PlusCircle size={16} /> Post Donation
                    </button>
                </Link>
            </div>

            {/* Stats cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 32 }}>
                {[
                    { icon: <Package size={22} color="#00d97e" />, label: 'Total Donations', value: myStats.total, color: '#00d97e', bg: 'rgba(0,217,126,0.08)' },
                    { icon: <Clock size={22} color="#ff6b35" />, label: 'Active Now', value: myStats.active, color: '#ff6b35', bg: 'rgba(255,107,53,0.08)' },
                    { icon: <TrendingUp size={22} color="#4f8ef7" />, label: 'Completed', value: myStats.completed, color: '#4f8ef7', bg: 'rgba(79,142,247,0.08)' },
                    { icon: <Leaf size={22} color="#8b5cf6" />, label: 'Food Saved (kg)', value: myStats.totalKg.toFixed(1), color: '#8b5cf6', bg: 'rgba(139,92,246,0.08)' },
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

            {/* Platform stats */}
            {stats && (
                <div style={{
                    background: 'linear-gradient(135deg, rgba(0,217,126,0.08), rgba(79,142,247,0.08))',
                    border: '1px solid rgba(0,217,126,0.15)',
                    borderRadius: 16, padding: 20, marginBottom: 32,
                }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
                        <div>
                            <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--accent-green)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 4 }}>
                                🌍 Platform Impact (All-Time)
                            </p>
                            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Together we're building a hunger-free city</p>
                        </div>
                        <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap' }}>
                            {[
                                { val: stats.stats?.totalFoodSaved + ' kg', lbl: 'Food Saved' },
                                { val: stats.stats?.co2Reduced + ' kg', lbl: 'CO₂ Reduced' },
                                { val: stats.stats?.totalPickups, lbl: 'Total Pickups' },
                            ].map(({ val, lbl }) => (
                                <div key={lbl} style={{ textAlign: 'center' }}>
                                    <p style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)' }}>{val}</p>
                                    <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{lbl}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Recent Donations */}
            <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                    <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>Recent Donations</h2>
                    <Link to="/donor/my-donations" style={{ color: 'var(--accent-green)', fontSize: 13, fontWeight: 600, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}>
                        View all <ChevronRight size={14} />
                    </Link>
                </div>

                {loadingMyDonations ? (
                    <p role="status" style={{ color: 'var(--text-secondary)' }}>Loading donations…</p>
                ) : myDonationsError ? (
                    <div className="glass-card" role="alert" style={{ padding: 24, textAlign: 'center' }}>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: 12 }}>{myDonationsError}</p>
                        <button className="btn-secondary" onClick={fetchMyDonations}>Try again</button>
                    </div>
                ) : recentDonations.length === 0 ? (
                    <div className="glass-card" style={{ padding: 40, textAlign: 'center' }}>
                        <div style={{ fontSize: 48, marginBottom: 12 }}>🍽️</div>
                        <p style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>No donations yet</p>
                        <p style={{ color: 'var(--text-secondary)', marginBottom: 20, fontSize: 14 }}>Post your first donation and help fight hunger</p>
                        <Link to="/donor/donate">
                            <button className="btn-glow">Post Your First Donation</button>
                        </Link>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {recentDonations.map((d) => (
                            <div
                                key={d._id}
                                className="glass-card"
                                style={{ padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', transition: 'all 0.2s' }}
                                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--border-glow)'; }}
                                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--glass-border)'; }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                                    <div style={{
                                        width: 42, height: 42, borderRadius: 10,
                                        background: 'linear-gradient(135deg, rgba(0,217,126,0.15), rgba(79,142,247,0.1))',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20,
                                    }}>
                                        🥗
                                    </div>
                                    <div>
                                        <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>{d.foodType}</p>
                                        <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                                            {d.quantity} {d.unit} · {formatDistanceToNow(new Date(d.createdAt), { addSuffix: true })}
                                        </p>
                                    </div>
                                </div>
                                <span className={`badge-${d.status === 'picked_up' ? 'picked' : d.status}`}>
                                    {d.status === 'picked_up' ? 'Picked Up' : d.status}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Top NGOs */}
            {stats?.topNGOs?.length > 0 && (
                <div style={{ marginTop: 32 }}>
                    <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>
                        🏆 Top NGO Partners
                    </h2>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {stats.topNGOs.map((ngo, idx) => (
                            <div key={ngo._id} className="glass-card" style={{ padding: '12px 18px', display: 'flex', alignItems: 'center', gap: 14 }}>
                                <div style={{
                                    width: 32, height: 32, borderRadius: '50%',
                                    background: idx === 0 ? 'linear-gradient(135deg, #ffd700, #ffa000)'
                                        : idx === 1 ? 'linear-gradient(135deg, #c0c0c0, #9e9e9e)'
                                            : 'linear-gradient(135deg, #cd7f32, #a0522d)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    fontSize: 14, fontWeight: 800, color: '#050914',
                                }}>
                                    {idx + 1}
                                </div>
                                <div style={{ flex: 1 }}>
                                    <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>{ngo.name}</p>
                                    <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{ngo.organization}</p>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                    <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--accent-green)' }}>{ngo.totalPickups} pickups</p>
                                    <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{ngo.totalFoodSaved} kg saved</p>
                                </div>
                                <Award size={16} color="#ffd700" />
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
