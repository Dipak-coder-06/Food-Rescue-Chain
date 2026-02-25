import { useEffect } from 'react';
import Navbar from '../components/shared/Navbar';
import DonationMap from '../components/map/DonationMap';
import { useDonations } from '../context/DonationContext';
import { useAuth } from '../context/AuthContext';

export default function NGOMapPage() {
    const { fetchNearbyDonations } = useDonations();
    const { userLocation, detectLocation } = useAuth();

    useEffect(() => {
        // Try to detect location on mount
        if (!userLocation) {
            detectLocation().then((loc) => {
                if (loc) fetchNearbyDonations(loc.lat, loc.lng);
            }).catch(() => { });
        } else {
            fetchNearbyDonations(userLocation.lat, userLocation.lng);
        }
    }, []);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <Navbar />
            <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
                <DonationMap />
            </div>
        </div>
    );
}
