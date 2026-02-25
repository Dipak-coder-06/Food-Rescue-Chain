import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Leaf, LogOut, ChevronDown, MapPin, LayoutDashboard, PlusCircle, Package, QrCode } from 'lucide-react';

const donorLinks = [
    { to: '/donor', icon: <LayoutDashboard size={16} />, label: 'Dashboard' },
    { to: '/donor/donate', icon: <PlusCircle size={16} />, label: 'Donate Food' },
    { to: '/donor/my-donations', icon: <Package size={16} />, label: 'My Donations' },
];

const ngoLinks = [
    { to: '/ngo', icon: <MapPin size={16} />, label: 'Live Map' },
    { to: '/ngo/claimed', icon: <Package size={16} />, label: 'My Claims' },
    { to: '/ngo/scanner', icon: <QrCode size={16} />, label: 'QR Scanner' },
];

export default function Navbar() {
    const { user, logout } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const [menuOpen, setMenuOpen] = useState(false);

    const links = user?.role === 'donor' ? donorLinks : ngoLinks;

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <nav className="topnav" style={{ padding: '0 24px', height: 60, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            {/* Logo */}
            <Link to={user?.role === 'donor' ? '/donor' : '/ngo'} style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                    width: 36, height: 36, borderRadius: 10,
                    background: 'linear-gradient(135deg, #00d97e, #00b865)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    boxShadow: '0 0 15px rgba(0,217,126,0.3)',
                }}>
                    <Leaf size={18} color="#050914" strokeWidth={2.5} />
                </div>
                <span className="gradient-text" style={{ fontWeight: 800, fontSize: 16, fontFamily: "'Space Grotesk', sans-serif" }}>
                    Food Rescue <span style={{ color: 'var(--text-muted)', fontWeight: 400, fontSize: 12 }}>Network</span>
                </span>
            </Link>

            {/* Nav links */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                {links.map((link) => {
                    const isActive = location.pathname === link.to;
                    return (
                        <Link
                            key={link.to}
                            to={link.to}
                            style={{
                                display: 'flex', alignItems: 'center', gap: 6,
                                padding: '6px 14px', borderRadius: 8, textDecoration: 'none',
                                fontSize: 13, fontWeight: 600,
                                color: isActive ? 'var(--accent-green)' : 'var(--text-secondary)',
                                background: isActive ? 'rgba(0,217,126,0.08)' : 'transparent',
                                transition: 'all 0.2s',
                            }}
                            onMouseEnter={e => { if (!isActive) e.currentTarget.style.color = 'var(--text-primary)'; }}
                            onMouseLeave={e => { if (!isActive) e.currentTarget.style.color = 'var(--text-secondary)'; }}
                        >
                            {link.icon}
                            {link.label}
                        </Link>
                    );
                })}
            </div>

            {/* User menu */}
            <div style={{ position: 'relative' }}>
                <button
                    onClick={() => setMenuOpen(!menuOpen)}
                    style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        background: 'var(--bg-card)', border: '1px solid var(--border-subtle)',
                        borderRadius: 10, padding: '6px 14px', cursor: 'pointer',
                        transition: 'all 0.2s', color: 'var(--text-primary)',
                    }}
                    onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-glow)'}
                    onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border-subtle)'}
                >
                    <div style={{
                        width: 28, height: 28, borderRadius: '50%',
                        background: user?.role === 'donor'
                            ? 'linear-gradient(135deg, #00d97e, #00b865)'
                            : 'linear-gradient(135deg, #4f8ef7, #8b5cf6)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 12, fontWeight: 700, color: '#fff',
                    }}>
                        {user?.name?.[0]?.toUpperCase() || 'U'}
                    </div>
                    <div style={{ textAlign: 'left' }}>
                        <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>{user?.name}</p>
                        <p style={{ fontSize: 10, color: user?.role === 'donor' ? 'var(--accent-green)' : '#4f8ef7', fontWeight: 600, textTransform: 'uppercase' }}>
                            {user?.role}
                        </p>
                    </div>
                    <ChevronDown size={14} color="var(--text-muted)" style={{ transform: menuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
                </button>

                {/* Dropdown */}
                {menuOpen && (
                    <>
                        <div style={{ position: 'fixed', inset: 0, zIndex: 49 }} onClick={() => setMenuOpen(false)} />
                        <div className="glass-card animate-fade-in-up" style={{
                            position: 'absolute', right: 0, top: 'calc(100% + 8px)',
                            width: 200, zIndex: 50, padding: 8,
                        }}>
                            <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--border-subtle)', marginBottom: 6 }}>
                                <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{user?.name}</p>
                                <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>{user?.email}</p>
                            </div>
                            <Link
                                to={user?.role === 'donor' ? '/donor/dashboard' : '/ngo/dashboard'}
                                onClick={() => setMenuOpen(false)}
                                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', borderRadius: 8, textDecoration: 'none', color: 'var(--text-secondary)', fontSize: 13, fontWeight: 500 }}
                                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = 'var(--text-primary)'; }}
                                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
                            >
                                <LayoutDashboard size={14} /> Impact Dashboard
                            </Link>
                            <button
                                onClick={handleLogout}
                                style={{
                                    width: '100%', display: 'flex', alignItems: 'center', gap: 8,
                                    padding: '8px 12px', borderRadius: 8, border: 'none', background: 'none',
                                    color: '#ff6b6b', fontSize: 13, fontWeight: 500, cursor: 'pointer', textAlign: 'left',
                                }}
                                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,71,87,0.08)'}
                                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                            >
                                <LogOut size={14} /> Sign Out
                            </button>
                        </div>
                    </>
                )}
            </div>
        </nav>
    );
}
