import { useEffect } from 'react';
import Navbar from '../components/shared/Navbar';
import DonationMap from '../components/map/DonationMap';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function NGOMapPage() {
    const { userLocation, detectLocation } = useAuth();

    useEffect(() => {
        if (!userLocation) {
            detectLocation().catch(() => toast.error('Could not update your location. Check your connection and try again.'));
        }
    }, [userLocation, detectLocation]);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <Navbar />
            <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
                <DonationMap />
            </div>
        </div>
    );
}
