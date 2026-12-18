import { io } from 'socket.io-client';

let socket = null;

export const getSocket = () => {
    if (!socket) {
        const apiBase = import.meta.env.VITE_API_URL || '/api';
        const socketUrl = import.meta.env.VITE_SOCKET_URL ||
            (apiBase.startsWith('http') ? new URL(apiBase).origin : window.location.origin);
        socket = io(socketUrl, {
            auth: { token: localStorage.getItem('frn_token') },
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 1000,
        });
    }
    return socket;
};

export const disconnectSocket = () => {
    if (socket) {
        socket.disconnect();
        socket = null;
    }
};
