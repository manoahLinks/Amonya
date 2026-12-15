/**
 * The green · white · red sash across the hero, waving like a flag.
 *
 * Drawn as ONE continuous SVG ribbon (no slices, so no seams). The ribbon's edges follow
 * a sine wave that repeats every WAVELENGTH units; the shape is drawn one wavelength longer
 * than the visible window and slides left by exactly one wavelength on a loop, so the wave
 * travels seamlessly. Light/shade bands move with it to suggest folds. Stops under "reduce motion".
 */

const W = 640; // visible width (viewBox units)
const H = 72; // visible height
const WAVELENGTH = 213; // W / 3, so three ripples are visible
const AMP = 7; // wave height
const THICKNESS = 50;
const STEP = 4;

// Stripe bands as fractions of the ribbon's thickness, top to bottom.
const BANDS: [number, number, string][] = [
  [0, 0.22, "var(--color-accent)"],
  [0.22, 0.34, "#ffffff"],
  [0.34, 0.66, "var(--color-brand)"],
  [0.66, 0.78, "#ffffff"],
  [0.78, 1, "var(--color-accent)"],
];

const centre = H / 2;
const top = centre - THICKNESS / 2;
const wave = (x: number) => AMP * Math.sin((2 * Math.PI * x) / WAVELENGTH);

function bandPath(from: number, to: number) {
  const y1 = top + from * THICKNESS;
  const y2 = top + to * THICKNESS;
  const xs: number[] = [];
  for (let x = 0; x <= W + WAVELENGTH + STEP; x += STEP) xs.push(x);
  const upper = xs.map((x, i) => `${i ? "L" : "M"}${x} ${(y1 + wave(x)).toFixed(2)}`).join(" ");
  const lower = [...xs].reverse().map((x) => `L${x} ${(y2 + wave(x)).toFixed(2)}`).join(" ");
  return `${upper} ${lower} Z`;
}

const PATHS = BANDS.map(([from, to, fill]) => ({ d: bandPath(from, to), fill }));
const OUTLINE = bandPath(0, 1);

export function HeroFlag() {
  return (
    <div className="hero-sash" aria-hidden>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-full w-full overflow-hidden">
        <defs>
          <clipPath id="flag-outline">
            <path d={OUTLINE} />
          </clipPath>
          {/* Light on the rising slope, shade on the falling slope: repeats with the wave. */}
          <linearGradient id="flag-shade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={WAVELENGTH} y2="0" spreadMethod="repeat">
            <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
            <stop offset="0.25" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#000" stopOpacity="0.18" />
            <stop offset="0.75" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#fff" stopOpacity="0.16" />
          </linearGradient>
        </defs>
        <g className="flag-move">
          {PATHS.map((p, i) => (
            <path key={i} d={p.d} fill={p.fill} />
          ))}
          <rect x="0" y="0" width={W + WAVELENGTH} height={H} fill="url(#flag-shade)" clipPath="url(#flag-outline)" />
        </g>
      </svg>
    </div>
  );
}

