// Local storage: rooms live in memory and are saved to data/rooms.json (no database).
const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, 'data', 'rooms.json');
const rooms = new Map(); // roomId -> { roomId, createdAt, strokes: [] }
let timer = null;

function load() {
  try {
    const data = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    for (const r of data) rooms.set(r.roomId, r);
    console.log(`Loaded ${rooms.size} room(s) from disk`);
  } catch { /* first run */ }
}

function save() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    try {
      fs.mkdirSync(path.dirname(FILE), { recursive: true });
      fs.writeFileSync(FILE, JSON.stringify([...rooms.values()]));
    } catch (e) { console.error('Save failed:', e.message); }
  }, 1000);
}

const clean = (id) => {
  const s = String(id || '').trim().toLowerCase();
  return /^[a-z0-9]{6,8}$/.test(s) ? s : null;
};

function getOrCreate(roomId) {
  let room = rooms.get(roomId);
  if (!room) {
    room = { roomId, createdAt: Date.now(), strokes: [] };
    rooms.set(roomId, room);
    save();
  }
  return room;
}

function remove(roomId) {
  rooms.delete(roomId);
  save();
}


load();
module.exports = { rooms, clean, getOrCreate, save, remove };