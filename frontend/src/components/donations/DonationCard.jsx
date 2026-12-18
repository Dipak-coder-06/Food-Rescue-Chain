import { formatDistanceToNow, differenceInMinutes } from 'date-fns';
import { MapPin, Clock, Package, Utensils, ChevronRight, Flame } from 'lucide-react';
import { getAssetUrl } from '../../services/api';

const unitLabel = { kg: 'kg', plates: 'plates', boxes: 'boxes', liters: 'L' };

function StatusBadge({ status }) {
    const map = {
        available: 'badge-available',
        claimed: 'badge-claimed',
        picked_up: 'badge-picked',
        expired: 'badge-expired',
    };
    const labels = { available: 'Available', claimed: 'Claimed', picked_up: 'Picked Up', expired: 'Expired' };
    return <span className={map[status] || 'badge-available'}>{labels[status] || status}</span>;
}

function CountdownTimer({ expiresAt }) {
    const minsLeft = differenceInMinutes(new Date(expiresAt), new Date());
    const isUrgent = minsLeft < 30;
    const isExpired = minsLeft <= 0;

    if (isExpired) return <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>Expired</span>;

    return (
        <span style={{
            display: 'flex', alignItems: 'center', gap: 5, fontSize: 12,
            color: isUrgent ? '#ff6b35' : 'var(--accent-green)', fontWeight: 600,
        }}>
            {isUrgent ? <Flame size={12} color="#ff6b35" /> : <span className="countdown-ring" />}
            {minsLeft}m left
        </span>
    );
}

export default function DonationCard({ donation, onAction, actionLabel = 'View Details', highlight = false }) {
    const hasImage = donation.imageUrl;
    const isExpired = ['available', 'claimed'].includes(donation.status) &&
        new Date(donation.expiresAt).getTime() <= Date.now();
    const displayStatus = isExpired ? 'expired' : donation.status;

    return (
        <div
            className="glass-card glass-card-hover"
            style={{
                padding: 0, overflow: 'hidden', cursor: 'pointer',
                border: highlight ? '1px solid rgba(0,217,126,0.4)' : '1px solid var(--glass-border)',
                boxShadow: highlight ? '0 0 20px rgba(0,217,126,0.1)' : 'none',
                animation: highlight ? 'fadeInUp 0.4s ease' : 'none',
            }}
            onClick={() => onAction && onAction(donation)}
        >
            {/* Image or gradient header */}
            <div style={{
                height: 100, position: 'relative', overflow: 'hidden',
                background: hasImage
                    ? 'linear-gradient(135deg, #0a1628, #0d1f35)'
                    : 'linear-gradient(135deg, rgba(0,217,126,0.15), rgba(79,142,247,0.15))',
            }}>
                {hasImage ? (
                    <img
                        src={getAssetUrl(donation.imageUrl)}
                        alt={donation.foodType}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.7 }}
                    />
                ) : (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                        <Utensils size={36} color="rgba(0,217,126,0.4)" />
                    </div>
                )}
                <div style={{ position: 'absolute', top: 10, right: 10 }}>
                    <StatusBadge status={displayStatus} />
                </div>
                {donation.status === 'available' && (
                    <div style={{ position: 'absolute', bottom: 10, left: 10 }}>
                        <CountdownTimer expiresAt={donation.expiresAt} />
                    </div>
                )}
            </div>

            {/* Content */}
            <div style={{ padding: '14px 16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                    <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.3 }}>
                        {donation.foodType}
                    </h3>
                    <span style={{
                        background: 'rgba(0,217,126,0.1)', color: 'var(--accent-green)',
                        borderRadius: 8, padding: '2px 8px', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap',
                    }}>
                        {donation.quantity} {unitLabel[donation.unit] || donation.unit}
                    </span>
                </div>

                {donation.description && (
                    <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10, lineHeight: 1.4 }}>
                        {donation.description.slice(0, 60)}{donation.description.length > 60 ? '...' : ''}
                    </p>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
                        <MapPin size={12} color="var(--text-muted)" />
                        <span>{donation.address || donation.donorOrg || donation.donorName}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
                        <Clock size={12} color="var(--text-muted)" />
                        <span>Donated {formatDistanceToNow(new Date(donation.createdAt), { addSuffix: true })}</span>
                    </div>
                </div>

                {donation.status === 'claimed' && !isExpired && donation.qrCode && (
                    <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px dashed var(--border-subtle)', textAlign: 'center' }}>
                        <p style={{ fontSize: 13, color: 'var(--accent-green)', fontWeight: 700, marginBottom: 10 }}>
                            🎉 Claimed! Show this QR to NGO
                        </p>
                        <div style={{ background: '#fff', display: 'inline-block', padding: 8, borderRadius: 8, margin: '0 auto' }}>
                            <img src={donation.qrCode} alt="QR Code" style={{ width: 140, height: 140, display: 'block' }} />
                        </div>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>
                            ID: <span style={{ fontFamily: 'monospace', color: 'var(--text-primary)' }}>{donation._id}</span>
                            <br />
                            Token: <span style={{ fontFamily: 'monospace', color: 'var(--text-primary)' }}>{donation.qrToken}</span>
                        </p>
                    </div>
                )}

                {onAction && (
                    <button
                        onClick={(e) => { e.stopPropagation(); onAction(donation); }}
                        className="btn-glow"
                        style={{
                            width: '100%', marginTop: 12, padding: '9px 16px', fontSize: 13,
                            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                        }}
                    >
                        {actionLabel} <ChevronRight size={14} />
                    </button>
                )}
            </div>
        </div>
    );
}
