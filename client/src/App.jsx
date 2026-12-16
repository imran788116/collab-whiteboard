import { useState } from 'react';
import RoomJoin from './components/RoomJoin.jsx';
import Whiteboard from './components/Whiteboard.jsx';

export default function App() {
  const [roomId, setRoomId] = useState(null);
  return roomId
    ? <Whiteboard roomId={roomId} onLeave={() => setRoomId(null)} />
    : <RoomJoin onJoin={setRoomId} />;
}
