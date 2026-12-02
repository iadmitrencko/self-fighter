// Draws the cossack of every look on the maidan of the Sich (§24.2): `make portraits`. The figures are
// the photos of the ranks cut out of their studio, with the edges the crop had cut off drawn anew
// (cossacks/*.png, a figure of a look per file); the Sich behind them is drawn in SVG (sich.mjs) out
// of focus. The cossack gets his shadow on the ground and the warm light of the sunset on his left
// edge, and a little grain over the whole picture makes one picture of the two. Every portrait is
// written as WebP in two widths for srcset into frontend/src/app/kozak/art/cossack, which the game and
// the landing show; og.png takes the hetman from there, so `make og` runs after.
//
// It draws the parts of the scene of a fight of the player too (§24.6), which the game lays over
// one another: the Sich on a clear day in the frames of the scene, and every cossack and every foe
// of the era (foes/*.png, cut out of the sheet of the twenty foes the same way after Real-ESRGAN drew
// it four times larger, their faces drawn anew by GFPGAN and their eyes painted over it, alike and
// looking at the player) as a figure of its own on a clear ground, all of one height, with its shadow,
// into frontend/src/app/kozak/art/versus.
// `node portraits.mjs versus` draws only those. It is no test: like og.mjs, it lives next to the
// end-to-end tests for the browser of Playwright.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import sich from './sich.mjs';

const root = new URL('../', import.meta.url);
const LOOKS = ['recruit', 'cossack', 'officer', 'general', 'hetman'];
const OUT = 'frontend/src/app/kozak/art/cossack';

// The frames of a portrait and the place of the cossack in them: in the middle, the soles at y = 898.
// The tall frame of 3 : 4 fills a column and the cards of the landing; the wide one of 4 : 3 fills a
// card wider than it is tall without cutting off his head or his boots, and shows more of the Sich.
const FRAMES = [
  { name: '', width: 720, height: 960, feet: 898, scale: 0.96 },
  { name: '-wide', width: 1280, height: 960, feet: 898, scale: 0.96 },
];

// Runs in the browser: everything it needs comes in its argument.
async function compose({ backdrop, figures, frame }) {
  const { name, width: W, height: H, feet: FEET, scale: SCALE } = frame;
  const load = (src) =>
    new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(`${src.slice(0, 40)}… does not load.`));
      image.src = src;
    });
  const canvas = (width = W, height = H) => {
    const element = document.createElement('canvas');
    element.width = width;
    element.height = height;
    const context = element.getContext('2d', { willReadFrequently: true });
    context.imageSmoothingQuality = 'high';

    return [element, context];
  };
  const pixels = (context) => context.getImageData(0, 0, W, H).data;
  const blurred = (source, radius) => {
    const [, context] = canvas();
    context.filter = `blur(${radius}px)`;
    context.drawImage(source, 0, 0);

    return pixels(context);
  };

  // The Sich comes at twice the size and is smoothed down to the frame.
  const [, back] = canvas();
  back.drawImage(await load(`data:image/png;base64,${backdrop}`), 0, 0, W, H);
  const B = pixels(back);

  // The grain, the same on every run.
  let seed = 7;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;

    return seed / 2 ** 32;
  };
  const grain = Float32Array.from({ length: W * H }, () => (random() + random() + random() - 1.5) * 5.6);

  const pictures = {};

  for (const [look, data] of Object.entries(figures)) {
    const image = await load(`data:image/png;base64,${data}`);
    const [, source] = canvas(image.width, image.height);
    source.drawImage(image, 0, 0);
    const own = source.getImageData(0, 0, image.width, image.height).data;
    // The soles and the middle of the figure, where it stands in the frame.
    let bottom = 0;
    let sum = 0;
    let count = 0;

    for (let y = 0; y < image.height; y += 1) {
      for (let x = 0; x < image.width; x += 1) {
        if (own[(y * image.width + x) * 4 + 3] > 127) {
          bottom = y;
          sum += x;
          count += 1;
        }
      }
    }
    const [figureCanvas, figure] = canvas();
    figure.drawImage(image, Math.round(W / 2 - (sum / count) * SCALE), Math.round(FEET - bottom * SCALE), image.width * SCALE, image.height * SCALE);
    const F = pixels(figure);

    // The figure in black: the shape of its shadow and of the edge the sun lights.
    const [silhouette, black] = canvas();
    black.drawImage(figureCanvas, 0, 0);
    black.globalCompositeOperation = 'source-in';
    black.fillRect(0, 0, W, H);

    // The shadow lies on the ground away from the sun, which stands low on the left: sharp at the
    // feet, blurred and fainter away from them.
    const [laid, ground] = canvas();
    const [kx, ky] = [0.42, 0.11];
    ground.setTransform(1, 0, -kx, ky, kx * FEET, FEET * (1 - ky));
    ground.drawImage(silhouette, 0, 0);
    ground.setTransform(1, 0, 0, 1, 0, 0);
    ground.clearRect(0, FEET + 3, W, H);
    const near = blurred(laid, 2.5);
    const far = blurred(laid, 9);

    // A dark pool right under the boots, wider than tall: blurred while stretched three times.
    const [soles, sole] = canvas();
    sole.drawImage(silhouette, 0, FEET - 26, W, H - FEET + 26, 0, FEET - 26, W, H - FEET + 26);
    const [tall, stretched] = canvas(W, H * 3);
    stretched.filter = 'blur(9px)';
    stretched.drawImage(soles, 0, 0, W, H * 3);
    const [, pool] = canvas();
    pool.drawImage(tall, 0, 4, W, H);
    const P = pixels(pool);

    // The left edge of the figure, where the light of the sunset falls.
    const [edge, rim] = canvas();
    rim.drawImage(silhouette, 0, 0);
    rim.globalCompositeOperation = 'destination-out';
    rim.drawImage(silhouette, 4, 0);
    const R = blurred(edge, 1.2);

    const [result, out] = canvas();
    const picture = out.createImageData(W, H);
    const O = picture.data;
    const shadowTint = [0.92, 0.95, 1];
    const warmth = [1.02, 1, 0.965];
    const sunset = [0.55, 0.43, 0.26];

    for (let y = 0; y < H; y += 1) {
      const away = Math.min(1, Math.max(0, (FEET - y) / 110));
      // The low sun reaches the head more than the boots.
      const height = 1 - (0.65 * y) / (H - 1);

      for (let x = 0; x < W; x += 1) {
        const i = y * W + x;
        const p = i * 4;
        const cast = ((near[p + 3] * (1 - away) + far[p + 3] * away) / 255) * (0.7 - 0.5 * away);
        const shade = Math.min(0.8, cast + Math.min(0.75, (P[p + 3] / 255) * 1.6));
        const a = F[p + 3] / 255;
        const light = Math.min(1, (R[p + 3] / 255) * 1.3) * a * height;

        for (let k = 0; k < 3; k += 1) {
          const behind = (B[p + k] / 255) * (1 - shade * shadowTint[k]);
          const front = 1 - (1 - (F[p + k] / 255) * warmth[k]) * (1 - light * sunset[k]);
          O[p + k] = Math.round((front * a + behind * (1 - a)) * 255 + grain[i]);
        }
        O[p + 3] = 255;
      }
    }
    out.putImageData(picture, 0, 0);
    pictures[`${look}${name}-${W}`] = result.toDataURL('image/webp', 0.84);
    const [half, small] = canvas(W / 2, H / 2);
    small.drawImage(result, 0, 0, W / 2, H / 2);
    pictures[`${look}${name}-${W / 2}`] = half.toDataURL('image/webp', 0.82);
  }

  return pictures;
}

// The scene of a fight of the player (§24.6): the frames of the Sich behind the two, drawn at the
// height of a portrait and cut down from the top so less sky stays over them. The wide one of 3 : 2
// shows over the briefing on a phone and a tablet, the tall one of 4 : 5 beside it on a wide screen.
const ARENAS = [
  { name: 'sich-tall', width: 720, height: 960, cut: 60 },
  { name: 'sich-wide', width: 1280, height: 960, cut: 107 },
];
const VERSUS = 'frontend/src/app/kozak/art/versus';

// Where the eyes of every figure are in its cut-out, y from its top: every figure of the scene stands
// as tall from its eyes to its soles, whatever its hat, plume or wings.
const LOOK_EYES = { recruit: 52, cossack: 51, officer: 52.5, general: 52.5, hetman: 115 };
// The foes in the order the ranks bring them (domain/kozak/foes.ts).
const FOES = [
  'robber', 'nogai', 'tatar', 'corsair', 'muscovite', 'sipahi', 'landsknecht', 'janissary', 'hussar', 'mamluk',
  'reiter', 'szlachcic', 'boyar', 'murza', 'magnate', 'pasha', 'voivode', 'crown-hetman', 'khan', 'sultan',
];
const FOE_EYES = {
  robber: 257, nogai: 220, tatar: 242, corsair: 221, muscovite: 227, sipahi: 212, landsknecht: 217, janissary: 225, hussar: 216, mamluk: 237,
  reiter: 151, szlachcic: 136, boyar: 142, murza: 149, magnate: 143, pasha: 144, voivode: 141, 'crown-hetman': 150, khan: 150, sultan: 148,
};

// The frame of a figure: its soles at y = 960, the middle of its body at x = 330, 744 from its eyes to
// its soles. kozak.css stands the frame on the ground of the scene by these numbers; the room on the
// right takes the shadow, which the sun high on the left lays there. The head and the shoulders of a
// foe, for the list of the foes on the page of the ranks, are a square of 300 from y = 100 round the
// middle of his head.
const FIGURE = { width: 760, height: 1000, feet: 960, middle: 330, tall: 744, head: [100, 300] };

/**
 * Runs in the browser: the Sich of a clear day in a frame of the scene, a little out of focus, darker
 * at the very bottom, where the names stand.
 */
async function composeArena({ backdrop, frame }) {
  const { name, width: W, height: H, cut: CUT } = frame;
  const OUT = H - CUT;
  const image = await new Promise((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error('The Sich does not load.'));
    element.src = `data:image/png;base64,${backdrop}`;
  });
  const canvas = (width, height) => {
    const element = document.createElement('canvas');
    element.width = width;
    element.height = height;
    const context = element.getContext('2d', { willReadFrequently: true });
    context.imageSmoothingQuality = 'high';

    return [element, context];
  };
  // Drawn a little past the frame, so the blur leaves no dark seam at the edges.
  const [, back] = canvas(W, H);
  back.filter = 'blur(1.2px)';
  back.drawImage(image, -4, -4, W + 8, H + 8);
  const B = back.getImageData(0, CUT, W, OUT).data;
  let seed = 13;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;

    return seed / 2 ** 32;
  };
  const [result, out] = canvas(W, OUT);
  const picture = out.createImageData(W, OUT);
  const O = picture.data;

  for (let y = 0; y < OUT; y += 1) {
    const v = y / (OUT - 1);
    const t = Math.min(1, Math.max(0, (v - 0.8) / 0.2));
    const under = 1 - 0.34 * t * t * (3 - 2 * t);

    for (let x = 0; x < W; x += 1) {
      const p = (y * W + x) * 4;
      const grain = (random() + random() + random() - 1.5) * 4.5;

      for (let k = 0; k < 3; k += 1) {
        O[p + k] = Math.round(B[p + k] * under + grain);
      }
      O[p + 3] = 255;
    }
  }
  out.putImageData(picture, 0, 0);
  const pictures = { [`${name}-${W}`]: result.toDataURL('image/webp', 0.84) };
  const [half, small] = canvas(W / 2, Math.round(OUT / 2));
  small.drawImage(result, 0, 0, W / 2, Math.round(OUT / 2));
  pictures[`${name}-${W / 2}`] = half.toDataURL('image/webp', 0.82);

  return pictures;
}

/**
 * Runs in the browser: a figure of the scene on a clear ground, in the frame of a figure. It stands
 * as tall as every other, warmed a little by the day, the sun high on the left lighting its left edge
 * and laying its shadow on the ground behind it to the right; a dark pool lies right under its boots.
 * A foe, drawn a little larger than his cut-out, is sharpened back; a cossack, whose photo has the
 * light of an evening, is brought up by `exposure` to the day of the foes.
 */
async function composeFigure({ data, eyes, sharpen, exposure, heads, frame }) {
  const { width: W, height: H, feet: FEET, middle: MIDDLE, tall: TALL, head: HEAD } = frame;
  const image = await new Promise((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error('A figure does not load.'));
    element.src = `data:image/png;base64,${data}`;
  });
  const canvas = (width = W, height = H) => {
    const element = document.createElement('canvas');
    element.width = width;
    element.height = height;
    const context = element.getContext('2d', { willReadFrequently: true });
    context.imageSmoothingQuality = 'high';

    return [element, context];
  };
  const pixels = (context) => context.getImageData(0, 0, W, H).data;
  const blurred = (source, radius) => {
    const [, context] = canvas();
    context.filter = `blur(${radius}px)`;
    context.drawImage(source, 0, 0);

    return pixels(context);
  };

  // The soles of the figure and the middle of its body in its cut-out.
  const [, source] = canvas(image.width, image.height);
  source.drawImage(image, 0, 0);
  const own = source.getImageData(0, 0, image.width, image.height).data;
  let bottom = 0;

  for (let y = 0; y < image.height; y += 1) {
    for (let x = 0; x < image.width; x += 1) {
      if (own[(y * image.width + x) * 4 + 3] > 127) {
        bottom = y;
      }
    }
  }
  // The middle of the body: in every row from the shoulders to the knees the middle of the widest
  // piece of the figure, the trunk rather than a spear beside it, and the median of those. The middle
  // of the feet would not do: a saber or a scabbard touching the ground beside the boots puts it off
  // the man, and he would stand aside of his place and of his name.
  const trunk = [];

  for (let y = Math.round(eyes + (bottom - eyes) * 0.12); y < eyes + (bottom - eyes) * 0.62; y += 3) {
    let widest = [0, 0];
    let start = -1;

    for (let x = 0; x <= image.width; x += 1) {
      const inside = x < image.width && own[(y * image.width + x) * 4 + 3] > 127;

      if (inside && start < 0) {
        start = x;
      }
      if (!inside && start >= 0) {
        widest = x - start > widest[1] - widest[0] ? [start, x] : widest;
        start = -1;
      }
    }
    trunk.push((widest[0] + widest[1]) / 2);
  }
  trunk.sort((a, b) => a - b);
  const middle = trunk[Math.floor(trunk.length / 2)];
  const scale = TALL / (bottom - eyes);
  const [placed, figure] = canvas();
  figure.setTransform(new DOMMatrix().translate(MIDDLE, FEET).scale(scale, scale).translate(-middle, -bottom));
  figure.drawImage(image, 0, 0);
  const F = pixels(figure);
  // Drawn larger, a foe gets its edges back: the picture plus a part of its difference from itself
  // blurred.
  const S = sharpen > 0 ? blurred(placed, 1.1) : F;

  const [silhouette, black] = canvas();
  black.drawImage(placed, 0, 0);
  black.globalCompositeOperation = 'source-in';
  black.fillRect(0, 0, W, H);

  // The shadow lies on the ground away from the sun: sharp at the feet, blurred and fainter away.
  const [laid, ground] = canvas();
  const [kx, ky] = [0.42, 0.1];
  ground.setTransform(1, 0, -kx, ky, kx * FEET, FEET * (1 - ky));
  ground.drawImage(silhouette, 0, 0);
  ground.setTransform(1, 0, 0, 1, 0, 0);
  ground.clearRect(0, FEET + 3, W, H);
  const near = blurred(laid, 2.5);
  const far = blurred(laid, 9);

  // A dark pool right under the boots, wider than tall: blurred while stretched three times.
  const [soles, sole] = canvas();
  sole.drawImage(silhouette, 0, FEET - 26, W, H - FEET + 26, 0, FEET - 26, W, H - FEET + 26);
  const [stretchedCanvas, stretched] = canvas(W, H * 3);
  stretched.filter = 'blur(9px)';
  stretched.drawImage(soles, 0, 0, W, H * 3);
  const [, pool] = canvas();
  pool.drawImage(stretchedCanvas, 0, 4, W, H);
  const P = pixels(pool);

  // The left edge of the figure, where the sun falls.
  const [edge, rim] = canvas();
  rim.drawImage(silhouette, 0, 0);
  rim.globalCompositeOperation = 'destination-out';
  rim.drawImage(silhouette, 4, 0);
  const R = blurred(edge, 1.2);

  const [result, out] = canvas();
  const picture = out.createImageData(W, H);
  const O = picture.data;
  const warmth = [1.02, 1, 0.97];
  const sun = [0.5, 0.46, 0.36];
  const shadow = [26, 22, 18];

  for (let y = 0; y < H; y += 1) {
    const away = Math.min(1, Math.max(0, (FEET - y) / 110));
    // The sun high on the left reaches the head more than the boots.
    const height = 1 - (0.6 * y) / (H - 1);

    for (let x = 0; x < W; x += 1) {
      const p = (y * W + x) * 4;
      const a = F[p + 3] / 255;
      const cast = ((near[p + 3] * (1 - away) + far[p + 3] * away) / 255) * (0.62 - 0.44 * away);
      const shade = Math.min(0.78, cast + Math.min(0.72, (P[p + 3] / 255) * 1.5));
      const light = Math.min(1, (R[p + 3] / 255) * 1.3) * a * height;
      const alpha = a + shade * (1 - a);

      for (let k = 0; k < 3; k += 1) {
        const own = (F[p + k] + sharpen * (F[p + k] - S[p + k])) * exposure;
        const front = 1 - (1 - Math.min(1, Math.max(0, own / 255)) * warmth[k]) * (1 - light * sun[k]);
        O[p + k] = alpha === 0 ? 0 : Math.round(((front * 255 * a + shadow[k] * shade * (1 - a)) / alpha));
      }
      O[p + 3] = Math.round(alpha * 255);
    }
  }
  out.putImageData(picture, 0, 0);
  const pictures = { [W]: result.toDataURL('image/webp', 0.86) };
  const [half, small] = canvas(W / 2, H / 2);
  small.drawImage(result, 0, 0, W / 2, H / 2);
  pictures[W / 2] = half.toDataURL('image/webp', 0.84);

  if (heads) {
    const [y, side] = HEAD;
    // The middle of the head across the rows of the face: in every row the piece of the figure nearest
    // to the middle of the head so far, as wide as a head is, so that neither a spear nor wings beside
    // it move the middle. A figure leaning to a side has its head off the middle of its body.
    const middles = [];
    let guess = MIDDLE;

    for (let row = FEET - TALL - 30; row <= FEET - TALL + 10; row += 2) {
      const pieces = [];
      let start = -1;

      for (let x = 0; x <= W; x += 1) {
        const inside = x < W && F[(row * W + x) * 4 + 3] > 127;

        if (inside && start < 0) {
          start = x;
        }
        if (!inside && start >= 0) {
          pieces.push([start, x - 1]);
          start = -1;
        }
      }
      const heads = pieces.filter(([a, b]) => b - a > 30 && b - a < 190 && Math.abs((a + b) / 2 - guess) < 150);

      if (heads.length > 0) {
        const [a, b] = heads.reduce((best, piece) => (Math.abs((piece[0] + piece[1]) / 2 - guess) < Math.abs((best[0] + best[1]) / 2 - guess) ? piece : best));
        middles.push((a + b) / 2);
        guess = (a + b) / 2;
      }
    }
    middles.sort((a, b) => a - b);
    const head = middles.length > 0 ? middles[Math.floor(middles.length / 2)] : MIDDLE;
    const x = Math.round(Math.min(W - side, Math.max(0, head - side / 2)));

    for (const size of [320, 160]) {
      const [square, crop] = canvas(size, size);
      crop.drawImage(result, x, y, side, side, 0, 0, size, size);
      pictures[`head-${size}`] = square.toDataURL('image/webp', 0.84);
    }
  }

  return pictures;
}

// Writes the WebP pictures a page gave back, by their names.
function write(folder, pictures) {
  for (const [name, url] of Object.entries(pictures)) {
    const [type, data] = url.split(',');

    if (type !== 'data:image/webp;base64') {
      throw new Error(`The browser did not encode ${name} as WebP.`);
    }
    writeFileSync(new URL(`${folder}/${name}.webp`, root), Buffer.from(data, 'base64'));
  }
}

const only = process.argv[2];
const browser = await chromium.launch();

try {
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  const figures = Object.fromEntries(LOOKS.map((look) => [look, readFileSync(new URL(`cossacks/${look}.png`, import.meta.url), 'base64')]));

  if (only !== 'versus') {
    for (const frame of FRAMES) {
      // The Sich is drawn at twice the size of the frame.
      await page.setViewportSize({ width: frame.width, height: frame.height });
      await page.setContent(`<!doctype html><body style="margin:0">${sich(frame.width)}</body>`, { waitUntil: 'load' });
      const backdrop = (await page.screenshot()).toString('base64');
      write(OUT, await page.evaluate(compose, { backdrop, figures, frame }));
    }
  }

  mkdirSync(new URL(VERSUS, root), { recursive: true });

  for (const frame of ARENAS) {
    await page.setViewportSize({ width: frame.width, height: frame.height });
    await page.setContent(`<!doctype html><body style="margin:0">${sich(frame.width, { light: 'day' })}</body>`, { waitUntil: 'load' });
    const backdrop = (await page.screenshot()).toString('base64');
    write(VERSUS, await page.evaluate(composeArena, { backdrop, frame }));
  }

  const fighters = [
    ...LOOKS.map((look) => [look, figures[look], LOOK_EYES[look], 0, 1.06, false]),
    ...FOES.map((foe) => [foe, readFileSync(new URL(`foes/${foe}.png`, import.meta.url), 'base64'), FOE_EYES[foe], 0.3, 1, true]),
  ];

  for (const [name, data, eyes, sharpen, exposure, heads] of fighters) {
    const pictures = await page.evaluate(composeFigure, { data, eyes, sharpen, exposure, heads, frame: FIGURE });
    write(VERSUS, Object.fromEntries(Object.entries(pictures).map(([width, url]) => [`${name}-${width}`, url])));
  }
} finally {
  await browser.close();
}

console.log(
  `${only === 'versus' ? '' : `Drawn: ${OUT}/{${LOOKS.join(',')}}-{360,720}.webp and {${LOOKS.join(',')}}-wide-{640,1280}.webp\n`}` +
    `Drawn: ${VERSUS}/sich-tall-{360,720}.webp, sich-wide-{640,1280}.webp, {${[...LOOKS, ...FOES].join(',')}}-{380,760}.webp ` +
      `and {${FOES.join(',')}}-head-{160,320}.webp`,
);
