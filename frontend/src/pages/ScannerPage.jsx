import Navbar from '../components/shared/Navbar';
import QRScanner from '../components/donations/QRScanner';

export default function ScannerPage() {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
            <Navbar />
            <div style={{ flex: 1, overflowY: 'auto' }}>
                <QRScanner />
            </div>
        </div>
    );
}
