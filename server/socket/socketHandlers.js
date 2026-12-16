const store = require('../store');
const COLORS = ['#e6194b', '#3cb44b', '#4363d8', '#f58231', '#911eb4', '#008080', '#f032e6', '#9a6324'];
const MAX_STROKES = 5000;
let colorIdx = 0;

module.exports = (io) => {
  const count = (roomId) => io.sockets.adapter.rooms.get(roomId)?.size || 0;

  io.on('connection', (socket) => {
    socket.on('join-room', ({ roomId } = {}) => {
      roomId = store.clean(roomId);
      if (!roomId) return;
      const room = store.getOrCreate(roomId);
      socket.join(roomId);
      socket.data.roomId = roomId;
      socket.data.color = COLORS[colorIdx++ % COLORS.length];
      socket.emit('init-canvas', room.strokes);
      io.to(roomId).emit('user-count', count(roomId));
    });

    socket.on('cursor-move', ({ x, y } = {}) => {
      const { roomId, color } = socket.data;
      if (roomId) socket.to(roomId).emit('cursor-update', { id: socket.id, x, y, color });
    });

    socket.on('draw-start', ({ x, y, color, width } = {}) => {
      const { roomId } = socket.data;
      if (!roomId) return;
      const room = store.getOrCreate(roomId);
      const stroke = { owner: socket.id, color, width, points: [[x, y]] };
      socket.data.stroke = stroke;
      socket.data.redo = [];
      room.strokes.push(stroke);
      if (room.strokes.length > MAX_STROKES) room.strokes.shift();
      socket.to(roomId).emit('draw-start', { id: socket.id, x, y, color, width });
    });

    socket.on('draw-move', ({ x, y } = {}) => {
      const { roomId, stroke } = socket.data;
      if (!roomId || !stroke) return;
      stroke.points.push([x, y]);
      socket.to(roomId).emit('draw-move', { id: socket.id, x, y });
    });

    socket.on('draw-end', () => {
      const { roomId } = socket.data;
      if (!roomId) return;
      socket.data.stroke = null;
      socket.to(roomId).emit('draw-end', { id: socket.id });
      store.save();
    });

    socket.on('undo', () => {
      const { roomId } = socket.data;
      const room = roomId && store.rooms.get(roomId);
      if (!room) return;
      for (let i = room.strokes.length - 1; i >= 0; i--) {
        if (room.strokes[i].owner === socket.id) {
          (socket.data.redo ||= []).push(room.strokes.splice(i, 1)[0]);
          break;
        }
      }
      io.to(roomId).emit('init-canvas', room.strokes); // everyone redraws
      store.save();
    });

    socket.on('redo', () => {
      const { roomId } = socket.data;
      const room = roomId && store.rooms.get(roomId);
      const stroke = socket.data.redo?.pop();
      if (!room || !stroke) return;
      room.strokes.push(stroke);
      io.to(roomId).emit('init-canvas', room.strokes);
      store.save();
    });

    socket.on('clear-canvas', () => {
      const { roomId } = socket.data;
      if (!roomId) return;
      store.getOrCreate(roomId).strokes = [];
      store.save();
      io.to(roomId).emit('clear-canvas');
    });

    socket.on('disconnecting', () => {
      const { roomId } = socket.data;
      if (!roomId) return;
      socket.to(roomId).emit('user-left', { id: socket.id });

      // Last person leaving: delete the room
      if (count(roomId) === 1) store.remove(roomId);

      setTimeout(() => io.to(roomId).emit('user-count', count(roomId)), 0);
    });
  });
};