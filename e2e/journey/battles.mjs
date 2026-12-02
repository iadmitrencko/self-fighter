// The scenes of the battles of the journey (§24.5, §24.9): for every campaign the robber the cossack
// stops before a level, the leader of a stage, the robber taken after a won level and the one who got
// away after a lost one, and the banner of the Sich over the stronghold taken from the leader; for the
// duel the King of robbers as the duel leaves him. The light tells the story: fire and dusk before a
// battle, gold after a victory, cold blue after a defeat.
import {
  EYES,
  H,
  SIZES,
  W,
  between,
  bunchuk,
  embers,
  f,
  featherGrass,
  fire,
  fireDefs,
  forest,
  hill,
  horseman,
  noiseLayer,
  people,
  random,
  raven,
  ridge,
  sharedDefs,
  silhouetteFilter,
  spruce,
  standingWolf,
  texture,
  tufts,
  wolf,
  wolfDefs,
} from './kit.mjs';
import { POSES, placeMan } from './figure.mjs';

// Light from the side `side` of a figure: its edge on that side shines in the colour.
function rim(id, color, side, strength = 0.95) {
  return silhouetteFilter(id, { rim: color, dx: side === 'left' ? 3 : -3, strength });
}

function svg(defs, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${defs}</defs>${body}</svg>`;
}

function vignette(id, strength = 0.75, cy = 0.46) {
  return {
    defs: `<radialGradient id="${id}" cx=".5" cy="${cy}" r=".78"><stop offset=".48" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${strength}"/></radialGradient>`,
    rect: `<rect width="${W}" height="${H}" fill="url(#${id})"/>`,
  };
}

// The Sich banner, crimson with its gold rim and sun, blown to the right.
function sichBanner(x, top, pole, length, depth) {
  const end = x + length;

  return (
    `<path d="M${x} ${top - 10} L${x} ${top + pole}" stroke="#120c0a" stroke-width="${f(length / 34)}" stroke-linecap="round"/>` +
    `<path d="M${x} ${top - 16} l-${f(length / 40)} ${f(length / 24)} h${f(length / 20)}Z" fill="#c9a24a"/>` +
    `<path d="M${x} ${top} C${f(x + length * 0.32)} ${f(top - depth * 0.16)} ${f(x + length * 0.64)} ${f(top + depth * 0.18)} ${f(end)} ${f(top + depth * 0.06)} ` +
    `C${f(end - length * 0.05)} ${f(top + depth * 0.5)} ${f(end + length * 0.03)} ${f(top + depth * 0.8)} ${f(end - length * 0.02)} ${f(top + depth * 1.04)} ` +
    `C${f(x + length * 0.64)} ${f(top + depth * 1.2)} ${f(x + length * 0.32)} ${f(top + depth * 0.84)} ${x} ${f(top + depth)}Z" fill="url(#sich-cloth)" stroke="#e2c27a" stroke-width="${f(length / 90)}"/>` +
    `<circle cx="${f(x + length * 0.42)}" cy="${f(top + depth * 0.5)}" r="${f(depth * 0.17)}" fill="none" stroke="#e2c27a" stroke-width="${f(length / 80)}"/>`
  );
}

const SICH_DEFS = `<linearGradient id="sich-cloth" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b8322a"/><stop offset=".55" stop-color="#8e2620"/><stop offset="1" stop-color="#5e1814"/></linearGradient>`;

// The palettes of the light of a scene: the sky from its top down, the glow, the haze, the land.
const FOREST_TONES = {
  dusk: { sky: ['#0e1a1a', '#2a3d34', '#7d7a4a', '#d6a457', '#e8bd6a'], glow: '#ffe0a0', haze: '#e6c88e', far: '#5a5e44', mid: '#3a4434', near: '#141a15', road: ['#a88a5a', '#4a3a26', '#1a140e'], mist: '#d8dccc', rim: [1, 0.78, 0.45] },
  dawn: { sky: ['#1a2a2a', '#4a5a44', '#c0a060', '#f2d08a', '#fbe6b0'], glow: '#fff0c8', haze: '#f2d9a0', far: '#76785a', mid: '#4a5640', near: '#18201a', road: ['#c8a26a', '#5a4630', '#1e1810'], mist: '#efe6cc', rim: [1, 0.86, 0.55] },
  night: { sky: ['#06090c', '#0e1820', '#1e2c34', '#3a4a50', '#4a5a5e'], glow: '#a8bcc8', haze: '#7a8e98', far: '#2a363a', mid: '#1c262a', near: '#0a0e10', road: ['#4a4e4a', '#262a28', '#0e100f'], mist: '#8a9aa4', rim: [0.7, 0.82, 0.95] },
};

/**
 * «Лісові круки»: a road through the forest to a gap of light between walls of spruce, mist over the
 * ground, the rays of the low sun and the ravens of the band. `front` goes over the figures.
 */
function forestRoad(seed, tone) {
  const rnd = random(seed);
  const t = FOREST_TONES[tone];
  const road = `M300 ${H + 30} C420 690 540 560 584 470 L616 470 C660 560 780 690 900 ${H + 30}Z`;
  const ground = hill([[-40, 520], [200, 500], [420, 482], [600, 474], [800, 482], [1000, 500], [1240, 520]]);
  const flock = Array.from({ length: 14 }, () => raven(between(rnd, 380, 900), between(rnd, 90, 260), between(rnd, 7, 15), rnd() > 0.5)).join(' ');
  const defs =
    sharedDefs({ rim: t.rim }) +
    fireDefs('fr') +
    `<linearGradient id="fr-sky" x1="0" y1="0" x2="0" y2="1">${t.sky.map((c, i) => `<stop offset="${[0, 0.4, 0.62, 0.8, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient>` +
    `<radialGradient id="fr-sun" cx=".5" cy=".58" r=".42"><stop offset="0" stop-color="${t.glow}" stop-opacity=".9"/><stop offset=".35" stop-color="${t.glow}" stop-opacity=".3"/><stop offset="1" stop-color="${t.glow}" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="fr-haze-g" x1="0" y1="0" x2="0" y2="1"><stop offset=".36" stop-color="#fff" stop-opacity="0"/><stop offset=".56" stop-color="#fff" stop-opacity=".9"/><stop offset=".68" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
    `<mask id="fr-haze"><rect width="${W}" height="${H}" fill="url(#fr-haze-g)"/></mask>` +
    `<linearGradient id="fr-mist-g" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset=".72" stop-color="#fff"/><stop offset=".9" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
    `<mask id="fr-mist"><rect width="${W}" height="${H}" fill="url(#fr-mist-g)"/></mask>` +
    `<linearGradient id="fr-rays-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.glow}" stop-opacity="0"/><stop offset=".6" stop-color="${t.glow}" stop-opacity=".2"/><stop offset="1" stop-color="${t.glow}" stop-opacity="0"/></linearGradient>` +
    `<linearGradient id="fr-road" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${t.road[2]}"/><stop offset=".55" stop-color="${t.road[1]}"/><stop offset="1" stop-color="${t.road[0]}"/></linearGradient>`;
  const back =
    `<rect width="${W}" height="${H}" fill="url(#fr-sky)"/>` +
    `<rect width="${W}" height="${H}" fill="url(#fr-sun)"/>` +
    forest(rnd, { from: -40, to: W + 40, base: 486, height: 160, width: 42, count: 46, color: t.far }) +
    noiseLayer({ id: 'fr-h1', seed: seed + 1, frequency: '0.004 0.03', color: t.haze, opacity: 0.45, mask: 'fr-haze', contrast: 1.8 }) +
    forest(rnd, { from: -40, to: 470, base: 500, height: 250, width: 60, count: 14, color: t.mid }) +
    forest(rnd, { from: 730, to: W + 40, base: 500, height: 250, width: 60, count: 14, color: t.mid }) +
    `<path d="M560 80 L590 480 L640 480 L620 80Z M650 100 L660 480 L700 480 L700 100Z" fill="url(#fr-rays-g)" style="mix-blend-mode:screen"/>` +
    `<path d="${ground}" fill="${t.near}"/>` +
    texture({ id: 'fr-ground-tex', seed: seed + 2, frequency: '0.01 0.05', shape: ground, opacity: 0.3 }) +
    `<path d="${road}" fill="url(#fr-road)" filter="url(#blur-2)"/>` +
    texture({ id: 'fr-road-tex', seed: seed + 3, frequency: '0.02 0.16', shape: road, opacity: 0.45 }) +
    `<path d="${spruce(rnd, 60, 760, 740, 170)} ${spruce(rnd, 210, 700, 560, 120)} ${spruce(rnd, 1150, 760, 760, 170)} ${spruce(rnd, 1010, 700, 560, 116)}" fill="${t.near}"/>` +
    `<path d="${flock}" fill="#0b0a0a"/>` +
    noiseLayer({ id: 'fr-mist', seed: seed + 4, frequency: '0.003 0.02', color: t.mist, opacity: 0.5, mask: 'fr-mist', contrast: 2 });
  const front = tufts(rnd, { from: -20, to: 360, y: 790, height: 46, count: 34, color: '#070908' }) + tufts(rnd, { from: 860, to: W + 20, y: 790, height: 46, count: 30, color: '#070908' });

  return { defs, back, front };
}

const HILL_TONES = {
  dusk: { sky: ['#160e16', '#43182a', '#9b3a22', '#df7d34', '#f6b45a'], sun: '#ffd48c', cloud: ['#241018', '#d0662e'], far: '#4a2122', near: ['#3a1c18', '#0e0809'], road: ['#7a4426', '#170d0b'], rim: [1, 0.58, 0.24] },
  dawn: { sky: ['#1a1822', '#4a3a48', '#b8704a', '#f2b36a', '#fde0a0'], sun: '#fff0c0', cloud: ['#3a2a34', '#f2a466'], far: '#6a4a3a', near: ['#4a3426', '#140e0c'], road: ['#a8784a', '#1e1410'], rim: [1, 0.8, 0.5] },
  night: { sky: ['#07070c', '#141420', '#2a2430', '#4a3434', '#5a4038'], sun: '#a08070', cloud: ['#0c0a10', '#5a4040'], far: '#241a1e', near: ['#1a1414', '#080606'], road: ['#3a2a24', '#0c0808'], rim: [0.75, 0.7, 0.8] },
};

/**
 * «Чорний прапор»: the road over the hills around the Sich, the sun low over the ridges, clouds lit
 * from below, and on the far hill a khutir the band set on fire, its smoke over the sky.
 */
function hillRoad(seed, tone, { burning = true } = {}) {
  const rnd = random(seed);
  const t = HILL_TONES[tone];
  const far = ridge(rnd, { y: 456, amp: 70, rough: 0.55 });
  const near = hill([[-40, 560], [180, 540], [400, 522], [620, 512], [860, 528], [1080, 556], [1240, 580]]);
  const road = `M380 ${H + 30} C460 700 570 600 598 516 L632 516 C660 600 760 700 860 ${H + 30}Z`;
  const defs =
    sharedDefs({ rim: t.rim }) +
    fireDefs('bf') +
    `<linearGradient id="bf-sky" x1="0" y1="0" x2="0" y2="1">${t.sky.map((c, i) => `<stop offset="${[0, 0.34, 0.58, 0.76, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient>` +
    `<radialGradient id="bf-sun" cx=".5" cy=".62" r=".52"><stop offset="0" stop-color="${t.sun}" stop-opacity=".85"/><stop offset=".45" stop-color="${t.sun}" stop-opacity=".2"/><stop offset="1" stop-color="${t.sun}" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="bf-cloud-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset=".68" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
    `<mask id="bf-clouds"><rect width="${W}" height="${H}" fill="url(#bf-cloud-g)"/></mask>` +
    `<linearGradient id="bf-smoke-g" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".18" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity=".15"/></linearGradient>` +
    `<mask id="bf-smoke"><path d="M960 430 C900 330 1000 250 930 150 C880 70 1010 0 1100 -40 L1290 -40 C1180 60 1140 160 1180 250 C1210 340 1100 400 1060 430Z" fill="url(#bf-smoke-g)" filter="url(#blur-16)"/></mask>` +
    `<linearGradient id="bf-near" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.near[0]}"/><stop offset=".14" stop-color="${t.near[1]}"/><stop offset="1" stop-color="${t.near[1]}"/></linearGradient>` +
    `<linearGradient id="bf-road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.road[0]}"/><stop offset="1" stop-color="${t.road[1]}"/></linearGradient>`;
  const back =
    `<rect width="${W}" height="${H}" fill="url(#bf-sky)"/>` +
    `<rect width="${W}" height="${H}" fill="url(#bf-sun)"/>` +
    noiseLayer({ id: 'bf-c1', seed: seed + 1, frequency: '0.0024 0.0085', color: t.cloud[0], opacity: 0.9, mask: 'bf-clouds' }) +
    noiseLayer({ id: 'bf-c2', seed: seed + 2, frequency: '0.0036 0.013', color: t.cloud[1], opacity: 0.5, mask: 'bf-clouds', contrast: 3 }) +
    `<path d="${far}" fill="${t.far}" opacity=".85"/>` +
    (burning
      ? `<g transform="translate(1010 448)"><path d="M-62 4 L-62 -34 L62 -34 L62 4Z" fill="#160d0d"/><path d="M-78 -30 L-14 -84 L8 -84 L78 -30Z" fill="#100909"/>` +
        fire(rnd, 'bf', { x: -18, y: -54, size: 30, glow: 1.4 }) +
        fire(rnd, 'bf', { x: 28, y: -40, size: 22 }) +
        `</g>` +
        noiseLayer({ id: 'bf-smoke', seed: seed + 3, frequency: '0.007 0.015', color: '#1a1014', opacity: 0.9, mask: 'bf-smoke', contrast: 2 })
      : '') +
    `<path d="${near}" fill="url(#bf-near)"/>` +
    texture({ id: 'bf-near-tex', seed: seed + 4, frequency: '0.01 0.04', shape: near, opacity: 0.4 }) +
    `<path d="${road}" fill="url(#bf-road)" opacity=".8" filter="url(#blur-6)"/>` +
    texture({ id: 'bf-road-tex', seed: seed + 5, frequency: '0.02 0.2', shape: road, opacity: 0.45 });
  const front = tufts(rnd, { from: -20, to: 420, y: 792, height: 40, count: 40, color: '#0c0708' }) + tufts(rnd, { from: 820, to: W + 20, y: 792, height: 40, count: 34, color: '#0c0708' });

  return { defs, back, front };
}

const STEPPE_TONES = {
  dusk: { sky: ['#060a14', '#14223a', '#2a3c58', '#46566c'], moon: true, plain: ['#2c3644', '#0c1018'], rim: [0.82, 0.9, 1] },
  dawn: { sky: ['#1a2234', '#4a5a70', '#c89a6a', '#f2c890'], moon: false, plain: ['#5a5a48', '#1a1c18'], rim: [1, 0.85, 0.6] },
  night: { sky: ['#04060c', '#0a1220', '#18222e', '#28323c'], moon: true, plain: ['#1c242e', '#080a0e'], rim: [0.7, 0.8, 0.95] },
};

/**
 * «Степові вовки»: the open steppe under a full moon, or at dawn after the victory: stars, clouds, a
 * low horizon, burial mounds and the feather grass that `front` lays over the figures.
 */
function steppe(seed, tone, { moonAt = [840, 230] } = {}) {
  const rnd = random(seed);
  const t = STEPPE_TONES[tone];
  const horizon = ridge(rnd, { y: 520, amp: 14, rough: 0.5 });
  const plain = 'M-40 556 C120 548 220 528 300 534 C360 538 380 552 430 556 C520 566 600 530 700 530 C800 530 880 556 980 560 C1080 566 1160 552 1240 556 L1240 840 L-40 840Z';
  const stars = Array.from({ length: t.moon ? 150 : 40 }, () => `<circle cx="${f(between(rnd, 0, W))}" cy="${f(rnd() ** 1.6 * 430)}" r="${f(between(rnd, 0.5, 1.6))}" fill="#e6eefc" opacity="${f(between(rnd, 0.2, t.moon ? 0.9 : 0.4))}"/>`).join('');
  const [mx, my] = moonAt;
  const defs =
    sharedDefs({ rim: t.rim }) +
    wolfDefs() +
    `<filter id="blur-1"><feGaussianBlur stdDeviation="0.8"/></filter>` +
    `<linearGradient id="sw-sky" x1="0" y1="0" x2="0" y2="1">${t.sky.map((c, i) => `<stop offset="${[0, 0.45, 0.66, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient>` +
    `<radialGradient id="sw-halo" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(${mx} ${my}) scale(420)"><stop offset="0" stop-color="#f4ecd4" stop-opacity=".55"/><stop offset=".25" stop-color="#bcc8dc" stop-opacity=".2"/><stop offset="1" stop-color="#bcc8dc" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="sw-moon" cx=".42" cy=".4" r=".7"><stop offset="0" stop-color="#fffaf0"/><stop offset=".7" stop-color="#efe4c8"/><stop offset="1" stop-color="#d6c9a8"/></radialGradient>` +
    `<radialGradient id="sw-dawn" cx=".5" cy=".7" r=".6"><stop offset="0" stop-color="#ffe2a8" stop-opacity=".8"/><stop offset=".5" stop-color="#f2a866" stop-opacity=".2"/><stop offset="1" stop-color="#f2a866" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="sw-cloud-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".4"/><stop offset=".45" stop-color="#fff"/><stop offset=".62" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
    `<mask id="sw-clouds"><rect width="${W}" height="${H}" fill="url(#sw-cloud-g)"/></mask>` +
    `<linearGradient id="sw-fog-g" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#fff"/><stop offset=".86" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
    `<mask id="sw-fog"><rect width="${W}" height="${H}" fill="url(#sw-fog-g)"/></mask>` +
    `<linearGradient id="sw-plain" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.plain[0]}"/><stop offset=".3" stop-color="${t.plain[1]}"/><stop offset="1" stop-color="${t.plain[1]}"/></linearGradient>`;
  const back =
    `<rect width="${W}" height="${H}" fill="url(#sw-sky)"/>` +
    stars +
    (t.moon
      ? `<rect width="${W}" height="${H}" fill="url(#sw-halo)"/><circle cx="${mx}" cy="${my}" r="96" fill="url(#sw-moon)"/>`
      : `<rect width="${W}" height="${H}" fill="url(#sw-dawn)"/>`) +
    noiseLayer({ id: 'sw-c1', seed: seed + 1, frequency: '0.003 0.016', color: t.moon ? '#8ea0bc' : '#f2c8a0', opacity: 0.3, mask: 'sw-clouds', contrast: 3 }) +
    noiseLayer({ id: 'sw-c2', seed: seed + 2, frequency: '0.0025 0.01', color: t.moon ? '#0c1220' : '#3a3444', opacity: 0.55, mask: 'sw-clouds', contrast: 2.6 }) +
    `<path d="${horizon}" fill="${t.moon ? '#323e4e' : '#5a5a5a'}"/>` +
    `<path d="${plain}" fill="url(#sw-plain)"/>` +
    texture({ id: 'sw-plain-tex', seed: seed + 3, frequency: '0.008 0.05', shape: plain, opacity: 0.35 }) +
    noiseLayer({ id: 'sw-fog', seed: seed + 4, frequency: '0.004 0.03', color: t.moon ? '#93a4bc' : '#f0dcc0', opacity: 0.3, mask: 'sw-fog', contrast: 2 });
  const front =
    `<path d="${ridge(rnd, { y: 700, amp: 24, rough: 0.6 })}" fill="#06080c"/>` +
    featherGrass(rnd, { from: -20, to: W + 20, y: 690, height: 96, count: 150 }) +
    featherGrass(rnd, { from: -20, to: 240, y: 660, height: 170, count: 34 }) +
    featherGrass(rnd, { from: 1000, to: W + 20, y: 660, height: 170, count: 30 });

  return { defs, back, front };
}

// The cossack in the colours of the scene's light, his robber in the colours of the band.
const HERO = { cap: 'shapka', coat: 0.7, wind: 0.5 };

/** Before a level: on the road the cossack bars the way of a robber who tries to run past him. */
function prepForest() {
  const scene = forestRoad(501, 'dusk');
  const v = vignette('vg');

  return svg(
    scene.defs + rim('hero', [1, 0.8, 0.5], 'left') + rim('foe', [1, 0.62, 0.36], 'right') + v.defs,
    scene.back +
      placeMan(POSES.recoiling, { cap: 'hood', coat: 0.55, wind: -0.3, weapon: { kind: 'club', hand: 0, angle: 120, length: 130 } }, { x: 470, y: 600, height: 250, filter: 'foe' }) +
      placeMan(POSES.guard, { ...HERO, weapon: { kind: 'saber', hand: 1, angle: -60 } }, { x: 760, y: 780, height: 520, flip: true, filter: 'hero' }) +
      scene.front +
      v.rect,
  );
}

function prepFlag() {
  const rnd = random(602);
  const scene = hillRoad(602, 'dusk');
  const v = vignette('vg');
  const flag = `<path d="M340 560 L340 300" stroke="#0b0809" stroke-width="6" stroke-linecap="round"/><path d="M340 304 C380 290 420 316 460 302 C450 324 460 344 470 360 C432 372 380 354 340 368Z" fill="#0d0a0b"/>`;

  return svg(
    scene.defs + rim('hero', [1, 0.74, 0.42], 'left') + rim('foe', [1, 0.5, 0.24], 'right') + v.defs,
    scene.back +
      flag +
      placeMan(POSES.recoiling, { cap: 'hood', coat: 0.7, wind: -0.2, weapon: { kind: 'axe', hand: 0, angle: 105, length: 170 } }, { x: 480, y: 640, height: 300, filter: 'foe' }) +
      placeMan(POSES.guard, { ...HERO, weapon: { kind: 'saber', hand: 1, angle: -60 } }, { x: 770, y: 790, height: 520, flip: true, filter: 'hero' }) +
      scene.front +
      embers(rnd, { x: 600, y: 600, spread: 420, rise: 480, count: 70 }) +
      v.rect,
  );
}

function prepSteppe() {
  const scene = steppe(703, 'dusk', { moonAt: [600, 220] });
  const v = vignette('vg');

  return svg(
    scene.defs + rim('hero', [0.86, 0.92, 1], 'left') + rim('horse', [0.82, 0.9, 1], 'right', 0.55) + v.defs,
    scene.back +
      horseman(400, 620, 290, { flip: true, filter: 'horse' }) +
      placeMan(POSES.guard, { ...HERO, weapon: { kind: 'saber', hand: 1, angle: -60 } }, { x: 790, y: 790, height: 500, flip: true, filter: 'hero' }) +
      scene.front +
      v.rect,
  );
}

/** The leader of a stage: a cut-out of a look as a silhouette, with what tells his band. */
function leader(look, { x, y, height, filter, extra = '', eyes = '#ff5a40' }) {
  const [w, h] = SIZES[look];
  const s = height / h;
  const place = `translate(${f(x - (w * s) / 2)} ${f(y - height)}) scale(${f(s)})`;
  const glow = EYES[look]
    .map(([ex, ey]) => `<circle cx="${ex}" cy="${ey}" r="7" fill="${eyes}" opacity=".35" filter="url(#blur-2)"/><circle cx="${ex}" cy="${ey}" r="2.6" fill="${eyes}"/>`)
    .join('');

  return `<g transform="${place}"><g filter="url(#${filter})"><use href="#${look}" width="${w}" height="${h}"/>${extra}</g>${glow}</g>`;
}

function bossForest() {
  const scene = forestRoad(511, 'night');
  const v = vignette('vg', 0.8, 0.4);
  // A hood over his head, its point falling back, and a raven on his shoulder.
  const hood = `<path fill="#08090b" d="M64 190 C60 110 82 30 128 0 C140 -10 146 -22 152 -34 C158 -22 166 -10 178 0 C222 30 244 110 240 190Z"/>`;
  const bird =
    `<g fill="#08090b"><ellipse cx="262" cy="128" rx="38" ry="22" transform="rotate(-24 262 128)"/><circle cx="292" cy="100" r="15"/>` +
    `<path d="M302 94 L332 104 L302 108Z M232 140 L196 176 L214 178 L240 150Z M256 146 L252 166 M270 142 L268 164" stroke="#08090b" stroke-width="5"/></g>`;

  return svg(
    scene.defs + people() + rim('boss', [1, 0.5, 0.34], 'right', 0.9) + v.defs,
    scene.back +
      `<g transform="translate(860 390)"><path d="M-34 140 L-28 -10 M34 140 L28 -10 M-30 80 L30 40 M30 80 L-30 40" stroke="#0c0a09" stroke-width="8" fill="none"/><path d="M-60 0 L60 0 L56 -80 L-56 -80Z M-76 -74 L0 -140 L76 -74Z" fill="#0c0a09"/><rect x="-16" y="-58" width="32" height="34" fill="#ffc46a"/></g>` +
      `<circle cx="860" cy="350" r="140" fill="#ff9e4a" opacity=".12" filter="url(#blur-16)"/>` +
      leader('cossack', { x: 600, y: 1300, height: 1100, filter: 'boss', extra: hood + bird }) +
      v.rect,
  );
}

function bossFlag() {
  const rnd = random(612);
  const scene = hillRoad(612, 'dusk');
  const v = vignette('vg', 0.8, 0.4);
  const flag = `<path d="M400 900 L400 60" stroke="#0b0809" stroke-width="12" stroke-linecap="round"/><path d="M400 70 C480 40 560 90 660 60 C640 110 660 150 680 190 C590 220 480 180 400 214Z" fill="#0d0a0b"/><path d="M400 70 C480 40 560 90 660 60 C640 110 660 150 680 190 C590 220 480 180 400 214Z" fill="none" stroke="#f08a46" stroke-width="3" opacity=".35"/>`;

  return svg(
    scene.defs + people() + rim('boss', [1, 0.55, 0.26], 'left', 0.95) + v.defs,
    scene.back +
      `<g transform="translate(980 600)"><path d="M-50 10 L50 -6 M-46 -8 L48 10" stroke="#120a08" stroke-width="12" stroke-linecap="round"/>${fire(rnd, 'bf', { x: 0, y: -2, size: 48, glow: 1.8 })}</g>` +
      flag +
      leader('general', { x: 600, y: 1300, height: 1100, filter: 'boss' }) +
      embers(rnd, { x: 600, y: 700, spread: 520, rise: 640, count: 90 }) +
      v.rect,
  );
}

function bossSteppe() {
  const scene = steppe(713, 'dusk', { moonAt: [600, 250] });
  const v = vignette('vg', 0.8, 0.4);
  // The pelt of a wolf over his head: its ears up, its muzzle over his brow, its skin down his back.
  const pelt =
    `<g filter="url(#fur)" fill="#08090b"><path d="M30 760 C24 500 30 260 54 170 C60 130 76 100 92 84 C86 40 104 -4 141 -16 C178 -4 196 40 190 84 C206 100 222 130 228 170 C252 260 258 500 252 760Z"/>` +
    `<path d="M104 -4 L96 -46 L126 -18Z M178 -4 L186 -46 L156 -18Z"/></g>` +
    `<path fill="#08090b" d="M96 120 C84 170 80 210 84 250 L102 250 C104 210 110 170 116 130Z M186 120 C198 170 202 210 198 250 L180 250 C178 210 172 170 166 130Z"/>`;

  return svg(
    scene.defs + people() + wolfDefs() + rim('boss', [0.86, 0.92, 1], 'left', 0.95) + rim('pack', [0.82, 0.9, 1], 'left', 0.55) + v.defs,
    scene.back +
      `<path d="M250 900 L330 40" stroke="#06080c" stroke-width="9" stroke-linecap="round"/><path d="M330 40 l-12 -40 l26 34z" fill="#06080c"/>` +
      leader('officer', { x: 600, y: 1300, height: 1100, filter: 'boss', extra: pelt, eyes: '#ffd080' }) +
      standingWolf(930, 790, 230, false, 'pack') +
      v.rect,
  );
}

/** After a won level: the cossack stands over the robber he took, on his knees and bound. */
function victoryForest() {
  const scene = forestRoad(521, 'dawn');
  const v = vignette('vg', 0.65);

  return svg(
    scene.defs + rim('hero', [1, 0.88, 0.58], 'right') + rim('foe', [1, 0.8, 0.5], 'right', 0.6) + v.defs,
    scene.back +
      placeMan(POSES.standing, { ...HERO, wind: 0.2, weapon: { kind: 'saber', hand: 1, angle: 100 } }, { x: 520, y: 760, height: 440, filter: 'hero' }) +
      placeMan(POSES.kneeling, { cap: 'hood', coat: 0.4 }, { x: 740, y: 760, height: 420, flip: true, filter: 'foe' }) +
      `<path d="M820 768 L900 744" stroke="#0a0806" stroke-width="12" stroke-linecap="round"/>` +
      scene.front +
      v.rect,
  );
}

function victoryFlag() {
  const scene = hillRoad(622, 'dawn', { burning: false });
  const v = vignette('vg', 0.65);

  return svg(
    scene.defs + rim('hero', [1, 0.86, 0.56], 'right') + rim('foe', [1, 0.78, 0.48], 'right', 0.6) + v.defs,
    scene.back +
      `<path d="M300 560 L340 380" stroke="#0b0809" stroke-width="6"/><path d="M300 560 C320 548 360 560 380 548 L370 584 C350 590 320 580 300 590Z" fill="#0d0a0b" opacity=".9"/>` +
      placeMan(POSES.standing, { ...HERO, wind: 0.2, weapon: { kind: 'saber', hand: 1, angle: 100 } }, { x: 520, y: 770, height: 450, filter: 'hero' }) +
      placeMan(POSES.kneeling, { cap: 'hood', coat: 0.5 }, { x: 750, y: 770, height: 430, flip: true, filter: 'foe' }) +
      `<path d="M840 774 L960 760" stroke="#0a0706" stroke-width="7" stroke-linecap="round"/><path d="M948 742 C976 740 990 760 984 784 L956 772Z" fill="#0a0706"/>` +
      scene.front +
      v.rect,
  );
}

function victorySteppe() {
  const scene = steppe(723, 'dawn');
  const v = vignette('vg', 0.65);

  return svg(
    scene.defs + rim('hero', [1, 0.86, 0.6], 'right') + rim('foe', [1, 0.8, 0.54], 'right', 0.6) + v.defs,
    scene.back +
      placeMan(POSES.standing, { ...HERO, wind: 0.3, weapon: { kind: 'saber', hand: 1, angle: 100 } }, { x: 500, y: 690, height: 430, filter: 'hero' }) +
      placeMan(POSES.kneeling, { cap: 'oseledets', coat: 0.4 }, { x: 720, y: 690, height: 400, flip: true, filter: 'foe' }) +
      `<path d="M800 694 L1000 600" stroke="#0a0b0d" stroke-width="5" stroke-linecap="round"/>` +
      scene.front +
      v.rect,
  );
}

/** After a lost level: the cossack on one knee, the robber running off down the road into the dusk. */
function defeatForest() {
  const scene = forestRoad(531, 'night');
  const v = vignette('vg', 0.85);

  return svg(
    scene.defs + rim('hero', [0.72, 0.84, 0.96], 'right', 0.8) + rim('foe', [0.72, 0.84, 0.96], 'left', 0.6) + v.defs,
    scene.back +
      placeMan(POSES.running, { cap: 'hood', coat: 0.5, wind: 0.6 }, { x: 610, y: 500, height: 120, filter: 'foe' }) +
      placeMan(POSES.spent, { ...HERO, wind: 0.2, weapon: { kind: 'saber', hand: 1, angle: 88, length: 150 } }, { x: 360, y: 780, height: 470, filter: 'hero' }) +
      scene.front +
      v.rect,
  );
}

function defeatFlag() {
  const scene = hillRoad(632, 'night', { burning: false });
  const v = vignette('vg', 0.85);

  return svg(
    scene.defs + rim('hero', [0.78, 0.74, 0.86], 'right', 0.8) + rim('foe', [0.8, 0.7, 0.7], 'left', 0.6) + v.defs,
    scene.back +
      placeMan(POSES.running, { cap: 'hood', coat: 0.6, wind: 0.6, weapon: { kind: 'axe', hand: 0, angle: 200, length: 150 } }, { x: 640, y: 536, height: 120, filter: 'foe' }) +
      placeMan(POSES.spent, { ...HERO, wind: 0.2, weapon: { kind: 'saber', hand: 1, angle: 88, length: 150 } }, { x: 360, y: 790, height: 470, filter: 'hero' }) +
      scene.front +
      v.rect,
  );
}

function defeatSteppe() {
  const scene = steppe(733, 'night', { moonAt: [900, 180] });
  const v = vignette('vg', 0.85);

  return svg(
    scene.defs + rim('hero', [0.78, 0.86, 1], 'right', 0.8) + rim('horse', [0.78, 0.86, 1], 'left', 0.5) + v.defs,
    scene.back +
      horseman(760, 548, 100, { flip: true, filter: 'horse' }) +
      placeMan(POSES.spent, { ...HERO, wind: 0.2, weapon: { kind: 'saber', hand: 1, angle: 88, length: 150 } }, { x: 360, y: 760, height: 450, filter: 'hero' }) +
      scene.front +
      v.rect,
  );
}

/**
 * After the leader of a stage: the banner of the Sich over the stronghold the band held, at sunrise.
 * A tall picture behind the text of the result.
 */
function triumph(campaign) {
  const rnd = random(800 + campaign.length);
  const sky = {
    'forest-ravens': ['#16201e', '#4a5a44', '#c8a060', '#f6d898', '#2a2a1e', '#101210'],
    'black-flag': ['#1e1418', '#6a3424', '#d88a48', '#fbd28a', '#3a1e1a', '#120d0d'],
    'steppe-wolves': ['#121a2a', '#4a5a70', '#d4a070', '#f8dca8', '#2a2c2a', '#0c0e10'],
    'final-battle': ['#2a1514', '#8a3a24', '#e09448', '#fde2a0', '#3a1e1a', '#120d0d'],
  }[campaign];
  const cx = W / 2;
  const horizon = H * 0.5;
  const stronghold = {
    'forest-ravens': `${forest(rnd, { from: -40, to: W + 40, base: horizon + 40, height: 260, width: 60, count: 18, color: '#141a15' })}<g fill="#120f0c" stroke="#120f0c"><path d="M${cx - 50} ${horizon + 40} L${cx - 44} ${horizon - 130} M${cx + 50} ${horizon + 40} L${cx + 44} ${horizon - 130} M${cx - 48} ${horizon - 20} L${cx + 48} ${horizon - 80} M${cx + 48} ${horizon - 20} L${cx - 48} ${horizon - 80}" stroke-width="9" fill="none"/><path d="M${cx - 74} ${horizon - 120} L${cx + 74} ${horizon - 120} L${cx + 68} ${horizon - 230} L${cx - 68} ${horizon - 230}Z M${cx - 94} ${horizon - 222} L${cx} ${horizon - 300} L${cx + 94} ${horizon - 222}Z"/></g>`,
    'black-flag': `<g fill="#1a110f">${Array.from({ length: 22 }, (_, i) => `<path d="M${f(cx - 300 + i * 28)} ${horizon + 40} v-${f(90 + (i % 3) * 8)} l12 -18 l12 18 v${f(90 + (i % 3) * 8)}Z"/>`).join('')}<path d="M${cx - 70} ${horizon + 40} L${cx - 70} ${horizon - 170} L${cx + 70} ${horizon - 170} L${cx + 70} ${horizon + 40}Z M${cx - 90} ${horizon - 166} L${cx} ${horizon - 260} L${cx + 90} ${horizon - 166}Z"/></g><path d="M${cx + 160} ${horizon + 50} C${cx + 190} ${horizon + 30} ${cx + 230} ${horizon + 52} ${cx + 260} ${horizon + 40} L${cx + 250} ${horizon + 74} C${cx + 220} ${horizon + 82} ${cx + 190} ${horizon + 70} ${cx + 160} ${horizon + 80}Z" fill="#0d0a0b"/>`,
    'steppe-wolves': `${hill([[-40, horizon + 60], [cx - 260, horizon + 20], [cx, horizon - 70], [cx + 260, horizon + 20], [W + 40, horizon + 60]])}`,
    'final-battle': `<g fill="#1a110f">${Array.from({ length: 30 }, (_, i) => `<path d="M${f(-20 + i * 28)} ${horizon + 60} v-${f(100 + (i % 4) * 8)} l12 -18 l12 18 v${f(100 + (i % 4) * 8)}Z"/>`).join('')}<path d="M${cx - 90} ${horizon + 60} L${cx - 90} ${horizon - 200} L${cx + 90} ${horizon - 200} L${cx + 90} ${horizon + 60}Z M${cx - 112} ${horizon - 196} L${cx} ${horizon - 300} L${cx + 112} ${horizon - 196}Z"/></g>`,
  }[campaign];
  const kurgan = campaign === 'steppe-wolves';
  const top = kurgan ? horizon - 70 : campaign === 'forest-ravens' ? horizon - 300 : horizon - (campaign === 'final-battle' ? 300 : 260);
  const flock = Array.from({ length: 12 }, () => raven(between(rnd, 60, W - 60), between(rnd, 120, horizon - 360), between(rnd, 10, 22), rnd() > 0.5)).join(' ');
  const v = vignette('vg', 0.7, 0.4);

  return svg(
    sharedDefs({ rim: [1, 0.8, 0.5] }) +
      SICH_DEFS +
      `<linearGradient id="tr-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset=".28" stop-color="${sky[1]}"/><stop offset=".44" stop-color="${sky[2]}"/><stop offset=".52" stop-color="${sky[3]}"/><stop offset=".6" stop-color="${sky[4]}"/><stop offset="1" stop-color="${sky[5]}"/></linearGradient>` +
      `<radialGradient id="tr-sun" cx=".5" cy=".46" r=".5"><stop offset="0" stop-color="#fff2c8" stop-opacity=".95"/><stop offset=".3" stop-color="#f6c070" stop-opacity=".35"/><stop offset="1" stop-color="#f6c070" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="tr-cloud-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#fff" stop-opacity=".6"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
      `<mask id="tr-clouds"><rect width="${W}" height="${H}" fill="url(#tr-cloud-g)"/></mask>` +
      `<linearGradient id="tr-rays-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2c8" stop-opacity="0"/><stop offset="1" stop-color="#fff2c8" stop-opacity=".18"/></linearGradient>` +
      v.defs,
    `<rect width="${W}" height="${H}" fill="url(#tr-sky)"/>` +
      Array.from({ length: 8 }, (_, i) => {
        const a = (-166 + i * 22) * (Math.PI / 180);

        return `<path d="M${cx} ${horizon - 40} L${f(cx + Math.cos(a - 0.045) * 1600)} ${f(horizon - 40 + Math.sin(a - 0.045) * 1600)} L${f(cx + Math.cos(a + 0.045) * 1600)} ${f(horizon - 40 + Math.sin(a + 0.045) * 1600)}Z" fill="#fff2c8" opacity=".07"/>`;
      }).join('') +
      `<rect width="${W}" height="${H}" fill="url(#tr-sun)"/>` +
      noiseLayer({ id: 'tr-c1', seed: 9, frequency: '0.004 0.012', color: sky[0], opacity: 0.7, mask: 'tr-clouds', contrast: 2.4 }) +
      noiseLayer({ id: 'tr-c2', seed: 11, frequency: '0.006 0.02', color: '#ffd090', opacity: 0.35, mask: 'tr-clouds', contrast: 3 }) +
      `<path d="${ridge(rnd, { y: horizon + 10, amp: 30, rough: 0.55 })}" fill="${sky[4]}" opacity=".8"/>` +
      (kurgan ? `<path d="${stronghold}" fill="#14120e"/>` : stronghold) +
      sichBanner(cx, top - 230, 230, 200, 120) +
      `<path d="${flock}" fill="#120d0d"/>` +
      `<path d="${hill([[-40, horizon + 140], [cx - 200, horizon + 110], [cx + 160, horizon + 120], [W + 40, horizon + 150]])}" fill="${sky[5]}"/>` +
      v.rect,
  );
}

// §24.9: the King of robbers as the duel leaves him, on the rock of his stronghold in the glow of its
// fires. The quarters of his health darken the sky, put the fires out and bring him to his knees.
const KING = {
  unbroken: { sky: ['#0c0608', '#3a0e10', '#8a2416', '#d9581e', '#f08a34'], fires: 4, drop: 0, tilt: 0, crown: 0, glow: 0.7 },
  wounded: { sky: ['#0a0607', '#2e0c0e', '#6a2014', '#a8461c', '#c86a2a'], fires: 2, drop: 30, tilt: -3, crown: -14, glow: 0.45 },
  enraged: { sky: ['#140405', '#4a0a0c', '#a01a12', '#e2401a', '#ff6a2a'], fires: 6, drop: 0, tilt: 4, crown: 6, glow: 0.9 },
  'last-breath': { sky: ['#080506', '#1e0a0a', '#401410', '#6a2a18', '#7a3a20'], fires: 1, drop: 220, tilt: -9, crown: -24, glow: 0.25 },
  defeated: { sky: ['#14100e', '#3a2a22', '#8a6a4a', '#d8b47a', '#f2d8a0'], fires: 0, drop: 0, tilt: 0, crown: 0, glow: 0 },
};

function king(stage) {
  const rnd = random(900 + stage.length);
  const k = KING[stage];
  const rock = `M300 ${H + 40} L330 640 C380 600 470 586 560 590 C640 584 730 590 800 606 C850 616 880 640 900 ${H + 40}Z`;
  const palisade = Array.from({ length: 60 }, (_, i) => {
    const x = -20 + i * 21;
    const top = 410 + Math.sin(i * 0.7) * 6 + between(rnd, -6, 6);

    return `M${f(x)} 520 L${f(x)} ${f(top + 10)} L${f(x + 9)} ${f(top)} L${f(x + 18)} ${f(top + 10)} L${f(x + 18)} 520Z`;
  }).join(' ');
  const fires = [
    [180, 380],
    [1020, 380],
    [420, 400],
    [780, 400],
    [300, 392],
    [900, 392],
  ]
    .slice(0, k.fires)
    .map(([x, y]) => fire(rnd, 'kg', { x, y, size: 24, glow: 1.5 }))
    .join('');
  const [w, h] = SIZES.general;
  const height = 520;
  const s = height / h;
  const crown = `<path transform="rotate(${k.crown} 145 -10)" d="M100 6 L92 -48 L118 -20 L132 -64 L146 -22 L162 -64 L174 -20 L200 -48 L190 6Z" fill="#c9a24a" stroke="#ffd98a" stroke-width="3"/>`;
  const v = vignette('vg', 0.8, 0.42);
  const body =
    stage === 'defeated'
      ? // The crown in the dust and the saber broken in two on the empty rock.
        `<path d="M520 612 l10 -30 l14 18 l12 -26 l12 26 l14 -18 l10 30z" fill="#c9a24a" stroke="#ffd98a" stroke-width="2" transform="rotate(-18 560 600)"/>` +
        `<path d="M620 606 L720 590 M736 594 L800 604" stroke="#0a0607" stroke-width="7" stroke-linecap="round"/>`
      : `<g transform="translate(${f(600 - (w * s) / 2)} ${f(640 - height + k.drop * 0.6)}) rotate(${k.tilt} ${f((w * s) / 2)} ${f(height)}) scale(${f(s)})">` +
        `<g filter="url(#king)"><use href="#general" width="${w}" height="${h}"/></g>` +
        crown +
        EYES.general.map(([ex, ey]) => `<circle cx="${ex}" cy="${ey}" r="2.6" fill="#ff5a40" opacity="${stage === 'last-breath' ? 0.5 : 1}"/>`).join('') +
        `</g>`;

  return svg(
    sharedDefs({ rim: [1, 0.42, 0.24] }) +
      people() +
      fireDefs('kg') +
      rim('king', [1, 0.45, 0.25], 'left', 0.95) +
      `<linearGradient id="kg-sky" x1="0" y1="0" x2="0" y2="1">${k.sky.map((c, i) => `<stop offset="${[0, 0.4, 0.66, 0.84, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient>` +
      `<radialGradient id="kg-blaze" cx=".5" cy=".72" r=".55"><stop offset="0" stop-color="#ffb060" stop-opacity="${k.glow}"/><stop offset=".5" stop-color="#e2502a" stop-opacity="${k.glow * 0.3}"/><stop offset="1" stop-color="#e2502a" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="kg-smoke-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#fff" stop-opacity=".7"/><stop offset=".75" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
      `<mask id="kg-smoke"><rect width="${W}" height="${H}" fill="url(#kg-smoke-g)"/></mask>` +
      `<linearGradient id="kg-rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a1c14"/><stop offset=".12" stop-color="#22100c"/><stop offset="1" stop-color="#0a0606"/></linearGradient>` +
      v.defs,
    `<rect width="${W}" height="${H}" fill="url(#kg-sky)"/>` +
      noiseLayer({ id: 'kg-c1', seed: 71, frequency: '0.003 0.01', color: '#1a0809', opacity: 0.85, mask: 'kg-smoke', contrast: 2.2 }) +
      noiseLayer({ id: 'kg-c2', seed: 73, frequency: '0.005 0.016', color: stage === 'defeated' ? '#ffd8a0' : '#ff7a3a', opacity: 0.35, mask: 'kg-smoke', contrast: 3 }) +
      `<rect width="${W}" height="${H}" fill="url(#kg-blaze)"/>` +
      `<path d="${ridge(rnd, { y: 470, amp: 30, rough: 0.6 })}" fill="#2a0e0c" opacity=".9"/>` +
      `<path d="${palisade}" fill="#1a0a09"/>` +
      fires +
      `<path d="${rock}" fill="url(#kg-rock)"/>` +
      texture({ id: 'kg-rock-tex', seed: 77, frequency: '0.02 0.06', shape: rock, opacity: 0.45 }) +
      `<path d="${rock}" fill="none" stroke="#ff7a3a" stroke-width="2.5" opacity="${k.glow * 0.6}" filter="url(#blur-2)"/>` +
      body +
      (stage === 'defeated' ? '' : embers(rnd, { x: 600, y: 700, spread: 520, rise: 640, count: Math.round(120 * k.glow) })) +
      v.rect,
  );
}

const CAMPAIGNS = ['forest-ravens', 'black-flag', 'steppe-wolves'];
const wide = (name, draw) => ({ name, width: 1200, height: 800, widths: [1200, 600], draw });

export const BATTLES = [
  ...[prepForest, prepFlag, prepSteppe].map((draw, i) => wide(`prep-${CAMPAIGNS[i]}`, draw)),
  ...[bossForest, bossFlag, bossSteppe].map((draw, i) => wide(`boss-${CAMPAIGNS[i]}`, draw)),
  ...[victoryForest, victoryFlag, victorySteppe].map((draw, i) => wide(`victory-${CAMPAIGNS[i]}`, draw)),
  ...[defeatForest, defeatFlag, defeatSteppe].map((draw, i) => wide(`defeat-${CAMPAIGNS[i]}`, draw)),
  // 390 : 844, the backdrop of the result of a leader.
  ...[...CAMPAIGNS, 'final-battle'].map((campaign) => ({ name: `triumph-${campaign}`, width: 780, height: 1688, widths: [780, 390], draw: () => triumph(campaign) })),
  ...Object.keys(KING).map((stage) => wide(`king-${stage}`, () => king(stage))),
];
