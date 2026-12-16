export default function UserCursors({ cursors }) {
  return Object.entries(cursors).map(([id, c]) => (
    <div key={id} className="cursor" style={{ left: `${c.x * 100}%`, top: `${c.y * 100}%` }}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill={c.color} stroke="#fff" strokeWidth="1.5">
        <path d="M3 2l7 19 3-8 8-3z" />
      </svg>
    </div>
  ));
}
