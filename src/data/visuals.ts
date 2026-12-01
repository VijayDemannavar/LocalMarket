/**
 * Generates crisp, reliable, zero-network-failure SVG data URLs
 * for shop logos, shop banners, and product image galleries.
 */
function encodeSvg(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const PALETTES: Record<string, [string, string, string]> = {
  groceries: ['#059669', '#10b981', '#ecfdf5'],
  'bakery-sweets': ['#d97706', '#f59e0b', '#fffbeb'],
  'fashion-apparel': ['#1d4ed8', '#3b82f6', '#eff6ff'],
  electronics: ['#0f172a', '#334155', '#f1f5f9'],
  'home-kitchen': ['#0284c7', '#38bdf8', '#f0f9ff'],
  'health-wellness': ['#0d9488', '#2dd4bf', '#f0fdfa'],
  'books-stationery': ['#4338ca', '#6366f1', '#eef2ff'],
  'handmade-crafts': ['#b45309', '#f97316', '#fff7ed'],
  'sports-fitness': ['#dc2626', '#f87171', '#fef2f2'],
  'pet-care': ['#7c3aed', '#a78bfa', '#f5f3ff'],
};

function getInitials(label: string): string {
  return label
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
}

export function makeShopLogo(name: string, categorySlug: string): string {
  const [c1, c2] = PALETTES[categorySlug] ?? ['#1d4ed8', '#3b82f6', '#eff6ff'];
  const initials = getInitials(name);
  return encodeSvg(
    `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${c1}"/>
          <stop offset="100%" stop-color="${c2}"/>
        </linearGradient>
      </defs>
      <rect width="160" height="160" rx="28" fill="url(#g)"/>
      <circle cx="132" cy="28" r="34" fill="rgba(255,255,255,0.14)"/>
      <circle cx="24" cy="140" r="24" fill="rgba(255,255,255,0.1)"/>
      <text x="80" y="94" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif" font-size="52" font-weight="800">${initials}</text>
    </svg>`
  );
}

export function makeShopBanner(name: string, categorySlug: string): string {
  const [c1, c2] = PALETTES[categorySlug] ?? ['#1e3a8a', '#3b82f6', '#eff6ff'];
  const safeName = name.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return encodeSvg(
    `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="320" viewBox="0 0 960 320">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${c1}"/>
          <stop offset="100%" stop-color="${c2}"/>
        </linearGradient>
      </defs>
      <rect width="960" height="320" fill="url(#bg)"/>
      <circle cx="840" cy="70" r="140" fill="rgba(255,255,255,0.1)"/>
      <circle cx="120" cy="280" r="110" fill="rgba(255,255,255,0.08)"/>
      <text x="480" y="170" text-anchor="middle" fill="rgba(255,255,255,0.22)" font-family="system-ui, sans-serif" font-size="48" font-weight="800">${safeName}</text>
    </svg>`
  );
}

export function makeProductVisual(
  productName: string,
  categorySlug: string,
  variantIndex = 0,
  subtitle?: string
): string {
  const [c1, c2, bg] = PALETTES[categorySlug] ?? ['#1d4ed8', '#3b82f6', '#eff6ff'];
  const initials = getInitials(productName);
  const safeShort = (subtitle ?? productName.slice(0, 22))
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;');
  const cx = 120 + (variantIndex % 3) * 80;
  return encodeSvg(
    `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360" viewBox="0 0 480 360">
      <defs>
        <linearGradient id="pg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${c1}"/>
          <stop offset="100%" stop-color="${c2}"/>
        </linearGradient>
      </defs>
      <rect width="480" height="360" fill="${bg}"/>
      <circle cx="${cx}" cy="90" r="110" fill="${c2}" fill-opacity="0.12"/>
      <rect x="145" y="70" width="190" height="175" rx="28" fill="url(#pg)"/>
      <text x="240" y="174" text-anchor="middle" fill="#ffffff" font-family="system-ui, sans-serif" font-size="54" font-weight="800">${initials}</text>
      <text x="240" y="295" text-anchor="middle" fill="#0f172a" font-family="system-ui, sans-serif" font-size="19" font-weight="700">${safeShort}</text>
    </svg>`
  );
}

export function makeProductGallery(
  productName: string,
  categorySlug: string,
  brand: string,
  idx: number
): string[] {
  return [
    makeProductVisual(productName, categorySlug, idx),
    makeProductVisual(productName, categorySlug, idx + 1, `${brand} • Detail View`),
    makeProductVisual(productName, categorySlug, idx + 2, `${brand} • Packaging`),
  ];
}
