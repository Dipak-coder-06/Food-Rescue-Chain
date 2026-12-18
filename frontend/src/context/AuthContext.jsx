import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { getSocket, disconnectSocket } from '../services/socket';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [userLocation, setUserLocation] = useState(null);

    // Validate cached sessions against the API before exposing protected routes.
    useEffect(() => {
        const token = localStorage.getItem('frn_token');
        const savedUser = localStorage.getItem('frn_user');
        let active = true;

        if (!token) {
            localStorage.removeItem('frn_user');
            setLoading(false);
            return undefined;
        }

        api.get('/auth/me')
            .then(({ data }) => {
                if (!active) return;
                setUser(data.user);
                localStorage.setItem('frn_user', JSON.stringify(data.user));
            })
            .catch((error) => {
                if (!active) return;
                if (error.response?.status === 401) {
                    localStorage.removeItem('frn_token');
                    localStorage.removeItem('frn_user');
                    setUser(null);
                    return;
                }
                try {
                    if (savedUser) setUser(JSON.parse(savedUser));
                } catch {
                    localStorage.removeItem('frn_token');
                    localStorage.removeItem('frn_user');
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => { active = false; };
    }, []);

    useEffect(() => {
        const handleUnauthorized = () => {
            setUser(null);
            setUserLocation(null);
            disconnectSocket();
            window.dispatchEvent(new Event('frn:session-ended'));
        };
        window.addEventListener('frn:unauthorized', handleUnauthorized);
        return () => window.removeEventListener('frn:unauthorized', handleUnauthorized);
    }, []);

    const login = async (email, password) => {
        const { data } = await api.post('/auth/login', { email, password });
        localStorage.setItem('frn_token', data.token);
        localStorage.setItem('frn_user', JSON.stringify(data.user));
        setUser(data.user);
        // Connect socket
        getSocket();
        return data.user;
    };

    const register = async (formData) => {
        const { data } = await api.post('/auth/register', formData);
        localStorage.setItem('frn_token', data.token);
        localStorage.setItem('frn_user', JSON.stringify(data.user));
        setUser(data.user);
        getSocket();
        return data.user;
    };

    const logout = () => {
        localStorage.removeItem('frn_token');
        localStorage.removeItem('frn_user');
        setUser(null);
        setUserLocation(null);
        disconnectSocket();
        window.dispatchEvent(new Event('frn:session-ended'));
    };

    const updateUserLocation = useCallback(async (lat, lng) => {
        try {
            const { data } = await api.put('/auth/location', { lat, lng });
            setUserLocation({ lat, lng });
            localStorage.setItem('frn_user', JSON.stringify(data.user));
            setUser(data.user);
            disconnectSocket();
            getSocket();
        } catch (err) {
            console.error('Failed to update location:', err);
            throw err;
        }
    }, []);

    const detectLocation = useCallback(() => {
        return new Promise((resolve, reject) => {
            const fallbackInfo = async () => {
                const fallback = { lat: 12.9716, lng: 77.5946 };
                await updateUserLocation(fallback.lat, fallback.lng);
                setUserLocation(fallback);
                toast.error('Location access denied or timeout. Using demo location.');
                resolve(fallback);
            };

            if (!navigator.geolocation) {
                fallbackInfo().catch(reject);
                return;
            }

            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    (async () => {
                    const { latitude: lat, longitude: lng } = pos.coords;
                    await updateUserLocation(lat, lng);
                    setUserLocation({ lat, lng });
                    resolve({ lat, lng });
                    })().catch(reject);
                },
                () => { fallbackInfo().catch(reject); },
                { timeout: 3000, maximumAge: 0 }
            );
        });
    }, [updateUserLocation]);

    return (
        <AuthContext.Provider
            value={{ user, loading, userLocation, login, register, logout, detectLocation, updateUserLocation, setUser }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
    return ctx;
};
