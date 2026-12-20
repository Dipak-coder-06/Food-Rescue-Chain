import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { getSocket, disconnectSocket } from '../services/socket';
import toast from 'react-hot-toast';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [userLocation, setUserLocation] = useState(null);

    // Load user from local storage on mount
    useEffect(() => {
        const token = localStorage.getItem('frn_token');
        if (token) {
            api.get('/auth/me').then(({ data }) => {
                setUser(data.user);
                localStorage.setItem('frn_user', JSON.stringify(data.user));
            }).catch(() => {
                localStorage.removeItem('frn_token');
                localStorage.removeItem('frn_user');
            }).finally(() => setLoading(false));
        } else {
            localStorage.removeItem('frn_user');
            setLoading(false);
        }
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
        disconnectSocket();
    };

    const updateUserLocation = useCallback(async (lat, lng) => {
        try {
            const { data } = await api.put('/auth/location', { lat, lng });
            setUserLocation({ lat, lng });
            localStorage.setItem('frn_user', JSON.stringify(data.user));
            setUser(data.user);
        } catch (err) {
            console.error('Failed to update location:', err);
        }
    }, []);

    const detectLocation = useCallback(() => {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error('Geolocation not supported'));
                return;
            }

            const fallbackInfo = () => {
                const fallback = { lat: 12.9716, lng: 77.5946 };
                setUserLocation(fallback);
                toast.error('Location access denied or timeout. Using demo location.');
                resolve(fallback);
            };

            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    const { latitude: lat, longitude: lng } = pos.coords;
                    setUserLocation({ lat, lng });
                    resolve({ lat, lng });
                },
                (err) => {
                    fallbackInfo();
                },
                { timeout: 3000, maximumAge: 0 }
            );
        });
    }, []);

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
