import type { Category } from '../../domain/types'

function svgUri(label: string, bg: string, fg: string): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200">` +
    `<rect width="320" height="200" fill="${bg}"/>` +
    `<rect x="14" y="14" width="292" height="172" rx="12" fill="none" stroke="${fg}" stroke-width="3" stroke-dasharray="8 6"/>` +
    `<text x="160" y="92" text-anchor="middle" font-family="sans-serif" font-size="22" font-weight="700" fill="${fg}">${label}</text>` +
    `<text x="160" y="124" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="700" fill="${fg}">SAMPLE PHOTO</text>` +
    `</svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

export const samplePhotos: Record<Category, string> = {
  sewage: svgUri('SEWAGE / DRAIN', '#e0f2fe', '#075985'),
  garbage: svgUri('GARBAGE PILE', '#fef3c7', '#92400e'),
  streetlight: svgUri('STREET LIGHT', '#ede9fe', '#5b21b6'),
  road: svgUri('ROAD REPAIR', '#fee2e2', '#991b1b'),
  water_power: svgUri('WATER / POWER', '#dcfce7', '#166534'),
}
