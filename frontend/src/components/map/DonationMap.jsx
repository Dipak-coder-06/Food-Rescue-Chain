import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import mapboxgl from 'maplibre-gl';
import { useDonations } from '../../context/DonationContext';
import { useAuth } from '../../context/AuthContext';
import { formatDistanceToNow, differenceInMinutes } from 'date-fns';
import { X, MapPin, Package, Clock, Phone, Loader2, Utensils, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { getAssetUrl } from '../../services/api';

// Use open-source maplibre-gl
// Dark OSM raster style (works without any tile access token)
const DARK_OSM_STYLE = {
    version: 8,
    sources: {
        'osm-tiles': {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenStreetMap contributors',
        },
    },
    layers: [
        {
            id: 'osm-tiles',
            type: 'raster',
            source: 'osm-tiles',
            paint: {
                'raster-brightness-min': 0,
                'raster-brightness-max': 0.25,
                'raster-saturation': -0.8,
                'raster-hue-rotate': 200,
                'raster-contrast': 0.1,
            },
        },
    ],
    glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
};

export default function DonationMap() {
    const mapContainer = useRef(null);
    const map = useRef(null);
    const markersRef = useRef({});
    const userMarkerRef = useRef(null);
    const [selectedDonation, setSelectedDonation] = useState(null);
    const [claiming, setClaiming] = useState(false);
    const [mapReady, setMapReady] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [urgentOnly, setUrgentOnly] = useState(false);
    const [clockNow, setClockNow] = useState(Date.now());

    const { donations, fetchNearbyDonations, claimDonation, loadingDonations, nearbyDonationsError } = useDonations();
    const { user, userLocation, detectLocation } = useAuth();

    const visibleDonations = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        return donations.filter((donation) => {
            const minutesLeft = differenceInMinutes(new Date(donation.expiresAt), new Date(clockNow));
            if (minutesLeft <= 0 || (urgentOnly && minutesLeft > 30)) return false;
            if (!query) return true;
            const searchable = [
                donation.foodType,
                donation.description,
                donation.address,
                donation.donorName,
                donation.donorOrg,
                donation.donor?.organization,
            ].filter(Boolean).join(' ').toLowerCase();
            return searchable.includes(query);
        });
    }, [donations, searchQuery, urgentOnly, clockNow]);

    // Init map
    useEffect(() => {
        if (map.current || !mapContainer.current) return;

        const defaultCenter = userLocation
            ? [userLocation.lng, userLocation.lat]
            : [77.5946, 12.9716]; // Bangalore

        map.current = new mapboxgl.Map({
            container: mapContainer.current,
            style: DARK_OSM_STYLE,
            center: defaultCenter,
            zoom: 13,
            attributionControl: false,
        });

        map.current.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right');

        map.current.on('load', () => {
            setMapReady(true);
            // Add 5km radius circle when user location is known
        });

        return () => {
            if (map.current) {
                map.current.remove();
                map.current = null;
            }
        };
    }, []);

    useEffect(() => {
        const timer = window.setInterval(() => setClockNow(Date.now()), 30000);
        return () => window.clearInterval(timer);
    }, []);

    // User location marker
    useEffect(() => {
        if (!mapReady || !map.current || !userLocation) return;

        if (userMarkerRef.current) userMarkerRef.current.remove();

        const el = document.createElement('div');
        el.style.cssText = `
      width: 20px; height: 20px; border-radius: 50%;
      background: #4f8ef7; border: 3px solid #fff;
      box-shadow: 0 0 0 4px rgba(79,142,247,0.3), 0 0 20px rgba(79,142,247,0.5);
    `;

        userMarkerRef.current = new mapboxgl.Marker({ element: el })
            .setLngLat([userLocation.lng, userLocation.lat])
            .addTo(map.current);

        // Draw 5km radius circle
        if (map.current.getSource('radius-circle')) {
            map.current.getSource('radius-circle').setData(createCircle([userLocation.lng, userLocation.lat], 5));
        } else if (map.current.isStyleLoaded()) {
            map.current.addSource('radius-circle', {
                type: 'geojson',
                data: createCircle([userLocation.lng, userLocation.lat], 5),
            });
            map.current.addLayer({
                id: 'radius-fill',
                type: 'fill',
                source: 'radius-circle',
                paint: { 'fill-color': '#4f8ef7', 'fill-opacity': 0.05 },
            });
            map.current.addLayer({
                id: 'radius-border',
                type: 'line',
                source: 'radius-circle',
                paint: { 'line-color': '#4f8ef7', 'line-width': 1.5, 'line-dasharray': [3, 3] },
            });
        }

        map.current.flyTo({ center: [userLocation.lng, userLocation.lat], zoom: 13, duration: 1000 });
    }, [userLocation, mapReady]);

    // Donation markers
    useEffect(() => {
        if (!mapReady || !map.current) return;

        // Remove old markers
        Object.values(markersRef.current).forEach((m) => m.remove());
        markersRef.current = {};

        visibleDonations.forEach((donation) => {
            if (!donation.location?.coordinates) return;
            const [lng, lat] = donation.location.coordinates;
            const minsLeft = differenceInMinutes(new Date(donation.expiresAt), new Date());
            const isUrgent = minsLeft < 30;

            const el = document.createElement('div');
            el.style.cssText = `
        width: 40px; height: 40px; border-radius: 50%;
        background: ${isUrgent ? 'linear-gradient(135deg, #ff6b35, #ff4500)' : 'linear-gradient(135deg, #00d97e, #00b865)'};
        border: 2px solid #fff;
        box-shadow: ${isUrgent ? '0 0 20px rgba(255,107,53,0.6)' : '0 0 20px rgba(0,217,126,0.5)'};
        display: flex; align-items: center; justify-content: center;
        font-size: 18px; cursor: pointer;
        transition: transform 0.2s;
        animation: markerPop 0.3s cubic-bezier(0.68,-0.55,0.27,1.55);
      `;
            el.innerHTML = '🥗';
            el.title = `${donation.foodType} — ${minsLeft}m left`;

            el.addEventListener('mouseenter', () => { el.style.transform = 'scale(1.2)'; });
            el.addEventListener('mouseleave', () => { el.style.transform = 'scale(1)'; });
            el.addEventListener('click', (e) => {
                e.stopPropagation();
                setSelectedDonation(donation);
            });

            const marker = new mapboxgl.Marker({ element: el, anchor: 'center' })
                .setLngLat([lng, lat])
                .addTo(map.current);

            markersRef.current[donation._id] = marker;
        });
    }, [visibleDonations, mapReady]);

    const handleClaim = async () => {
        if (!selectedDonation) return;
        setClaiming(true);
        try {
            const updated = await claimDonation(selectedDonation._id);
            toast.success('✅ Donation claimed! Show QR code for pickup.');
            setSelectedDonation(updated);
            // Remove marker
            if (markersRef.current[selectedDonation._id]) {
                markersRef.current[selectedDonation._id].remove();
                delete markersRef.current[selectedDonation._id];
            }
        } catch (err) {
            toast.error(err.response?.data?.message || 'Claim failed');
        } finally {
            setClaiming(false);
        }
    };

    // Load nearby donations
    useEffect(() => {
        if (userLocation) {
            fetchNearbyDonations(userLocation.lat, userLocation.lng);
        }
    }, [userLocation, fetchNearbyDonations]);

    const handleDetectLocation = async () => {
        try {
            await detectLocation();
        } catch (e) {
            toast.error('Could not detect location');
        }
    };

    return (
        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            {/* Map container */}
            <div ref={mapContainer} style={{ width: '100%', height: '100%' }} />

            {/* Top controls overlay */}
            <div style={{ position: 'absolute', top: 16, left: 16, zIndex: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {/* Stats pill */}
                <div className="glass-card" style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                        <span className="countdown-ring" />
                        <span style={{ color: 'var(--accent-green)', fontWeight: 700 }}>{visibleDonations.length}</span>
                        <span style={{ color: 'var(--text-secondary)' }}>of {donations.length} nearby</span>
                    </div>
                    <div style={{ width: 1, height: 16, background: 'var(--border-subtle)' }} />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                        <MapPin size={12} color="var(--accent-blue)" />
                        <span style={{ color: 'var(--text-secondary)' }}>within 5km</span>
                    </div>
                </div>

                <div className="glass-card" style={{ width: 'min(340px, calc(100vw - 32px))', padding: 12 }}>
                    <label htmlFor="donation-search" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0, 0, 0, 0)' }}>
                        Search nearby donations
                    </label>
                    <div style={{ position: 'relative' }}>
                        <Search size={16} color="var(--text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                        <input
                            id="donation-search"
                            className="input-field"
                            type="search"
                            placeholder="Food, donor, or landmark"
                            value={searchQuery}
                            onChange={(event) => setSearchQuery(event.target.value)}
                            style={{ paddingLeft: 36, paddingRight: searchQuery ? 36 : 12 }}
                        />
                        {searchQuery && (
                            <button type="button" aria-label="Clear search" onClick={() => setSearchQuery('')} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', border: 0, background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', padding: 6 }}>
                                <X size={14} />
                            </button>
                        )}
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                        <button type="button" aria-pressed={!urgentOnly} onClick={() => setUrgentOnly(false)} className={urgentOnly ? 'btn-secondary' : 'btn-glow'} style={{ flex: 1, padding: '7px 10px', fontSize: 12 }}>
                            All food
                        </button>
                        <button type="button" aria-pressed={urgentOnly} onClick={() => setUrgentOnly((value) => !value)} className={urgentOnly ? 'btn-glow' : 'btn-secondary'} style={{ flex: 1, padding: '7px 10px', fontSize: 12 }}>
                            Expiring soon
                        </button>
                    </div>
                    {visibleDonations.length === 0 && donations.length > 0 && (
                        <div style={{ textAlign: 'center', padding: '12px 4px 2px' }}>
                            <p style={{ color: 'var(--text-secondary)', fontSize: 12 }}>No donations match these filters.</p>
                            <button type="button" onClick={() => { setSearchQuery(''); setUrgentOnly(false); }} style={{ border: 0, background: 'transparent', color: 'var(--accent-green)', fontSize: 12, marginTop: 5, cursor: 'pointer' }}>
                                Clear filters
                            </button>
                        </div>
                    )}
                </div>

                {/* Detect location button */}
                {!userLocation && (
                    <button
                        className="btn-glow"
                        onClick={handleDetectLocation}
                        style={{ padding: '10px 16px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}
                    >
                        <MapPin size={14} /> Detect My Location
                    </button>
                )}
            </div>

            {(loadingDonations || nearbyDonationsError) && (
                <div className="glass-card" role={nearbyDonationsError ? 'alert' : 'status'} style={{ position: 'absolute', top: 164, left: 16, zIndex: 10, maxWidth: 320, padding: 12 }}>
                    {nearbyDonationsError ? (
                        <>
                            <p style={{ color: 'var(--text-secondary)', marginBottom: 8 }}>{nearbyDonationsError}</p>
                            {userLocation && <button className="btn-secondary" onClick={() => fetchNearbyDonations(userLocation.lat, userLocation.lng)}>Retry</button>}
                        </>
                    ) : <p style={{ color: 'var(--text-secondary)' }}>Loading nearby donations…</p>}
                </div>
            )}

            {/* Legend */}
            <div className="glass-card" style={{ position: 'absolute', bottom: 16, left: 16, zIndex: 10, padding: '10px 14px', display: 'flex', gap: 16 }}>
                {[
                    { color: '#00d97e', label: 'Available' },
                    { color: '#ff6b35', label: 'Expiring Soon' },
                    { color: '#4f8ef7', label: 'Your Location' },
                ].map(({ color, label }) => (
                    <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
                        <div style={{ width: 10, height: 10, borderRadius: '50%', background: color }} />
                        <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
                    </div>
                ))}
            </div>

            {/* Donation detail panel */}
            {selectedDonation && (
                <div
                    className="glass-card animate-slide-in"
                    style={{
                        position: 'absolute', right: 16, top: 16, bottom: 16, width: 340, zIndex: 20,
                        overflowY: 'auto', padding: 0,
                    }}
                >
                    {/* Header */}
                    <div style={{
                        padding: '20px 20px 16px', borderBottom: '1px solid var(--border-subtle)',
                        display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
                    }}>
                        <div>
                            <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '1px', textTransform: 'uppercase', marginBottom: 4 }}>
                                Donation Details
                            </p>
                            <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)' }}>{selectedDonation.foodType}</h2>
                        </div>
                        <button
                            onClick={() => setSelectedDonation(null)}
                            style={{ background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: 8, width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text-muted)' }}
                        >
                            <X size={16} />
                        </button>
                    </div>

                    {/* Image */}
                    {selectedDonation.imageUrl && (
                        <img
                            src={getAssetUrl(selectedDonation.imageUrl)}
                            alt={selectedDonation.foodType}
                            style={{ width: '100%', height: 160, objectFit: 'cover' }}
                        />
                    )}

                    <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
                        {/* Status + Countdown */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span className={`badge-${selectedDonation.status === 'picked_up' ? 'picked' : selectedDonation.status}`}>
                                {selectedDonation.status === 'picked_up' ? 'Picked Up' : selectedDonation.status}
                            </span>
                            {selectedDonation.status === 'available' && (
                                <span style={{ color: 'var(--accent-green)', fontSize: 13, fontWeight: 700 }}>
                                    ⏱️ {differenceInMinutes(new Date(selectedDonation.expiresAt), new Date())}min left
                                </span>
                            )}
                        </div>

                        {/* Details grid */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                            {[
                                { icon: <Package size={14} />, label: 'Quantity', value: `${selectedDonation.quantity} ${selectedDonation.unit}` },
                                { icon: <Clock size={14} />, label: 'Posted', value: formatDistanceToNow(new Date(selectedDonation.createdAt), { addSuffix: true }) },
                                { icon: <Utensils size={14} />, label: 'Donor', value: selectedDonation.donorName },
                                { icon: <MapPin size={14} />, label: 'Address', value: selectedDonation.address || 'See map' },
                            ].map(({ icon, label, value }) => (
                                <div key={label} style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 10, padding: '10px 12px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'var(--text-muted)', fontSize: 11, marginBottom: 4 }}>
                                        {icon} {label}
                                    </div>
                                    <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{value}</p>
                                </div>
                            ))}
                        </div>

                        {selectedDonation.description && (
                            <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, background: 'rgba(255,255,255,0.02)', borderRadius: 10, padding: '10px 12px' }}>
                                {selectedDonation.description}
                            </p>
                        )}

                        {/* Donor contact */}
                        {selectedDonation.donor?.phone && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-secondary)' }}>
                                <Phone size={14} color="var(--accent-green)" />
                                <span>{selectedDonation.donor.phone}</span>
                            </div>
                        )}

                        {/* Status if claimed by this user */}
                        {selectedDonation.status === 'claimed' && (
                            <div style={{ textAlign: 'center', background: 'rgba(0,217,126,0.1)', padding: 12, borderRadius: 12, border: '1px dashed var(--accent-green)' }}>
                                <p style={{ fontSize: 13, color: 'var(--accent-green)', fontWeight: 700 }}>
                                    🎉 You claimed this!
                                </p>
                                <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                                    Go to pickup location and scan the Donor's QR code.
                                </p>
                            </div>
                        )}

                        {/* Claim button */}
                        {selectedDonation.status === 'available' && (
                            <button
                                className="btn-glow"
                                onClick={handleClaim}
                                disabled={claiming}
                                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                            >
                                {claiming ? (
                                    <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> Claiming...</>
                                ) : '🤝 Claim This Donation'}
                            </button>
                        )}
                    </div>
                </div>
            )}

            <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes markerPop {
          from { transform: scale(0); }
          to { transform: scale(1); }
        }
      `}</style>
        </div>
    );
}

// Helper: create GeoJSON circle
function createCircle(center, radiusKm, points = 64) {
    const coords = [];
    for (let i = 0; i < points; i++) {
        const angle = (i * 360) / points;
        const rad = (angle * Math.PI) / 180;
        const lat = center[1] + (radiusKm / 111) * Math.cos(rad);
        const lng = center[0] + (radiusKm / (111 * Math.cos((center[1] * Math.PI) / 180))) * Math.sin(rad);
        coords.push([lng, lat]);
    }
    coords.push(coords[0]);
    return { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Polygon', coordinates: [coords] } }] };
}
