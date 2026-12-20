import { io } from 'socket.io-client';

let socket = null;

export const getSocket = () => {
    if (!socket) {
        const apiUrl = import.meta.env.VITE_API_URL;
        const socketUrl = import.meta.env.VITE_SOCKET_URL ||
            (apiUrl ? apiUrl.replace(/\/api\/?$/, '') : window.location.origin);
        socket = io(socketUrl, {
            auth: { token: localStorage.getItem('frn_token') },
            transports: ['websocket', 'polling'],
            reconnection: true,
            reconnectionAttempts: Infinity,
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
