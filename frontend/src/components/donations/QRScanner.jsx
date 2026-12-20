import { useState, useRef, useCallback, useEffect } from 'react';
import { QrCode, Camera, X, CheckCircle, Loader2, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';

export default function QRScanner() {
    const [scanning, setScanning] = useState(false);
    const [manualInput, setManualInput] = useState('');
    const [manualDonId, setManualDonId] = useState('');
    const [result, setResult] = useState(null); // { success, donation }
    const [loading, setLoading] = useState(false);
    const scannerRef = useRef(null);
    const html5QrRef = useRef(null);
    const processingRef = useRef(false);

    useEffect(() => () => {
        html5QrRef.current?.clear().catch(() => {});
    }, []);

    const processQR = useCallback(async (rawText) => {
        setLoading(true);
        try {
            if (typeof rawText !== 'string' || rawText.length > 2048) throw new Error('Invalid QR code');
            const payload = JSON.parse(rawText);
            if (!payload || (payload.version !== undefined && payload.version !== 1) ||
                typeof payload.donationId !== 'string' || typeof payload.token !== 'string') {
                throw new Error('Unsupported or invalid pickup QR code');
            }
            const { donationId, token } = payload;

            if (!donationId || !token) throw new Error('Invalid QR code');

            const { data } = await api.post(`/donations/${donationId}/verify-qr`, { token });
            setResult({ success: true, donation: data.donation });
            toast.success('✅ Pickup verified successfully!');
        } catch (err) {
            setResult({ success: false, message: err.response?.data?.message || err.message || 'Invalid or already used QR code' });
            toast.error('QR verification failed');
        } finally {
            setLoading(false);
        }
    }, []);

    const startScanner = useCallback(async () => {
        if (loading || scanning) return;
        try {
            const { Html5QrcodeScanner } = await import('html5-qrcode');
            setScanning(true);
            window.setTimeout(() => {
                try {
                    html5QrRef.current = new Html5QrcodeScanner(
                        'qr-reader',
                        { fps: 10, qrbox: { width: 250, height: 250 }, aspectRatio: 1.0 },
                        false
                    );
                    html5QrRef.current.render(
                        async (decodedText) => {
                            if (processingRef.current) return;
                            processingRef.current = true;
                            try {
                                await html5QrRef.current?.clear();
                                setScanning(false);
                                await processQR(decodedText);
                            } finally {
                                processingRef.current = false;
                            }
                        },
                        () => { /* no QR found in this frame */ }
                    );
                } catch {
                    setScanning(false);
                    toast.error('Could not start the camera. Check camera permission and try again.');
                }
            }, 100);
        } catch {
            setScanning(false);
            toast.error('Could not start the camera. Check camera permission and try again.');
        }
    }, [loading, scanning, processQR]);

    const stopScanner = useCallback(async () => {
        try {
            await html5QrRef.current?.clear();
        } catch { /* camera may have stopped already */ }
        setScanning(false);
    }, []);

    const handleManualVerify = async () => {
        if (!manualDonId || !manualInput) {
            toast.error('Enter both Donation ID and QR Token');
            return;
        }
        setLoading(true);
        try {
            const { data } = await api.post(`/donations/${manualDonId}/verify-qr`, { token: manualInput });
            setResult({ success: true, donation: data.donation });
            toast.success('✅ Pickup verified successfully!');
        } catch (err) {
            setResult({ success: false, message: err.response?.data?.message || 'Verification failed' });
            toast.error('Verification failed');
        } finally {
            setLoading(false);
        }
    };

    const reset = () => {
        setResult(null);
        setManualInput('');
        setManualDonId('');
    };

    // Success screen
    if (result?.success) {
        const d = result.donation;
        return (
            <div style={{ maxWidth: 480, margin: '60px auto', padding: '0 16px', textAlign: 'center' }}>
                <div className="animate-success" style={{ marginBottom: 24 }}>
                    <div style={{
                        width: 100, height: 100, borderRadius: '50%',
                        background: 'linear-gradient(135deg, #00d97e, #00b865)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        margin: '0 auto 20px',
                        boxShadow: '0 0 60px rgba(0,217,126,0.5)',
                    }}>
                        <CheckCircle size={52} color="#050914" strokeWidth={2.5} />
                    </div>
                    <h1 style={{ fontSize: 28, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 8 }}>
                        Pickup Verified! 🎉
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 16 }}>
                        Food has been successfully handed over
                    </p>
                </div>

                <div className="glass-card" style={{ padding: 24, marginBottom: 20, textAlign: 'left' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {[
                            ['🍽️ Food', d.foodType],
                            ['📦 Quantity', `${d.quantity} ${d.unit}`],
                            ['👤 Donor', d.donorName],
                            ['⏰ Picked Up', new Date(d.pickedUpAt).toLocaleString()],
                        ].map(([k, v]) => (
                            <div key={k} style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>{k}</span>
                                <span style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: 13 }}>{v}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Impact summary */}
                <div style={{
                    background: 'linear-gradient(135deg, rgba(0,217,126,0.1), rgba(79,142,247,0.1))',
                    border: '1px solid rgba(0,217,126,0.2)',
                    borderRadius: 16, padding: 20, marginBottom: 24,
                }}>
                    <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-green)', marginBottom: 12 }}>
                        🌍 Your Impact This Rescue
                    </p>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div>
                            <p style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)' }}>{d.quantity} {d.unit}</p>
                            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Food Saved</p>
                        </div>
                        <div>
                            <p style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)' }}>
                                {(parseFloat(d.quantity) * 2.5).toFixed(1)} kg
                            </p>
                            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>CO₂ Prevented</p>
                        </div>
                    </div>
                </div>

                <button className="btn-glow" onClick={reset} style={{ width: '100%' }}>
                    Scan Another QR Code
                </button>
            </div>
        );
    }

    // Error screen
    if (result?.success === false) {
        return (
            <div style={{ maxWidth: 480, margin: '60px auto', padding: '0 16px', textAlign: 'center' }}>
                <div className="animate-success">
                    <div style={{
                        width: 100, height: 100, borderRadius: '50%',
                        background: 'linear-gradient(135deg, #ff4757, #c0392b)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        margin: '0 auto 20px',
                        boxShadow: '0 0 40px rgba(255,71,87,0.4)',
                    }}>
                        <AlertCircle size={52} color="#fff" strokeWidth={2.5} />
                    </div>
                    <h1 style={{ fontSize: 26, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 8 }}>
                        Verification Failed
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>{result.message}</p>
                    <button className="btn-secondary" onClick={reset}>Try Again</button>
                </div>
            </div>
        );
    }

    return (
        <div style={{ maxWidth: 560, margin: '0 auto', padding: '32px 16px' }}>
            <div style={{ marginBottom: 28 }}>
                <h1 style={{ fontSize: 26, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 6 }}>
                    QR Pickup Scanner 📷
                </h1>
                <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
                    Scan the QR code to verify food pickup and complete the rescue
                </p>
            </div>

            {!scanning ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {/* Scan button */}
                    <div className="glass-card" style={{ padding: 32, textAlign: 'center' }}>
                        <div style={{
                            width: 80, height: 80, borderRadius: 20,
                            background: 'linear-gradient(135deg, rgba(0,217,126,0.15), rgba(79,142,247,0.15))',
                            border: '1px solid rgba(0,217,126,0.3)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            margin: '0 auto 20px', animation: 'float 3s ease-in-out infinite',
                        }}>
                            <QrCode size={40} color="var(--accent-green)" />
                        </div>
                        <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>
                            Scan Donor's QR Code
                        </h2>
                        <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 24 }}>
                            Ask the donor to show their QR code when you arrive for pickup
                        </p>
                        <button
                            className="btn-glow"
                            onClick={startScanner}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
                        >
                            <Camera size={16} /> Start Camera Scanner
                        </button>
                    </div>

                    {/* Divider */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
                        <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>OR ENTER MANUALLY</span>
                        <div style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
                    </div>

                    {/* Manual verify */}
                    <div className="glass-card" style={{ padding: 24 }}>
                        <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 16 }}>
                            Manual Verification
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            <input
                                className="input-field"
                                placeholder="Donation ID"
                                value={manualDonId}
                                onChange={(e) => setManualDonId(e.target.value)}
                            />
                            <input
                                className="input-field"
                                placeholder="One-time QR token (64 characters)"
                                value={manualInput}
                                onChange={(e) => setManualInput(e.target.value)}
                            />
                            <button
                                className="btn-glow"
                                onClick={handleManualVerify}
                                disabled={loading}
                                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                            >
                                {loading ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <CheckCircle size={16} />}
                                Verify Pickup
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="glass-card" style={{ padding: 24 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                        <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>
                            📷 Point camera at QR code
                        </h2>
                        <button
                            onClick={stopScanner}
                            style={{ background: 'rgba(255,255,255,0.06)', border: 'none', borderRadius: 8, width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text-muted)' }}
                        >
                            <X size={16} />
                        </button>
                    </div>
                    <div id="qr-reader" ref={scannerRef} style={{ borderRadius: 12, overflow: 'hidden' }} />
                    {loading && (
                        <div style={{ textAlign: 'center', marginTop: 16, color: 'var(--accent-green)' }}>
                            <Loader2 size={20} style={{ animation: 'spin 1s linear infinite' }} />
                            <p style={{ fontSize: 13, marginTop: 8 }}>Verifying...</p>
                        </div>
                    )}
                </div>
            )}
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );
}
