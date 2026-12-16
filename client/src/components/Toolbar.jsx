const COLORS = ['#000000', '#e11d48', '#2563eb', '#16a34a'];

export default function Toolbar({ roomId, color, setColor, width, setWidth, onUndo, onRedo, userCount, onLeave }) {
  return (
    <div className="toolbar">
      <span className="badge">Room: <b>{roomId}</b></span>
      <span className="badge">👥 {userCount}</span>
      <div className="group">
        {COLORS.map((c) => (
          <button key={c} className={`swatch ${c === color ? 'active' : ''}`}
            style={{ background: c }} onClick={() => setColor(c)} aria-label={c} />
        ))}
      </div>
      <label className="group">
        Width {width}
        <input type="range" min="1" max="20" value={width} onChange={(e) => setWidth(+e.target.value)} />
      </label>
      <button className="btn" onClick={onUndo} title="Undo (Ctrl+Z)" aria-label="Undo">↶</button>
      <button className="btn" onClick={onRedo} title="Redo (Ctrl+Y)" aria-label="Redo">↷</button>
      <button className="btn" onClick={onLeave}>Leave</button>
    </div>
  );
}
