// The maps of the journey (§24.5), painted from their sketches: the land of every map in flat colours
// as the code of the game draws it (frontend/src/app/kozak/art/sketch, which maps.test.tsx keeps in
// step with the code). The painter tells the forests, waters, roads, rocks, burial mounds and ravines
// apart by their colours and paints each as land seen from above: the relief of the ground in the light
// of the low sun, the crowns of the forests and their shadows, the waters deep in the middle and bright
// with ripples, worn roads. The buildings and things of the bands are marked in the sketch (data-thing):
// the painter takes them out, clears the trees from under them and treads the ground of their yards,
// and things.mjs draws each anew, casting its shadow. The route, the points and the fog stay with the
// game, over the picture.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { thingsLayer } from './things.mjs';

const SKETCHES = 'frontend/src/app/kozak/art/sketch';
const OUT = 'frontend/src/app/kozak/art/map';

// The size a map is painted at, its widths, and its scale over the sketch.
function frame(name) {
  if (name.endsWith('-wide')) {
    return { width: 2160, height: 1152, widths: [2160, 1080], scale: 1.5 };
  }
  if (name.endsWith('-tall')) {
    return { width: 1170, height: 3000, widths: [1170, 780], scale: 3 };
  }

  return { width: 1560, height: 1152, widths: [1560, 1040], scale: 1.5 };
}

// The materials of the land and the colours of the sketches that draw them; any other colour is a
// thing of a band the sketch did not mark, painted in its own colours.
const MATERIALS = ['ground', 'forest', 'dark', 'water', 'road', 'rock', 'mound', 'ravine', 'thing'];
const COLOURS = {
  ground: ['#2A2C22', '#2B2D22', '#363A2B', '#33372A', '#262A1E', '#3A3A2C', '#3A3428', '#423A29', '#332E22', '#323630', '#3A3F35', '#2A2E29', '#66705A', '#4A5042'],
  forest: ['#1A2A21', '#284235', '#355743'],
  dark: ['#142019', '#1F3529'],
  water: ['#2E4652', '#3E5866', '#5B7A88', '#4F6C7A', '#46626F'],
  road: ['#6E5C40', '#857052', '#5A4C34', '#40463B', '#3E4438', '#42483C'],
  rock: ['#3B3E3E', '#22262A', '#6B6F66'],
  mound: ['#434939', '#2A2E26'],
  ravine: ['#474E40', '#23271F', '#171A15'],
  thing: [
    '#3B2A1E', '#1E1610', '#2A2420', '#120F0C', '#5A4130', '#2E2118', '#4A3628', '#4A3A26', '#6B5A44', '#7A5A2A', '#4A3A2A',
    '#2A1A16', '#141612', '#141210', '#0E1210', '#0E0C0B', '#8E2620', '#E08A3C', '#5F7A3A', '#9AA0A6', '#74776A', '#121416',
    '#1C1F1A', '#6B5A40', '#5A5038', '#2E4A3A',
  ],
};

// The light and the colours of each campaign's land.
const LANDS = {
  'forest-ravens': {
    ground: ['#2a3122', '#46492c'],
    forest: ['#0c1a11', '#4a6a3c'],
    dark: ['#08130c', '#2c4a30'],
    road: ['#4e402c', '#7a6646'],
    water: ['#0a161b', '#20383e'],
    bank: '#262618',
    rock: ['#2e302c', '#7a786c'],
    // How often a lone tree stands on a meadow.
    trees: 0.006,
  },
  'black-flag': {
    ground: ['#3c3426', '#6a5a3a'],
    forest: ['#101c12', '#4e663a'],
    dark: ['#0a140c', '#2e4a2e'],
    road: ['#6a5638', '#9a8258'],
    water: ['#0a161b', '#22393f'],
    bank: '#2e2a1e',
    rock: ['#34322e', '#7e786a'],
    trees: 0.0025,
  },
  'steppe-wolves': {
    ground: ['#33382a', '#5a5c3e'],
    forest: ['#101c12', '#4a6238'],
    dark: ['#0a140c', '#2e4a2e'],
    road: ['#5a5036', '#857650'],
    water: ['#0a161b', '#20383e'],
    bank: '#2a2a1e',
    rock: ['#323430', '#7c7a6e'],
    trees: 0.0012,
  },
};

/**
 * Runs in the browser: paints one map. Everything it needs comes in its argument; it gives back the
 * picture as WebP in every width.
 */
async function paint({ sketch, footprint, yardprint, layer, width, height, widths, scale, materials, colours, land, seed }) {
  const N = width * height;
  const load = (svg) =>
    new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('A layer of the map does not load.'));
      image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    });
  const canvas = (w = width, h = height) => {
    const element = document.createElement('canvas');
    element.width = w;
    element.height = h;
    const context = element.getContext('2d', { willReadFrequently: true });
    context.imageSmoothingQuality = 'high';

    return [element, context];
  };
  const rgb = (hex) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
  const f2 = (n) => Math.round(n * 100) / 100;
  const smooth = (a, b, v) => {
    const t = clamp((v - a) / (b - a));

    return t * t * (3 - 2 * t);
  };

  // The sketch at the size of the picture. Its dashes are decorations: the painter draws its paths
  // whole. The things of the bands keep theirs, as the tracks of hooves.
  const resize = (svg) => svg.replace(/<svg([^>]*?) width="[\d.]+" height="[\d.]+"/, `<svg$1 width="${width}" height="${height}"`);
  const sized = resize(sketch).replace(/ stroke-dasharray="[^"]*"/g, '');
  const [, flat] = canvas();
  flat.drawImage(await load(sized), 0, 0, width, height);
  const F = flat.getImageData(0, 0, width, height).data;

  // Every pixel to the material of the nearest colour of the sketches; a colour is looked up once.
  const palette = [];
  materials.forEach((material, index) => {
    for (const hex of colours[material]) {
      palette.push([...rgb(hex), index]);
    }
  });
  const known = new Map();
  const material = new Uint8Array(N);
  const tone = new Float32Array(N);

  for (let i = 0; i < N; i += 1) {
    const p = i * 4;
    const key = (F[p] << 16) | (F[p + 1] << 8) | F[p + 2];
    let found = known.get(key);

    if (found === undefined) {
      let best = Infinity;

      for (const [r, g, b, m] of palette) {
        const d = (F[p] - r) ** 2 + (F[p + 1] - g) ** 2 + (F[p + 2] - b) ** 2;

        if (d < best) {
          best = d;
          found = m;
        }
      }
      known.set(key, found);
    }
    material[i] = found;
    tone[i] = 0.3 * F[p] + 0.59 * F[p + 1] + 0.11 * F[p + 2];
  }
  const index = Object.fromEntries(materials.map((name, i) => [name, i]));

  // The usual brightness of the ground of this sketch: the lighter fields and darker bands it draws
  // stay lighter and darker than it.
  let groundSum = 0;
  let groundCount = 0;

  for (let i = 0; i < N; i += 7) {
    if (material[i] === index.ground) {
      groundSum += tone[i];
      groundCount += 1;
    }
  }
  const groundTone = groundCount > 0 ? groundSum / groundCount : 50;

  // A mask of materials, then blurred and moved: soft edges, shadows, depths.
  const mask = (names) => {
    const wanted = names.map((name) => index[name]);
    const out = new Float32Array(N);

    for (let i = 0; i < N; i += 1) {
      out[i] = wanted.includes(material[i]) ? 1 : 0;
    }

    return out;
  };
  const blurred = (source, radius, dx = 0, dy = 0) => {
    if (!source.some((v) => v > 0)) {
      return new Float32Array(N);
    }
    const [from, fromContext] = canvas();
    const data = fromContext.createImageData(width, height);

    for (let i = 0; i < N; i += 1) {
      data.data[i * 4 + 3] = source[i] * 255;
    }
    fromContext.putImageData(data, 0, 0);
    const [, to] = canvas();
    to.filter = `blur(${radius}px)`;
    to.drawImage(from, dx, dy);
    const back = to.getImageData(0, 0, width, height).data;
    const out = new Float32Array(N);

    for (let i = 0; i < N; i += 1) {
      out[i] = back[i * 4 + 3] / 255;
    }

    return out;
  };

  // A texture of noise and light the browser draws with the filters of SVG: its first channel, 0 to 1.
  const texture = async (body, channel = 0) => {
    const svg =
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
      `<filter id="t" x="0" y="0" width="${width}" height="${height}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">${body}</filter>` +
      `<rect width="${width}" height="${height}" fill="#808080" filter="url(#t)"/></svg>`;
    const [, context] = canvas();
    context.drawImage(await load(svg), 0, 0);
    const data = context.getImageData(0, 0, width, height).data;
    const out = new Float32Array(N);

    for (let i = 0; i < N; i += 1) {
      out[i] = data[i * 4 + channel] / 255;
    }

    return out;
  };
  const light = (frequency, octaves, relief, s, azimuth = 225, elevation = 40) =>
    `<feTurbulence type="fractalNoise" baseFrequency="${frequency}" numOctaves="${octaves}" seed="${s}" result="n"/>` +
    `<feDiffuseLighting in="n" surfaceScale="${relief}" diffuseConstant="1" lighting-color="#ffffff"><feDistantLight azimuth="${azimuth}" elevation="${elevation}"/></feDiffuseLighting>`;

  // The relief of the land, its patches, the grass, the ripples and the stones.
  const relief = await texture(light(0.003 / scale, 6, 3.2 * scale, seed));
  const patches = await texture(`<feTurbulence type="fractalNoise" baseFrequency="${0.008 / scale}" numOctaves="4" seed="${seed + 1}"/>`);
  const grass = await texture(light(0.18 / scale, 2, 1.2 * scale, seed + 2, 225, 50));
  const ripples = await texture(
    `<feTurbulence type="fractalNoise" baseFrequency="${0.01 / scale} ${0.06 / scale}" numOctaves="3" seed="${seed + 3}" result="n"/>` +
      `<feSpecularLighting in="n" surfaceScale="${2 * scale}" specularConstant="1" specularExponent="26" lighting-color="#ffffff"><feDistantLight azimuth="235" elevation="26"/></feSpecularLighting>`,
    // The light of a specular highlight is in its alpha: its colour is white wherever it shows.
    3,
  );
  const stones = await texture(light(0.026 / scale, 5, 9 * scale, seed + 4, 225, 36));
  const grain = await texture(`<feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="${seed + 5}"/>`);
  const dirt = await texture(`<feTurbulence type="fractalNoise" baseFrequency="${0.05 / scale} ${0.2 / scale}" numOctaves="3" seed="${seed + 6}"/>`);
  const groves = await texture(`<feTurbulence type="fractalNoise" baseFrequency="${0.02 / scale}" numOctaves="3" seed="${seed + 7}"/>`);
  const edges = await texture(`<feTurbulence type="fractalNoise" baseFrequency="${0.04 / scale}" numOctaves="3" seed="${seed + 8}"/>`);

  let reliefMean = 0;
  let grassMean = 0;

  for (let i = 0; i < N; i += 11) {
    reliefMean += relief[i];
    grassMean += grass[i];
  }
  reliefMean /= Math.ceil(N / 11);
  grassMean /= Math.ceil(N / 11);

  // The masks of the materials, soft at their edges.
  const names = ['ground', 'forest', 'dark', 'water', 'road', 'rock', 'mound', 'ravine', 'thing'];
  const hard = Object.fromEntries(names.map((name) => [name, mask([name])]));
  const soft = Object.fromEntries(names.map((name) => [name, blurred(hard[name], 0.9 * scale)]));
  const trees = mask(['forest', 'dark']);
  // The fields and bands the sketch draws, their edges softened as land has them.
  const toneField = new Float32Array(N);

  for (let i = 0; i < N; i += 1) {
    toneField[i] = clamp((tone[i] + 6) / (groundTone + 6) / 2);
  }
  const toneSoft = blurred(toneField, 10 * scale);
  // The shadows of the things of the bands, and their lit and dark sides.
  const thingShadow = blurred(hard.thing, 2.2 * scale, 3 * scale, 3.5 * scale);
  const thingLit = blurred(hard.thing, 0.8 * scale, 1.2 * scale, 1.2 * scale);
  const thingDark = blurred(hard.thing, 0.8 * scale, -1.2 * scale, -1.2 * scale);
  // The banks of the waters and their depth.
  const bank = blurred(hard.water, 3 * scale);
  const depth = blurred(hard.water, 3.5 * scale);
  const rockUp = blurred(hard.rock, 5 * scale, -4 * scale, -4 * scale);
  const rockDown = blurred(hard.rock, 5 * scale, 4 * scale, 4 * scale);
  // The relief of the mounds and the ravines: lit towards the sun, dark away from it.
  const moundUp = blurred(hard.mound, 7 * scale, -5 * scale, -5 * scale);
  const moundDown = blurred(hard.mound, 7 * scale, 5 * scale, 5 * scale);
  const ravineUp = blurred(hard.ravine, 3 * scale, -3 * scale, -3 * scale);
  const ravineDown = blurred(hard.ravine, 3 * scale, 3 * scale, 3 * scale);

  const c = Object.fromEntries(
    Object.entries(land)
      .filter(([, value]) => typeof value !== 'number')
      .map(([key, value]) => [key, Array.isArray(value) ? value.map(rgb) : rgb(value)]),
  );
  const [, out] = canvas();
  const picture = out.createImageData(width, height);
  const O = picture.data;
  const things = new Float32Array(N * 3);

  for (let i = 0; i < N; i += 1) {
    const p = i * 4;
    const shade = clamp(0.9 + (relief[i] - reliefMean) * 0.32, 0.7, 1.1);
    const blade = (grass[i] - grassMean) * 0.65;
    const patch = smooth(0.3, 0.75, patches[i]);
    const sketchTone = clamp(toneSoft[i] * 2, 0.75, 1.4);
    const grit = (grain[i] - 0.5) * 0.12;

    // The ground: its patches and grass, its relief, the fields and bands the sketch draws, the
    // shadows of the things on it, a wet bank around a water, the mounds and the ravines.
    let ground = mix(c.ground[0], c.ground[1], 0.3 + patch * 0.45).map((v) => v * shade * sketchTone * (1 + blade + grit));
    ground = ground.map((v) => v * clamp(1 - 0.55 * thingShadow[i] * (1 - hard.thing[i]), 0.3, 1));
    const banked = clamp((bank[i] - hard.water[i]) * 2.4) * (1 - hard.water[i]);
    ground = mix(ground, c.bank, banked * 0.7);
    const mound = clamp(1 + (moundUp[i] - moundDown[i]) * 0.9, 0.5, 1.6);
    const ravine = clamp(1 - 0.45 * hard.ravine[i] + (ravineDown[i] - ravineUp[i]) * 0.5, 0.35, 1.3);
    ground = ground.map((v) => v * mound * ravine);

    // The water: shallow and light at its banks, deep in the middle, the ripples catching the sky.
    const deep = smooth(0.3, 0.9, depth[i]);
    const water = mix(c.water[1], c.water[0], deep).map((v) => v + ripples[i] * 55 * (0.3 + 0.7 * deep));

    // A road worn into the ground, its ruts and stones.
    const road = mix(c.road[0], c.road[1], clamp(dirt[i] * 1.4 - 0.2)).map((v) => v * clamp(shade, 0.6, 1.15) * (1 + grit + blade * 0.5));

    // Rocks in the light of the sun, dark on the side away from it.
    const face = clamp(0.8 + (rockDown[i] - rockUp[i]) * -1.4, 0.35, 1.45);
    const rock = mix(c.rock[0], c.rock[1], clamp((stones[i] - 0.3) * 1.4)).map((v) => v * (1 + grit) * face);

    // A thing of the band: its colours from the sketch, lit towards the sun and dark away from it.
    const lit = clamp((hard.thing[i] - thingLit[i]) * 3);
    const dim = clamp((hard.thing[i] - thingDark[i]) * 3);
    const thing = [F[p], F[p + 1], F[p + 2]].map((v) => v * (1.05 + lit * 0.55 - dim * 0.35) + 6);
    things[i * 3] = thing[0];
    things[i * 3 + 1] = thing[1];
    things[i * 3 + 2] = thing[2];

    // Under a forest: the ground in its shade; the crowns come over it and make its edge.
    const floor = mix(ground.map((v) => v * 0.55), c.forest[0], 0.35);

    const parts = [
      [soft.ground[i] + soft.mound[i] + soft.ravine[i], ground],
      [soft.forest[i] + soft.dark[i], floor],
      [soft.water[i], water],
      [soft.road[i], road],
      [soft.rock[i], rock],
      [hard.thing[i], thing],
    ];
    let r = 0;
    let g = 0;
    let b = 0;
    let total = 0;

    for (const [weight, colour] of parts) {
      if (weight > 0.001) {
        r += colour[0] * weight;
        g += colour[1] * weight;
        b += colour[2] * weight;
        total += weight;
      }
    }
    if (total === 0) {
      [r, g, b] = ground;
      total = 1;
    }
    O[p] = clamp(r / total, 0, 255);
    O[p + 1] = clamp(g / total, 0, 255);
    O[p + 2] = clamp(b / total, 0, 255);
    O[p + 3] = 255;
  }
  out.putImageData(picture, 0, 0);

  // The forests: every tree a crown seen from above, lit towards the sun, its shadow on what is
  // under it. Crowns stand where the sketch has a forest and keep off its roads, waters and things.
  const crownRadius = (width > 2000 ? 4.6 : height > 2000 ? 4.6 : 6.2) * scale;
  const spacing = crownRadius * 1.35;
  let s2 = seed * 977 + 13;
  const rand = () => {
    s2 = (Math.imul(s2, 1664525) + 1013904223) >>> 0;

    return s2 / 2 ** 32;
  };
  // Where the things of the bands stand no tree grows, and around their buildings, camps and fences the
  // ground is trodden.
  const trace = async (svg) => {
    const [, context] = canvas();
    context.drawImage(await load(resize(svg)), 0, 0, width, height);
    const data = context.getImageData(0, 0, width, height).data;
    const out = new Float32Array(N);

    for (let i = 0; i < N; i += 1) {
      out[i] = data[i * 4 + 3] / 255;
    }

    return out;
  };
  const standing = await trace(footprint);
  const yard = blurred(await trace(yardprint), 7 * scale);
  const clear = blurred(
    mask(['road', 'water', 'thing', 'rock']).map((v, i) => Math.max(v, standing[i] > 0.02 || yard[i] > 0.12 ? 1 : 0)),
    1.5 * scale,
  );
  const woods = blurred(trees, 7 * scale);
  const meadow = mask(['ground']);
  const crowns = [];

  for (let y = -spacing; y < height + spacing; y += spacing * 0.86) {
    for (let x = -spacing; x < width + spacing; x += spacing) {
      const cx = x + (rand() - 0.5) * spacing * 0.95 + ((Math.round(y / spacing) % 2) * spacing) / 2;
      const cy = y + (rand() - 0.5) * spacing * 0.95;
      const ix = Math.round(clamp(cx, 0, width - 1));
      const iy = Math.round(clamp(cy, 0, height - 1));
      const i = iy * width + ix;
      // The edge of a wood wanders in and out of the line the sketch draws.
      const inWood = woods[i] + (edges[i] - 0.5) * 1.5 + (rand() - 0.5) * 0.3 > 0.5;
      // Now and then a lone tree stands on a meadow.
      const lone = meadow[i] > 0.5 && woods[i] < 0.05 && rand() < land.trees;

      if ((inWood || lone) && clear[i] < 0.08) {
        const dark = hard.dark[i] > 0.5 || (woods[i] > 0.5 && trees[i] > 0.5 && hard.dark[i] > 0.2);
        const r = crownRadius * (0.55 + rand() * 0.8) * (dark ? 0.85 : 1) * (lone ? 1.2 : 1);
        crowns.push({ cx, cy, r, dark, light: groves[i], hue: rand(), lone });
      }
    }
  }
  // Their shadows first, long towards the far side from the sun.
  out.save();
  out.filter = `blur(${f2(1.2 * scale)}px)`;
  out.fillStyle = 'rgba(0, 0, 0, 0.45)';

  for (const { cx, cy, r, lone } of crowns) {
    out.beginPath();
    out.ellipse(cx + r * (lone ? 0.9 : 0.6), cy + r * (lone ? 1.1 : 0.75), r * 1.1, r * 0.95, 0.4, 0, 2 * Math.PI);
    out.fill();
  }
  out.restore();

  // A crown is a clump of two or three rounds of leaves, each lit on its side towards the sun; its
  // green leans to yellow or to blue, lighter in the groves the noise picks.
  for (const { cx, cy, r, dark, light: grove, hue } of crowns) {
    const [shadowColour, litColour] = dark ? [c.dark[0], c.dark[1]] : [c.forest[0], c.forest[1]];
    const warm = 0.7 + grove * 0.55 + (hue - 0.5) * 0.25;
    const tint = hue < 0.33 ? [1.08, 1.04, 0.86] : hue > 0.8 ? [0.9, 1, 1.08] : [1, 1, 1];
    const lit = litColour.map((v, k) => clamp(v * warm * tint[k], 0, 255));
    const lumps = dark ? 1 : 2 + Math.floor(hue * 2.2);

    for (let k = 0; k < lumps; k += 1) {
      const a = (k / lumps) * 2 * Math.PI + hue * 6;
      const lr = r * (lumps === 1 ? 1 : 0.68);
      const lx = cx + (lumps === 1 ? 0 : Math.cos(a) * r * 0.36);
      const ly = cy + (lumps === 1 ? 0 : Math.sin(a) * r * 0.36);
      const gradient = out.createRadialGradient(lx - lr * 0.36, ly - lr * 0.4, lr * 0.08, lx, ly, lr);
      gradient.addColorStop(0, `rgb(${lit.map(Math.round).join(',')})`);
      gradient.addColorStop(0.6, `rgb(${mix(lit, shadowColour, 0.5).map(Math.round).join(',')})`);
      gradient.addColorStop(1, `rgb(${shadowColour.map(Math.round).join(',')})`);
      out.fillStyle = gradient;
      out.beginPath();
      out.arc(lx, ly, lr, 0, 2 * Math.PI);
      out.fill();
    }
  }

  // The things of the bands stay over the trees around them; the leaves get the grain of the land.
  const back = out.getImageData(0, 0, width, height);
  const B = back.data;

  for (let i = 0; i < N; i += 1) {
    const leafy = 1 + (grass[i] - grassMean) * 0.5 + (grain[i] - 0.5) * 0.12;
    // The trodden earth of a yard, browner and barer than the meadow.
    const trodden = clamp(yard[i] * 1.6) * 0.55 * (1 - hard.water[i]);

    for (let k = 0; k < 3; k += 1) {
      const v = B[i * 4 + k] * leafy;
      B[i * 4 + k] = clamp(v + (c.road[0][k] * (0.9 + dirt[i] * 0.3) - v) * trodden, 0, 255);
    }
    if (hard.thing[i] > 0) {
      B[i * 4] = clamp(things[i * 3], 0, 255);
      B[i * 4 + 1] = clamp(things[i * 3 + 1], 0, 255);
      B[i * 4 + 2] = clamp(things[i * 3 + 2], 0, 255);
    }
  }
  out.putImageData(back, 0, 0);
  // The things of the bands, drawn anew with their shadows over the land.
  out.drawImage(await load(resize(layer)), 0, 0, width, height);
  const full = out.canvas;
  const pictures = {};

  for (const w of widths) {
    const h = Math.round((height * w) / width);
    const [small, smallContext] = canvas(w, h);
    smallContext.drawImage(full, 0, 0, w, h);
    pictures[w] = small.toDataURL('image/webp', 0.8);
  }

  return pictures;
}

// The things that do not stand on the ground, and those the ground is trodden around.
const ALOFT = ['birds', 'hoofprints', 'tufts'];
const YARDS = [
  'hut', 'huts', 'house', 'hall', 'keep', 'tower', 'watchpost', 'palisade', 'fence', 'fort', 'block', 'posts', 'stakes', 'barricade',
  'gate', 'tents', 'camp', 'fire', 'cart', 'chests', 'shields', 'pavises', 'corral', 'spears', 'pits', 'lair', 'nest', 'web',
];

/**
 * Runs in the browser: takes the things of the bands out of a sketch. It gives back what every thing
 * is and its parameters, the sketch without them, and sketches of the ground they stand on: all of
 * it, and the yards around their buildings.
 */
function split({ sketch, aloft, yards }) {
  const doc = new DOMParser().parseFromString(sketch, 'image/svg+xml');
  const svg = doc.documentElement;
  const found = [...doc.querySelectorAll('[data-thing]')];
  const serializer = new XMLSerializer();
  const things = found.map((element) => ({
    kind: element.getAttribute('data-thing'),
    params: Object.fromEntries(
      [...element.attributes].filter(({ name }) => name.startsWith('data-') && name !== 'data-thing').map(({ name, value }) => [name.slice(5), value]),
    ),
  }));
  const defs = doc.querySelector('defs');
  const head = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${svg.getAttribute('viewBox')}" width="${svg.getAttribute('width')}" height="${svg.getAttribute('height')}">`;
  const print = (keep) =>
    `${head}${defs === null ? '' : serializer.serializeToString(defs)}${found
      .filter((element) => keep(element.getAttribute('data-thing')))
      .map((element) => serializer.serializeToString(element))
      .join('')}</svg>`;
  const footprint = print((kind) => !aloft.includes(kind));
  const yardprint = print((kind) => yards.includes(kind));

  for (const element of found) {
    element.remove();
  }

  return {
    clean: serializer.serializeToString(doc),
    footprint,
    yardprint,
    things,
    width: Number(svg.getAttribute('width')),
    height: Number(svg.getAttribute('height')),
  };
}

/** Paints every map, or the one named `only`, into frontend/src/app/kozak/art/map. */
export async function drawMaps(browser, root, only) {
  const page = await browser.newPage();
  mkdirSync(new URL(OUT, root), { recursive: true });
  const names = readdirSync(new URL(SKETCHES, root))
    .filter((file) => file.endsWith('.svg'))
    .map((file) => file.slice(0, -4))
    .filter((name) => only === undefined || name === only);

  for (const [n, name] of names.entries()) {
    const sketch = readFileSync(new URL(`${SKETCHES}/${name}.svg`, root), 'utf8');
    const campaign = Object.keys(LANDS).find((id) => name.startsWith(id));
    const { width, height, widths, scale } = frame(name);
    const { clean, footprint, yardprint, things, width: sketchWidth, height: sketchHeight } = await page.evaluate(split, { sketch, aloft: ALOFT, yards: YARDS });
    const pictures = await page.evaluate(paint, {
      sketch: clean,
      footprint,
      yardprint,
      layer: thingsLayer(things, sketchWidth, sketchHeight),
      width,
      height,
      widths,
      scale,
      materials: MATERIALS,
      colours: COLOURS,
      land: LANDS[campaign],
      seed: 3 + n * 7,
    });

    for (const [w, url] of Object.entries(pictures)) {
      const [type, data] = url.split(',');

      if (type !== 'data:image/webp;base64') {
        throw new Error(`The browser did not encode ${name}-${w} as WebP.`);
      }
      writeFileSync(new URL(`${OUT}/${name}-${w}.webp`, root), Buffer.from(data, 'base64'));
    }
  }
  await page.close();
}
