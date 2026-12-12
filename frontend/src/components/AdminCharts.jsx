import React, { useState } from 'react';
import { formatINR } from '../utils/format';

export const RevenueTrendChart = ({ data = [] }) => {
  const [hoverIdx, setHoverIdx] = useState(null);

  if (!data || data.length === 0) {
    return (
      <div style={{ padding: '48px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
        No order revenue recorded in the last 30 days.
      </div>
    );
  }

  const width = 560;
  const height = 220;
  const padX = 36;
  const padY = 24;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const maxRev = Math.max(...data.map((d) => d.revenue), 1);

  const points = data.map((d, i) => {
    const x = data.length === 1 ? padX + plotW / 2 : padX + (i / (data.length - 1)) * plotW;
    const y = padY + plotH - (d.revenue / maxRev) * plotH;
    return { ...d, x, y };
  });

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x} ${padY + plotH} L ${points[0].x} ${padY + plotH} Z`
      : '';

  const hovered = hoverIdx !== null ? points[hoverIdx] : null;

  return (
    <div style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto', overflow: 'visible' }}>
        <defs>
          <linearGradient id="chronosRevGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary-color)" stopOpacity="0.32" />
            <stop offset="100%" stopColor="var(--primary-color)" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padY + plotH * (1 - t);
          return (
            <line
              key={t}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="var(--border-color)"
              strokeDasharray="3 4"
            />
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#chronosRevGrad)" />}
        {points.length > 1 && (
          <path d={linePath} fill="none" stroke="var(--primary-color)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        )}

        {points.map((p, idx) => (
          <g key={p._id} onMouseEnter={() => setHoverIdx(idx)} onMouseLeave={() => setHoverIdx(null)} style={{ cursor: 'pointer' }}>
            <circle cx={p.x} cy={p.y} r={hoverIdx === idx ? 7 : 4.5} fill="var(--primary-color)" stroke="var(--card-bg)" strokeWidth="2" />
            <text
              x={p.x}
              y={height - 4}
              textAnchor="middle"
              fontSize="10"
              fill="var(--text-muted)"
            >
              {p._id.slice(5)}
            </text>
          </g>
        ))}
      </svg>

      {hovered && (
        <div
          style={{
            position: 'absolute',
            top: '8px',
            right: '12px',
            background: 'var(--bg-color)',
            border: '1px solid var(--primary-border)',
            borderRadius: '8px',
            padding: '8px 12px',
            fontSize: '0.8rem',
            boxShadow: 'var(--shadow)',
          }}
        >
          <div style={{ fontWeight: 700 }}>{hovered._id}</div>
          <div className="font-mono" style={{ color: 'var(--primary-color)', fontWeight: 700 }}>
            {formatINR(hovered.revenue)}
          </div>
          <div style={{ color: 'var(--text-muted)' }}>{hovered.orders} order(s)</div>
        </div>
      )}
    </div>
  );
};

export const CategoryBreakdownChart = ({ data = [] }) => {
  if (!data || data.length === 0) {
    return (
      <div style={{ padding: '48px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
        No category sales data yet.
      </div>
    );
  }

  const maxRev = Math.max(...data.map((d) => d.revenue), 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {data.map((item) => {
        const pct = Math.max(4, Math.round((item.revenue / maxRev) * 100));
        return (
          <div key={item.category}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: '5px' }}>
              <span style={{ fontWeight: 600 }}>
                {item.category} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>({item.units} pcs)</span>
              </span>
              <span className="font-mono" style={{ fontWeight: 700, color: 'var(--primary-color)' }}>
                {formatINR(item.revenue)}
              </span>
            </div>
            <div style={{ height: '9px', borderRadius: '999px', background: 'var(--surface-subtle)', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${pct}%`,
                  height: '100%',
                  borderRadius: '999px',
                  background: 'linear-gradient(90deg, var(--primary-color), var(--primary-hover))',
                  transition: 'width 0.4s ease',
                }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};
