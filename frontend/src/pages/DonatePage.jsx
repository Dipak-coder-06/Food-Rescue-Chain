import Navbar from '../components/shared/Navbar';
import DonationForm from '../components/donations/DonationForm';

export default function DonatePage() {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <Navbar />
            <div style={{ flex: 1, overflowY: 'auto' }}>
                <DonationForm />
            </div>
        </div>
    );
}
