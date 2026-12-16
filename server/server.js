require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const roomRoutes = require('./routes/roomRoutes');
const socketHandlers = require('./socket/socketHandlers');

const PORT = process.env.PORT || 8000;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

const app = express();
app.use(cors({ origin: CLIENT_URL }));
app.use(express.json());
app.use('/api/rooms', roomRoutes);
app.get('/', (_req, res) => res.send('Whiteboard server running'));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: CLIENT_URL } });
socketHandlers(io);

server.listen(PORT, () => console.log(`Server on http://localhost:${PORT}`));
