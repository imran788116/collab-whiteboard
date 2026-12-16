import { useState } from 'react';
import { BACKEND_URL } from '../socket';

export default function RoomJoin({ onJoin }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const join = async (e) => {
    e.preventDefault();
    const roomId = code.trim().toLowerCase();
    if (!/^[a-z0-9]{6,8}$/.test(roomId)) return setError('Enter 6-8 letters or numbers');
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${BACKEND_URL}/api/rooms/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to join');
      onJoin(data.roomId);
    } catch (err) {
      setError(err.message === 'Failed to fetch' ? 'Cannot reach server' : err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="center">
      <form className="card" onSubmit={join}>
        <h1>Collaborative Whiteboard</h1>
        <p>Enter a room code (6-8 letters/numbers). It is created if it doesn't exist.</p>
        <input value={code} maxLength={8} placeholder="e.g. abc123" autoFocus
          onChange={(e) => setCode(e.target.value.replace(/[^a-zA-Z0-9]/g, ''))} />
        {error && <div className="error">{error}</div>}
        <button disabled={loading}>{loading ? 'Joining...' : 'Join Room'}</button>
      </form>
    </div>
  );
}
