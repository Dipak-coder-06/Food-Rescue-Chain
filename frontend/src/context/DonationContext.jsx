import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getSocket } from '../services/socket';
import api from '../services/api';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';

const DonationContext = createContext(null);

const isWithinDonationRadius = (donation, location) => {
    if (!location || !donation.location?.coordinates) return false;
    const [lng, lat] = donation.location.coordinates;
    const toRadians = (degrees) => degrees * (Math.PI / 180);
    const dLat = toRadians(lat - location.lat);
    const dLng = toRadians(lng - location.lng);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(location.lat)) *
        Math.cos(toRadians(lat)) * Math.sin(dLng / 2) ** 2;
    return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) <= 5000;
};

export const DonationProvider = ({ children }) => {
    const { user, userLocation } = useAuth();
    const [donations, setDonations] = useState([]);
    const [myDonations, setMyDonations] = useState([]);
    const [myDonationsTotal, setMyDonationsTotal] = useState(0);
    const [myDonationsSummary, setMyDonationsSummary] = useState({ total: 0, active: 0, claimed: 0, completed: 0, savedKg: 0 });
    const [claimedDonations, setClaimedDonations] = useState([]);
    const [claimedSummary, setClaimedSummary] = useState({ total: 0, active: 0, completed: 0, savedKg: 0 });
    const [stats, setStats] = useState(null);
    const [loadingDonations, setLoadingDonations] = useState(false);
    const [nearbyDonationsError, setNearbyDonationsError] = useState('');
    const [loadingMyDonations, setLoadingMyDonations] = useState(false);
    const [loadingClaimedDonations, setLoadingClaimedDonations] = useState(false);
    const [myDonationsError, setMyDonationsError] = useState('');
    const [claimedDonationsError, setClaimedDonationsError] = useState('');

    // Subscribe to real-time events
    useEffect(() => {
        if (!user) return;

        const socket = getSocket();
        socket.on('donation:new', (donation) => {
            if (user.role === 'ngo' && isWithinDonationRadius(donation, userLocation)) {
                setDonations((prev) => {
                    // Avoid duplicates
                    if (prev.find((d) => d._id === donation._id)) return prev;
                    return [donation, ...prev];
                });
                toast.success(`🥗 New food available: ${donation.foodType}`, {
                    icon: '🚨',
                    duration: 4000,
                });
            }
        });

        socket.on('donation:claimed', ({ donationId, donorId }) => {
            // Remove from available list for NGOs
            setDonations((prev) => prev.filter((d) => d._id !== donationId));
            // Update status in my donations for donors
            setMyDonations((prev) =>
                prev.map((d) =>
                    d._id === donationId ? { ...d, status: 'claimed' } : d
                )
            );
            setClaimedDonations((prev) => prev.map((d) =>
                d._id === donationId ? { ...d, status: 'claimed' } : d
            ));
            if (user.role === 'donor' && user._id === donorId) {
                api.get('/donations/my').then(({ data }) => {
                    setMyDonations(data.donations || []);
                    setMyDonationsSummary(data.summary || { total: data.donations?.length || 0 });
                    setMyDonationsTotal(data.summary?.total ?? data.donations?.length ?? 0);
                }).catch((err) => console.error('Failed to fetch my donations:', err));
            }
        });

        socket.on('donation:pickedup', ({ donationId }) => {
            setMyDonations((prev) =>
                prev.map((d) =>
                    d._id === donationId ? { ...d, status: 'picked_up' } : d
                )
            );
            setClaimedDonations((prev) =>
                prev.map((d) =>
                    d._id === donationId ? { ...d, status: 'picked_up' } : d
                )
            );
            if (user.role === 'donor') {
                api.get('/donations/my').then(({ data }) => {
                    setMyDonations(data.donations || []);
                    setMyDonationsSummary(data.summary || { total: data.donations?.length || 0 });
                    setMyDonationsTotal(data.summary?.total ?? data.donations?.length ?? 0);
                }).catch((err) => console.error('Failed to fetch my donations:', err));
            }
            if (user.role === 'ngo') {
                api.get('/donations/claimed').then(({ data }) => {
                    setClaimedDonations(data.donations || []);
                    setClaimedSummary(data.summary || { total: data.donations?.length || 0 });
                }).catch((err) => console.error('Failed to fetch claimed donations:', err));
            }
        });

        socket.on('stats:updated', () => {
            api.get('/donations/stats').then(({ data }) => setStats(data)).catch((err) => console.error('Failed to fetch stats:', err));
        });

        return () => {
            socket.off('donation:new');
            socket.off('donation:claimed');
            socket.off('donation:pickedup');
            socket.off('stats:updated');
        };
    }, [user, userLocation]);

    useEffect(() => {
        const clearSessionData = () => {
            setDonations([]);
            setMyDonations([]);
            setMyDonationsTotal(0);
            setMyDonationsSummary({ total: 0, active: 0, claimed: 0, completed: 0, savedKg: 0 });
            setClaimedDonations([]);
            setClaimedSummary({ total: 0, active: 0, completed: 0, savedKg: 0 });
            setStats(null);
            setNearbyDonationsError('');
            setMyDonationsError('');
            setClaimedDonationsError('');
        };
        window.addEventListener('frn:session-ended', clearSessionData);
        return () => window.removeEventListener('frn:session-ended', clearSessionData);
    }, []);

    const fetchNearbyDonations = useCallback(async (lat, lng) => {
        if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) return;
        setLoadingDonations(true);
        setNearbyDonationsError('');
        try {
            const { data } = await api.get(`/donations/nearby?lat=${lat}&lng=${lng}`);
            setDonations(data.donations || []);
        } catch (err) {
            console.error('Failed to fetch nearby donations:', err);
            setNearbyDonationsError(err.response?.data?.message || 'Could not load nearby donations. Please try again.');
        } finally {
            setLoadingDonations(false);
        }
    }, []);

    const fetchMyDonations = useCallback(async () => {
        setLoadingMyDonations(true);
        setMyDonationsError('');
        try {
            const { data } = await api.get('/donations/my');
            setMyDonations(data.donations || []);
            const summary = data.summary || { total: data.donations?.length || 0 };
            setMyDonationsSummary(summary);
            setMyDonationsTotal(summary.total);
        } catch (err) {
            console.error('Failed to fetch my donations:', err);
            setMyDonationsError(err.response?.data?.message || 'Could not load donations. Please try again.');
        } finally {
            setLoadingMyDonations(false);
        }
    }, []);

    const fetchClaimedDonations = useCallback(async () => {
        setLoadingClaimedDonations(true);
        setClaimedDonationsError('');
        try {
            const { data } = await api.get('/donations/claimed');
            setClaimedDonations(data.donations || []);
            setClaimedSummary(data.summary || { total: data.donations?.length || 0 });
        } catch (err) {
            console.error('Failed to fetch claimed donations:', err);
            setClaimedDonationsError(err.response?.data?.message || 'Could not load claims. Please try again.');
        } finally {
            setLoadingClaimedDonations(false);
        }
    }, []);

    const fetchStats = useCallback(async () => {
        try {
            const { data } = await api.get('/donations/stats');
            setStats(data);
        } catch (err) {
            console.error('Failed to fetch stats:', err);
        }
    }, []);

    const createDonation = useCallback(async (formData) => {
        const { data } = await api.post('/donations', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        const donation = data.donation;
        setMyDonations((prev) => [donation, ...prev.filter((item) => item._id !== donation._id)]);
        setMyDonationsTotal((total) => total + 1);
        setMyDonationsSummary((summary) => ({
            ...summary,
            total: summary.total + 1,
            active: summary.active + 1,
        }));
        return donation;
    }, []);

    const claimDonation = useCallback(async (donationId) => {
        const { data } = await api.post(`/donations/${donationId}/claim`);
        setDonations((prev) => prev.filter((donation) => donation._id !== donationId));
        setClaimedDonations((prev) => [data.donation, ...prev.filter((donation) => donation._id !== donationId)]);
        setClaimedSummary((summary) => ({ ...summary, total: summary.total + 1, active: summary.active + 1 }));
        return data.donation;
    }, []);

    const verifyQR = useCallback(async (donationId, token) => {
        const { data } = await api.post(`/donations/${donationId}/verify-qr`, { token });
        return data.donation;
    }, []);

    return (
        <DonationContext.Provider
            value={{
                donations,
                myDonations,
                myDonationsTotal,
                myDonationsSummary,
                claimedDonations,
                claimedSummary,
                stats,
                loadingDonations,
                nearbyDonationsError,
                loadingMyDonations,
                loadingClaimedDonations,
                myDonationsError,
                claimedDonationsError,
                fetchNearbyDonations,
                fetchMyDonations,
                fetchClaimedDonations,
                fetchStats,
                createDonation,
                claimDonation,
                verifyQR,
                setDonations,
            }}
        >
            {children}
        </DonationContext.Provider>
    );
};

export const useDonations = () => {
    const ctx = useContext(DonationContext);
    if (!ctx) throw new Error('useDonations must be used inside DonationProvider');
    return ctx;
};
