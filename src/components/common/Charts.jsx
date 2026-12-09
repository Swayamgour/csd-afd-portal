import React, { useId, useMemo, useState } from 'react';
import { useTranslation } from '../../i18n/index.js';

/**
 * Lightweight, dependency-free chart kit (pure SVG + CSS).
 * No recharts / chart.js needed.
 *
 *  - DonutChart   : status / share breakdowns
 *  - ColumnChart  : vertical (grouped) bars - monthly counts, amounts
 *  - TrendChart   : smooth line / area chart - trends over time
 *  - RankedBars   : horizontal progress bars - top-N lists
 *  - ChartEmpty   : standard "no data" placeholder
 *
 * All colours are plain hex so they render correctly inside SVG.
 */

export const CHART_COLORS = [
  '#1a3f8f', // brand navy
  '#ff8a1f', // saffron
  '#0f9d58', // green
  '#8b5cf6', // violet
  '#06b6d4', // cyan
  '#d92d20', // red
  '#b8861f', // brass
  '#64748b', // slate
];

export const STATUS_COLORS = {
  success: '#0f9d58',
  brand: '#1a3f8f',
  info: '#3b82f6',
  warning: '#ff8a1f',
  danger: '#d92d20',
  neutral: '#94a3b8',
};

const nf = new Intl.NumberFormat('en-IN');
export const fmtNum = (n) => nf.format(Number(n) || 0);

/** ₹ 1.25 Cr / ₹ 4.20 L / ₹ 12.5 K / ₹ 800 */
export function compactINR(value) {
  const v = Number(value) || 0;
  const abs = Math.abs(v);
  if (abs >= 1e7) return `₹${(v / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `₹${(v / 1e5).toFixed(2)} L`;
  if (abs >= 1e3) return `₹${(v / 1e3).toFixed(1)} K`;
  return `₹${Math.round(v)}`;
}

const truncate = (s, n) => {
  const str = String(s ?? '');
  return str.length > n ? `${str.slice(0, n - 1)}…` : str;
};

/** Round a max value up to a "nice" axis maximum and return ticks. */
function niceScale(maxValue, tickCount = 4) {
  const max = Math.max(Number(maxValue) || 0, 1);
  const rough = max / tickCount;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const norm = rough / pow;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * pow;
  const top = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = 0; v <= top + step / 2; v += step) ticks.push(v);
  return { top, ticks };
}

export function ChartEmpty({ message, height = 200 }) {
  const { isHindi } = useTranslation();
  const emptyText = message ?? (isHindi ? 'अभी कोई डेटा उपलब्ध नहीं है' : 'No data available yet');
  return (
    <div className="ch-empty" style={{ minHeight: height }}>
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" stroke="#94a3b8" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <span>{emptyText}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* DONUT                                                               */
/* ------------------------------------------------------------------ */
export function DonutChart({
  data = [], // [{ label, value, color }]
  centerLabel,
  centerValue, // defaults to sum
  valueFormat = fmtNum,
  emptyMessage,
  onSliceClick,
}) {
  const { isHindi } = useTranslation();
  const resolvedCenterLabel = centerLabel ?? (isHindi ? 'कुल' : 'Total');
  const resolvedEmptyMessage = emptyMessage ?? (isHindi ? 'अभी कोई डेटा उपलब्ध नहीं है' : 'No data available yet');
  const [active, setActive] = useState(null);

  const items = useMemo(
    () =>
      data.map((d, i) => ({
        ...d,
        value: Math.max(Number(d.value) || 0, 0),
        color: d.color || CHART_COLORS[i % CHART_COLORS.length],
      })),
    [data]
  );
  const total = items.reduce((a, b) => a + b.value, 0);

  if (total === 0) return <ChartEmpty message={resolvedEmptyMessage} />;

  const R = 68;
  const C = 2 * Math.PI * R;
  const visible = items.filter((i) => i.value > 0).length;
  const gap = visible > 1 ? 3 : 0;

  let offset = 0;
  const segments = items.map((it, idx) => {
    const len = (it.value / total) * C;
    const seg = { ...it, idx, dash: Math.max(len - gap, 0), offset };
    offset += len;
    return seg;
  });

  const focus = active != null ? items[active] : null;

  return (
    <div className="ch-donut">
      <div className="ch-donut-svg-wrap">
        <svg viewBox="0 0 200 200" className="ch-donut-svg" role="img" aria-label={isHindi ? `${resolvedCenterLabel} विवरण` : `${resolvedCenterLabel} breakdown`}>
          <circle cx="100" cy="100" r={R} fill="none" stroke="#eef2f9" strokeWidth="26" />
          <g transform="rotate(-90 100 100)">
            {segments.map((s) =>
              s.value > 0 ? (
                <circle
                  key={s.label + s.idx}
                  cx="100"
                  cy="100"
                  r={R}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={active === s.idx ? 32 : 26}
                  strokeDasharray={`${s.dash} ${C - s.dash}`}
                  strokeDashoffset={-s.offset}
                  className="ch-donut-seg"
                  style={{ opacity: active != null && active !== s.idx ? 0.35 : 1, cursor: onSliceClick ? 'pointer' : 'default' }}
                  onMouseEnter={() => setActive(s.idx)}
                  onMouseLeave={() => setActive(null)}
                  onClick={() => onSliceClick && onSliceClick(s)}
                >
                  <title>{`${s.label}: ${valueFormat(s.value)} (${Math.round((s.value / total) * 100)}%)`}</title>
                </circle>
              ) : null
            )}
          </g>
          <text x="100" y="94" textAnchor="middle" className="ch-donut-value">
            {focus ? valueFormat(focus.value) : centerValue ?? valueFormat(total)}
          </text>
          <text x="100" y="114" textAnchor="middle" className="ch-donut-label">
            {truncate(focus ? focus.label : centerLabel, 18)}
          </text>
        </svg>
      </div>

      <ul className="ch-legend">
        {items.map((it, idx) => (
          <li
            key={it.label + idx}
            className={`ch-legend-item ${active === idx ? 'is-active' : ''}`}
            onMouseEnter={() => setActive(idx)}
            onMouseLeave={() => setActive(null)}
            onClick={() => onSliceClick && onSliceClick(it)}
            style={{ cursor: onSliceClick ? 'pointer' : 'default' }}
          >
            <span className="ch-dot" style={{ background: it.color }} />
            <span className="ch-legend-label">{it.label}</span>
            <span className="ch-legend-val">{valueFormat(it.value)}</span>
            <span className="ch-legend-pct">{total ? Math.round((it.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* COLUMN (grouped vertical bars)                                      */
/* ------------------------------------------------------------------ */
export function ColumnChart({
  labels = [],
  series = [], // [{ name, values: [], color }]
  valueFormat = fmtNum,
  height = 260,
  emptyMessage,
}) {
  const { isHindi } = useTranslation();
  const resolvedEmptyMessage = emptyMessage ?? (isHindi ? 'अभी कोई डेटा उपलब्ध नहीं है' : 'No data available yet');
  const [hover, setHover] = useState(null);

  const W = 640;
  const H = height;
  const pad = { l: 52, r: 14, t: 18, b: 40 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;

  const all = series.flatMap((s) => s.values.map((v) => Number(v) || 0));
  const hasData = labels.length > 0 && all.some((v) => v > 0);
  if (!hasData) return <ChartEmpty message={resolvedEmptyMessage} height={height} />;

  const { top, ticks } = niceScale(Math.max(...all));
  const groupW = innerW / labels.length;
  const barGap = 4;
  const groupPad = Math.min(groupW * 0.22, 26);
  const barW = Math.min(Math.max((groupW - groupPad * 2 - barGap * (series.length - 1)) / series.length, 6), 44);
  const clusterW = barW * series.length + barGap * (series.length - 1);
  const y = (v) => pad.t + innerH - (v / top) * innerH;

  return (
    <div className="ch-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="ch-svg" role="img" aria-label={isHindi ? 'कॉलम चार्ट' : 'Column chart'} preserveAspectRatio="xMidYMid meet">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="ch-grid" />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" className="ch-axis">
              {valueFormat(t)}
            </text>
          </g>
        ))}

        {labels.map((label, li) => {
          const gx = pad.l + li * groupW + (groupW - clusterW) / 2;
          return (
            <g key={label + li}>
              {series.map((s, si) => {
                const v = Number(s.values[li]) || 0;
                const color = s.color || CHART_COLORS[si % CHART_COLORS.length];
                const h = Math.max(innerH - (y(v) - pad.t), v > 0 ? 2 : 0);
                const x = gx + si * (barW + barGap);
                const isHover = hover && hover.li === li && hover.si === si;
                return (
                  <g key={s.name || si}>
                    <rect
                      x={x}
                      y={y(v)}
                      width={barW}
                      height={h}
                      rx="4"
                      fill={color}
                      opacity={hover && !isHover ? 0.55 : 1}
                      className="ch-bar"
                      onMouseEnter={() => setHover({ li, si })}
                      onMouseLeave={() => setHover(null)}
                    >
                      <title>{`${label} · ${s.name || ''}: ${valueFormat(v)}`}</title>
                    </rect>
                    {(isHover || (series.length === 1 && labels.length <= 8 && v > 0)) && (
                      <text x={x + barW / 2} y={y(v) - 6} textAnchor="middle" className="ch-bar-val">
                        {valueFormat(v)}
                      </text>
                    )}
                  </g>
                );
              })}
              <text x={pad.l + li * groupW + groupW / 2} y={H - 14} textAnchor="middle" className="ch-axis">
                {truncate(label, groupW < 70 ? 7 : 12)}
              </text>
            </g>
          );
        })}
      </svg>

      {series.length > 1 && (
        <div className="ch-series-legend">
          {series.map((s, i) => (
            <span key={s.name || i} className="ch-series-item">
              <span className="ch-dot" style={{ background: s.color || CHART_COLORS[i % CHART_COLORS.length] }} />
              {s.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* TREND (smooth line / area)                                          */
/* ------------------------------------------------------------------ */
function smoothPath(points) {
  if (points.length < 2) return '';
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] || points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] || p2;
    const t = 0.18;
    const c1x = p1.x + (p2.x - p0.x) * t;
    const c1y = p1.y + (p2.y - p0.y) * t;
    const c2x = p2.x - (p3.x - p1.x) * t;
    const c2y = p2.y - (p3.y - p1.y) * t;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

export function TrendChart({
  labels = [],
  series = [], // [{ name, values: [], color }]
  valueFormat = fmtNum,
  height = 260,
  area = true,
  emptyMessage,
}) {
  const { isHindi } = useTranslation();
  const resolvedEmptyMessage = emptyMessage ?? (isHindi ? 'अभी कोई डेटा उपलब्ध नहीं है' : 'No data available yet');
  const uid = useId().replace(/:/g, '');
  const [hoverIdx, setHoverIdx] = useState(null);

  const W = 640;
  const H = height;
  const pad = { l: 52, r: 20, t: 18, b: 40 };
  const innerW = W - pad.l - pad.r;
  const innerH = H - pad.t - pad.b;

  const all = series.flatMap((s) => s.values.map((v) => Number(v) || 0));
  const hasData = labels.length > 0 && all.some((v) => v > 0);
  if (!hasData) return <ChartEmpty message={resolvedEmptyMessage} height={height} />;

  const { top, ticks } = niceScale(Math.max(...all));
  const stepX = labels.length > 1 ? innerW / (labels.length - 1) : 0;
  const x = (i) => (labels.length > 1 ? pad.l + i * stepX : pad.l + innerW / 2);
  const y = (v) => pad.t + innerH - (v / top) * innerH;

  return (
    <div className="ch-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="ch-svg" role="img" aria-label={isHindi ? 'ट्रेंड चार्ट' : 'Trend chart'} preserveAspectRatio="xMidYMid meet">
        <defs>
          {series.map((s, si) => {
            const color = s.color || CHART_COLORS[si % CHART_COLORS.length];
            return (
              <linearGradient key={si} id={`${uid}-g${si}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity="0.28" />
                <stop offset="100%" stopColor={color} stopOpacity="0.02" />
              </linearGradient>
            );
          })}
        </defs>

        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="ch-grid" />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" className="ch-axis">
              {valueFormat(t)}
            </text>
          </g>
        ))}

        {hoverIdx != null && (
          <line x1={x(hoverIdx)} x2={x(hoverIdx)} y1={pad.t} y2={pad.t + innerH} className="ch-cursor" />
        )}

        {series.map((s, si) => {
          const color = s.color || CHART_COLORS[si % CHART_COLORS.length];
          const pts = s.values.map((v, i) => ({ x: x(i), y: y(Number(v) || 0) }));
          const line = smoothPath(pts);
          const areaPath = pts.length > 1 ? `${line} L ${pts[pts.length - 1].x} ${pad.t + innerH} L ${pts[0].x} ${pad.t + innerH} Z` : '';
          return (
            <g key={s.name || si}>
              {area && areaPath && <path d={areaPath} fill={`url(#${uid}-g${si})`} />}
              {line && <path d={line} fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />}
              {pts.map((p, i) => (
                <circle
                  key={i}
                  cx={p.x}
                  cy={p.y}
                  r={hoverIdx === i ? 5.5 : 3.6}
                  fill="#fff"
                  stroke={color}
                  strokeWidth="2.2"
                />
              ))}
            </g>
          );
        })}

        {labels.map((label, i) => (
          <text key={label + i} x={x(i)} y={H - 14} textAnchor="middle" className="ch-axis">
            {truncate(label, 10)}
          </text>
        ))}

        {/* hover capture columns */}
        {labels.map((label, i) => (
          <rect
            key={`hit-${i}`}
            x={x(i) - (stepX || innerW) / 2}
            y={pad.t}
            width={stepX || innerW}
            height={innerH}
            fill="transparent"
            onMouseEnter={() => setHoverIdx(i)}
            onMouseLeave={() => setHoverIdx(null)}
          >
            <title>
              {`${label}\n${series.map((s) => `${s.name || 'Value'}: ${valueFormat(s.values[i])}`).join('\n')}`}
            </title>
          </rect>
        ))}
      </svg>

      {series.length > 1 && (
        <div className="ch-series-legend">
          {series.map((s, i) => (
            <span key={s.name || i} className="ch-series-item">
              <span className="ch-dot" style={{ background: s.color || CHART_COLORS[i % CHART_COLORS.length] }} />
              {s.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* RANKED BARS (horizontal)                                            */
/* ------------------------------------------------------------------ */
export function RankedBars({
  data = [], // [{ label, value, sub, color }]
  valueFormat = fmtNum,
  max,
  emptyMessage,
}) {
  const { isHindi } = useTranslation();
  const resolvedEmptyMessage = emptyMessage ?? (isHindi ? 'अभी कोई डेटा उपलब्ध नहीं है' : 'No data available yet');
  const rows = data.filter((d) => d != null);
  const peak = max || Math.max(...rows.map((d) => Number(d.value) || 0), 0);
  if (rows.length === 0 || peak === 0) return <ChartEmpty message={resolvedEmptyMessage} height={160} />;

  return (
    <ul className="ch-ranked">
      {rows.map((d, i) => {
        const pct = Math.max(((Number(d.value) || 0) / peak) * 100, (Number(d.value) || 0) > 0 ? 3 : 0);
        const color = d.color || CHART_COLORS[i % CHART_COLORS.length];
        return (
          <li key={d.label + i} className="ch-ranked-row">
            <div className="ch-ranked-head">
              <span className="ch-ranked-label" title={d.label}>
                {d.label}
              </span>
              <span className="ch-ranked-val">{d.displayValue || valueFormat(d.value)}</span>
            </div>
            <div className="ch-ranked-track">
              <div className="ch-ranked-fill" style={{ width: `${pct}%`, background: color }} />
            </div>
            {d.sub && <div className="ch-ranked-sub">{d.sub}</div>}
          </li>
        );
      })}
    </ul>
  );
}

/** Card wrapper used around every chart so all dashboards look the same. */
export function ChartPanel({ title, subtitle, actions, footer, children, className = '' }) {
  return (
    <div className={`chart-card ${className}`}>
      <div className="chart-card-head">
        <div>
          <h3 className="chart-card-title">{title}</h3>
          {subtitle && <p className="chart-card-sub">{subtitle}</p>}
        </div>
        {actions && <div className="chart-card-actions">{actions}</div>}
      </div>
      <div className="chart-card-body">{children}</div>
      {footer && <div className="chart-card-foot">{footer}</div>}
    </div>
  );
}

/** Group an array into [{label, value}] sorted desc. getKey -> label, getValue -> number to add (default 1). */
export function groupTotals(items = [], getKey, getValue = () => 1) {
  const map = new Map();
  items.forEach((it) => {
    const key = getKey(it);
    if (!key) return;
    map.set(key, (map.get(key) || 0) + (Number(getValue(it)) || 0));
  });
  return [...map.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

/** Last N calendar months as [{ key: '2026-12', label: 'Dec 26' }] ending with the current month. */
export function lastMonths(n = 6, now = new Date(), locale = 'en-IN') {
  const out = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: `${d.toLocaleString(locale, { month: 'short' })} ${String(d.getFullYear()).slice(2)}`,
    });
  }
  return out;
}

export const monthKey = (dateLike) => {
  const d = new Date(dateLike);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export default { DonutChart, ColumnChart, TrendChart, RankedBars, ChartEmpty, ChartPanel };
