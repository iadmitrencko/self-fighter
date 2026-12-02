// The scenes of the campaigns on their cards (§24.5): each band in the light of fire, moon or dusk.
import {
  EYES,
  H,
  HORSE,
  HORSE_HAIR,
  LOOKS,
  RIDER,
  SIZES,
  W,
  WOLF_BODY,
  WOLF_EAR,
  WOLF_HEAD,
  banner,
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
  limb,
  noiseLayer,
  oval,
  parts,
  people,
  person,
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

/**
 * «Чорний прапор»: a big, bold band holds the roads around the Sich in fear. At dusk a khutir burns
 * on the far hills; on the near ridge the band stands under its black banner, torn by the wind, the
 * fire behind them on their edges, and the road at their feet is strewn with what is left of a cart.
 */
function blackFlag() {
  const rnd = random(101);
  const band = [
    ['recruit', 372, 542, 160, true],
    ['officer', 446, 524, 196, false],
    ['cossack', 512, 532, 214, true],
    ['general', 590, 522, 240, false],
    ['recruit', 670, 530, 206, true],
    ['hetman', 746, 524, 226, false],
    ['cossack', 820, 538, 180, false],
  ];
  const flag = banner(rnd, { x: 614, top: 132, pole: 392, length: 310, depth: 156, wind: -1, torn: true });
  const far = ridge(rnd, { y: 446, amp: 70, rough: 0.55 });
  const farther = ridge(rnd, { y: 470, amp: 56 });
  const near = hill([[-40, 566], [160, 540], [400, 520], [620, 506], [860, 524], [1080, 560], [1240, 588]]);
  const front = ridge(rnd, { y: 704, amp: 46, rough: 0.6 });
  const road = `M470 ${H + 30} C520 730 590 650 612 556 C616 548 640 548 646 556 C680 650 790 730 900 ${H + 30}Z`;

  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>
    ${people()}
    ${sharedDefs({ rim: [1, 0.58, 0.24] })}
    ${fireDefs('bf')}
    <linearGradient id="bf-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#160e16"/><stop offset=".34" stop-color="#43182a"/><stop offset=".58" stop-color="#9b3a22"/><stop offset=".76" stop-color="#df7d34"/><stop offset="1" stop-color="#f6b45a"/>
    </linearGradient>
    <radialGradient id="bf-sun" cx=".74" cy=".6" r=".55"><stop offset="0" stop-color="#ffd48c" stop-opacity=".85"/><stop offset=".45" stop-color="#f08a3a" stop-opacity=".2"/><stop offset="1" stop-color="#f08a3a" stop-opacity="0"/></radialGradient>
    <linearGradient id="bf-cloud-mask-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset=".68" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="bf-clouds"><rect width="${W}" height="${H}" fill="url(#bf-cloud-mask-g)"/></mask>
    <linearGradient id="bf-smoke-g" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".18" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity=".15"/></linearGradient>
    <mask id="bf-smoke"><path d="M930 420 C870 330 980 250 900 150 C850 70 990 0 1080 -40 L1290 -40 C1170 60 1130 160 1170 250 C1200 340 1080 390 1040 420Z" fill="url(#bf-smoke-g)" filter="url(#blur-16)"/></mask>
    <linearGradient id="bf-cloth" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#241619"/><stop offset=".45" stop-color="#0c090a"/><stop offset=".8" stop-color="#1a1012"/><stop offset="1" stop-color="#2c1a1a"/></linearGradient>
    <linearGradient id="bf-far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a3428"/><stop offset=".3" stop-color="#4a2122"/><stop offset="1" stop-color="#2a1416"/></linearGradient>
    <linearGradient id="bf-near" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a1c18"/><stop offset=".12" stop-color="#22120f"/><stop offset="1" stop-color="#0e0809"/></linearGradient>
    <linearGradient id="bf-road" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4426"/><stop offset=".35" stop-color="#40241a"/><stop offset="1" stop-color="#170d0b"/></linearGradient>
    <radialGradient id="bf-ground-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff9a4a" stop-opacity=".38"/><stop offset="1" stop-color="#ff9a4a" stop-opacity="0"/></radialGradient>
    <radialGradient id="bf-vignette" cx=".5" cy=".46" r=".78"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".75"/></radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bf-sky)"/>
  <rect width="${W}" height="${H}" fill="url(#bf-sun)"/>
  ${noiseLayer({ id: 'bf-c1', seed: 7, frequency: '0.0024 0.0085', color: '#241018', opacity: 0.9, mask: 'bf-clouds' })}
  ${noiseLayer({ id: 'bf-c2', seed: 19, frequency: '0.0036 0.013', color: '#d0662e', opacity: 0.5, mask: 'bf-clouds', contrast: 3 })}
  ${noiseLayer({ id: 'bf-c3', seed: 23, frequency: '0.006 0.02', color: '#ffb066', opacity: 0.22, mask: 'bf-clouds', contrast: 3.4 })}
  <path d="${far}" fill="url(#bf-far)" opacity=".8"/>
  <g transform="translate(990 440)">
    <rect x="-150" y="-40" width="300" height="70" fill="url(#bf-ground-glow)"/>
    <path d="M-70 4 L-70 -38 L70 -38 L70 4Z" fill="#160d0d"/>
    <path d="M-88 -32 L-18 -92 L8 -92 L88 -32Z" fill="#100909"/>
    <rect x="-30" y="-22" width="16" height="18" fill="#ffb054" opacity=".9"/>
    <path d="M90 4 L90 -22 L150 -22 L150 4Z M84 -18 L120 -44 L156 -18Z" fill="#120a0a"/>
    ${fire(rnd, 'bf', { x: -22, y: -60, size: 34, glow: 1.5 })}
    ${fire(rnd, 'bf', { x: 30, y: -44, size: 26 })}
    ${fire(rnd, 'bf', { x: 118, y: -26, size: 18 })}
  </g>
  ${noiseLayer({ id: 'bf-smoke', seed: 31, frequency: '0.007 0.015', color: '#1a1014', opacity: 0.95, mask: 'bf-smoke', contrast: 2 })}
  <path d="${farther}" fill="#2c1515"/>
  ${texture({ id: 'bf-farther-tex', seed: 3, frequency: '0.012 0.05', shape: farther, opacity: 0.25 })}
  <path d="${near}" fill="url(#bf-near)"/>
  ${texture({ id: 'bf-near-tex', seed: 5, frequency: '0.01 0.04', shape: near, opacity: 0.4 })}
  <path d="${near}" fill="none" stroke="#e27a3a" stroke-width="2.5" opacity=".35" filter="url(#blur-2)"/>
  <path d="${flag.pole}" stroke="#0b0809" stroke-width="7" stroke-linecap="round"/>
  <path d="M614 124 l-7 -20 l7 -11 l7 11z" fill="#4a362c"/>
  <path d="${flag.cloth}" fill="url(#bf-cloth)"/>
  <path d="${flag.cloth}" fill="none" stroke="#f08a46" stroke-width="2" opacity=".4" filter="url(#blur-2)"/>
  ${noiseLayer({ id: 'bf-mist', seed: 41, frequency: '0.004 0.03', color: '#ff9e5c', opacity: 0.12, mask: 'bf-clouds', contrast: 2 })}
  <ellipse cx="330" cy="548" rx="120" ry="40" fill="url(#bf-ground-glow)"/>
  <ellipse cx="884" cy="550" rx="120" ry="40" fill="url(#bf-ground-glow)"/>
  <g transform="translate(330 548)"><path d="M0 2 L0 -70" stroke="#0b0809" stroke-width="5"/>${fire(rnd, 'bf', { x: 0, y: -66, size: 12, glow: 1.3 })}</g>
  <g transform="translate(884 550)"><path d="M0 2 L0 -64" stroke="#0b0809" stroke-width="5"/>${fire(rnd, 'bf', { x: 0, y: -60, size: 11, glow: 1.2 })}</g>
  ${band.map(([look, x, y, height, flip]) => person(look, { x, y, height, flip })).join('')}
  <path d="${road}" fill="url(#bf-road)" opacity=".75" filter="url(#blur-6)"/>
  ${texture({ id: 'bf-road-tex', seed: 9, frequency: '0.02 0.2', shape: road, opacity: 0.5 })}
  <path d="M560 ${H + 30} C590 720 616 640 624 566 M800 ${H + 30} C750 720 660 640 636 566" stroke="#120a08" stroke-width="4" fill="none" opacity=".5" filter="url(#blur-2)"/>
  <path d="${front}" fill="#0c0708"/>
  ${texture({ id: 'bf-front-tex', seed: 11, frequency: '0.015 0.06', shape: front, opacity: 0.3 })}
  ${tufts(rnd, { from: -20, to: 520, y: 706, height: 34, count: 46, color: '#140c0b' })}
  ${tufts(rnd, { from: 860, to: 1220, y: 704, height: 34, count: 36, color: '#140c0b' })}
  <g transform="translate(246 708) rotate(-16)" fill="none" stroke="#0a0708">
    <circle r="50" stroke-width="8"/><circle r="9" fill="#0a0708"/>
    <path d="M0 -50 V50 M-50 0 H50 M-35 -35 L35 35 M35 -35 L-35 35" stroke-width="4.5"/>
  </g>
  <path d="M292 716 L438 664 L450 686 L304 738Z M340 700 L372 760" fill="#0a0708" stroke="#0a0708" stroke-width="6"/>
  ${embers(rnd, { x: 640, y: 560, spread: 400, rise: 460, count: 90 })}
  <rect width="${W}" height="${H}" fill="url(#bf-vignette)"/>
</svg>`;
}

/**
 * «Степові вовки»: riders hold the roads of the steppe, raid fast and lie in ambush. Under a full
 * moon the grey wolf of the band howls on a burial mound beside its stone idol and the horse-tail
 * standard; along the horizon the riders gallop out with their spears, dust behind them, and the
 * feather grass bends silver in the wind.
 */
function steppeWolves() {
  const rnd = random(202);
  const horizon = ridge(rnd, { y: 520, amp: 14, rough: 0.5 });
  const mounds = 'M-40 560 C120 548 220 528 300 534 C360 538 380 552 430 556 C520 566 600 530 700 530 C800 530 880 556 980 560 C1080 566 1160 552 1240 556 L1240 840 L-40 840Z';
  const kurgan = hill([[520, 620], [640, 552], [760, 520], [880, 548], [1000, 622]]);
  const near = ridge(rnd, { y: 676, amp: 30, rough: 0.6 });
  const stars = [];

  for (let i = 0; i < 160; i += 1) {
    const x = between(rnd, 0, W);
    const y = rnd() ** 1.6 * 430;
    stars.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(between(rnd, 0.5, 1.6))}" fill="#e6eefc" opacity="${f(between(rnd, 0.25, 0.9))}"/>`);
  }

  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>
    ${sharedDefs({ rim: [0.78, 0.86, 1] })}
    ${wolfDefs()}
    <filter id="blur-1"><feGaussianBlur stdDeviation="0.8"/></filter>
    <linearGradient id="sw-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#060a14"/><stop offset=".45" stop-color="#14223a"/><stop offset=".66" stop-color="#2a3c58"/><stop offset="1" stop-color="#46566c"/>
    </linearGradient>
    <radialGradient id="sw-halo" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(760 300) scale(420)">
      <stop offset="0" stop-color="#f4ecd4" stop-opacity=".55"/><stop offset=".25" stop-color="#bcc8dc" stop-opacity=".2"/><stop offset="1" stop-color="#bcc8dc" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="sw-moon" cx=".42" cy=".4" r=".7"><stop offset="0" stop-color="#fffaf0"/><stop offset=".7" stop-color="#efe4c8"/><stop offset="1" stop-color="#d6c9a8"/></radialGradient>
    <filter id="sw-craters" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="3" seed="4"/><feColorMatrix type="matrix" values="0 0 0 0 0.55  0 0 0 0 0.5  0 0 0 0 0.42  1.6 0 0 0 -0.7"/></filter>
    <clipPath id="sw-moon-clip"><circle cx="760" cy="300" r="104"/></clipPath>
    <linearGradient id="sw-cloud-mask-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".4"/><stop offset=".45" stop-color="#fff"/><stop offset=".62" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="sw-clouds"><rect width="${W}" height="${H}" fill="url(#sw-cloud-mask-g)"/></mask>
    <linearGradient id="sw-fog-g" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#fff"/><stop offset=".86" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="sw-fog"><rect width="${W}" height="${H}" fill="url(#sw-fog-g)"/></mask>
    <linearGradient id="sw-dust-g" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="sw-dust"><ellipse cx="430" cy="500" rx="300" ry="48" fill="url(#sw-dust-g)" filter="url(#blur-16)"/></mask>
    <linearGradient id="sw-plain" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c3644"/><stop offset=".3" stop-color="#1a2230"/><stop offset="1" stop-color="#0c1018"/></linearGradient>
    <linearGradient id="sw-kurgan" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#252f3c"/><stop offset=".25" stop-color="#151c27"/><stop offset="1" stop-color="#0a0e15"/></linearGradient>
    <radialGradient id="sw-vignette" cx=".55" cy=".42" r=".8"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#sw-sky)"/>
  ${stars.join('')}
  <rect width="${W}" height="${H}" fill="url(#sw-halo)"/>
  <circle cx="760" cy="300" r="104" fill="url(#sw-moon)"/>
  <rect x="650" y="190" width="220" height="220" filter="url(#sw-craters)" clip-path="url(#sw-moon-clip)" opacity=".45"/>
  ${noiseLayer({ id: 'sw-c1', seed: 12, frequency: '0.003 0.016', color: '#8ea0bc', opacity: 0.3, mask: 'sw-clouds', contrast: 3 })}
  ${noiseLayer({ id: 'sw-c2', seed: 14, frequency: '0.0025 0.01', color: '#0c1220', opacity: 0.55, mask: 'sw-clouds', contrast: 2.6 })}
  <path d="${horizon}" fill="#323e4e"/>
  ${noiseLayer({ id: 'sw-dust', seed: 17, frequency: '0.01 0.03', color: '#9aa8bc', opacity: 0.55, mask: 'sw-dust', contrast: 2 })}
  ${[
    [112, 526, 92, false],
    [222, 530, 104, false],
    [330, 524, 98, true],
    [426, 527, 88, false],
  ]
    .map(([x, y, height, standard]) => horseman(x, y, height, { standard }))
    .join('')}
  <path d="${mounds}" fill="url(#sw-plain)"/>
  ${texture({ id: 'sw-plain-tex', seed: 21, frequency: '0.008 0.05', shape: mounds, opacity: 0.35 })}
  ${noiseLayer({ id: 'sw-fog', seed: 27, frequency: '0.004 0.03', color: '#93a4bc', opacity: 0.3, mask: 'sw-fog', contrast: 2 })}
  <path d="${kurgan}" fill="url(#sw-kurgan)"/>
  ${texture({ id: 'sw-kurgan-tex', seed: 23, frequency: '0.012 0.05', shape: kurgan, opacity: 0.4 })}
  <path d="${kurgan}" fill="none" stroke="#c9d4e6" stroke-width="2" opacity=".35" filter="url(#blur-2)"/>
  <path d="M808 528 L810 470 Q804 458 812 452 L816 448 Q808 428 827 424 Q846 428 838 448 L842 452 Q850 458 844 470 L846 528Z M814 476 Q827 486 840 476" fill="#090c12" stroke="#090c12"/>
  <path d="M838 448 Q846 428 827 424 M842 454 Q850 460 844 472 L846 526" fill="none" stroke="#d8e2f2" stroke-width="2" opacity=".5"/>
  ${bunchuk(880, 548, 150)}
  ${standingWolf(586, 590, 118, false)}
  ${wolf(704, 530, 252)}
  <path d="${near}" fill="#070a0f"/>
  ${featherGrass(rnd, { from: -20, to: W + 20, y: 668, height: 92, count: 170 })}
  ${featherGrass(rnd, { from: -20, to: 260, y: 640, height: 170, count: 40 })}
  ${featherGrass(rnd, { from: 1000, to: W + 20, y: 640, height: 170, count: 34 })}
  <rect width="${W}" height="${H}" fill="url(#sw-vignette)"/>
</svg>`;
}

/**
 * «Лісові круки»: the band holds the roads and the fords of the forest and hides its loot in the
 * thickets. At dusk the river crossing lies in mist under layer after layer of spruce; above it on
 * its stilts stands the Nest of the Black Raven, a lantern in its window and the raven banner on its
 * roof, and the ravens of the band rise over the trees.
 */
function forestRavens() {
  const rnd = random(303);
  const river = 'M-40 600 C200 584 420 596 620 590 C820 584 1000 594 1240 588 L1240 660 C1000 668 820 656 620 662 C420 668 200 656 -40 664Z';
  const bank = hill([[-40, 672], [180, 660], [420, 676], [620, 664], [860, 676], [1080, 664], [1240, 676]]);
  const flock = [];

  for (let i = 0; i < 26; i += 1) {
    const x = between(rnd, 380, 960);
    const y = between(rnd, 90, 330);
    flock.push(raven(x, y, between(rnd, 9, 20), rnd() > 0.5));
  }

  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>
    ${sharedDefs({ rim: [1, 0.78, 0.45], rimLeft: true })}
    ${fireDefs('fr')}
    <linearGradient id="fr-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0e1a1a"/><stop offset=".4" stop-color="#2a3d34"/><stop offset=".62" stop-color="#7d7a4a"/><stop offset=".8" stop-color="#d6a457"/><stop offset="1" stop-color="#e8bd6a"/>
    </linearGradient>
    <radialGradient id="fr-sun" cx=".56" cy=".62" r=".46"><stop offset="0" stop-color="#ffe0a0" stop-opacity=".9"/><stop offset=".35" stop-color="#f2b25a" stop-opacity=".3"/><stop offset="1" stop-color="#f2b25a" stop-opacity="0"/></radialGradient>
    <linearGradient id="fr-mist-g" x1="0" y1="0" x2="0" y2="1"><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".62" stop-color="#fff"/><stop offset=".78" stop-color="#fff" stop-opacity=".8"/><stop offset=".86" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="fr-mist"><rect width="${W}" height="${H}" fill="url(#fr-mist-g)"/></mask>
    <linearGradient id="fr-haze-g" x1="0" y1="0" x2="0" y2="1"><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".58" stop-color="#fff" stop-opacity=".9"/><stop offset=".7" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="fr-haze"><rect width="${W}" height="${H}" fill="url(#fr-haze-g)"/></mask>
    <linearGradient id="fr-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8c7448"/><stop offset=".35" stop-color="#3c4a3c"/><stop offset="1" stop-color="#141c18"/></linearGradient>
    <linearGradient id="fr-rays-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe2a8" stop-opacity="0"/><stop offset=".6" stop-color="#ffe2a8" stop-opacity=".22"/><stop offset="1" stop-color="#ffe2a8" stop-opacity="0"/></linearGradient>
    <radialGradient id="fr-lamp" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".8"/><stop offset=".4" stop-color="#ff9e4a" stop-opacity=".25"/><stop offset="1" stop-color="#ff9e4a" stop-opacity="0"/></radialGradient>
    <radialGradient id="fr-vignette" cx=".5" cy=".46" r=".78"><stop offset=".48" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".78"/></radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#fr-sky)"/>
  <rect width="${W}" height="${H}" fill="url(#fr-sun)"/>
  ${forest(rnd, { from: -40, to: W + 40, base: 560, height: 170, width: 46, count: 44, color: '#5a5e44' })}
  ${noiseLayer({ id: 'fr-haze1', seed: 51, frequency: '0.004 0.03', color: '#e6c88e', opacity: 0.5, mask: 'fr-haze', contrast: 1.8 })}
  ${forest(rnd, { from: -40, to: W + 40, base: 578, height: 230, width: 58, count: 34, color: '#3a4434' })}
  <path d="M560 120 L620 600 L700 600 L640 120Z M680 140 L730 600 L790 600 L736 140Z" fill="url(#fr-rays-g)" style="mix-blend-mode:screen"/>
  ${forest(rnd, { from: -40, to: 460, base: 600, height: 300, width: 70, count: 10, color: '#222b23' })}
  ${forest(rnd, { from: 820, to: W + 40, base: 600, height: 310, width: 72, count: 10, color: '#222b23' })}
  <g fill="#14100c" stroke="#14100c">
    <path d="M846 600 L852 452 M904 600 L898 452 M846 520 L904 470 M904 520 L846 470" stroke-width="7" fill="none"/>
    <path d="M826 460 L924 460 L920 380 L830 380Z"/>
    <path d="M812 388 L874 330 L938 388Z"/>
    <path d="M874 330 L874 268" stroke-width="4"/>
  </g>
  <path d="M874 272 C900 266 916 280 934 276 C920 292 930 300 940 310 C916 306 898 296 874 302Z" fill="#0a0808"/>
  <rect x="862" y="402" width="24" height="26" fill="#ffc46a"/>
  <circle cx="874" cy="414" r="90" fill="url(#fr-lamp)" style="mix-blend-mode:screen"/>
  <path d="${river}" fill="url(#fr-water)"/>
  ${texture({ id: 'fr-water-tex', seed: 63, frequency: '0.004 0.12', shape: river, opacity: 0.45 })}
  <path d="M832 612 L916 612 L912 640 L836 640Z" fill="#ffb456" opacity=".35" filter="url(#blur-6)"/>
  <path d="M600 596 L640 596 M610 610 L660 610 M594 624 L650 624" stroke="#ffe0a0" stroke-width="2" opacity=".5"/>
  <g fill="#120f0c" stroke="#120f0c">
    <path d="M360 640 L380 596 L760 596 L780 640" fill="none" stroke-width="6"/>
    <path d="M376 600 L764 600 L764 588 L376 588Z"/>
    ${Array.from({ length: 10 }, (_, i) => `<path d="M${400 + i * 38} 600 L${400 + i * 38} 640" stroke-width="5"/>`).join('')}
  </g>
  ${noiseLayer({ id: 'fr-mist', seed: 57, frequency: '0.003 0.02', color: '#d8dccc', opacity: 0.55, mask: 'fr-mist', contrast: 2 })}
  <path d="${flock.join(' ')}" fill="#0b0a0a"/>
  <path d="${bank}" fill="#0b0f0c"/>
  ${texture({ id: 'fr-bank-tex', seed: 61, frequency: '0.02 0.07', shape: bank, opacity: 0.3 })}
  <path d="${spruce(rnd, 40, 720, 700, 150)} ${spruce(rnd, 170, 740, 560, 110)} ${spruce(rnd, 1170, 720, 720, 150)} ${spruce(rnd, 1040, 750, 540, 104)}" fill="#070a08"/>
  <path d="${raven(236, 236, 30, false)}" fill="#050606" transform="rotate(10 236 236)"/>
  <path d="M300 712 L520 690 L524 708 L304 730Z" fill="#0a0c0a"/>
  <g transform="translate(470 690)"><path d="M0 0 L0 -26" stroke="#0a0c0a" stroke-width="3"/>${fire(rnd, 'fr', { x: 0, y: -28, size: 6, glow: 2.2 })}</g>
  <rect width="${W}" height="${H}" fill="url(#fr-vignette)"/>
</svg>`;
}

/**
 * «Фінальна битва»: the King of robbers, a cossack once who betrayed the Sich, has made the three
 * bands one army. He stands on the rock of his stronghold in the glow of its fires, the crown on his
 * head and the fur cloak on his shoulders; behind him wave the banners of the three bands, the black
 * flag, the wolf tail and the raven, and his army fills the dark below with its torches.
 */
function finalBattle() {
  const rnd = random(404);
  const army = [];

  for (let i = 0; i < 26; i += 1) {
    const look = LOOKS[Math.floor(rnd() * LOOKS.length)];
    const left = i % 2 === 0;
    const x = left ? between(rnd, -20, 400) : between(rnd, 800, 1220);
    const y = between(rnd, 690, 790);
    army.push([look, x, y, between(rnd, 120, 190) * (y / 760), rnd() > 0.5]);
  }
  army.sort((a, b) => a[2] - b[2]);
  const black = banner(rnd, { x: 420, top: 180, pole: 400, length: 200, depth: 110, wind: -1, torn: true });
  const raven1 = banner(rnd, { x: 790, top: 190, pole: 390, length: 190, depth: 104, wind: 1 });
  const rock = 'M420 ' + (H + 40) + ' L440 640 C470 600 520 590 560 594 C600 586 650 588 700 596 C740 600 770 620 790 650 L810 ' + (H + 40) + 'Z';
  const fort = ridge(rnd, { y: 470, amp: 30, rough: 0.6 });
  const palisade = Array.from({ length: 60 }, (_, i) => {
    const x = -20 + i * 21;
    const top = 420 + Math.sin(i * 0.7) * 6 + between(rnd, -6, 6);

    return `M${f(x)} 520 L${f(x)} ${f(top + 10)} L${f(x + 9)} ${f(top)} L${f(x + 18)} ${f(top + 10)} L${f(x + 18)} 520Z`;
  }).join(' ');

  return `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>
    ${people()}
    ${sharedDefs({ rim: [1, 0.42, 0.24] })}
    ${fireDefs('fb')}
    <filter id="king" color-interpolation-filters="sRGB">
      <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0.03  0 0 0 0 0.02  0 0 0 0 0.02  0 0 0 1 0" result="dark"/>
      <feOffset in="SourceAlpha" dx="-4" dy="-2" result="a"/><feComposite in="SourceAlpha" in2="a" operator="out" result="ea"/>
      <feOffset in="SourceAlpha" dx="4" dy="-2" result="b"/><feComposite in="SourceAlpha" in2="b" operator="out" result="eb"/>
      <feMerge result="edges"><feMergeNode in="ea"/><feMergeNode in="eb"/></feMerge>
      <feColorMatrix in="edges" type="matrix" values="0 0 0 0 1  0 0 0 0 0.38  0 0 0 0 0.2  0 0 0 1 0"/>
      <feGaussianBlur stdDeviation="1.2" result="rim"/>
      <feComposite in="rim" in2="SourceAlpha" operator="in" result="inside"/>
      <feMerge><feMergeNode in="dark"/><feMergeNode in="inside"/></feMerge>
    </filter>
    <linearGradient id="fb-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0c0608"/><stop offset=".4" stop-color="#3a0e10"/><stop offset=".66" stop-color="#8a2416"/><stop offset=".84" stop-color="#d9581e"/><stop offset="1" stop-color="#f08a34"/>
    </linearGradient>
    <radialGradient id="fb-blaze" cx=".5" cy=".7" r=".55"><stop offset="0" stop-color="#ffb060" stop-opacity=".7"/><stop offset=".5" stop-color="#e2502a" stop-opacity=".22"/><stop offset="1" stop-color="#e2502a" stop-opacity="0"/></radialGradient>
    <linearGradient id="fb-smoke-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#fff" stop-opacity=".7"/><stop offset=".75" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="fb-smoke"><rect width="${W}" height="${H}" fill="url(#fb-smoke-g)"/></mask>
    <linearGradient id="fb-cloth-black" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22141a"/><stop offset=".5" stop-color="#0b0809"/><stop offset="1" stop-color="#26161a"/></linearGradient>
    <linearGradient id="fb-cloth-raven" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2a2c34"/><stop offset=".5" stop-color="#121318"/><stop offset="1" stop-color="#2c2e36"/></linearGradient>
    <linearGradient id="fb-rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a1c14"/><stop offset=".12" stop-color="#22100c"/><stop offset="1" stop-color="#0a0606"/></linearGradient>
    <radialGradient id="fb-vignette" cx=".5" cy=".45" r=".78"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".8"/></radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#fb-sky)"/>
  ${noiseLayer({ id: 'fb-c1', seed: 71, frequency: '0.003 0.01', color: '#1a0809', opacity: 0.85, mask: 'fb-smoke', contrast: 2.2 })}
  ${noiseLayer({ id: 'fb-c2', seed: 73, frequency: '0.005 0.016', color: '#ff7a3a', opacity: 0.35, mask: 'fb-smoke', contrast: 3 })}
  <rect width="${W}" height="${H}" fill="url(#fb-blaze)"/>
  <path d="${fort}" fill="#2a0e0c" opacity=".9"/>
  <path d="${palisade}" fill="#1a0a09"/>
  <g transform="translate(300 432)"><path d="M-40 90 L-40 -40 L40 -40 L40 90Z M-52 -36 L0 -90 L52 -36Z" fill="#160808"/></g>
  <g transform="translate(940 430)"><path d="M-40 90 L-40 -40 L40 -40 L40 90Z M-52 -36 L0 -90 L52 -36Z" fill="#160808"/></g>
  ${fire(rnd, 'fb', { x: 300, y: 360, size: 24, glow: 1.4 })}
  ${fire(rnd, 'fb', { x: 940, y: 356, size: 22, glow: 1.4 })}
  <path d="${black.pole}" stroke="#0a0607" stroke-width="7" stroke-linecap="round"/>
  <path d="${black.cloth}" fill="url(#fb-cloth-black)"/>
  <path d="${black.cloth}" fill="none" stroke="#f0703a" stroke-width="2" opacity=".4" filter="url(#blur-2)"/>
  <path d="${raven1.pole}" stroke="#0a0607" stroke-width="7" stroke-linecap="round"/>
  <path d="${raven1.cloth}" fill="url(#fb-cloth-raven)"/>
  <path d="${raven1.cloth}" fill="none" stroke="#f0703a" stroke-width="2" opacity=".35" filter="url(#blur-2)"/>
  <path d="${raven(880, 244, 40, true)}" fill="#c9a24a" opacity=".8"/>
  ${bunchuk(520, 600, 330).replace(/#0b0d12/g, '#0a0607')}
  <path d="${rock}" fill="url(#fb-rock)"/>
  ${texture({ id: 'fb-rock-tex', seed: 77, frequency: '0.02 0.06', shape: rock, opacity: 0.45 })}
  <path d="${rock}" fill="none" stroke="#ff7a3a" stroke-width="2.5" opacity=".45" filter="url(#blur-2)"/>
  ${person('general', { x: 612, y: 606, height: 300, filter: 'king' })}
  <path d="M594 318 l5 -22 l9 13 l6 -20 l6 20 l9 -13 l5 22z" fill="#c9a24a" stroke="#ffd98a" stroke-width="1.2"/>
  <circle cx="612" cy="306" r="30" fill="#ffcf6a" opacity=".12" filter="url(#blur-6)"/>
  ${army.map(([look, x, y, height, flip]) => person(look, { x, y, height, flip, filter: 'crowd' })).join('')}
  ${[
    [120, 640],
    [250, 668],
    [360, 652],
    [880, 650],
    [990, 670],
    [1100, 644],
  ]
    .map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="M0 40 L0 -10" stroke="#0a0607" stroke-width="4"/>${fire(rnd, 'fb', { x: 0, y: -10, size: 9, glow: 1.4 })}</g>`)
    .join('')}
  ${embers(rnd, { x: 600, y: 700, spread: 520, rise: 640, count: 120 })}
  <rect width="${W}" height="${H}" fill="url(#fb-vignette)"/>
</svg>`;
}

// 3 : 2. A card shows anything from a band 2 : 1 on a phone to a square on a wide screen, so what
// matters stands in the middle.
export const CAMPAIGNS = [
  ['black-flag', blackFlag],
  ['steppe-wolves', steppeWolves],
  ['forest-ravens', forestRavens],
  ['final-battle', finalBattle],
].map(([name, draw]) => ({ name, width: 1200, height: 800, widths: [1200, 600], draw }));
