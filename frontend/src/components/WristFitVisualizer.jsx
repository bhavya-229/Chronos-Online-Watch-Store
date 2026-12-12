import React, { useState } from 'react';
import { Ruler } from 'lucide-react';

const WristFitVisualizer = ({ caseDiameter = '40 mm', dialColor = '#151821' }) => {
  const [wristCm, setWristCm] = useState(17.5);

  const match = String(caseDiameter).match(/(\d+(?:\.\d+)?)/);
  const watchMm = match ? parseFloat(match[1]) : 40;

  // Approximate top-down wrist flat width in mm (~ circumference * 3.15)
  const wristWidthMm = wristCm * 3.15;
  const ratio = watchMm / wristWidthMm;

  let fitLabel = 'Balanced Daily Proportion';
  let fitColor = 'var(--success-color)';
  if (ratio < 0.62) {
    fitLabel = 'Classic Vintage Understatement';
    fitColor = 'var(--info-color)';
  } else if (ratio > 0.84) {
    fitLabel = 'Bold Oversized Presence (Check Lug-to-Lug)';
    fitColor = 'var(--warning-color)';
  }

  // SVG coordinates
  const svgW = 280;
  const svgH = 140;
  const wristHeightPx = Math.min(114, Math.max(72, wristCm * 5.2));
  const wristY = (svgH - wristHeightPx) / 2;
  const watchRadius = Math.min(48, Math.max(20, (watchMm / wristWidthMm) * (wristHeightPx / 2) * 1.05));
  const dialFill = dialColor.toLowerCase().includes('blue')
    ? '#1e3a5f'
    : dialColor.toLowerCase().includes('green')
    ? '#14452f'
    : dialColor.toLowerCase().includes('white') || dialColor.toLowerCase().includes('silver')
    ? '#f3f4f6'
    : '#161922';

  return (
    <div
      style={{
        background: 'var(--card-bg)',
        border: '1px solid var(--border-color)',
        borderRadius: '12px',
        padding: '18px',
        marginTop: '18px',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700, fontSize: '0.92rem' }}>
          <Ruler size={17} style={{ color: 'var(--primary-color)' }} />
          Interactive Wrist-Fit Simulator ({watchMm} mm Case)
        </div>
        <span style={{ fontSize: '0.78rem', fontWeight: 700, color: fitColor }}>
          {fitLabel}
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.1fr', gap: '18px', alignItems: 'center' }}>
        <div style={{ background: 'var(--surface-subtle)', borderRadius: '10px', padding: '10px', textAlign: 'center' }}>
          <svg viewBox={`0 0 ${svgW} ${svgH}`} style={{ width: '100%', maxWidth: '280px', height: 'auto' }}>
            {/* Forearm / Wrist band */}
            <rect
              x="10"
              y={wristY}
              width={svgW - 20}
              height={wristHeightPx}
              rx={wristHeightPx / 3}
              fill="#e4c3a3"
              stroke="#cca684"
              strokeWidth="1.5"
            />
            {/* Strap top & bottom */}
            <rect
              x={svgW / 2 - watchRadius * 0.52}
              y={wristY + 2}
              width={watchRadius * 1.04}
              height={wristHeightPx - 4}
              rx="6"
              fill="#2c313d"
            />
            {/* Watch Case */}
            <circle
              cx={svgW / 2}
              cy={svgH / 2}
              r={watchRadius}
              fill="#d1d5db"
              stroke="var(--primary-color)"
              strokeWidth="2.5"
            />
            {/* Dial */}
            <circle cx={svgW / 2} cy={svgH / 2} r={watchRadius * 0.82} fill={dialFill} />
            {/* Hands */}
            <line
              x1={svgW / 2}
              y1={svgH / 2}
              x2={svgW / 2}
              y2={svgH / 2 - watchRadius * 0.55}
              stroke="#e5c158"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <line
              x1={svgW / 2}
              y1={svgH / 2}
              x2={svgW / 2 + watchRadius * 0.45}
              y2={svgH / 2 + watchRadius * 0.15}
              stroke="#ffffff"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: '6px' }}>
            <span style={{ color: 'var(--text-muted)' }}>Your Wrist Circumference</span>
            <strong className="font-mono" style={{ color: 'var(--primary-color)' }}>
              {wristCm.toFixed(1)} cm ({(wristCm / 2.54).toFixed(1)} in)
            </strong>
          </div>
          <input
            type="range"
            min="14.5"
            max="21.0"
            step="0.5"
            value={wristCm}
            onChange={(e) => setWristCm(parseFloat(e.target.value))}
            style={{ width: '100%', accentColor: 'var(--primary-color)', cursor: 'pointer', marginBottom: '12px' }}
          />
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {[
              { label: 'Slim (15.5cm)', val: 15.5 },
              { label: 'Medium (17.5cm)', val: 17.5 },
              { label: 'Broad (19.5cm)', val: 19.5 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                className="btn btn-outline btn-sm"
                style={{
                  borderColor: wristCm === p.val ? 'var(--primary-color)' : 'var(--border-color)',
                  color: wristCm === p.val ? 'var(--primary-color)' : 'var(--text-muted)',
                }}
                onClick={() => setWristCm(p.val)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default WristFitVisualizer;
