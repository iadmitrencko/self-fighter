// The kit of the pictures of the journey «Січ» (§24.5), which `make journey` draws (journey.mjs): the
// ridges, forests, banners, fires, smoke and mist of the scenes, the people of the bands, their
// horses and their wolves, and the way a scene becomes WebP. The people are the photos of the ranks
// cut out of their studio (cossacks/*.png) as silhouettes lit from behind, or figures put together
// limb by limb when they need a pose the photos do not have.
import { readFileSync } from 'node:fs';

// The size of the picture being drawn: every helper fills it. A scene sets it with `canvas`.
export let W = 1200;
export let H = 800;

export function canvas(width, height) {
  W = width;
  H = height;
}

export const LOOKS = ['recruit', 'cossack', 'officer', 'general', 'hetman'];
const figures = Object.fromEntries(
  LOOKS.map((look) => [look, `data:image/png;base64,${readFileSync(new URL(`../cossacks/${look}.png`, import.meta.url), 'base64')}`]),
);
// The size of every cut-out, to stand it on its soles.
export const SIZES = { recruit: [286, 783], cossack: [298, 792], officer: [286, 797], general: [304, 799], hetman: [358, 870] };
// Where the eyes of every look are in its cut-out, for the eyes that burn in the dark.
export const EYES = {
  recruit: [[136, 52], [162.5, 52]],
  cossack: [[139, 51], [166, 51]],
  officer: [[127.5, 52.5], [154, 52.5]],
  general: [[131, 52.5], [159.5, 52.5]],
  hetman: [[160.5, 115], [189, 114.5]],
};

// A seeded random: every run draws the same scenes.
export function random(seed) {
  let s = seed >>> 0;

  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const f = (n) => Math.round(n * 10) / 10;
export const between = (rnd, a, b) => a + (b - a) * rnd();

// A ridge of hills or a line of the horizon, uneven as land is: midpoint displacement from one side
// to the other, filled down to the bottom of the picture.
export function ridge(rnd, { y, amp, rough = 0.52, step = 10, from = -40, to = W + 40, bottom = H + 40 }) {
  let points = [
    [from, y + (rnd() - 0.5) * amp],
    [to, y + (rnd() - 0.5) * amp],
  ];
  let reach = amp;

  while ((to - from) / (points.length - 1) > step) {
    const next = [];

    for (let i = 0; i < points.length - 1; i += 1) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[i + 1];
      next.push(points[i], [(x1 + x2) / 2, (y1 + y2) / 2 + (rnd() - 0.5) * reach]);
    }
    next.push(points.at(-1));
    points = next;
    reach *= rough;
  }

  return `M${from} ${bottom} ${points.map(([x, py]) => `L${f(x)} ${f(py)}`).join(' ')} L${to} ${bottom}Z`;
}

// A hill as a smooth curve through the given points, filled down.
export function hill(points, bottom = H + 40) {
  const [first, ...rest] = points;
  let d = `M${first[0]} ${bottom} L${first[0]} ${first[1]}`;

  for (let i = 0; i < rest.length; i += 1) {
    const [x0, y0] = i === 0 ? first : rest[i - 1];
    const [x1, y1] = rest[i];
    const mx = (x0 + x1) / 2;
    d += ` C${f(mx)} ${f(y0)} ${f(mx)} ${f(y1)} ${f(x1)} ${f(y1)}`;
  }

  return `${d} L${rest.at(-1)[0]} ${bottom}Z`;
}

// A spruce of the forest: tiers of ragged boughs narrowing to its tip.
export function spruce(rnd, x, base, height, width) {
  const levels = 10 + Math.floor(rnd() * 5);
  const left = [];
  const right = [];

  for (let i = 0; i <= levels; i += 1) {
    const t = i / levels;
    const py = base - height * 0.06 - t * height * 0.9;
    const half = width * (1 - t) ** 1.05;
    const droop = height * 0.022;
    left.push(`L${f(x - half * between(rnd, 0.8, 1.08))} ${f(py + droop)} L${f(x - half * 0.38)} ${f(py - height * 0.028)}`);
    right.unshift(`L${f(x + half * 0.38)} ${f(py - height * 0.028)} L${f(x + half * between(rnd, 0.8, 1.08))} ${f(py + droop)}`);
  }

  return `M${f(x - width * 0.06)} ${base} ${left.join(' ')} L${f(x)} ${f(base - height)} ${right.join(' ')} L${f(x + width * 0.06)} ${base}Z`;
}

// A bird of the band: a raven in flight, wings up or down.
export function raven(x, y, size, up) {
  const s = size;
  const wing = up ? -0.55 : 0.25;

  return (
    `M${f(x)} ${f(y)} ` +
    `C${f(x - s * 0.35)} ${f(y + s * wing * 0.6)} ${f(x - s * 0.75)} ${f(y + s * wing)} ${f(x - s)} ${f(y + s * wing * 0.7)} ` +
    `C${f(x - s * 0.62)} ${f(y + s * wing * 0.35 + s * 0.12)} ${f(x - s * 0.3)} ${f(y + s * 0.14)} ${f(x - s * 0.08)} ${f(y + s * 0.2)} ` +
    `L${f(x - s * 0.2)} ${f(y + s * 0.42)} L${f(x)} ${f(y + s * 0.3)} L${f(x + s * 0.2)} ${f(y + s * 0.42)} L${f(x + s * 0.08)} ${f(y + s * 0.2)} ` +
    `C${f(x + s * 0.3)} ${f(y + s * 0.14)} ${f(x + s * 0.62)} ${f(y + s * wing * 0.35 + s * 0.12)} ${f(x + s)} ${f(y + s * wing * 0.7)} ` +
    `C${f(x + s * 0.75)} ${f(y + s * wing)} ${f(x + s * 0.35)} ${f(y + s * wing * 0.6)} ${f(x)} ${f(y)}Z`
  );
}

// A banner on its pole, blown to one side: its far edge torn when `torn`.
export function banner(rnd, { x, top, pole, length, depth, wind = 1, torn = false }) {
  const end = x + length * wind;
  const sag = depth * 0.18;
  const tears = [];
  const steps = torn ? 7 : 1;

  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const py = top + sag + t * depth;
    const cut = torn && i > 0 && i < steps ? between(rnd, 0.06, 0.24) * length * wind : 0;
    tears.push(`L${f(end - cut)} ${f(py + (i % 2 === 0 ? 0 : between(rnd, -6, 6)))}`);
  }

  return {
    pole: `M${x} ${top - 8} L${x} ${top + pole}`,
    cloth:
      `M${x} ${top} C${f(x + length * 0.3 * wind)} ${f(top - depth * 0.16)} ${f(x + length * 0.62 * wind)} ${f(top + depth * 0.2)} ${f(end)} ${f(top + sag)} ` +
      `${tears.join(' ')} ` +
      `C${f(x + length * 0.62 * wind)} ${f(top + depth * 1.18)} ${f(x + length * 0.3 * wind)} ${f(top + depth * 0.82)} ${x} ${f(top + depth)}Z`,
  };
}

// Flames of a fire: tongues of a gradient from white heat to red, under a wide glow.
export function fire(rnd, id, { x, y, size, glow = 1 }) {
  const tongues = [];

  for (let i = 0; i < 14; i += 1) {
    const dx = between(rnd, -0.6, 0.6) * size;
    const h = size * between(rnd, 0.7, 2.3) * (1 - Math.abs(dx) / size * 0.6);
    const w = size * between(rnd, 0.16, 0.34);
    const lean = between(rnd, -0.3, 0.3) * h;
    tongues.push(
      `<path d="M${f(x + dx - w)} ${f(y)} C${f(x + dx - w)} ${f(y - h * 0.45)} ${f(x + dx + lean - w * 0.2)} ${f(y - h * 0.7)} ${f(x + dx + lean)} ${f(y - h)} ` +
        `C${f(x + dx + lean + w * 0.2)} ${f(y - h * 0.7)} ${f(x + dx + w)} ${f(y - h * 0.45)} ${f(x + dx + w)} ${f(y)}Z" fill="url(#${id}-flame)" opacity="${f(between(rnd, 0.75, 1))}"/>`,
    );
  }

  // The tongues licked into a living shape by the heat, the white core over them.
  return (
    `<circle cx="${x}" cy="${f(y - size * 0.6)}" r="${f(size * 6 * glow)}" fill="url(#${id}-glow)" style="mix-blend-mode:screen"/>` +
    `<circle cx="${x}" cy="${f(y - size * 0.6)}" r="${f(size * 2.2 * glow)}" fill="url(#${id}-glow)" style="mix-blend-mode:screen"/>` +
    `<g filter="url(#${id}-flicker)">${tongues.join('')}</g>` +
    `<ellipse cx="${x}" cy="${f(y - size * 0.3)}" rx="${f(size * 0.42)}" ry="${f(size * 0.36)}" fill="#fff6d6" opacity=".75" filter="url(#${id}-core)"/>`
  );
}

// The defs of fire every scene with flames shares.
export function fireDefs(id) {
  return (
    `<linearGradient id="${id}-flame" x1="0" y1="1" x2="0" y2="0">` +
    `<stop offset="0" stop-color="#fff3c4"/><stop offset=".3" stop-color="#ffc35a"/><stop offset=".65" stop-color="#ef6a1f"/><stop offset="1" stop-color="#b3261a" stop-opacity="0"/>` +
    `</linearGradient>` +
    `<radialGradient id="${id}-glow"><stop offset="0" stop-color="#ffb352" stop-opacity=".55"/><stop offset=".4" stop-color="#e8622a" stop-opacity=".22"/><stop offset="1" stop-color="#e8622a" stop-opacity="0"/></radialGradient>` +
    `<filter id="${id}-flicker" x="-40%" y="-60%" width="180%" height="200%"><feTurbulence type="fractalNoise" baseFrequency="0.06 0.035" numOctaves="3" seed="8" result="n"/>` +
    `<feDisplacementMap in="SourceGraphic" in2="n" scale="18" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="0.9" result="b"/>` +
    `<feMerge><feMergeNode in="b"/><feMergeNode in="b"/></feMerge></filter>` +
    `<filter id="${id}-core" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>`
  );
}

// Embers carried up by the heat of a fire.
export function embers(rnd, { x, y, spread, rise, count }) {
  const sparks = [];

  for (let i = 0; i < count; i += 1) {
    const px = x + between(rnd, -spread, spread) * (0.4 + rnd());
    const py = y - rnd() ** 0.7 * rise;
    const r = between(rnd, 0.8, 2.6);
    sparks.push(`<circle cx="${f(px)}" cy="${f(py)}" r="${f(r)}" fill="#ffcf7a" opacity="${f(between(rnd, 0.35, 0.95))}"/>`);
  }

  return `<g filter="url(#soft-glow)">${sparks.join('')}</g>`;
}

// Filters every scene shares: clouds and smoke of noise, a soft glow, and the people of the band as
// silhouettes, lit at one edge by the light behind them.
export function sharedDefs({ rim, rimLeft = false }) {
  const [r, g, b] = rim;
  const dx = rimLeft ? 3 : -3;

  return (
    `<filter id="soft-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>` +
    `<filter id="blur-2"><feGaussianBlur stdDeviation="2"/></filter>` +
    `<filter id="blur-6" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter>` +
    `<filter id="blur-16" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="16"/></filter>` +
    silhouetteFilter('silhouette', { rim, dx, strength: 0.95 }) +
    silhouetteFilter('crowd', { rim, dx, strength: 0.5 })
  );
}

// A cut-out as a dark silhouette with the light behind it on the edge it turns to: the alpha is made
// hard first, so the soft edge of the cut-out leaves no outline all around.
export function silhouetteFilter(id, { rim: [r, g, b], dx, strength }) {
  return (
    `<filter id="${id}" color-interpolation-filters="sRGB">` +
    `<feComponentTransfer in="SourceAlpha" result="hard"><feFuncA type="linear" slope="2.2" intercept="-0.6"/></feComponentTransfer>` +
    `<feColorMatrix in="hard" type="matrix" values="0 0 0 0 0.035  0 0 0 0 0.03  0 0 0 0 0.032  0 0 0 1 0" result="dark"/>` +
    `<feOffset in="hard" dx="${dx}" dy="-1.5" result="shifted"/>` +
    `<feComposite in="hard" in2="shifted" operator="out" result="edge"/>` +
    `<feColorMatrix in="edge" type="matrix" values="0 0 0 0 ${r}  0 0 0 0 ${g}  0 0 0 0 ${b}  0 0 0 ${strength} 0" result="lit"/>` +
    `<feGaussianBlur in="lit" stdDeviation="0.7" result="rim"/>` +
    `<feComposite in="rim" in2="hard" operator="in" result="inside"/>` +
    `<feMerge><feMergeNode in="dark"/><feMergeNode in="inside"/></feMerge>` +
    `</filter>`
  );
}

// Clouds or smoke of fractal noise, in a colour, shaped by a mask.
export function noiseLayer({ id, seed, frequency, octaves = 4, color, opacity, mask, contrast = 2.2 }) {
  return (
    `<filter id="${id}-f" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">` +
    `<feTurbulence type="fractalNoise" baseFrequency="${frequency}" numOctaves="${octaves}" seed="${seed}" result="n"/>` +
    `<feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${contrast} 0 0 0 ${f(-contrast * 0.42)}" result="a"/>` +
    `<feFlood flood-color="${color}" result="c"/><feComposite in="c" in2="a" operator="in"/>` +
    `</filter>` +
    `<rect x="0" y="0" width="${W}" height="${H}" filter="url(#${id}-f)" mask="url(#${mask})" opacity="${opacity}"/>`
  );
}

// A person of the band: a cut-out of a look, `height` tall, its soles at x, y, turned when `flip`.
export function person(look, { x, y, height, flip = false, filter = 'silhouette' }) {
  const [w, h] = SIZES[look];
  const width = (w * height) / h;
  const place = flip ? `translate(${f(x + width / 2)} ${f(y - height)}) scale(-1 1)` : `translate(${f(x - width / 2)} ${f(y - height)})`;

  return `<g transform="${place}" filter="url(#${filter})"><use href="#${look}" width="${f(width)}" height="${f(height)}"/></g>`;
}

// The cut-outs once in the defs, so every person uses them.
export function people() {
  return LOOKS.map((look) => {
    const [w, h] = SIZES[look];

    return `<symbol id="${look}" viewBox="0 0 ${w} ${h}"><image href="${figures[look]}" width="${w}" height="${h}"/></symbol>`;
  }).join('');
}

// The lumps and streaks of earth, grass or bark over a shape: noise laid over it, lighter and darker.
export function texture({ id, seed, frequency, shape, opacity = 0.35, octaves = 3 }) {
  return (
    `<filter id="${id}-t" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">` +
    `<feTurbulence type="fractalNoise" baseFrequency="${frequency}" numOctaves="${octaves}" seed="${seed}"/>` +
    `<feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0 1" result="base"/>` +
    `<feTurbulence type="fractalNoise" baseFrequency="${frequency}" numOctaves="${octaves}" seed="${seed}"/>` +
    `<feColorMatrix type="saturate" values="0"/>` +
    `</filter>` +
    `<clipPath id="${id}-clip"><path d="${shape}"/></clipPath>` +
    `<rect width="${W}" height="${H}" filter="url(#${id}-t)" clip-path="url(#${id}-clip)" style="mix-blend-mode:overlay" opacity="${opacity}"/>`
  );
}

// Tufts of dry grass along the edge of the near ground.
export function tufts(rnd, { from, to, y, height, count, color }) {
  const blades = [];

  for (let i = 0; i < count; i += 1) {
    const x = between(rnd, from, to);
    const base = y + between(rnd, -6, 10);
    const h = height * between(rnd, 0.5, 1.2);

    for (let b = 0; b < 4; b += 1) {
      const lean = between(rnd, -0.5, 0.5) * h;
      blades.push(`M${f(x + b * 2)} ${f(base)} q${f(lean * 0.3)} ${f(-h * 0.6)} ${f(lean)} ${f(-h)}`);
    }
  }

  return `<path d="${blades.join(' ')}" stroke="${color}" stroke-width="2.2" stroke-linecap="round" fill="none"/>`;
}

// A limb of an animal or a man: a smooth line through its joints, each [x, y, width], as a filled
// outline whose ends round outwards.
export function limb(joints, samples = 10) {
  const centre = [];

  for (let i = 0; i < joints.length - 1; i += 1) {
    const p0 = joints[Math.max(0, i - 1)];
    const p1 = joints[i];
    const p2 = joints[i + 1];
    const p3 = joints[Math.min(joints.length - 1, i + 2)];

    for (let step = 0; step < samples; step += 1) {
      const t = step / samples;
      const at = (k) =>
        0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t * t * t);
      centre.push([at(0), at(1), p1[2] + (p2[2] - p1[2]) * t]);
    }
  }
  centre.push(joints.at(-1));
  const left = [];
  const right = [];

  for (let i = 0; i < centre.length; i += 1) {
    const [x, y, w] = centre[i];
    const [ax, ay] = centre[Math.max(0, i - 1)];
    const [bx, by] = centre[Math.min(centre.length - 1, i + 1)];
    const length = Math.hypot(bx - ax, by - ay) || 1;
    const nx = -(by - ay) / length;
    const ny = (bx - ax) / length;
    left.push([x + (nx * w) / 2, y + (ny * w) / 2]);
    right.push([x - (nx * w) / 2, y - (ny * w) / 2]);
  }
  const tip = (point, from, w) => {
    const length = Math.hypot(point[0] - from[0], point[1] - from[1]) || 1;

    return [point[0] + ((point[0] - from[0]) / length) * w * 0.7, point[1] + ((point[1] - from[1]) / length) * w * 0.7];
  };
  const head = tip(centre.at(-1), centre.at(-2), centre.at(-1)[2]);
  const tail = tip(centre[0], centre[1], centre[0][2]);
  const back = [...right].reverse();

  return (
    `M${left.map(([x, y]) => `${f(x)} ${f(y)}`).join(' L')} Q${f(head[0])} ${f(head[1])} ${f(back[0][0])} ${f(back[0][1])} ` +
    `L${back.map(([x, y]) => `${f(x)} ${f(y)}`).join(' L')} Q${f(tail[0])} ${f(tail[1])} ${f(left[0][0])} ${f(left[0][1])}Z`
  );
}

// An ellipse as path data.
export function oval(cx, cy, rx, ry) {
  return `M${f(cx - rx)} ${f(cy)} A${f(rx)} ${f(ry)} 0 1 0 ${f(cx + rx)} ${f(cy)} A${f(rx)} ${f(ry)} 0 1 0 ${f(cx - rx)} ${f(cy)}Z`;
}

// The parts of a figure drawn one by one, each outlined in its own colour, so no seam shows where
// they meet and none cuts into another.
export function parts(list, color, attributes = '') {
  return `<g fill="${color}" stroke="${color}" stroke-width="1.6" stroke-linejoin="round" ${attributes}>${list.map((d) => `<path d="${d}"/>`).join('')}</g>`;
}

// A horse at a gallop facing left, its planted hind hoof near y = 0, about 280 to its ears: the masses
// of the chest, the barrel and the quarters, the arched neck and the head stretched forward, the
// leading foreleg reaching out, the other folded, one hind leg driving back, one planted under.
export const HORSE = [
  oval(-30, -140, 44, 40),
  oval(32, -138, 76, 36),
  oval(100, -146, 46, 38),
  limb([[-4, -146, 88], [-36, -190, 64], [-70, -224, 48], [-94, -244, 40]]),
  oval(-40, -196, 22, 26),
  limb([[-96, -248, 42], [-118, -234, 34], [-140, -218, 26], [-156, -207, 21]]),
  oval(-108, -234, 22, 18),
  oval(-155, -206, 8, 8),
  'M-94 -258 L-90 -278 L-84 -256Z M-102 -256 L-100 -274 L-94 -256Z',
  limb([[-48, -128, 36], [-64, -100, 24], [-102, -78, 15], [-130, -62, 12], [-142, -55, 15]]),
  limb([[-22, -124, 34], [-26, -96, 22], [-42, -66, 14], [-22, -50, 11], [-10, -54, 14]]),
  limb([[98, -140, 60], [124, -104, 32], [150, -82, 17], [176, -62, 12], [190, -52, 15]]),
  limb([[80, -132, 52], [66, -96, 30], [76, -62, 17], [62, -26, 12], [56, -8, 15]]),
];

// The mane flying from the crest and the tail streaming behind.
export const HORSE_HAIR = [
  limb([[-92, -262, 8], [-66, -240, 16], [-36, -212, 16], [-8, -186, 8]]),
  limb([[-80, -256, 6], [-58, -248, 10], [-30, -228, 6]]),
  limb([[132, -168, 14], [160, -170, 18], [190, -158, 15], [214, -140, 9], [230, -124, 5]]),
  limb([[140, -164, 8], [170, -150, 10], [196, -128, 6], [206, -112, 3]]),
];

// A rider of the band leaning into the gallop: his cap with its cloth top hanging back, his coat
// flying behind, his leg down the side of the horse and his arm forward.
export const RIDER = [
  limb([[24, -180, 38], [14, -212, 34], [4, -238, 26]]),
  oval(-4, -254, 10, 11),
  'M-14 -258 C-16 -274 -2 -282 10 -276 C16 -272 18 -264 16 -258Z',
  'M10 -274 C18 -272 24 -264 26 -254 L18 -258Z',
  limb([[30, -178, 26], [4, -160, 18], [8, -136, 13], [-2, -130, 14]]),
  limb([[2, -236, 11], [-16, -226, 9], [-38, -230, 9]]),
  limb([[18, -232, 16], [44, -222, 14], [72, -206, 6]]),
];

/**
 * A horseman of the band at a gallop, facing left: the horse, its mane and tail, the rider with his
 * spear, or with the horse-tail standard of the band. `height` is from its planted hoof, at x, y, to
 * the ears of the horse; the moon behind lights its edges.
 */
export function horseman(x, y, height, { standard = false, flip = false, filter = 'moonrim' } = {}) {
  const s = height / 280;
  const color = '#090b10';
  const held = standard
    ? `<path d="M-30 -228 L-6 -420" stroke="${color}" stroke-width="5" stroke-linecap="round"/>` +
      `<path d="M-14 -428 a9 9 0 1 0 18 0 a7 7 0 1 1 -18 0Z" fill="${color}"/>` +
      `<g filter="url(#hair)">${parts([limb([[-6, -410, 8], [8, -380, 18], [16, -340, 16], [20, -306, 6]])], color)}</g>`
    : `<path d="M70 -206 L-184 -270" stroke="${color}" stroke-width="4.5" stroke-linecap="round"/>` +
      `<path d="M-184 -270 L-206 -276 L-184 -262Z M-166 -268 C-156 -258 -146 -262 -136 -256 C-146 -250 -158 -252 -168 -260Z" fill="${color}"/>`;

  return (
    `<g transform="translate(${f(x)} ${f(y)}) scale(${f(flip ? -s : s)} ${f(s)})"><g filter="url(#${filter})">` +
    parts([...HORSE, ...RIDER], color) +
    `<g filter="url(#hair)">${parts(HORSE_HAIR, color)}</g>` +
    held +
    `</g></g>`
  );
}

// A wolf of the pack standing on guard, facing left: its head level and its ears up, the thick ruff,
// the long legs and the bushy tail hanging down. `height` is from its paws, at x, y, to its ears.
export function standingWolf(x, y, height, flip = false, rim = 'moonrim') {
  const s = height / 200;
  const color = '#06080c';
  const body = [
    oval(-50, -118, 34, 32),
    oval(0, -112, 58, 27),
    oval(52, -116, 30, 28),
    oval(-62, -136, 26, 26),
    limb([[-52, -128, 50], [-76, -150, 38], [-92, -164, 32]]),
    limb([[-90, -168, 34], [-112, -162, 25], [-134, -154, 16], [-144, -152, 12]]),
    oval(-96, -164, 19, 17),
    'M-92 -178 L-86 -200 L-78 -176Z M-102 -176 L-100 -196 L-92 -174Z',
    limb([[-56, -100, 24], [-60, -60, 14], [-62, -20, 10], [-68, -2, 13]]),
    limb([[-40, -100, 22], [-38, -60, 13], [-40, -20, 10], [-46, -2, 13]]),
    limb([[54, -104, 32], [70, -70, 18], [62, -36, 11], [64, -2, 13]]),
    limb([[40, -104, 28], [48, -70, 16], [42, -36, 10], [42, -2, 13]]),
    limb([[80, -122, 16], [100, -102, 22], [108, -72, 20], [104, -44, 10]]),
  ];

  return (
    `<g transform="translate(${f(x)} ${f(y)}) scale(${f(flip ? -s : s)} ${f(s)})">` +
    `<g filter="url(#${rim})"><g filter="url(#fur)">${parts(body, color)}</g></g>` +
    `<circle cx="-110" cy="-170" r="2.4" fill="#d8e6ff" opacity=".9"/>` +
    `</g>`
  );
}

// The grey standard of the band: a pole with a horse tail and a crescent over it.
export function bunchuk(x, y, height) {
  return (
    `<g fill="#0b0d12" stroke="#0b0d12">` +
    `<path d="M${x} ${y} L${x} ${f(y - height)}" stroke-width="4"/>` +
    `<path d="M${f(x - 9)} ${f(y - height - 6)} a9 9 0 1 0 18 0 a7 7 0 1 1 -18 0Z" stroke="none"/>` +
    `<path d="M${x} ${f(y - height * 0.9)} C${f(x - 16)} ${f(y - height * 0.8)} ${f(x - 14)} ${f(y - height * 0.6)} ${f(x - 30)} ${f(y - height * 0.42)} C${f(x - 10)} ${f(y - height * 0.56)} ${f(x + 6)} ${f(y - height * 0.7)} ${x} ${f(y - height * 0.9)}Z" stroke="none"/>` +
    `</g>`
  );
}

// The body of a wolf on its haunches, facing right, its front paws at 0, 0: the ruff under the jaw,
// the deep chest, the long front legs, the hind leg folded with its paw forward, the bushy tail along
// the ground, the round haunch and the back sloping up to the nape.
export const WOLF_BODY = [
  'M74 -300',
  'C92 -286 102 -266 104 -244',
  'C112 -232 112 -214 110 -200',
  'C116 -186 116 -168 108 -152',
  'C104 -144 100 -138 98 -132',
  'C96 -100 96 -60 96 -24',
  'C100 -16 108 -10 110 -4 C111 0 108 2 104 2 L74 2',
  'C72 -6 74 -14 78 -20',
  'C78 -60 76 -96 74 -122',
  'L70 -122 C70 -90 70 -52 70 -20',
  'C72 -12 74 -4 72 2 L42 2',
  'C40 -6 46 -14 54 -20',
  'C56 -60 56 -98 56 -124',
  'C44 -122 32 -114 24 -98',
  'C16 -80 16 -54 26 -36',
  'C32 -24 38 -12 32 -4 C30 0 28 2 24 2 L-4 2',
  'C-6 -6 -2 -12 2 -16',
  'C-16 -16 -36 -14 -56 -16',
  'C-74 -26 -94 -36 -118 -38',
  'C-150 -40 -184 -34 -212 -22',
  'C-224 -18 -234 -20 -240 -26',
  'C-238 -12 -226 -2 -206 2',
  'C-176 8 -136 6 -104 4',
  'C-88 4 -76 4 -64 2',
  'C-88 -14 -104 -50 -102 -90',
  'C-100 -126 -86 -152 -64 -172',
  'C-42 -192 -18 -216 0 -244',
  'C12 -262 22 -280 30 -300',
  'C40 -322 60 -326 74 -300Z',
].join(' ');

// Its head in profile, the muzzle to the right and the nape at 0, 0: the ruff of the cheek, the skull,
// the stop, the long muzzle and the jaws a little open.
export const WOLF_HEAD = [
  'M-6 6',
  'C-8 -10 2 -24 18 -30',
  'C32 -34 46 -32 58 -24',
  'C66 -18 76 -14 92 -12',
  'C102 -11 110 -8 114 -3',
  'C117 2 114 8 108 9',
  'L76 14',
  'L104 22 C107 24 106 30 100 31',
  'C86 34 70 38 58 42',
  'C44 48 28 50 14 46',
  'C4 44 -4 30 -6 6Z',
].join(' ');

// An ear, broad at its base.
export const WOLF_EAR = 'M6 -22 C8 -34 10 -44 14 -56 C22 -46 30 -36 34 -26Z';

/**
 * A wolf of the steppe on its haunches, its muzzle raised to the moon: `size` tall from its paws to
 * the tip of its nose, its front paws at x, y, facing right or, with `flip`, left. Its edges are
 * shaggy with fur, and the moon behind it lights them silver.
 */
export function wolf(x, y, size, flip = false) {
  const s = size / 405;

  return (
    `<g transform="translate(${f(x)} ${f(y)}) scale(${f(flip ? -s : s)} ${f(s)})">` +
    `<g filter="url(#moonrim)"><g filter="url(#fur)" fill="#06080c">` +
    `<path d="${WOLF_BODY}"/>` +
    `<ellipse cx="34" cy="-296" rx="30" ry="34" transform="rotate(-28 34 -296)"/>` +
    `<g transform="translate(40 -306) rotate(-58) scale(1.18)"><path d="${WOLF_HEAD}"/>` +
    `<path d="${WOLF_EAR}" transform="rotate(26 20 -24)"/><path d="${WOLF_EAR}" transform="translate(12 4) rotate(26 20 -24)"/></g>` +
    `</g></g>` +
    `<g transform="translate(40 -306) rotate(-58) scale(1.18)"><circle cx="46" cy="-14" r="2.6" fill="#d8e6ff" opacity=".9"/></g>` +
    `</g>`
  );
}

// The fur on the edge of a wolf, and the moon on its edge: what the wolves of the steppe need.
export function wolfDefs() {
  return (
    `<filter id="fur" x="-10%" y="-10%" width="120%" height="120%">` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.32" numOctaves="3" seed="3" result="n"/>` +
    `<feDisplacementMap in="SourceGraphic" in2="n" scale="8" xChannelSelector="R" yChannelSelector="G"/>` +
    `</filter>` +
    `<filter id="hair" x="-10%" y="-10%" width="120%" height="120%">` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.45" numOctaves="2" seed="5" result="n"/>` +
    `<feDisplacementMap in="SourceGraphic" in2="n" scale="4" xChannelSelector="R" yChannelSelector="G"/>` +
    `</filter>` +
    `<filter id="moonrim" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">` +
    `<feComponentTransfer in="SourceAlpha" result="hard"><feFuncA type="linear" slope="2.2" intercept="-0.6"/></feComponentTransfer>` +
    `<feOffset in="hard" dx="-4" dy="4" result="shifted"/>` +
    `<feComposite in="hard" in2="shifted" operator="out" result="edge"/>` +
    `<feColorMatrix in="edge" type="matrix" values="0 0 0 0 0.88  0 0 0 0 0.92  0 0 0 0 1  0 0 0 0.85 0"/>` +
    `<feGaussianBlur stdDeviation="1" result="rim"/>` +
    `<feComposite in="rim" in2="hard" operator="in" result="inside"/>` +
    `<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="inside"/></feMerge>` +
    `</filter>`
  );
}

// Feather grass of the steppe, its plumes silver in the moonlight and bent by the wind.
export function featherGrass(rnd, { from, to, y, height, count }) {
  const stems = [];
  const plumes = [];

  for (let i = 0; i < count; i += 1) {
    const x = between(rnd, from, to);
    const base = y + between(rnd, 0, 60);
    const h = height * between(rnd, 0.55, 1.2);
    const bend = between(rnd, 0.25, 0.65) * h;
    stems.push(`M${f(x)} ${f(base)} Q${f(x + bend * 0.2)} ${f(base - h * 0.7)} ${f(x + bend)} ${f(base - h)}`);
    plumes.push(`M${f(x + bend * 0.86)} ${f(base - h * 0.96)} q${f(h * 0.06)} ${f(h * 0.02)} ${f(h * 0.16)} ${f(h * 0.12)}`);
  }

  return (
    `<path d="${stems.join(' ')}" stroke="#0a0e14" stroke-width="1.6" fill="none" stroke-linecap="round"/>` +
    `<path d="${plumes.join(' ')}" stroke="#a9b8cc" stroke-width="3.2" fill="none" stroke-linecap="round" opacity=".22" filter="url(#blur-2)"/>` +
    `<path d="${plumes.join(' ')}" stroke="#d4deec" stroke-width="1" fill="none" stroke-linecap="round" opacity=".35"/>`
  );
}

// A pine of the dark forest with its ragged tiers: `spruce` in a colour.
export function forest(rnd, { from, to, base, height, width, count, color, jitter = 30 }) {
  const trees = [];

  for (let i = 0; i < count; i += 1) {
    const x = from + ((to - from) * (i + rnd() * 0.8)) / count;
    const h = height * between(rnd, 0.7, 1.25);
    trees.push(spruce(rnd, x, base + between(rnd, -jitter, jitter) * 0.3, h, width * between(rnd, 0.75, 1.2)));
  }

  return `<path d="${trees.join(' ')}" fill="${color}"/>`;
}

// Runs in the browser: the scene brought down to the picture, with a little grain over it.
async function finish({ shot, name, widths, ratio }) {
  const image = await new Promise((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error(`${name} does not load.`));
    element.src = `data:image/png;base64,${shot}`;
  });
  const pictures = {};

  for (const width of widths) {
    const height = Math.round(width * ratio);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, width, height);
    const data = context.getImageData(0, 0, width, height);
    let seed = 5;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;

      return seed / 2 ** 32;
    };

    for (let i = 0; i < data.data.length; i += 4) {
      const grain = (random() + random() + random() - 1.5) * 7;

      for (let k = 0; k < 3; k += 1) {
        data.data[i + k] = Math.max(0, Math.min(255, data.data[i + k] + grain));
      }
    }
    context.putImageData(data, 0, 0);
    pictures[`${name}-${width}`] = canvas.toDataURL('image/webp', 0.82);
  }

  return pictures;
}

/**
 * Draws every scene of a list as its picture: the browser of Playwright renders its SVG twice the
 * size, the canvas brings it down to each width and adds a little grain, and the WebP goes to `out`
 * as name-width.webp. A scene is { name, width, height, widths, draw }.
 */
export async function drawScenes(page, root, out, scenes) {
  const { writeFileSync, mkdirSync } = await import('node:fs');
  mkdirSync(new URL(out, root), { recursive: true });

  for (const { name, width, height, widths, draw } of scenes) {
    canvas(width, height);
    await page.setViewportSize({ width, height });
    await page.setContent(`<!doctype html><body style="margin:0;background:#000">${draw()}</body>`, { waitUntil: 'load' });
    const shot = (await page.screenshot({ clip: { x: 0, y: 0, width, height } })).toString('base64');
    const pictures = await page.evaluate(finish, { shot, name, widths, ratio: height / width });

    for (const [file, url] of Object.entries(pictures)) {
      const [type, data] = url.split(',');

      if (type !== 'data:image/webp;base64') {
        throw new Error(`The browser did not encode ${file} as WebP.`);
      }
      writeFileSync(new URL(`${out}/${file}.webp`, root), Buffer.from(data, 'base64'));
    }
  }
}
