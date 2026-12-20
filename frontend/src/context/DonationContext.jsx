import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { getSocket } from '../services/socket';
import api from '../services/api';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';

const DonationContext = createContext(null);

export const DonationProvider = ({ children }) => {
    const { user, userLocation } = useAuth();
    const [donations, setDonations] = useState([]);
    const [myDonations, setMyDonations] = useState([]);
    const [claimedDonations, setClaimedDonations] = useState([]);
    const [stats, setStats] = useState(null);
    const [loadingDonations, setLoadingDonations] = useState(false);
    const socketRef = useRef(null);

    // Subscribe to real-time events
    useEffect(() => {
        if (!user) return;

        const socket = getSocket();
        socketRef.current = socket;

        socket.on('donation:new', (donation) => {
            if (user.role === 'ngo') {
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
            if (user.role === 'donor') {
                setMyDonations((prev) => {
                    if (prev.find((d) => d._id === donation._id)) return prev;
                    return [donation, ...prev];
                });
            }
            fetchStats();
        });

        socket.on('donation:claimed', ({ donationId }) => {
            // Remove from available list for NGOs
            setDonations((prev) => prev.filter((d) => d._id !== donationId));
            // Update status in my donations for donors
            setMyDonations((prev) =>
                prev.map((d) =>
                    d._id === donationId ? { ...d, status: 'claimed' } : d
                )
            );
            if (user.role === 'donor') {
                // Retrieve the QR through the owner-authorized endpoint; the
                // global socket event never carries the bearer credential.
                api.get(`/donations/${donationId}`).then(({ data }) => {
                    setMyDonations((prev) => prev.map((d) =>
                        d._id === donationId ? data.donation : d
                    ));
                }).catch((error) => console.error('Failed to load pickup QR:', error));
            }
            fetchStats();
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
            fetchStats();
        });

        return () => {
            socket.off('donation:new');
            socket.off('donation:claimed');
            socket.off('donation:pickedup');
        };
    }, [user, fetchStats]);

    const fetchNearbyDonations = useCallback(async (lat, lng) => {
        if (lat == null || lng == null) return;
        setLoadingDonations(true);
        try {
            const { data } = await api.get(`/donations/nearby?lat=${lat}&lng=${lng}`);
            setDonations(data.donations || []);
        } catch (err) {
            console.error('Failed to fetch nearby donations:', err);
        } finally {
            setLoadingDonations(false);
        }
    }, []);

    const fetchMyDonations = useCallback(async () => {
        try {
            const { data } = await api.get('/donations/my');
            setMyDonations(data.donations || []);
        } catch (err) {
            console.error('Failed to fetch my donations:', err);
        }
    }, []);

    const fetchClaimedDonations = useCallback(async () => {
        try {
            const { data } = await api.get('/donations/claimed');
            setClaimedDonations(data.donations || []);
        } catch (err) {
            console.error('Failed to fetch claimed donations:', err);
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
        return data.donation;
    }, []);

    const claimDonation = useCallback(async (donationId) => {
        const { data } = await api.post(`/donations/${donationId}/claim`);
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
                claimedDonations,
                stats,
                loadingDonations,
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
