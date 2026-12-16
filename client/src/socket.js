import { io } from 'socket.io-client';

export const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000';
const socket = io(BACKEND_URL, { autoConnect: false });
export default socket;
