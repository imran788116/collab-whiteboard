import { useEffect, useRef } from 'react';
import socket from '../socket';

const W = 1200, H = 700; // logical size; coordinates are sent normalized (0..1)

function seg(ctx, a, b, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(a[0] * W, a[1] * H);
  ctx.lineTo(b[0] * W, b[1] * H);
  ctx.stroke();
}

export default function DrawingCanvas({ color, width }) {
  const canvasRef = useRef(null);
  const opts = useRef({ color, width });
  const drawing = useRef(false);
  const last = useRef(null);
  const remote = useRef({}); // socketId -> { last, color, width }

  opts.current = { color, width };

  useEffect(() => {
    const ctx = canvasRef.current.getContext('2d');
    const clear = () => ctx.clearRect(0, 0, W, H);

    const onInit = (strokes) => {
      clear();
      for (const s of strokes) {
        const p = s.points;
        if (p.length === 1) seg(ctx, p[0], p[0], s.color, s.width);
        for (let i = 1; i < p.length; i++) seg(ctx, p[i - 1], p[i], s.color, s.width);
      }
    };
    const onStart = ({ id, x, y, color, width }) => {
      remote.current[id] = { last: [x, y], color, width };
      seg(ctx, [x, y], [x, y], color, width);
    };
    const onMove = ({ id, x, y }) => {
      const r = remote.current[id];
      if (!r) return;
      seg(ctx, r.last, [x, y], r.color, r.width);
      r.last = [x, y];
    };
    const onEnd = ({ id }) => { delete remote.current[id]; };

    socket.on('init-canvas', onInit);
    socket.on('draw-start', onStart);
    socket.on('draw-move', onMove);
    socket.on('draw-end', onEnd);
    socket.on('clear-canvas', clear);
    return () => {
      socket.off('init-canvas', onInit);
      socket.off('draw-start', onStart);
      socket.off('draw-move', onMove);
      socket.off('draw-end', onEnd);
      socket.off('clear-canvas', clear);
    };
  }, []);

  const pos = (e) => {
    const r = canvasRef.current.getBoundingClientRect();
    const c = (v) => Math.min(1, Math.max(0, v));
    return [c((e.clientX - r.left) / r.width), c((e.clientY - r.top) / r.height)];
  };

  const down = (e) => {
    canvasRef.current.setPointerCapture(e.pointerId);
    const p = pos(e);
    drawing.current = true;
    last.current = p;
    const { color, width } = opts.current;
    seg(canvasRef.current.getContext('2d'), p, p, color, width);
    socket.emit('draw-start', { x: p[0], y: p[1], color, width });
  };
  const move = (e) => {
    if (!drawing.current) return;
    const p = pos(e);
    const { color, width } = opts.current;
    seg(canvasRef.current.getContext('2d'), last.current, p, color, width);
    last.current = p;
    socket.emit('draw-move', { x: p[0], y: p[1] });
  };
  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    socket.emit('draw-end');
  };

  return (
    <canvas ref={canvasRef} width={W} height={H} className="canvas"
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
  );
}
