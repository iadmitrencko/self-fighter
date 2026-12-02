// People put together limb by limb (kit.mjs draws the limbs), for the poses the photos of the ranks do
// not have: a cossack swinging his saber, a robber running, kneeling or bound. A pose is a set of
// joints in its own coordinates, its feet near y = 0, a man about 420 tall, facing right; the scene
// places, scales and turns it. Everything is one silhouette, lit at its edge by the filter it gets.
import { f, limb, oval, parts } from './kit.mjs';

// A curved blade from a hand along an angle: a saber, its guard and its hilt behind the hand.
function saber([x, y], angle, length = 190) {
  const rad = (angle * Math.PI) / 180;
  const along = (t, bend) => {
    const a = rad + bend * t * t;

    return [x + Math.cos(a) * length * t, y + Math.sin(a) * length * t];
  };
  const blade = [0, 0.25, 0.5, 0.75, 1].map((t) => [...along(t, -0.35), 9 - t * 7]);
  const guard = [Math.cos(rad + Math.PI / 2) * 13, Math.sin(rad + Math.PI / 2) * 13];

  return [
    limb(blade, 6),
    `M${f(x - guard[0])} ${f(y - guard[1])} L${f(x + guard[0])} ${f(y + guard[1])} L${f(x + guard[0] + Math.cos(rad) * 5)} ${f(y + guard[1] + Math.sin(rad) * 5)} L${f(x - guard[0] + Math.cos(rad) * 5)} ${f(y - guard[1] + Math.sin(rad) * 5)}Z`,
    limb([[x, y, 8], [x - Math.cos(rad) * 22, y - Math.sin(rad) * 22, 7]]),
  ];
}

// A club, heavy at its end.
function club([x, y], angle, length = 120) {
  const rad = (angle * Math.PI) / 180;

  return [limb([[x - Math.cos(rad) * 10, y - Math.sin(rad) * 10, 8], [x + Math.cos(rad) * length * 0.6, y + Math.sin(rad) * length * 0.6, 12], [x + Math.cos(rad) * length, y + Math.sin(rad) * length, 22]])];
}

// An axe on a long haft.
function axe([x, y], angle, length = 170) {
  const rad = (angle * Math.PI) / 180;
  const [ex, ey] = [x + Math.cos(rad) * length, y + Math.sin(rad) * length];
  const [nx, ny] = [Math.cos(rad + Math.PI / 2), Math.sin(rad + Math.PI / 2)];
  const [bx, by] = [Math.cos(rad), Math.sin(rad)];

  return [
    limb([[x - bx * 30, y - by * 30, 7], [ex, ey, 6]]),
    `M${f(ex - bx * 6)} ${f(ey - by * 6)} L${f(ex - bx * 26 + nx * 34)} ${f(ey - by * 26 + ny * 34)} C${f(ex + nx * 46)} ${f(ey + ny * 46)} ${f(ex + bx * 26 + nx * 40)} ${f(ey + by * 26 + ny * 40)} ${f(ex + bx * 18 + nx * 32)} ${f(ey + by * 18 + ny * 32)} L${f(ex + bx * 6)} ${f(ey + by * 6)}Z`,
  ];
}

// A spear, its head and its pennon.
function spear([x, y], angle, length = 300) {
  const rad = (angle * Math.PI) / 180;
  const [bx, by] = [Math.cos(rad), Math.sin(rad)];
  const [nx, ny] = [-by, bx];
  const [ex, ey] = [x + bx * length, y + by * length];

  return [
    limb([[x - bx * 90, y - by * 90, 6], [ex, ey, 5]]),
    `M${f(ex)} ${f(ey)} L${f(ex - bx * 6 + nx * 8)} ${f(ey - by * 6 + ny * 8)} L${f(ex + bx * 34)} ${f(ey + by * 34)} L${f(ex - bx * 6 - nx * 8)} ${f(ey - by * 6 - ny * 8)}Z`,
  ];
}

const WEAPONS = { saber, club, axe, spear };

/**
 * A man in a pose: `pose` gives his joints, `dress` what he wears and holds.
 *
 * pose: { head, neck, hip, arms: [[shoulder, elbow, hand] far, near], legs: [[knee, ankle, toe] far,
 * near], bend } — points [x, y]; dress: { cap: 'shapka' | 'hood' | 'oseledets' | 'crown', coat: 0..1
 * how far the skirt of his coat reaches, wind: how far it and the sash blow back (− to the left), weapon:
 * { kind, hand: 0 | 1, angle, length } }.
 */
export function man(pose, dress = {}) {
  const { head, neck, hip, arms, legs } = pose;
  const { cap = 'shapka', coat = 0.6, wind = 0, weapon = null } = dress;
  const list = [];
  const chest = [neck[0] * 0.62 + hip[0] * 0.38, neck[1] * 0.62 + hip[1] * 0.38];
  const waist = [neck[0] * 0.28 + hip[0] * 0.72, neck[1] * 0.28 + hip[1] * 0.72];

  // The far arm and the far leg first: the near ones overlap them.
  const leg = ([knee, ankle, toe]) => [
    limb([[hip[0], hip[1], 60], [knee[0], knee[1], 56], [(knee[0] + ankle[0]) / 2, (knee[1] + ankle[1]) / 2, 40], [ankle[0], ankle[1], 26]]),
    limb([[ankle[0], ankle[1] - 4, 26], [toe[0], toe[1], 16]]),
  ];
  const arm = ([shoulder, elbow, hand]) => [
    oval(shoulder[0], shoulder[1] + 10, 17, 16),
    limb([[shoulder[0], shoulder[1], 30], [elbow[0], elbow[1], 24], [hand[0], hand[1], 18]]),
    oval(hand[0], hand[1], 10, 10),
  ];

  list.push(...leg(legs[0]), ...arm(arms[0]));
  // The body: the sharovary at the hip, the waist under the sash, the chest, the neck.
  list.push(limb([[hip[0], hip[1] + 8, 70], [waist[0], waist[1], 58], [chest[0], chest[1], 74], [neck[0], neck[1], 32]]));
  // The skirt of the coat from the waist, blown back by the wind.
  if (coat > 0) {
    const down = 150 * coat;
    const [wx, wy] = waist;
    list.push(
      `M${f(wx - 34)} ${f(wy)} L${f(wx + 34)} ${f(wy)} C${f(wx + 40 - wind * 10)} ${f(wy + down * 0.5)} ${f(wx + 44 - wind * 30)} ${f(wy + down * 0.85)} ${f(wx + 38 - wind * 46)} ${f(wy + down)} ` +
        `L${f(wx - 32 - wind * 70)} ${f(wy + down * 0.92)} C${f(wx - 42 - wind * 40)} ${f(wy + down * 0.6)} ${f(wx - 40 - wind * 12)} ${f(wy + down * 0.3)} ${f(wx - 34)} ${f(wy)}Z`,
    );
  }
  // The sash ends blowing from the waist.
  list.push(limb([[waist[0] - 10, waist[1] + 4, 14], [waist[0] - 26 - wind * 26, waist[1] + 34, 12], [waist[0] - 34 - wind * 50, waist[1] + 70, 6]]));
  list.push(...leg(legs[1]));
  // The head and what is on it.
  list.push(oval(head[0], head[1], 25, 29));
  list.push(limb([[neck[0], neck[1], 30], [head[0], head[1] + 10, 28]]));
  const [hx, hy] = head;

  if (cap === 'shapka') {
    // The fur band and the crown of the cap, a little wider at the top.
    list.push(`M${f(hx - 29)} ${f(hy - 10)} L${f(hx - 32)} ${f(hy - 44)} Q${f(hx - 31)} ${f(hy - 54)} ${f(hx - 18)} ${f(hy - 54)} L${f(hx + 18)} ${f(hy - 54)} Q${f(hx + 31)} ${f(hy - 54)} ${f(hx + 32)} ${f(hy - 44)} L${f(hx + 29)} ${f(hy - 10)}Z`);
    // The cloth top hanging back over the fur.
    list.push(limb([[hx - 2, hy - 50, 20], [hx - 20 - wind * 6, hy - 50, 18], [hx - 32 - wind * 10, hy - 38, 13], [hx - 36 - wind * 12, hy - 22, 8]]));
  } else if (cap === 'hood') {
    // The hood over the head, its point falling back, and the cloak over the shoulders.
    list.push(
      `M${f(hx + 22)} ${f(hy + 16)} C${f(hx + 30)} ${f(hy - 4)} ${f(hx + 30)} ${f(hy - 28)} ${f(hx + 12)} ${f(hy - 40)} C${f(hx - 6)} ${f(hy - 50)} ${f(hx - 28)} ${f(hy - 44)} ${f(hx - 36)} ${f(hy - 28)} ` +
        `L${f(hx - 52 - wind * 10)} ${f(hy - 14)} L${f(hx - 38)} ${f(hy - 6)} C${f(hx - 42)} ${f(hy + 14)} ${f(hx - 44)} ${f(hy + 34)} ${f(hx - 40)} ${f(hy + 52)} L${f(hx + 20)} ${f(hy + 44)}Z`,
    );
  } else if (cap === 'crown') {
    list.push(`M${f(hx - 26)} ${f(hy - 20)} L${f(hx - 30)} ${f(hy - 56)} L${f(hx - 16)} ${f(hy - 40)} L${f(hx - 6)} ${f(hy - 64)} L${f(hx + 6)} ${f(hy - 40)} L${f(hx + 18)} ${f(hy - 58)} L${f(hx + 28)} ${f(hy - 20)}Z`);
  } else if (cap === 'oseledets') {
    list.push(limb([[hx - 2, hy - 28, 8], [hx - 16, hy - 34, 7], [hx - 26, hy - 20, 4]]));
  }
  list.push(...arm(arms[1]));
  // The moustache that every cossack wears.
  list.push(limb([[head[0] + 16, head[1] + 10, 5], [head[0] + 22, head[1] + 16, 4], [head[0] + 20, head[1] + 26, 2.5]]));

  if (weapon !== null) {
    const hand = arms[weapon.hand ?? 1][2];
    list.push(...WEAPONS[weapon.kind](hand, weapon.angle, weapon.length));
  }

  return list;
}

// The poses the battles of the journey need, facing right.
export const POSES = {
  // On guard, the saber raised over his head, ready to strike.
  guard: {
    head: [16, -390],
    neck: [8, -350],
    hip: [-6, -200],
    arms: [
      [[-6, -330], [-46, -270], [-70, -228]],
      [[24, -334], [62, -380], [92, -420]],
    ],
    legs: [
      [[-56, -110], [-90, -16], [-118, -4]],
      [[56, -112], [82, -18], [116, -6]],
    ],
  },
  // Running away, leaning forward, his arms swinging.
  running: {
    head: [56, -372],
    neck: [40, -334],
    hip: [-4, -200],
    arms: [
      [[16, -318], [-26, -276], [-52, -302]],
      [[34, -320], [70, -282], [104, -300]],
    ],
    legs: [
      [[-44, -112], [-112, -150], [-136, -142]],
      [[66, -128], [54, -34], [90, -10]],
    ],
  },
  // Recoiling: leaning back, an arm up against the blow.
  recoiling: {
    head: [-34, -380],
    neck: [-22, -342],
    hip: [6, -198],
    arms: [
      [[-30, -326], [-60, -270], [-52, -214]],
      [[-6, -328], [36, -364], [64, -404]],
    ],
    legs: [
      [[-38, -104], [-70, -10], [-40, -2]],
      [[64, -110], [104, -20], [134, -8]],
    ],
  },
  // Standing tall, the saber point down by his side.
  standing: {
    head: [6, -392],
    neck: [4, -352],
    hip: [0, -204],
    arms: [
      [[-16, -332], [-36, -262], [-40, -196]],
      [[22, -334], [44, -266], [58, -204]],
    ],
    legs: [
      [[-24, -108], [-30, -14], [-4, -4]],
      [[30, -110], [40, -16], [70, -6]],
    ],
  },
  // On his knees, his hands bound behind him, his head down.
  kneeling: {
    head: [44, -254],
    neck: [32, -222],
    hip: [-10, -98],
    arms: [
      [[18, -206], [-14, -160], [-40, -110]],
      [[34, -208], [4, -156], [-28, -112]],
    ],
    legs: [
      [[60, -22], [-20, -18], [-66, -6]],
      [[48, -26], [-28, -16], [-74, -4]],
    ],
  },
  // On one knee, spent, leaning on his saber stuck in the ground.
  spent: {
    head: [40, -284],
    neck: [26, -248],
    hip: [-16, -126],
    arms: [
      [[8, -232], [24, -170], [56, -130]],
      [[30, -234], [62, -180], [70, -128]],
    ],
    legs: [
      [[-28, -26], [-96, -14], [-132, -2]],
      [[64, -120], [66, -18], [98, -6]],
    ],
  },
};

/**
 * A man placed in a scene: his pose and dress, his feet at x, y, `height` tall, turned to the left
 * with `flip`, his silhouette lit by the filter `filter`.
 */
export function placeMan(pose, dress, { x, y, height, flip = false, filter = 'silhouette', color = '#08090b' }) {
  const s = height / 420;

  return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(flip ? -s : s)} ${f(s)})" filter="url(#${filter})">${parts(man(pose, dress), color)}</g>`;
}
