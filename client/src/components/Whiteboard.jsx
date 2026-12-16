import { useEffect, useRef, useState } from 'react';
import socket from '../socket';
import Toolbar from './Toolbar.jsx';
import DrawingCanvas from './DrawingCanvas.jsx';
import UserCursors from './UserCursors.jsx';

export default function Whiteboard({ roomId, onLeave }) {
  const [color, setColor] = useState('#000000');
  const [width, setWidth] = useState(4);
  const [userCount, setUserCount] = useState(1);
  const [cursors, setCursors] = useState({});
  const wrapRef = useRef(null);
  const lastSent = useRef(0);

  useEffect(() => {
    const join = () => socket.emit('join-room', { roomId });
    const onCount = (n) => setUserCount(n);
    const onCursor = ({ id, x, y, color }) => setCursors((c) => ({ ...c, [id]: { x, y, color } }));
    const onLeft = ({ id }) => setCursors((c) => { const n = { ...c }; delete n[id]; return n; });

    socket.on('connect', join); // also re-joins after a reconnect
    socket.on('user-count', onCount);
    socket.on('cursor-update', onCursor);
    socket.on('user-left', onLeft);
    socket.connect();

    return () => {
      socket.off('connect', join);
      socket.off('user-count', onCount);
      socket.off('cursor-update', onCursor);
      socket.off('user-left', onLeft);
      socket.disconnect();
    };
  }, [roomId]);

  const onMove = (e) => {
    const now = Date.now();
    if (now - lastSent.current < 30) return;
    lastSent.current = now;
    const r = wrapRef.current.getBoundingClientRect();
    socket.emit('cursor-move', { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height });
  };

  return (
    <div className="app">
      <Toolbar roomId={roomId} color={color} setColor={setColor} width={width} setWidth={setWidth}
        userCount={userCount}onUndo={() => socket.emit('undo')}
        onRedo={() => socket.emit('redo')} onLeave={onLeave} />
      <div className="board" ref={wrapRef} onPointerMove={onMove}>
        <DrawingCanvas color={color} width={width} />
        <UserCursors cursors={cursors} />
      </div>
    </div>
  );
}
