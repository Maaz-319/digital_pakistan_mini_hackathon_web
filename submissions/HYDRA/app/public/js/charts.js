'use strict';

import { escapeHtml } from './utils.js';

export const CHART_COLORS = [
  '#0b5c46', '#d9a441', '#2f5f8a', '#b4452f', '#1b9974',
  '#8f6420', '#5c6f66', '#7a4f8a', '#a05a2c', '#3f6d5b',
];

const compactNumber = (value) => {
  const number = Number(value) || 0;
  const abs = Math.abs(number);
  if (abs >= 1_000_000_000) return `${(number / 1_000_000_000).toFixed(1)}B`;
  if (abs >= 1_000_000) return `${(number / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${(number / 1_000).toFixed(0)}k`;
  return String(Math.round(number));
};

const legendHtml = (series) =>
  `<ul class="chart-legend" aria-hidden="true">${series
    .map(
      (item) =>
        `<li><span class="legend-swatch" style="background:${item.color}"></span>${escapeHtml(item.name)}</li>`
    )
    .join('')}</ul>`;

/**
 * Grouped bar chart from real values.
 * groups: [{ label, values: [number, ...] }]
 * series: [{ name, color }]
 */
export function groupedBarChart({ groups = [], series = [], height = 240, ariaLabel = 'Bar chart', formatValue = compactNumber }) {
  const values = groups.flatMap((group) => group.values.map((value) => Number(value) || 0));
  const maxValue = Math.max(0, ...values);
  if (groups.length === 0 || maxValue <= 0 || series.length === 0) return '';

  const width = 680;
  const margin = { top: 16, right: 12, bottom: 38, left: 56 };
  const innerW = width - margin.left - margin.right;
  const innerH = height - margin.top - margin.bottom;
  const niceStep = niceNumber(maxValue / 4);
  const axisMax = niceStep * 4;

  const groupWidth = innerW / groups.length;
  const barGap = 4;
  const barWidth = Math.max(4, (groupWidth * 0.62 - barGap * (series.length - 1)) / series.length);

  const gridLines = Array.from({ length: 5 }, (_, index) => {
    const value = niceStep * index;
    const y = margin.top + innerH - (value / axisMax) * innerH;
    return `<line x1="${margin.left}" y1="${y}" x2="${width - margin.right}" y2="${y}" class="chart-grid"/>
      <text x="${margin.left - 8}" y="${y + 3}" class="chart-axis-label" text-anchor="end">${escapeHtml(formatValue(value))}</text>`;
  }).join('');

  const bars = groups
    .map((group, groupIndex) => {
      const groupCenter = margin.left + groupWidth * groupIndex + groupWidth / 2;
      const totalBarsWidth = barWidth * series.length + barGap * (series.length - 1);
      const startX = groupCenter - totalBarsWidth / 2;
      const rects = group.values
        .map((value, seriesIndex) => {
          const number = Math.max(0, Number(value) || 0);
          const barHeight = (number / axisMax) * innerH;
          const x = startX + seriesIndex * (barWidth + barGap);
          const y = margin.top + innerH - barHeight;
          const color = series[seriesIndex]?.color || CHART_COLORS[seriesIndex % CHART_COLORS.length];
          const name = series[seriesIndex]?.name || '';
          return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barWidth.toFixed(1)}" height="${barHeight.toFixed(1)}" rx="2.5" fill="${color}" opacity="0.92">
            <title>${escapeHtml(`${group.label} · ${name}: ${formatValue(number)}`)}</title>
          </rect>`;
        })
        .join('');
      const label = escapeHtml(String(group.label));
      return `${rects}<text x="${groupCenter}" y="${height - 14}" class="chart-axis-label" text-anchor="middle">${label}</text>`;
    })
    .join('');

  return `<div class="chart-block">
    ${legendHtml(series)}
    <svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(ariaLabel)}" preserveAspectRatio="xMidYMid meet">
      <title>${escapeHtml(ariaLabel)}</title>
      ${gridLines}
      ${bars}
    </svg>
  </div>`;
}

/** Donut chart. items: [{ label, value, color? }] */
export function donutChart({ items = [], size = 188, thickness = 24, ariaLabel = 'Breakdown', formatValue = compactNumber }) {
  const valid = items.filter((item) => Number(item.value) > 0);
  if (valid.length === 0) return '';
  const total = valid.reduce((sum, item) => sum + Number(item.value), 0);
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  const segments = valid
    .map((item, index) => {
      const fraction = Number(item.value) / total;
      const length = fraction * circumference;
      const color = item.color || CHART_COLORS[index % CHART_COLORS.length];
      const segment = `<circle cx="${size / 2}" cy="${size / 2}" r="${radius}"
        fill="none" stroke="${color}" stroke-width="${thickness}"
        stroke-dasharray="${length.toFixed(2)} ${(circumference - length).toFixed(2)}"
        stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${size / 2} ${size / 2})">
        <title>${escapeHtml(`${item.label}: ${formatValue(item.value)} (${Math.round(fraction * 100)}%)`)}</title>
      </circle>`;
      offset += length;
      return segment;
    })
    .join('');

  const legend = valid
    .map(
      (item, index) => `<li>
        <span class="legend-swatch" style="background:${item.color || CHART_COLORS[index % CHART_COLORS.length]}"></span>
        <span class="donut-legend-label">${escapeHtml(item.label)}</span>
        <span class="donut-legend-value">${escapeHtml(formatValue(item.value))}</span>
      </li>`
    )
    .join('');

  return `<div class="donut-wrap">
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${escapeHtml(ariaLabel)}">
      <title>${escapeHtml(ariaLabel)}</title>
      <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="var(--canvas-deep)" stroke-width="${thickness}"/>
      ${segments}
    </svg>
    <ul class="donut-legend">${legend}</ul>
  </div>`;
}

/** Line chart. points: [{ label, value }] */
export function lineChart({ points = [], height = 210, ariaLabel = 'Trend', formatValue = compactNumber }) {
  const values = points.map((point) => Number(point.value) || 0);
  if (points.length === 0) return '';
  const minValue = Math.min(0, ...values);
  const maxValue = Math.max(0, ...values);
  if (minValue === 0 && maxValue === 0) return '';

  const width = 680;
  const margin = { top: 16, right: 16, bottom: 34, left: 56 };
  const innerW = width - margin.left - margin.right;
  const innerH = height - margin.top - margin.bottom;
  const span = maxValue - minValue || 1;
  const x = (index) => margin.left + (points.length === 1 ? innerW / 2 : (index / (points.length - 1)) * innerW);
  const y = (value) => margin.top + innerH - ((value - minValue) / span) * innerH;

  const coords = points.map((point, index) => ({ ...point, x: x(index), y: y(Number(point.value) || 0) }));
  const path = coords.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(' ');
  const area = `${path} L${coords[coords.length - 1].x.toFixed(1)},${(margin.top + innerH).toFixed(1)} L${coords[0].x.toFixed(1)},${(margin.top + innerH).toFixed(1)} Z`;

  const zeroY = y(0);
  const ticks = [minValue, minValue + span / 2, maxValue].map((value) => {
    const tickY = y(value);
    return `<line x1="${margin.left}" y1="${tickY}" x2="${width - margin.right}" y2="${tickY}" class="chart-grid"/>
      <text x="${margin.left - 8}" y="${tickY + 3}" class="chart-axis-label" text-anchor="end">${escapeHtml(formatValue(value))}</text>`;
  }).join('');

  const dots = coords
    .map(
      (point) => `<circle cx="${point.x.toFixed(1)}" cy="${point.y.toFixed(1)}" r="3.2" fill="var(--brand-700)" stroke="#fff" stroke-width="1.5">
        <title>${escapeHtml(`${point.label}: ${formatValue(point.value)}`)}</title>
      </circle>`
    )
    .join('');

  const labels = coords
    .map((point, index) => {
      if (points.length > 8 && index % 2 !== 0 && index !== points.length - 1) return '';
      return `<text x="${point.x.toFixed(1)}" y="${height - 12}" class="chart-axis-label" text-anchor="middle">${escapeHtml(point.label)}</text>`;
    })
    .join('');

  return `<svg class="chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeHtml(ariaLabel)}" preserveAspectRatio="xMidYMid meet">
    <title>${escapeHtml(ariaLabel)}</title>
    ${ticks}
    ${minValue < 0 ? `<line x1="${margin.left}" y1="${zeroY}" x2="${width - margin.right}" y2="${zeroY}" class="chart-zero"/>` : ''}
    <path d="${area}" fill="var(--brand-700)" opacity="0.08"/>
    <path d="${path}" fill="none" stroke="var(--brand-700)" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
    ${dots}
    ${labels}
  </svg>`;
}

/** Horizontal comparison bars. items: [{ label, value, meta? }] */
export function rankBars({ items = [], formatValue = compactNumber, ariaLabel = 'Ranking' }) {
  const valid = items.filter((item) => Number(item.value) > 0);
  if (valid.length === 0) return '';
  const max = Math.max(...valid.map((item) => Number(item.value)));
  return `<div class="rank-bars" role="img" aria-label="${escapeHtml(ariaLabel)}">
    ${valid
      .map(
        (item, index) => `<div class="rank-row">
          <span class="rank-label">${escapeHtml(item.label)}</span>
          <span class="rank-track"><span class="rank-fill" style="width:${((Number(item.value) / max) * 100).toFixed(1)}%;background:${CHART_COLORS[index % CHART_COLORS.length]}"></span></span>
          <span class="rank-value">${escapeHtml(item.meta || formatValue(item.value))}</span>
        </div>`
      )
      .join('')}
  </div>`;
}

function niceNumber(value) {
  if (!Number.isFinite(value) || value <= 0) return 1;
  const exponent = Math.floor(Math.log10(value));
  const fraction = value / 10 ** exponent;
  let niceFraction;
  if (fraction <= 1) niceFraction = 1;
  else if (fraction <= 2) niceFraction = 2;
  else if (fraction <= 5) niceFraction = 5;
  else niceFraction = 10;
  return niceFraction * 10 ** exponent;
}
