// The buildings and things of the maps of the journey (§24.5), drawn anew for the painter of the maps
// (maps.mjs): the sketches only say what stands where (data-thing). Every thing is a small model in
// the view of a map: its front and its top, wood, thatch, whitewash and canvas with their grain, lit by
// the low sun on the upper left, its shadow on the ground to the lower right. The sizes are those of
// the sketches, in the units of a map.
const f = (n) => Math.round(n * 100) / 100;

// The materials: a grain of noise multiplied into the colours of a part.
export function thingDefs() {
  const grain = (id, frequency, low, high, seed) =>
    `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">` +
    `<feTurbulence type="fractalNoise" baseFrequency="${frequency}" numOctaves="2" seed="${seed}" result="n"/>` +
    `<feColorMatrix in="n" type="matrix" values="${high - low} 0 0 0 ${low}  ${high - low} 0 0 0 ${low}  ${high - low} 0 0 0 ${low}  0 0 0 0 1" result="m"/>` +
    `<feComposite in="SourceGraphic" in2="m" operator="arithmetic" k1="1" k2="0" k3="0" k4="0"/></filter>`;

  return (
    grain('t-wood', '1.2 0.09', 0.62, 1.08, 3) +
    grain('t-log', '0.12 1.1', 0.66, 1.06, 5) +
    grain('t-straw', '0.25 1.6', 0.6, 1.1, 7) +
    grain('t-cloth', '0.9 0.9', 0.8, 1.04, 9) +
    grain('t-lime', '0.5 0.5', 0.84, 1.03, 11) +
    grain('t-hair', '0.15 0.9', 0.6, 1.1, 13) +
    `<filter id="t-shadow" x="-30%" y="-30%" width="160%" height="160%"><feColorMatrix type="matrix" values="0 0 0 0 0.02  0 0 0 0 0.02  0 0 0 0 0.01  0 0 0 0.62 0"/><feGaussianBlur stdDeviation="1.6"/></filter>` +
    `<filter id="t-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2"/></filter>` +
    `<filter id="t-glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="5"/></filter>` +
    `<filter id="t-flame" x="-50%" y="-80%" width="200%" height="260%"><feTurbulence type="fractalNoise" baseFrequency="0.25 0.12" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.5" xChannelSelector="R" yChannelSelector="G"/></filter>` +
    `<linearGradient id="t-lime-g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ece4d0"/><stop offset=".55" stop-color="#d9cfb6"/><stop offset="1" stop-color="#a99e84"/></linearGradient>` +
    `<linearGradient id="t-thatch-front" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c7a764"/><stop offset=".7" stop-color="#a3823f"/><stop offset="1" stop-color="#6e5428"/></linearGradient>` +
    `<linearGradient id="t-thatch-side" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a6c34"/><stop offset="1" stop-color="#4e3b1c"/></linearGradient>` +
    `<linearGradient id="t-thatch-lit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dcc07c"/><stop offset="1" stop-color="#a88a48"/></linearGradient>` +
    `<linearGradient id="t-timber" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8a6a46"/><stop offset=".5" stop-color="#6a4e32"/><stop offset="1" stop-color="#3e2c1c"/></linearGradient>` +
    `<linearGradient id="t-timber-dark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5e4632"/><stop offset=".5" stop-color="#44322a"/><stop offset="1" stop-color="#26201c"/></linearGradient>` +
    `<linearGradient id="t-shingle-lit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a6248"/><stop offset="1" stop-color="#4e3c2c"/></linearGradient>` +
    `<linearGradient id="t-shingle-dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3c2e22"/><stop offset="1" stop-color="#241c16"/></linearGradient>` +
    `<linearGradient id="t-canvas-lit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2d4b0"/><stop offset="1" stop-color="#b9a47a"/></linearGradient>` +
    `<linearGradient id="t-canvas-dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9c8762"/><stop offset="1" stop-color="#6c5a3e"/></linearGradient>` +
    `<radialGradient id="t-fireglow"><stop offset="0" stop-color="#ffb04a" stop-opacity=".75"/><stop offset=".45" stop-color="#e86a24" stop-opacity=".25"/><stop offset="1" stop-color="#e86a24" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="t-flame-g" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff2c0"/><stop offset=".35" stop-color="#ffc050"/><stop offset=".75" stop-color="#ef6a1f"/><stop offset="1" stop-color="#b3261a" stop-opacity="0"/></linearGradient>` +
    `<linearGradient id="t-pit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2c1e"/><stop offset=".45" stop-color="#120e0a"/><stop offset="1" stop-color="#050403"/></linearGradient>`
  );
}

// A log seen from its side, round in the light: its dark body, its lit flank, its edge in the shade.
function log(x1, y1, x2, y2, w, wood = '#5c4430') {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy) || 1;
  // Towards the sun on the upper left, across the log.
  let nx = -dy / length;
  let ny = dx / length;
  if (nx + ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  const o = w * 0.22;

  return (
    `<path d="M${f(x1)} ${f(y1)} L${f(x2)} ${f(y2)}" stroke="#241a12" stroke-width="${f(w + 1)}" stroke-linecap="round"/>` +
    `<path d="M${f(x1)} ${f(y1)} L${f(x2)} ${f(y2)}" stroke="${wood}" stroke-width="${f(w)}" stroke-linecap="round"/>` +
    `<path d="M${f(x1 + nx * o)} ${f(y1 + ny * o)} L${f(x2 + nx * o)} ${f(y2 + ny * o)}" stroke="#9a7a52" stroke-width="${f(w * 0.32)}" stroke-linecap="round" opacity=".85"/>`
  );
}

// A sharpened log standing upright: its point lit on the left, its body round.
function stake(x, base, h, w) {
  const top = base - h;

  return (
    `<path d="M${f(x - w / 2)} ${f(base)} V${f(top + w * 0.9)} L${f(x)} ${f(top)} L${f(x + w / 2)} ${f(top + w * 0.9)} V${f(base)}Z" fill="url(#t-timber)" stroke="#20160e" stroke-width=".7"/>` +
    `<path d="M${f(x - w / 2)} ${f(top + w * 0.9)} L${f(x)} ${f(top)} L${f(x)} ${f(top + w * 1.1)}Z" fill="#c4a274" opacity=".7"/>` +
    `<path d="M${f(x - w * 0.18)} ${f(base - 1)} V${f(top + w * 1.2)}" stroke="#a88a60" stroke-width="${f(w * 0.18)}" opacity=".6"/>`
  );
}

// A whitewashed khata under a thatched hip roof, its two little windows and its door.
function khata(w, h, roofH, { walls = 'lime' } = {}) {
  const half = w / 2;
  const eave = -h + 2;
  const over = w * 0.12;
  const ridge = half * 0.42;
  const wall = walls === 'lime' ? 'url(#t-lime-g)' : walls === 'dark' ? 'url(#t-timber-dark)' : 'url(#t-timber)';
  const window = (x) =>
    `<rect x="${f(x)}" y="${f(-h * 0.62)}" width="${f(w * 0.12)}" height="${f(h * 0.3)}" fill="#1a1f22" stroke="#5a4130" stroke-width=".9"/>` +
    `<path d="M${f(x + w * 0.06)} ${f(-h * 0.62)} V${f(-h * 0.32)}" stroke="#5a4130" stroke-width=".6"/>`;

  return (
    // The walls, a darker band of earth at their foot.
    `<g filter="url(#${walls === 'lime' ? 't-lime' : 't-wood'})"><rect x="${f(-half)}" y="${f(-h)}" width="${f(w)}" height="${f(h)}" fill="${wall}"/>` +
    (walls === 'lime' ? `<rect x="${f(-half)}" y="${f(-h * 0.16)}" width="${f(w)}" height="${f(h * 0.16)}" fill="#7a6a4e" opacity=".75"/>` : `<path d="${Array.from({ length: Math.max(2, Math.round(h / 5)) }, (_, i) => `M${f(-half)} ${f(-h + (i + 1) * (h / Math.max(2, Math.round(h / 5))))} H${f(half)}`).join(' ')}" stroke="#1e1610" stroke-width=".7" opacity=".7"/>`) +
    `</g>` +
    window(-half + w * 0.12) +
    window(half - w * 0.24) +
    `<rect x="${f(-w * 0.07)}" y="${f(-h * 0.72)}" width="${f(w * 0.14)}" height="${f(h * 0.72)}" fill="#4a3424" stroke="#2a1c12" stroke-width=".8"/>` +
    // The shadow of the eaves on the wall.
    `<rect x="${f(-half)}" y="${f(-h)}" width="${f(w)}" height="${f(h * 0.2)}" fill="#000" opacity=".28"/>` +
    // The roof: its lit left hip, its front, its right hip in the shade, its ridge.
    `<g filter="url(#t-straw)">` +
    `<path d="M${f(-half - over)} ${f(eave)} L${f(-ridge)} ${f(-h - roofH)} L${f(-ridge + 2)} ${f(eave + 1)}Z" fill="url(#t-thatch-lit)"/>` +
    `<path d="M${f(-half - over + 2)} ${f(eave + 1)} L${f(-ridge)} ${f(-h - roofH)} L${f(ridge)} ${f(-h - roofH)} L${f(half + over - 2)} ${f(eave + 1)}Z" fill="url(#t-thatch-front)"/>` +
    `<path d="M${f(ridge)} ${f(-h - roofH)} L${f(half + over)} ${f(eave)} L${f(half + over - 3)} ${f(eave + 1.5)}Z" fill="url(#t-thatch-side)"/>` +
    `</g>` +
    `<path d="M${f(-half - over)} ${f(eave)} L${f(half + over)} ${f(eave)}" stroke="#3e2e16" stroke-width="1.6"/>` +
    `<path d="M${f(-ridge)} ${f(-h - roofH)} H${f(ridge)}" stroke="#e8d498" stroke-width="1.4" stroke-linecap="round"/>`
  );
}

// A tower of logs: its body, a gallery under a roof of shingles, a window with a fire in it.
function keep(w, h, { dark = true, lamp = true } = {}) {
  const half = w / 2;
  const roofH = w * 0.95;
  const logs = Math.max(3, Math.round(w / 6));
  const body = Array.from({ length: logs }, (_, i) => {
    const lw = w / logs;
    const x = -half + lw * (i + 0.5);

    return `<rect x="${f(x - lw / 2)}" y="${f(-h)}" width="${f(lw)}" height="${f(h)}" fill="url(#${dark ? 't-timber-dark' : 't-timber'})"/>` + `<path d="M${f(x - lw * 0.22)} ${f(-h + 2)} V-1" stroke="#a08058" stroke-width="${f(lw * 0.18)}" opacity="${dark ? 0.35 : 0.55}"/>`;
  }).join('');

  return (
    `<g filter="url(#t-log)">${body}</g>` +
    `<path d="M${f(-half)} ${f(-h)} V0 M${f(half)} ${f(-h)} V0" stroke="#140e0a" stroke-width="1"/>` +
    (lamp ? `<rect x="${f(-w * 0.12)}" y="${f(-h * 0.72)}" width="${f(w * 0.24)}" height="${f(h * 0.12)}" fill="#ffb24a"/><rect x="${f(-w * 0.22)}" y="${f(-h * 0.78)}" width="${f(w * 0.44)}" height="${f(h * 0.24)}" fill="#ff9a3a" opacity=".25" filter="url(#t-soft)"/>` : '') +
    // The gallery on its beams.
    `<rect x="${f(-half - 4)}" y="${f(-h - 7)}" width="${f(w + 8)}" height="7" fill="url(#t-timber)" stroke="#1a120c" stroke-width=".8" filter="url(#t-wood)"/>` +
    `<path d="M${f(-half - 4)} ${f(-h)} L${f(-half)} ${f(-h + 6)} M${f(half + 4)} ${f(-h)} L${f(half)} ${f(-h + 6)}" stroke="#2a1c12" stroke-width="1.4"/>` +
    // The roof of shingles, lit on the left.
    `<g filter="url(#t-wood)"><path d="M${f(-half - 7)} ${f(-h - 7)} L0 ${f(-h - 7 - roofH)} L0 ${f(-h - 6)}Z" fill="url(#t-shingle-lit)"/>` +
    `<path d="M0 ${f(-h - 7 - roofH)} L${f(half + 7)} ${f(-h - 7)} L0 ${f(-h - 6)}Z" fill="url(#t-shingle-dark)"/></g>` +
    `<path d="M${f(-half - 7)} ${f(-h - 7)} L${f(half + 7)} ${f(-h - 7)}" stroke="#1a120c" stroke-width="1.1"/>` +
    `<path d="${Array.from({ length: 4 }, (_, i) => `M${f(-half - 7 + (i + 1) * ((half + 7) / 5))} ${f(-h - 7 - ((i + 1) * roofH) / 5)} H${f(-((half + 7) * (4 - i)) / 5 + 0)}`).join(' ')}" stroke="#2a2018" stroke-width=".5" opacity=".6"/>`
  );
}

// A watch post: four legs braced crosswise under a little hut with a pyramid roof.
function watchpost() {
  return (
    log(-15, 0, -11, -60, 3.6) +
    log(15, 0, 11, -60, 3.6) +
    log(-13, -30, 13, -30, 2.6) +
    log(-14, -12, 12, -48, 2.2) +
    log(14, -12, -12, -48, 2.2) +
    `<rect x="-19" y="-73" width="38" height="14" fill="url(#t-timber)" stroke="#1a120c" stroke-width=".8" filter="url(#t-wood)"/>` +
    `<rect x="-14" y="-70" width="8" height="6" fill="#1a1410"/><rect x="6" y="-70" width="8" height="6" fill="#1a1410"/>` +
    `<g filter="url(#t-wood)"><path d="M-24 -73 L0 -94 L0 -72Z" fill="url(#t-shingle-lit)"/><path d="M0 -94 L24 -73 L0 -72Z" fill="url(#t-shingle-dark)"/></g>` +
    `<path d="M-24 -73 H24" stroke="#1a120c" stroke-width="1"/>`
  );
}

// A conical tent of canvas: its lit side, its side in the shade, its seams, its door and its pole.
function tent(w, h) {
  const half = w / 2;

  return (
    `<g filter="url(#t-cloth)"><path d="M${f(-half)} 0 L0 ${f(-h)} L${f(w * 0.06)} 0Z" fill="url(#t-canvas-lit)"/>` +
    `<path d="M${f(w * 0.06)} 0 L0 ${f(-h)} L${f(half)} 0Z" fill="url(#t-canvas-dark)"/></g>` +
    `<path d="M${f(-half * 0.5)} 0 L0 ${f(-h)} M${f(half * 0.5)} 0 L0 ${f(-h)}" stroke="#6a5638" stroke-width=".6" opacity=".7"/>` +
    `<path d="M${f(-w * 0.1)} 0 L${f(w * 0.02)} ${f(-h * 0.42)} L${f(w * 0.12)} 0Z" fill="#2a2018"/>` +
    `<path d="M${f(w * 0.02)} ${f(-h * 0.42)} L${f(w * 0.2)} 0" stroke="#b9a47a" stroke-width=".8"/>` +
    `<path d="M0 ${f(-h)} V${f(-h - 4)}" stroke="#3a2a1c" stroke-width="1.4"/>` +
    `<path d="M${f(-half)} 0 L${f(-half - 6)} 3 M${f(half)} 0 L${f(half + 6)} 3" stroke="#8a7a5a" stroke-width=".5"/>`
  );
}

// A fire in a ring of stones: its logs, its flames, the glow on the ground around it.
function campfire() {
  const stones = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * 2 * Math.PI;

    return `<ellipse cx="${f(Math.cos(a) * 7)}" cy="${f(Math.sin(a) * 3.2)}" rx="2.2" ry="1.6" fill="#6a6660" stroke="#2a2826" stroke-width=".5"/>`;
  }).join('');

  return (
    `<ellipse cx="0" cy="-2" rx="34" ry="18" fill="url(#t-fireglow)" style="mix-blend-mode:screen"/>` +
    stones +
    log(-6, 1, 6, -2, 2.4, '#3a2a1c') +
    log(6, 1, -6, -2, 2.4, '#3a2a1c') +
    `<g filter="url(#t-flame)"><path d="M-5 0 C-6 -6 -2 -9 -1 -16 C1 -10 4 -9 3 -4 C5 -7 6 -9 6 -12 C8 -6 7 -2 5 0Z" fill="url(#t-flame-g)"/></g>` +
    `<ellipse cx="0" cy="-3" rx="4" ry="3" fill="#fff4d0" opacity=".8" filter="url(#t-soft)"/>` +
    `<path d="M2 -16 C6 -24 0 -30 6 -38" stroke="#8a8478" stroke-width="3" opacity=".22" fill="none" filter="url(#t-soft)"/>`
  );
}

// A cart of planks on two wheels, its shafts; a broken one lost a wheel.
function cart(broken) {
  const wheel = (cx, cy) =>
    `<ellipse cx="${cx}" cy="${cy}" rx="8.5" ry="9" fill="none" stroke="#2a1c12" stroke-width="2.6"/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="8.5" ry="9" fill="none" stroke="#7a5a3a" stroke-width="1.2"/>` +
    `<path d="M${cx - 8} ${cy} H${cx + 8} M${cx} ${cy - 8.5} V${cy + 8.5} M${cx - 6} ${cy - 6} L${cx + 6} ${cy + 6} M${cx + 6} ${cy - 6} L${cx - 6} ${cy + 6}" stroke="#5a4130" stroke-width=".9"/>` +
    `<circle cx="${cx}" cy="${cy}" r="1.6" fill="#3a2a1c"/>`;

  return (
    `<g transform="rotate(${broken ? -10 : 0})">` +
    `<path d="M30 -14 L54 -6" stroke="#2a1c12" stroke-width="3"/><path d="M30 -15 L54 -7" stroke="#8a6a46" stroke-width="1"/>` +
    `<g filter="url(#t-wood)"><path d="M-30 -26 H30 L27 -9 H-27Z" fill="url(#t-timber)"/><path d="M-30 -26 H30 L32 -30 H-28Z" fill="#a07e54"/></g>` +
    `<path d="M-30 -26 H30 M-28 -20 H28 M-27 -14 H27" stroke="#2a1c12" stroke-width=".7" opacity=".7"/>` +
    `<rect x="-22" y="-34" width="18" height="8" fill="#8a7650" opacity=".85"/><rect x="-2" y="-33" width="14" height="7" fill="#76664a" opacity=".85"/>` +
    wheel(-16, -4) +
    (broken ? `<ellipse cx="40" cy="10" rx="10" ry="3.6" fill="none" stroke="#2a1c12" stroke-width="2.4"/><ellipse cx="40" cy="10" rx="10" ry="3.6" fill="none" stroke="#7a5a3a" stroke-width="1"/>` : wheel(16, -4)) +
    `</g>`
  );
}

// A chest bound in iron, its lid lighter in the light.
function chest(x, w, h) {
  return (
    `<g filter="url(#t-wood)"><rect x="${f(x)}" y="${f(-h)}" width="${f(w)}" height="${f(h)}" fill="url(#t-timber)"/><path d="M${f(x)} ${f(-h)} L${f(x + 3)} ${f(-h - 4)} H${f(x + w + 3)} L${f(x + w)} ${f(-h)}Z" fill="#a8885a"/></g>` +
    `<path d="M${f(x + w * 0.25)} ${f(-h - 3)} V0 M${f(x + w * 0.75)} ${f(-h - 3)} V0" stroke="#3a3632" stroke-width="1.4"/>` +
    `<rect x="${f(x + w / 2 - 1.6)}" y="${f(-h * 0.7)}" width="3.2" height="3.6" fill="#d8b24a"/>`
  );
}

// A round shield: its boards, its iron boss, its painted halves.
function shield(cx, r) {
  return (
    `<g filter="url(#t-wood)"><circle cx="${f(cx)}" cy="${f(-r)}" r="${f(r)}" fill="#7a5a3a"/>` +
    `<path d="M${f(cx)} ${f(-2 * r)} A${f(r)} ${f(r)} 0 0 0 ${f(cx)} 0Z" fill="#8e2620" opacity=".85"/></g>` +
    `<circle cx="${f(cx)}" cy="${f(-r)}" r="${f(r)}" fill="none" stroke="#3a3632" stroke-width="1.4"/>` +
    `<circle cx="${f(cx)}" cy="${f(-r)}" r="${f(r * 0.28)}" fill="#8a8a86"/><circle cx="${f(cx - r * 0.1)}" cy="${f(-r - r * 0.1)}" r="${f(r * 0.1)}" fill="#e0e0d8"/>`
  );
}

// A banner on its pole, its cloth in folds: crimson, or black for the band.
function banner(black) {
  const [lit, dark] = black ? ['#2a2426', '#0c0a0b'] : ['#c03a2e', '#6e1c17'];

  return (
    `<path d="M0 0 L5 -40" stroke="#2a1c12" stroke-width="2.2" stroke-linecap="round"/><path d="M-0.6 -1 L4.2 -39" stroke="#8a6a46" stroke-width=".7"/>` +
    `<circle cx="5.2" cy="-41" r="1.6" fill="#c9a24a"/>` +
    `<path d="M5 -38 C12 -41 18 -35 26 -37 C23 -31 25 -27 28 -23 C20 -21 13 -27 5 -24Z" fill="${dark}"/>` +
    `<path d="M5 -38 C12 -41 18 -35 26 -37 C23 -34 22 -32 22 -30 C15 -31 10 -33 5 -31Z" fill="${lit}" opacity=".9"/>`
  );
}

// The standard of the steppe: a pole, an iron crescent, grey horsetails in the wind.
function standard() {
  return (
    `<path d="M0 0 V-62" stroke="#2a1c12" stroke-width="2.4"/><path d="M-0.6 0 V-61" stroke="#8a6a46" stroke-width=".7"/>` +
    `<path d="M-9 -48 H9" stroke="#3a2a1c" stroke-width="2"/>` +
    `<path d="M-5 -66 a5 5 0 1 0 10 0 a4 4 0 1 1 -10 0Z" fill="#b8bcc0"/>` +
    `<g filter="url(#t-hair)"><path d="M-8 -47 C-12 -38 -10 -28 -6 -18 L-3 -18 C-6 -28 -6 -38 -5 -47Z M-1 -47 C-3 -36 -1 -26 2 -16 L5 -16 C2 -26 2 -36 2 -47Z M6 -47 C9 -38 8 -28 5 -20 L8 -20 C11 -28 12 -38 9 -47Z" fill="#a8a8a0"/></g>`
  );
}

// A robber of the band: his cloak, his hood, his club, small as a man is on a map.
function bandit() {
  return (
    `<path d="M-7 0 C-8 -10 -7 -20 -5 -25 C-3 -28 3 -28 5 -25 C7 -20 8 -10 7 0Z" fill="#3a2e26"/>` +
    `<path d="M-7 0 C-8 -10 -7 -20 -5 -25 C-3 -27 -1 -27 0 -26 C-2 -18 -2 -8 -1 0Z" fill="#5a4a3a"/>` +
    `<circle cx="0" cy="-30" r="5.2" fill="#2a221c"/><path d="M-5 -30 C-5 -37 5 -37 5 -30 C3 -33 -3 -33 -5 -30Z" fill="#4a3c30"/>` +
    `<circle cx="1.5" cy="-29.5" r="2" fill="#c8a080"/>` +
    `<path d="M5 -20 L17 -34" stroke="#3a2a1c" stroke-width="2.6" stroke-linecap="round"/><circle cx="17" cy="-34" r="2.6" fill="#4a3624"/>`
  );
}

// A horse standing or walking, brown, a rider of the band on it with his cap and maybe a spear.
function horse(rider, spear) {
  return (
    `<path d="M-16 -20 C-15 -25 4 -25 9 -22 L14 -32 C15 -34 18 -34 20 -32 L24 -27 L21 -23 L15 -24 L13 -17 L12 0 H9 L8 -10 H-10 L-11 0 H-14 L-16 -12Z" fill="#5a3a22"/>` +
    `<path d="M-16 -20 C-15 -25 4 -25 9 -22 L10 -21 C2 -22 -12 -22 -14 -18Z" fill="#8a5e3a"/>` +
    `<path d="M14 -32 C15 -34 18 -34 20 -32 L18 -31Z" fill="#8a5e3a"/>` +
    `<path d="M-16 -19 C-22 -18 -24 -12 -25 -6" stroke="#2a1a10" stroke-width="3" stroke-linecap="round" fill="none"/>` +
    `<path d="M9 -22 L14 -32" stroke="#2a1a10" stroke-width="1.6"/>` +
    (rider
      ? `<path d="M-5 -22 L-3 -34 H3 L5 -22Z" fill="#3a2e26"/><path d="M-5 -22 L-3 -34 H-1 L-2 -22Z" fill="#5a4a3a"/>` +
        `<circle cx="0" cy="-37.5" r="3.6" fill="#c8a080"/><path d="M-3.8 -38 C-4 -43 4 -43 4 -38Z" fill="#2a221c"/><path d="M-3 -42 C-6 -42 -8 -40 -8 -37" stroke="#8e2620" stroke-width="1.6" fill="none"/>` +
        `<path d="M-2 -20 L-4 -10" stroke="#3a2e26" stroke-width="2.2" stroke-linecap="round"/>` +
        (spear ? `<path d="M-12 -24 L22 -50" stroke="#3a2a1c" stroke-width="1.8" stroke-linecap="round"/><path d="M22 -50 L26 -55 L23 -48Z" fill="#c0c4c8"/>` : '')
      : '')
  );
}

// A wolf of the band, grey, sitting.
function wolf() {
  return (
    `<path d="M0 -14 l6 -18 l4 -14 l6 -10 l3 9 l7 3 l-4 6 l-4 2 l2 16 l14 10 l20 2 l4 8 l-58 0z" fill="#6a6a66" filter="url(#t-hair)"/>` +
    `<path d="M16 -56 l3 9 l7 3 l-4 6 l-4 2 l2 16 l-6 -10 l-4 -20z" fill="#9a9a94" filter="url(#t-hair)"/>` +
    `<circle cx="22" cy="-49" r="1" fill="#e8c050"/>`
  );
}

// A raven in flight over the land, its shadow far below it.
function bird(x, y, s) {
  return `<path d="M${f(x - s)} ${f(y)} q${f(s / 2)} ${f(-s / 2)} ${f(s)} ${f(-s / 16)} q${f(s / 2)} ${f(-(7 * s) / 16)} ${f(s)} ${f(s / 16)} q${f(-s / 2)} ${f(-(3 * s) / 16)} ${f(-s)} ${f(s / 4)} q${f(-s / 2)} ${f(-(7 * s) / 16)} ${f(-s)} ${f(-s / 4)}z" fill="#14161a"/>`;
}

// A stone idol of the steppe, a kamiana baba: a weathered figure holding a cup at its belly, lichen
// on its stone, a flat stone at its foot.
function idol() {
  return (
    `<ellipse cx="0" cy="0" rx="9" ry="2.6" fill="#55574f"/>` +
    `<path d="M-6.5 0 V-15 Q-6.5 -19 -4.5 -20 L4.5 -20 Q6.5 -19 6.5 -15 V0Z" fill="#8e9088"/>` +
    `<path d="M1.5 0 V-20 L4.5 -20 Q6.5 -19 6.5 -15 V0Z" fill="#5e6058"/>` +
    `<ellipse cx="0" cy="-24" rx="4.6" ry="5" fill="#9c9e96"/>` +
    `<path d="M0.8 -28.8 Q4.6 -28 4.6 -24 Q4.6 -19.6 0.8 -19.2Z" fill="#64665e"/>` +
    `<path d="M-4.6 -26 Q0 -30.5 4.6 -26 M-6 -12.5 Q0 -9 6 -12.5" stroke="#4e5048" stroke-width=".9" fill="none"/>` +
    `<rect x="-1.6" y="-11.5" width="3.2" height="3.4" rx=".8" fill="#6e7068"/>` +
    `<circle cx="-3.6" cy="-5" r="1.4" fill="#7e8c5a" opacity=".7"/><circle cx="3.2" cy="-17" r="1.1" fill="#7e8c5a" opacity=".6"/><circle cx="-2" cy="-25" r=".9" fill="#7e8c5a" opacity=".55"/>`
  );
}

// A patch of grass round a point: a few clumps of blades, dark at their hearts and dry at their tips,
// a silvery plume of feather grass here and there.
function tuft(i) {
  let seed = i * 7919 + 17;
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;

    return seed / 2 ** 32;
  };
  const colours = ['#3a3a22', '#4e4c2e', '#686038', '#847850'];
  let out = '';
  const clumps = 3 + Math.floor(rnd() * 3);

  for (let c = 0; c < clumps; c += 1) {
    const cx = (rnd() - 0.5) * 24;
    const cy = (rnd() - 0.5) * 10;
    const size = 0.55 + rnd() * 0.5;

    for (let b = 0; b < 9; b += 1) {
      const a = -Math.PI / 2 + (b / 8 - 0.5) * 1.9 + (rnd() - 0.5) * 0.3;
      const length = (7 + rnd() * 7) * size;
      out += `<path d="M${f(cx)} ${f(cy)} Q${f(cx + Math.cos(a) * length * 0.3)} ${f(cy + Math.sin(a) * length * 0.75)} ${f(cx + Math.cos(a) * length)} ${f(cy + Math.sin(a) * length)}" stroke="${colours[Math.floor(rnd() * colours.length)]}" stroke-width=".9" fill="none" stroke-linecap="round"/>`;
    }
    if (rnd() < 0.5) {
      out += `<path d="M${f(cx)} ${f(cy - 11 * size)} q-3 -2 -6 -1" stroke="#bcb8a2" stroke-width=".7" fill="none" stroke-linecap="round" opacity=".55"/>`;
    }
  }

  return out;
}

// The tracks of a band of riders: the grass trampled along their way and the dents of hooves in it,
// dark, their far edges catching the light.
function hoofprints(d) {
  const track = (dx, dy, dash, offset, colour, width, opacity) =>
    `<path d="${d}" transform="translate(${dx} ${dy})" fill="none" stroke="${colour}" stroke-width="${width}" stroke-dasharray="${dash}" stroke-dashoffset="${offset}" stroke-linecap="round" opacity="${opacity}"/>`;

  return (
    `<path d="${d}" fill="none" stroke="#000" stroke-width="18" stroke-linecap="round" opacity=".12" filter="url(#t-soft)"/>` +
    `<path d="${d}" fill="none" stroke="#8a7a50" stroke-width="9" stroke-linecap="round" opacity=".12" filter="url(#t-soft)"/>` +
    track(-2.4, -1.4, '0.1 8.5', 0, '#a8986a', 2.6, 0.4) +
    track(-3, -2, '0.1 8.5', 0, '#14120c', 2.6, 0.7) +
    track(3.6, 3, '0.1 9.5', 4, '#a8986a', 2.6, 0.35) +
    track(3, 2.4, '0.1 9.5', 4, '#14120c', 2.6, 0.65) +
    track(0.2, 0.6, '0.1 11', 7, '#a8986a', 2.2, 0.3) +
    track(-0.4, 0, '0.1 11', 7, '#14120c', 2.2, 0.5)
  );
}

// The stones of a ford, wet and lit on top, the water rippling round them.
function ford() {
  return [
    [-14, -3, 7, 4],
    [0, 1, 6, 4],
    [14, -3, 7, 4],
  ]
    .map(
      ([cx, cy, rx, ry]) =>
        `<ellipse cx="${cx}" cy="${cy}" rx="${rx + 3.5}" ry="${ry + 2.2}" fill="none" stroke="#a8c0c8" stroke-width=".8" opacity=".45"/>` +
        `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#5c5e58"/>` +
        `<ellipse cx="${f(cx - rx * 0.2)}" cy="${f(cy - ry * 0.3)}" rx="${f(rx * 0.7)}" ry="${f(ry * 0.55)}" fill="#9a9c92"/>` +
        `<ellipse cx="${f(cx - rx * 0.35)}" cy="${f(cy - ry * 0.45)}" rx="${f(rx * 0.25)}" ry="${f(ry * 0.18)}" fill="#dfe6e2" opacity=".7"/>`,
    )
    .join('');
}

// An arrow stuck in the ground: its shaft from the ground, its feathers on top.
function arrow(x1, y1, x2, y2) {
  const length = Math.hypot(x2 - x1, y2 - y1) || 1;
  const [ux, uy] = [(x2 - x1) / length, (y2 - y1) / length];
  const [nx, ny] = [-uy, ux];
  const [fx, fy] = [x2 - ux * 6, y2 - uy * 6];

  return (
    `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="#3a2a1c" stroke-width="1.7" stroke-linecap="round"/>` +
    `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="#a8885a" stroke-width=".5" transform="translate(-.4 -.2)"/>` +
    `<path d="M${f(x2)} ${f(y2)} L${f(fx + nx * 2.6)} ${f(fy + ny * 2.6)} M${f(x2)} ${f(y2)} L${f(fx - nx * 2.6)} ${f(fy - ny * 2.6)}" stroke="#d8d0c0" stroke-width="1.3" stroke-linecap="round"/>`
  );
}

// What every kind of thing is, from the parameters of its sketch: its parts in the coordinates of the
// map, how tall it stands (for its shadow), and whether it lies flat on the ground.
export function drawThing(kind, p) {
  const n = (key, fallback = 0) => (p[key] === undefined ? fallback : Number(p[key]));
  const x = n('x');
  const y = n('y');
  const s = n('scale', 1);
  const at = (body, height, { flat = false, scale = 1, flip = false } = {}) => ({
    x,
    y,
    height: height * scale,
    flat,
    body: `<g transform="translate(${f(x)} ${f(y)}) scale(${f(flip ? -scale : scale)} ${f(scale)})">${body}</g>`,
  });

  switch (kind) {
    case 'hut':
      return [at(khata(44, 26, 22), 48)];
    case 'huts':
      return [
        { ...at(khata(32, 18, 16), 34), x },
        { ...at(khata(26, 14, 13), 27), x: x + 35, body: `<g transform="translate(${f(x + 35)} ${f(y)})">${khata(26, 14, 13)}</g>` },
      ];
    case 'house':
      return [at(khata(n('w'), n('h'), n('h') * 0.72, { walls: 'wood' }), n('h') * 1.7)];
    case 'hall':
      return [at(khata(n('w'), n('h'), n('h') * 0.9, { walls: 'dark' }), n('h') * 1.9)];
    case 'keep':
      return [at(keep(n('w'), n('h'), { dark: n('wood') !== 1, lamp: true }), n('h') + n('w'))];
    case 'tower':
      return [at(keep(34, 130, { dark: true, lamp: true }), 176)];
    case 'watchpost':
      return [at(watchpost(), 94)];
    case 'palisade': {
      const posts = n('n', 5);
      const body = Array.from({ length: posts }, (_, i) => stake(x + i * 16 + 6, y, 44 + ((i * 7) % 5), 12)).join('');

      return [{ x: x + posts * 8, y, height: 46, flat: false, body: `<g>${body}<path d="M${x} ${y - 16} H${x + posts * 16}" stroke="#6a5a3e" stroke-width="1.4" opacity=".8"/></g>` }];
    }
    case 'fence': {
      const body = [0, 14, 28].map((dx) => stake(x + dx + 6, y, 40, 12)).join('');

      return [{ x: x + 20, y, height: 40, flat: false, body: `<g>${body}<path d="M${x} ${y - 14} H${x + 40}" stroke="#6a5a3e" stroke-width="1.4"/></g>` }];
    }
    case 'block': {
      const w = n('w');
      const posts = Math.round(w / 10);
      const body = Array.from({ length: posts }, (_, i) => stake(x - w / 2 + (i + 0.5) * (w / posts), y, n('h'), w / posts)).join('');

      return [{ x, y, height: n('h'), flat: false, body: `<g>${body}</g>` }];
    }
    case 'fort': {
      const row = (x0, x1, base, h) => {
        const posts = Math.round((x1 - x0) / 11);

        return Array.from({ length: posts }, (_, i) => stake(x0 + (i + 0.5) * ((x1 - x0) / posts), base, h, (x1 - x0) / posts)).join('');
      };

      return [{ x, y, height: 38, flat: false, body: `<g>${row(x - 58, x - 22, y + 12, 36)}${row(x + 24, x + 58, y + 12, 38)}</g>` }];
    }
    case 'posts': {
      const points = String(p.points)
        .split(';')
        .map((pair) => pair.split(' ').map(Number));

      return points.map(([px, py]) => ({ x: px, y: py, height: 42, flat: false, body: stake(px, py, 42, 14) }));
    }
    case 'stakes':
      return [at(log(0, 0, 14, -22, 4) + log(14, 0, 0, -22, 4) + log(20, 0, 34, -22, 4) + log(34, 0, 20, -22, 4) + log(-4, -11, 38, -11, 3.4), 24)];
    case 'barricade': {
      const k = n('n', 3);
      let body = log(x - 6, y - 14, x + k * 24, y - 14, 4.4);

      for (let i = 0; i < k; i += 1) {
        const left = x + i * 24;
        body += log(left, y, left + 18, y - 28, 5) + log(left + 18, y, left, y - 28, 5);
      }

      return [{ x: x + k * 12, y, height: 28, flat: false, body }];
    }
    case 'gate':
      return [at(log(-22, 0, -22, -44, 6) + log(22, 0, 22, -44, 6) + log(-26, -44, 26, -44, 6) + log(-20, -38, 20, -8, 2.6), 46)];
    case 'tents':
      return [at(`<g transform="translate(22 0)">${tent(44, 34)}</g><g transform="translate(56 6)">${tent(36, 28)}</g>`, 34, { scale: s })];
    case 'camp':
      return [at(`<g transform="translate(16 0)">${tent(32, 24)}</g><g transform="translate(54 0)">${tent(28, 20)}</g><g transform="translate(36 4)">${campfire()}</g>`, 24)];
    case 'fire':
      return [at(campfire(), 16)];
    case 'cart':
      return [at(cart(n('broken') === 1), 34)];
    case 'chests':
      return [at(chest(0, 26, 15) + chest(30, 24, 13) + `<g transform="translate(14 -16)">${chest(0, 22, 13)}</g>`, 32)];
    case 'shields': {
      const k = n('n', 4);

      return [{ x: x + k * 12, y: y + 12, height: 24, flat: false, body: `<g transform="translate(0 ${f(y + 12)})">${Array.from({ length: k }, (_, i) => shield(x + i * 24, 12)).join('')}</g>` }];
    }
    case 'pavises': {
      const k = n('n', 3);
      const middle = x + k * 11;
      const body =
        Array.from({ length: k }, (_, i) => {
          const left = x + i * 22;

          return (
            `<g filter="url(#t-wood)"><path d="M${left} ${y} v-30 q9 -8 18 0 v30z" fill="#6a4e32"/></g>` +
            `<path d="M${left + 3} ${y - 2} v-26 q6 -5 12 0 v26z" fill="#8e2620" opacity=".75"/><path d="M${left + 9} ${y - 32} V${y - 2}" stroke="#d8c890" stroke-width="2"/>` +
            `<path d="M${left} ${y} v-30 q9 -8 18 0 v30z" fill="none" stroke="#24180e" stroke-width="1.2"/>`
          );
        }).join('') +
        `<path d="M${middle - 16} ${y - 44} H${middle + 12}" stroke="#3a2a1c" stroke-width="2.6"/><path d="M${middle + 12} ${y - 53} Q${middle + 18} ${y - 44} ${middle + 12} ${y - 35}" stroke="#3a2a1c" stroke-width="2.2" fill="none"/><path d="M${middle + 12} ${y - 53} L${middle + 12} ${y - 35}" stroke="#c8c0a0" stroke-width=".6"/>`;

      return [{ x: middle, y, height: 52, flat: false, body }];
    }
    case 'banner':
      return [at(banner(n('black') === 1), 42, { scale: s })];
    case 'standard':
      return [at(standard(), 66, { scale: s })];
    case 'bandit':
      return [at(bandit(), 36)];
    case 'horse':
      return [at(horse(n('rider', 1) === 1, n('spear') === 1), 42, { scale: s, flip: n('turned') === 1 })];
    case 'wolf':
      return [at(wolf(), 56, { scale: s })];
    case 'birds':
      return String(p.birds)
        .split(';')
        .map((triple) => triple.split(' ').map(Number))
        .map(([bx, by, size]) => ({ x: bx, y: by, height: 60, flat: false, bird: true, body: bird(bx, by, size * 0.62) }));
    case 'herbs':
      return [
        at(
          `<circle cx="-6" cy="-10" r="8" fill="#3a5a2a"/><circle cx="5" cy="-14" r="9" fill="#4a6a32"/><circle cx="2" cy="-6" r="7" fill="#2e4a22"/>` +
            `<circle cx="-4" cy="-14" r="3" fill="#6a8a44" opacity=".8"/><circle cx="-8" cy="-12" r="1.8" fill="#c0302a"/><circle cx="6" cy="-18" r="1.8" fill="#c0302a"/><circle cx="9" cy="-10" r="1.6" fill="#c0302a"/>`,
          22,
        ),
      ];
    case 'web': {
      const r = n('r', 40);
      const rope = '#8a7a5a';
      const spokes = Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * 2 * Math.PI;

        return `M${f(Math.cos(a) * r * 0.2)} ${f(Math.sin(a) * r * 0.2)} L${f(Math.cos(a) * r)} ${f(Math.sin(a) * r)}`;
      }).join(' ');
      const stakesRing = Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * 2 * Math.PI + 0.3;

        return stake(Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05 + 4, 9, 4);
      }).join('');

      return [
        at(
          `<circle r="${r}" fill="#000" opacity=".12"/>` +
            `<g stroke="${rope}" fill="none" stroke-linecap="round"><circle r="${f(r * 0.85)}" stroke-width="1.4"/><circle r="${f(r * 0.55)}" stroke-width="1.2"/><circle r="${f(r * 0.28)}" stroke-width="1"/><path d="${spokes}" stroke-width="1.1"/></g>` +
            stakesRing,
          8,
          { flat: true },
        ),
      ];
    }
    case 'corral': {
      const w = n('w', 120);
      const count = Math.floor(w / 30) + 1;
      let body = log(x - 4, y - 20, x + w + 4, y - 20, 3.6) + log(x - 4, y - 9, x + w + 4, y - 9, 3.6);

      for (let i = 0; i < count; i += 1) {
        body += log(x + i * 30, y + 1, x + i * 30, y - 26, 4.6);
      }

      return [{ x: x + w / 2, y, height: 26, flat: false, body }];
    }
    case 'spears':
      return [
        at(
          log(0, 0, 8, -54, 2.6) + log(14, 0, 16, -56, 2.6) + log(28, 0, 24, -56, 2.6) + log(42, 0, 32, -54, 2.6) + log(-4, -22, 46, -22, 3.6) +
            `<path d="M5 -52 L8 -64 L11 -52Z M13 -54 L16 -66 L19 -54Z M21 -54 L24 -66 L27 -54Z M29 -52 L32 -64 L35 -52Z" fill="#c0c4c8" stroke="#5a5e62" stroke-width=".5"/>`,
          64,
        ),
      ];
    case 'bolts':
      return [
        at(
          [[0, 0, 7, -16], [18, 4, 21, -13], [34, -2, 43, -16], [50, 6, 51, -11]]
            .map(([x1, y1, x2, y2]) => `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="#4a3624" stroke-width="1.8" stroke-linecap="round"/><path d="M${x2} ${y2} l-2 -3 M${x2} ${y2} l2 -3" stroke="#d8d0c0" stroke-width="1.2"/>`)
            .join(''),
          16,
        ),
      ];
    case 'bridge': {
      const w = n('w');
      const h = n('h');
      const planks = Array.from({ length: Math.round(w / 6) }, (_, i) => {
        const px = -w / 2 + (i + 0.5) * (w / Math.round(w / 6));

        return `<rect x="${f(px - w / Math.round(w / 6) / 2 + 0.4)}" y="${f(-h / 2)}" width="${f(w / Math.round(w / 6) - 0.8)}" height="${f(h)}" fill="${i % 3 === 0 ? '#8a6a46' : i % 3 === 1 ? '#7a5c3c' : '#6a4e32'}"/>`;
      }).join('');

      return [
        {
          x,
          y,
          height: 4,
          flat: true,
          body:
            `<g transform="translate(${f(x)} ${f(y)}) rotate(${n('r')})">` +
            `<g filter="url(#t-wood)">${planks}</g>` +
            log(-w / 2, -h / 2, w / 2, -h / 2, 2.6, '#4a3624') +
            log(-w / 2, h / 2, w / 2, h / 2, 2.6, '#4a3624') +
            `</g>`,
        },
      ];
    }
    case 'boats':
      return String(p.points)
        .split(';')
        .map((pair) => pair.split(' ').map(Number))
        .map(([bx, by]) => ({
          x: bx,
          y: by,
          height: 3,
          flat: true,
          body:
            // The ripples round the hull, the hull, its benches and an oar laid in it.
            `<g transform="translate(${bx} ${by})">` +
            `<path d="M-27 -1 C-14 10 14 10 27 -1 M-27 -5 C-14 -12 14 -12 27 -5" stroke="#9ab4bc" stroke-width=".9" fill="none" opacity=".45"/>` +
            `<path d="M-32 1 C-16 15 16 15 32 1" stroke="#9ab4bc" stroke-width=".7" fill="none" opacity=".25"/>` +
            `<g filter="url(#t-wood)"><path d="M-22 -3 C-12 6 12 6 22 -3 C14 -8 -14 -8 -22 -3Z" fill="#6a4e32"/></g>` +
            `<path d="M-17 -2 C-9 3 9 3 17 -2 C11 -5 -11 -5 -17 -2Z" fill="#3a2a1c"/><path d="M-6 -4 V3 M6 -4 V3" stroke="#8a6a46" stroke-width="1.2"/>` +
            `<path d="M-13 -1.5 L13 0.5" stroke="#b08e60" stroke-width="1.1" stroke-linecap="round"/><path d="M10 0 L15 1" stroke="#b08e60" stroke-width="2.4" stroke-linecap="round"/>` +
            `<path d="M-22 -3 C-12 6 12 6 22 -3" stroke="#a88a60" stroke-width=".8" fill="none"/></g>`,
        }));
    case 'pits':
      return String(p.pits)
        .split(';')
        .map((quad) => quad.split(' ').map(Number))
        .map(([px, py, rx, ry]) => ({
          x: px,
          y: py,
          height: 0,
          flat: true,
          body:
            // The loose earth thrown up round the pit, its far wall going down into the dark, the
            // sharpened stakes at its bottom, the branches that hid it pulled half away.
            `<ellipse cx="${px}" cy="${py}" rx="${f(rx + 5)}" ry="${f(ry + 3.5)}" fill="#5a4a34" opacity=".85" filter="url(#t-soft)"/>` +
            `<ellipse cx="${px}" cy="${py}" rx="${rx}" ry="${ry}" fill="url(#t-pit)"/>` +
            Array.from({ length: 6 }, (_, i) => {
              const sx = px - rx * 0.55 + i * rx * 0.22;
              const base = py + ry * 0.6;
              const top = py - ry * 0.15 + ((i * 37) % 5) * 0.7;

              return (
                `<path d="M${f(sx - 1.2)} ${f(base)} L${f(sx)} ${f(top)} L${f(sx + 1.2)} ${f(base)}Z" fill="#2a1e14"/>` +
                `<path d="M${f(sx - 0.55)} ${f(top + 2.4)} L${f(sx)} ${f(top)} L${f(sx + 0.55)} ${f(top + 2.4)}Z" fill="#c8a878"/>`
              );
            }).join('') +
            log(px + rx * 0.15, py - ry - 2, px + rx + 5, py + ry * 0.3, 1.9, '#4a3624') +
            log(px + rx * 0.5, py - ry - 1.5, px + rx * 0.85, py + ry + 2.5, 1.6, '#3e2e1e') +
            log(px + rx * 0.35, py + ry * 0.9, px + rx + 6, py - ry * 0.5, 1.4, '#4a3624'),
        }));
    case 'lair':
    case 'nest': {
      const w = n('w');
      const h = n('h');
      const half = w / 2;
      const sticks = Array.from({ length: 40 }, (_, i) => {
        const t = (i * 0.618) % 1;
        const a = Math.PI + t * Math.PI;
        const r = 0.55 + ((i * 0.37) % 0.45);
        const sx = Math.cos(a) * half * r;
        const sy = Math.sin(a) * h * r;
        const len = 8 + (i % 5) * 3;
        const tilt = ((i % 7) - 3) * 0.35;

        return `M${f(sx)} ${f(sy)} l${f(Math.cos(tilt) * len)} ${f(Math.sin(tilt) * len * 0.5)}`;
      }).join(' ');

      return [
        at(
          `<path d="M${-half} 0 C${f(-half * 0.6)} ${f(-h * 1.35)} ${f(half * 0.6)} ${f(-h * 1.35)} ${half} 0Z" fill="#3a2e24"/>` +
            `<path d="M${-half} 0 C${f(-half * 0.6)} ${f(-h * 1.35)} ${f(-half * 0.1)} ${f(-h * 1.3)} ${f(-half * 0.05)} 0Z" fill="#5a4a38" opacity=".7"/>` +
            `<path d="${sticks}" stroke="#2a2018" stroke-width="1.6" stroke-linecap="round"/>` +
            `<path d="${sticks}" stroke="#8a7458" stroke-width=".6" stroke-linecap="round" transform="translate(-0.6 -0.6)" opacity=".7"/>` +
            `<path d="M${f(-w * 0.1)} 0 C${f(-w * 0.1)} ${f(-h * 0.5)} ${f(w * 0.1)} ${f(-h * 0.5)} ${f(w * 0.1)} 0Z" fill="#0c0a08"/>` +
            (kind === 'nest' ? `<path d="M-36 -6 l12 -10 M36 -6 l-12 -10 M0 -26 v-14" stroke="#2a2018" stroke-width="2.4"/>` : ''),
          h * 1.3,
        ),
      ];
    }
    case 'idol':
      return [at(idol(), 30, { scale: s })];
    case 'tufts':
      return String(p.points)
        .split(';')
        .map((pair) => pair.split(' ').map(Number))
        .map(([tx, ty], i) => ({ x: tx, y: ty, height: 12, flat: false, body: `<g transform="translate(${tx} ${ty})">${tuft(i)}</g>` }));
    case 'hoofprints':
      // Under everything else, and no shadow: they are dents in the ground.
      return [{ x: 0, y: -1e9, height: 0, flat: true, shadow: false, body: hoofprints(String(p.d)) }];
    case 'ford':
      return [{ x, y, height: 2, flat: true, body: `<g transform="translate(${x} ${y})">${ford()}</g>` }];
    case 'arrows':
      return String(p.lines)
        .split(';')
        .map((quad) => quad.split(' ').map(Number))
        .map(([x1, y1, x2, y2]) => ({ x: x1, y: y1, height: Math.abs(y2 - y1), flat: false, body: arrow(x1, y1, x2, y2) }));
    default:
      return [];
  }
}

/**
 * The layer of the things of a map, in the coordinates of its sketch: first the shadows every thing
 * throws to the lower right, then the things from the back of the map to its front.
 */
export function thingsLayer(things, width, height) {
  const drawn = things.flatMap(({ kind, params }) => drawThing(kind, params)).sort((a, b) => a.y - b.y);
  const k1 = 0.62;
  const k2 = 0.26;
  const shadows = drawn
    .map(({ x, y, flat, bird: flying, shadow = true, body, height: h }) => {
      if (!shadow) {
        return '';
      }
      if (flying) {
        return `<g transform="translate(${f(h * 0.5)} ${f(h * 0.9)})" opacity=".55">${body}</g>`;
      }
      if (flat) {
        return `<g transform="translate(2.5 3)">${body}</g>`;
      }

      // The thing laid on the ground away from the sun, from its foot at y; a tall one no longer than
      // the map can bear.
      const long = Math.min(1, 64 / Math.max(h * k1, 1));
      const a = k1 * long;
      const b = k2 * long;

      return `<g transform="matrix(1 0 ${f(-a)} ${f(-b)} ${f(a * y)} ${f(y * (1 + b))})">${body}</g>` + `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(Math.max(6, h * 0.35))}" ry="${f(Math.max(2, h * 0.08))}" fill="#000" opacity=".45" filter="url(#t-soft)"/>`;
    })
    .join('');

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}"><defs>${thingDefs()}</defs>` +
    `<g filter="url(#t-shadow)">${shadows}</g>` +
    drawn.map(({ body }) => body).join('') +
    `</svg>`
  );
}
