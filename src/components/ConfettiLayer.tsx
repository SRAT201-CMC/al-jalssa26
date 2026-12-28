import React, { useMemo } from 'react';

interface ConfettiLayerProps {
  active: boolean;
}

const COLORS = ['#F2C96B', '#D99B26', '#10B981', '#C8372D', '#FAF6EC'];

export const ConfettiLayer: React.FC<ConfettiLayerProps> = ({ active }) => {
  const pieces = useMemo(() => {
    return Array.from({ length: 42 }, (_, idx) => ({
      id: idx,
      left: (idx * 2.4 + (idx % 5) * 1.1) % 100,
      color: COLORS[idx % COLORS.length],
      dx: ((idx % 2 === 0 ? 1 : -1) * (18 + (idx % 7) * 12)),
      dur: 2.4 + (idx % 5) * 0.45,
      delay: (idx % 9) * 0.14,
      w: idx % 3 === 0 ? 10 : 7,
      h: idx % 3 === 0 ? 10 : 14,
    }));
  }, []);

  if (!active) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="animate-confetti absolute top-0 rounded-xs"
          style={
            {
              left: `${p.left}%`,
              width: `${p.w}px`,
              height: `${p.h}px`,
              backgroundColor: p.color,
              '--dx': `${p.dx}px`,
              '--dur': `${p.dur}s`,
              '--delay': `${p.delay}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};
