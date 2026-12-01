// Draws the cossack of every look on the maidan of the Sich (§24.2): `make portraits`. The figures are
// the photos of the ranks cut out of their studio, with the edges the crop had cut off drawn anew
// (cossacks/*.png, a figure of a look per file); the Sich behind them is drawn in SVG (sich.mjs) out
// of focus. The cossack gets his shadow on the ground and the warm light of the sunset on his left
// edge, and a little grain over the whole picture makes one picture of the two. Every portrait is
// written as WebP in two widths for srcset into frontend/src/app/kozak/art/cossack, which the game and
// the landing show; og.png takes the hetman from there, so `make og` runs after. It is no test: like
// og.mjs, it lives next to the end-to-end tests for the browser of Playwright.
import { readFileSync, writeFileSync } from 'node:fs';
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

// The frames of «Бій з тінню» (§24.6), drawn at the height of a portrait and cut down from the top,
// so less sky stays over the two: the wide one of 3 : 2 shows over the briefing on a phone and a
// tablet, the tall one of 4 : 5 beside it on a wide screen. `hero` and `foe` are where the middles of
// the cossack and of his shadow stand, as parts of the width: kozak.css puts their names under them
// there. `feet` is the soles of the cossack before the cut, and `cut` the sky cut away.
const DUELS = [
  { name: '-duel', width: 720, height: 960, cut: 60, feet: 850, scale: 0.86, hero: 0.28, foe: 0.73 },
  { name: '-duel-wide', width: 1280, height: 960, cut: 107, feet: 850, scale: 0.92, hero: 0.31, foe: 0.69 },
];

// Where the eyes of every look are in its cut-out (cossacks/*.png): the shadow has them, dim red.
const EYES = {
  recruit: [
    [136, 52],
    [162.5, 52],
  ],
  cossack: [
    [139, 51],
    [166, 51],
  ],
  officer: [
    [127.5, 52.5],
    [154, 52.5],
  ],
  general: [
    [131, 52.5],
    [159.5, 52.5],
  ],
  hetman: [
    [160.5, 115],
    [189, 114.5],
  ],
};

/**
 * Runs in the browser: the cossack of every look face to face with his shadow, the fight of the
 * game (§24.6), where the player fights the plan, that is himself. The cossack stands as in his
 * portrait, in the warm light of the sunset on the left. The shadow is the same picture, turned to him
 * and gone dark: its own folds barely show, its edges are soft, a crimson haze stands behind it, its
 * eyes glow dim red, and its legs sink into smoke. It stands a little nearer and is a little bigger.
 * The Sich behind them is darker, greyer and out of focus, warm on the side of the cossack and cold
 * and crimson on the side of his shadow, and the corners fade into the dark.
 */
async function composeDuel({ backdrop, figures, eyes, frame }) {
  const { name, width: W, height: H, cut: CUT, feet: FEET, scale: SCALE, hero: HERO, foe: FOE } = frame;
  // The shadow stands this much nearer, its soles lower, and is this much bigger.
  const NEAR = 18;
  const BIGGER = 1.05;
  // The least sky over the taller of the two after the cut.
  const MARGIN = 26;
  const OUT = H - CUT;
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
  const smooth = (from, to, value) => {
    const t = Math.min(1, Math.max(0, (value - from) / (to - from)));

    return t * t * (3 - 2 * t);
  };
  // A soft round light: 1 in its middle, 0 from its radius on.
  const glowAt = (x, y, cx, cy, radius) => Math.max(0, 1 - Math.hypot(x - cx, y - cy) / radius) ** 2;

  // The Sich out of focus, darker and greyer: it only tells where the two stand. Drawn a little past
  // the frame, so the blur leaves no dark seam at the edges.
  const [, back] = canvas();
  back.filter = 'blur(3px) saturate(45%) brightness(60%)';
  back.drawImage(await load(`data:image/png;base64,${backdrop}`), -8, -8, W + 16, H + 16);
  const B = pixels(back);

  let seed = 11;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;

    return seed / 2 ** 32;
  };
  const grain = Float32Array.from({ length: W * H }, () => (random() + random() + random() - 1.5) * 5.6);

  // The rows and the middle of a figure in its cut-out.
  const measure = (image) => {
    const [, source] = canvas(image.width, image.height);
    source.drawImage(image, 0, 0);
    const own = source.getImageData(0, 0, image.width, image.height).data;
    let top = -1;
    let bottom = 0;
    let sum = 0;
    let count = 0;

    for (let y = 0; y < image.height; y += 1) {
      for (let x = 0; x < image.width; x += 1) {
        if (own[(y * image.width + x) * 4 + 3] > 127) {
          top = top < 0 ? y : top;
          bottom = y;
          sum += x;
          count += 1;
        }
      }
    }

    return { top, bottom, middle: sum / count };
  };
  // A figure drawn by a matrix from its cut-out to the frame.
  const place = (image, matrix) => {
    const [placed, context] = canvas();
    context.setTransform(matrix);
    context.drawImage(image, 0, 0);

    return placed;
  };
  const silhouetteOf = (figure) => {
    const [silhouette, black] = canvas();
    black.drawImage(figure, 0, 0);
    black.globalCompositeOperation = 'source-in';
    black.fillRect(0, 0, W, H);

    return silhouette;
  };
  // The dark pool right under the boots, wider than tall: blurred while stretched three times.
  const poolOf = (silhouette, feet) => {
    const [soles, sole] = canvas();
    sole.drawImage(silhouette, 0, feet - 26, W, H - feet + 26, 0, feet - 26, W, H - feet + 26);
    const [tall, stretched] = canvas(W, H * 3);
    stretched.filter = 'blur(9px)';
    stretched.drawImage(soles, 0, 0, W, H * 3);
    const [, pool] = canvas();
    pool.drawImage(tall, 0, 4, W, H);

    return pixels(pool);
  };
  // The shadow the cossack lays on the ground away from the low sun on the left.
  const castOf = (silhouette, feet) => {
    const [laid, ground] = canvas();
    const [kx, ky] = [0.42, 0.11];
    ground.setTransform(1, 0, -kx, ky, kx * feet, feet * (1 - ky));
    ground.drawImage(silhouette, 0, 0);
    ground.setTransform(1, 0, 0, 1, 0, 0);
    ground.clearRect(0, feet + 3, W, H);

    return { near: blurred(laid, 2.5), far: blurred(laid, 9) };
  };
  // The left edge of a figure, where the light falls.
  const edgeOf = (silhouette, radius) => {
    const [edge, rim] = canvas();
    rim.drawImage(silhouette, 0, 0);
    rim.globalCompositeOperation = 'destination-out';
    rim.drawImage(silhouette, 4, 0);

    return blurred(edge, radius);
  };

  const pictures = {};
  const shadowTint = [0.92, 0.95, 1];
  const warmth = [1.03, 1, 0.95];
  const sunset = [0.55, 0.43, 0.26];
  // The light on the side of the cossack and the haze behind his shadow.
  const gold = [1, 0.72, 0.34];
  const crimson = [0.68, 0.12, 0.11];
  // The dark of the shadow: what is left of its own picture, cold and crimson.
  const darkness = [0.27, 0.15, 0.17];
  // The red light behind the shadow catches its edges.
  const backlight = [0.78, 0.16, 0.12];
  const smoke = [0.2, 0.15, 0.17];

  for (const [look, data] of Object.entries(figures)) {
    const image = await load(`data:image/png;base64,${data}`);
    const { top, bottom, middle } = measure(image);
    // The nearer, bigger shadow keeps a margin of sky after the cut, the tall hat of a hetman too.
    const scale = Math.min(SCALE, (FEET + NEAR - CUT - MARGIN) / ((bottom - top) * BIGGER));
    const heroAt = new DOMMatrix()
      .translate(HERO * W, FEET)
      .scale(scale, scale)
      .translate(-middle, -bottom);
    const foeAt = new DOMMatrix()
      .translate(FOE * W, FEET + NEAR)
      .scale(-scale * BIGGER, scale * BIGGER)
      .translate(-middle, -bottom);
    const hero = place(image, heroAt);
    const foe = place(image, foeAt);
    const F = pixels(hero.getContext('2d'));
    const heroSilhouette = silhouetteOf(hero);
    const foeSilhouette = silhouetteOf(foe);
    const cast = castOf(heroSilhouette, FEET);
    const heroPool = poolOf(heroSilhouette, FEET);
    const foePool = poolOf(foeSilhouette, FEET + NEAR);
    const R = edgeOf(heroSilhouette, 1.2);
    // No edge of the shadow is sharp, and a crimson aura stands around it, wide and faint.
    const D = blurred(foe, 1.3);
    const A = blurred(foeSilhouette, 14);
    // Just inside the edge of the shadow, where the light from behind it falls.
    const I = blurred(foeSilhouette, 4);
    const foeTop = foeAt.transformPoint(new DOMPoint(middle, top)).y;
    const foeFeet = FEET + NEAR;

    // Smoke at the feet of the shadow: soft clouds along the ground, thicker low down.
    const [, fog] = canvas();
    fog.filter = `blur(${Math.round(W / 110)}px)`;
    const reach = (bottom - top) * scale * BIGGER;
    seed = 23;

    for (let puff = 0; puff < 34; puff += 1) {
      const x = FOE * W + (random() - 0.5) * reach * 0.62;
      const y = foeFeet - random() ** 1.6 * reach * 0.26 + 6;
      fog.fillStyle = `rgb(0 0 0 / ${(0.16 + random() * 0.22).toFixed(3)})`;
      fog.beginPath();
      fog.ellipse(x, y, reach * (0.05 + random() * 0.09), reach * (0.014 + random() * 0.03), 0, 0, 2 * Math.PI);
      fog.fill();
    }
    const M = pixels(fog);

    // The eyes of the shadow, dim red: a small core and a wider glow.
    const [, eye] = canvas();

    for (const [ex, ey] of eyes[look]) {
      const { x, y } = foeAt.transformPoint(new DOMPoint(ex, ey));
      const radius = 13 * scale;
      const light = eye.createRadialGradient(x, y, 0, x, y, radius);
      light.addColorStop(0, 'rgb(255 96 70 / 100%)');
      light.addColorStop(0.16, 'rgb(236 52 36 / 85%)');
      light.addColorStop(0.45, 'rgb(170 24 18 / 35%)');
      light.addColorStop(1, 'rgb(150 20 16 / 0%)');
      eye.fillStyle = light;
      eye.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    const Y = pixels(eye);

    const [result, out] = canvas(W, OUT);
    const picture = out.createImageData(W, OUT);
    const O = picture.data;
    const heroGlow = [HERO * W, FEET - reach * 0.55];
    const foeGlow = [FOE * W, foeFeet - reach * 0.5];

    for (let y = CUT; y < H; y += 1) {
      const away = Math.min(1, Math.max(0, (FEET - y) / 110));
      const height = 1 - (0.65 * y) / (H - 1);
      // Up the shadow from its soles: its legs sink into the smoke.
      const up = (y - foeTop) / (foeFeet - foeTop);
      const fade = 1 - 0.65 * smooth(0.68, 1, up);
      // Its head stays in the dark, so its eyes are what shows there.
      const hooded = 0.55 + 0.45 * smooth(0.06, 0.2, up);
      const v = (y - CUT) / (OUT - 1);

      for (let x = 0; x < W; x += 1) {
        const i = y * W + x;
        const p = i * 4;
        const u = x / (W - 1);
        const shade = Math.min(
          0.85,
          ((cast.near[p + 3] * (1 - away) + cast.far[p + 3] * away) / 255) * (0.7 - 0.5 * away) +
            Math.min(0.75, (heroPool[p + 3] / 255) * 1.6) +
            Math.min(0.8, (foePool[p + 3] / 255) * 1.8),
        );
        const a = F[p + 3] / 255;
        const light = Math.min(1, (R[p + 3] / 255) * 1.3) * a * height;
        const dark = (D[p + 3] / 255) * fade;
        const aura = (A[p + 3] / 255) * (1 - dark) * 0.72 * fade;
        const rim = Math.min(1, 2 * (1 - I[p + 3] / 255)) * fade;
        const cold = smooth(0.36, 0.95, u);
        const warm = glowAt(x, y, heroGlow[0], heroGlow[1], W * 0.55) * 0.4;
        const haze = glowAt(x, y, foeGlow[0], foeGlow[1], W * 0.42) * 0.68;
        const fogged = Math.min(0.85, (M[p + 3] / 255) * 1.6) * smooth(foeTop, foeFeet, y + reach * 0.12);
        const grey = ((D[p] * 0.3 + D[p + 1] * 0.59 + D[p + 2] * 0.11) / 255) ** 1.1;
        // The corners fade into the dark, and the ground under the names darkens; the cossack keeps
        // more of his light.
        const vignette = (1 - 0.55 * smooth(0.5, 1.05, Math.hypot((u - 0.5) * 1.15, (v - 0.46) * 1.05) * 1.6)) * (1 - 0.4 * smooth(0.82, 1, v));
        const lit = 1 - (1 - vignette) * 0.4;

        for (let k = 0; k < 3; k += 1) {
          let behind = (B[p + k] / 255) * (1 - shade * shadowTint[k]);
          behind *= 1 - cold * [0.36, 0.5, 0.42][k];
          behind = 1 - (1 - behind) * (1 - warm * gold[k]) * (1 - haze * crimson[k]) * (1 - aura * crimson[k]);
          // Its own picture shows dimly, a hint of its colours too, and the red light on its edges.
          const body = 1 - (1 - (0.03 + (grey * darkness[k] + (D[p + k] / 255) * 0.06) * hooded)) * (1 - rim * 0.6 * backlight[k]);
          let middle = body * dark + behind * (1 - dark);
          middle = middle * (1 - fogged) + smoke[k] * (0.6 + 0.4 * behind) * fogged;
          middle = 1 - (1 - middle) * (1 - Y[p + k] / 255 * (Y[p + 3] / 255));
          const front = 1 - (1 - (F[p + k] / 255) * warmth[k]) * (1 - light * sunset[k]);
          O[((y - CUT) * W + x) * 4 + k] = Math.round((front * a * lit + middle * (1 - a) * vignette) * 255 + grain[i]);
        }
        O[((y - CUT) * W + x) * 4 + 3] = 255;
      }
    }
    out.putImageData(picture, 0, 0);
    pictures[`${look}${name}-${W}`] = result.toDataURL('image/webp', 0.84);
    const [half, small] = canvas(W / 2, Math.round(OUT / 2));
    small.drawImage(result, 0, 0, W / 2, Math.round(OUT / 2));
    pictures[`${look}${name}-${W / 2}`] = half.toDataURL('image/webp', 0.82);
  }

  return pictures;
}

const browser = await chromium.launch();

try {
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  const figures = Object.fromEntries(LOOKS.map((look) => [look, readFileSync(new URL(`cossacks/${look}.png`, import.meta.url), 'base64')]));

  for (const [frame, draw] of [...FRAMES.map((frame) => [frame, compose]), ...DUELS.map((frame) => [frame, composeDuel])]) {
    // The Sich is drawn at twice the size of the frame.
    await page.setViewportSize({ width: frame.width, height: frame.height });
    await page.setContent(`<!doctype html><body style="margin:0">${sich(frame.width)}</body>`, { waitUntil: 'load' });
    const backdrop = (await page.screenshot()).toString('base64');
    const pictures = await page.evaluate(draw, { backdrop, figures, eyes: EYES, frame });

    for (const [name, url] of Object.entries(pictures)) {
      const [type, data] = url.split(',');

      if (type !== 'data:image/webp;base64') {
        throw new Error(`The browser did not encode ${name} as WebP.`);
      }
      writeFileSync(new URL(`${OUT}/${name}.webp`, root), Buffer.from(data, 'base64'));
    }
  }
} finally {
  await browser.close();
}

console.log(
  `Drawn: ${OUT}/{${LOOKS.join(',')}}-{360,720}.webp, {${LOOKS.join(',')}}-wide-{640,1280}.webp, ` +
    `{${LOOKS.join(',')}}-duel-{360,720}.webp and {${LOOKS.join(',')}}-duel-wide-{640,1280}.webp`,
);
