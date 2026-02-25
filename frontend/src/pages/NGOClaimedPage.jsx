import Navbar from '../components/shared/Navbar';
import NGODashboard from '../components/dashboard/NGODashboard';

export default function NGOHome() {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <Navbar />
            <div style={{ flex: 1, overflowY: 'auto' }}>
                <NGODashboard />
            </div>
        </div>
    );
}
