import { useEffect } from 'react';
import Navbar from '../components/shared/Navbar';
import DonorDashboard from '../components/dashboard/DonorDashboard';
import { useDonations } from '../context/DonationContext';

export default function DonorHome() {
    const { fetchMyDonations, fetchStats } = useDonations();

    useEffect(() => {
        fetchMyDonations();
        fetchStats();
    }, []);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <Navbar />
            <div style={{ flex: 1, overflowY: 'auto' }}>
                <DonorDashboard />
            </div>
        </div>
    );
}
