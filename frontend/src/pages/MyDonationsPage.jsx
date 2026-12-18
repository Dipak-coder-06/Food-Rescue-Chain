import { useEffect } from 'react';
import Navbar from '../components/shared/Navbar';
import { useDonations } from '../context/DonationContext';
import DonationCard from '../components/donations/DonationCard';
import { Package } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function MyDonationsPage() {
    const { myDonations, myDonationsTotal, loadingMyDonations, myDonationsError, fetchMyDonations } = useDonations();
    useEffect(() => {
        fetchMyDonations();
    }, [fetchMyDonations]);

    const sorted = [...myDonations].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <Navbar />
            <div style={{ flex: 1, overflowY: 'auto', padding: '32px 16px' }}>
                <div style={{ maxWidth: 900, margin: '0 auto' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
                        <div>
                            <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)' }}>My Donations</h1>
                            <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
                                Showing {sorted.length} of {myDonationsTotal} donations
                            </p>
                        </div>
                        <Link to="/donor/donate">
                            <button className="btn-glow" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                + New Donation
                            </button>
                        </Link>
                    </div>

                    {loadingMyDonations && <p role="status" style={{ color: 'var(--text-secondary)' }}>Loading donations…</p>}
                    {myDonationsError && (
                        <div className="glass-card" role="alert" style={{ padding: 24, textAlign: 'center' }}>
                            <p style={{ color: 'var(--text-secondary)', marginBottom: 12 }}>{myDonationsError}</p>
                            <button className="btn-secondary" onClick={fetchMyDonations}>Try again</button>
                        </div>
                    )}
                    {!loadingMyDonations && !myDonationsError && sorted.length === 0 ? (
                        <div className="glass-card" style={{ padding: 48, textAlign: 'center' }}>
                            <Package size={48} color="var(--text-muted)" style={{ margin: '0 auto 16px' }} />
                            <p style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>No donations yet</p>
                            <Link to="/donor/donate">
                                <button className="btn-glow" style={{ marginTop: 8 }}>Post Your First Donation</button>
                            </Link>
                        </div>
                    ) : !loadingMyDonations && !myDonationsError && (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
                            {sorted.map((d) => (
                                <DonationCard key={d._id} donation={d} />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
