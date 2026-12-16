const express = require('express');
const store = require('../store');
const router = express.Router();

// Join or create a room
router.post('/join', (req, res) => {
  const roomId = store.clean(req.body?.roomId);
  if (!roomId) return res.status(400).json({ error: 'Room code must be 6-8 letters/numbers' });
  const room = store.getOrCreate(roomId);
  res.json({ roomId: room.roomId, createdAt: room.createdAt });
});

// Room details
router.get('/:roomId', (req, res) => {
  const roomId = store.clean(req.params.roomId);
  const room = roomId && store.rooms.get(roomId);
  if (!room) return res.status(404).json({ error: 'Room not found' });
  res.json({ roomId: room.roomId, createdAt: room.createdAt, strokeCount: room.strokes.length });
});

module.exports = router;
