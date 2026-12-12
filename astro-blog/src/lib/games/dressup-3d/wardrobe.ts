import * as T from 'three';
import { ball, piping, profile, surface, bow, flower, gold, cream, tau, type Point } from './shapes';

export const palette = [
  ['さくら', '#f48da6'],
  ['ラズベリー', '#ca345c'],
  ['はちみつ', '#f7b443'],
  ['ミント', '#57c4ac'],
  ['そら', '#73b4ed'],
  ['すみれ', '#b093eb'],
  ['ネイビー', '#384677'],
  ['ミルク', '#fff6e7'],
];

export const closet = [
  {
    name: 'かみかざり',
    make: hair,
    items: ['リボン', 'ティアラ', 'お花のピン', 'ベレーぼう', 'ねこみみ', 'なし'],
    colors: [1, 4, 2, 5, 0, 7],
  },
  {
    name: 'ネックレス',
    make: necklace,
    items: ['しずく', 'パール', 'お花', 'リボン', 'チョーカー', 'なし'],
    colors: [1, 7, 0, 4, 6, 7],
  },
  {
    name: 'トップス',
    make: top,
    items: ['パフスリーブ', 'セーラー', 'ブラウス', 'ジャケット', 'ハイネック', 'フリル'],
    colors: [0, 4, 7, 6, 5, 3],
  },
  {
    name: 'ボトムス',
    make: bottom,
    items: ['プリンセス', 'プリーツ', 'お花スカート', 'ショートパンツ', 'ロングスカート', 'ティアード'],
    colors: [0, 6, 3, 4, 5, 2],
  },
  {
    name: 'くつ',
    make: shoes,
    items: ['ストラップ', 'スニーカー', 'ロングブーツ', 'バレエシューズ', 'ショートブーツ', 'フラワー'],
    colors: [1, 4, 6, 0, 5, 3],
  },
];

function hair(g: T.Group, id: number, c: string) {
  switch (id) {
    case 0:
      bow(g, c, [78, 85, 73], 1.14, -0.46).rotation.y = 0.56;
      break;
    case 1:
      for (let i = -2; i <= 2; i++) {
        const x = i * 34,
          y = 56 + Math.abs(i) * 11,
          z = 84 - i * i * 5;
        piping(
          g,
          gold,
          [
            [x - 19, 92, z - 8],
            [x, y - 21, z],
            [x + 19, 92, z - 8],
          ],
          4,
        );
        ball(g, c, [x, y - 15, z + 4], 10, 15, 9);
        ball(g, cream, [x, y - 32, z], 6);
      }
      piping(
        g,
        gold,
        [
          [-92, 109, 42],
          [-60, 93, 75],
          [0, 86, 94],
          [60, 93, 75],
          [92, 109, 42],
        ],
        6,
      );
      break;
    case 2:
      for (const s of [-1, 1]) {
        flower(g, c, [s * 88, 149, 68], 26).rotation.y = s * 0.65;
        flower(g, cream, [s * 101, 177, 56], 16).rotation.y = s * 0.65;
      }
      break;
    case 3: {
      const hat = new T.Group();
      hat.position.set(-10, -70, -12);
      hat.rotation.z = 0.22;
      g.add(hat);
      profile(hat, c, [
        [-66, 0, 0, -12],
        [-58, 69, 68, -11],
        [-31, 128, 127, -7],
        [0, 139, 132],
        [24, 110, 114],
        [35, 107, 112],
      ]);
      ball(hat, c, [-12, -68, 0], 10, 13, 10);
      flower(hat, cream, [-55, -3, 121], 21);
      break;
    }
    case 4:
      for (const s of [-1, 1]) {
        profile(g, c, [
          [4, 0, 0, s * 96],
          [30, 20, 15, s * 89],
          [72, 39, 28, s * 74],
          [94, 32, 18, s * 70],
        ]);
        ball(g, cream, [s * 84, 49, 19], 12, 27, 6).rotation.z = -s * 0.34;
      }
  }
}

function necklace(g: T.Group, id: number, c: string) {
  if (id === 5) return;
  if (id === 4) {
    profile(g, c, [
      [303, 37, 40],
      [324, 46, 46],
    ]);
    ball(g, gold, [0, 319, 45], 8);
    return;
  }
  const path = new T.CatmullRomCurve3(
    [
      [0, 386, 78],
      [25, 374, 76],
      [42, 351, 70],
      [47, 337, 44],
      [41, 329, 0],
      [31, 329, -30],
      [0, 329, -40],
      [-31, 329, -30],
      [-41, 329, 0],
      [-47, 337, 44],
      [-42, 351, 70],
      [-25, 374, 76],
    ].map((p) => new T.Vector3(...p)),
    true,
  );
  const points = path
    .getSpacedPoints(34)
    .slice(0, -1)
    .map((p) => p.toArray() as Point);
  if (id === 1) for (const p of points) ball(g, c, p, 7);
  piping(g, gold, points, 2.7, true);
  if (id === 0) {
    ball(g, gold, [0, 398, 78], 13, 17, 6);
    ball(g, c, [0, 399, 83], 10, 13, 5);
    ball(g, cream, [-3, 395, 88], 2.1);
  } else if (id === 2) flower(g, c, [0, 391, 78], 19);
  else if (id === 3) bow(g, c, [0, 390, 79], 0.52);
}

function top(g: T.Group, id: number, c: string) {
  profile(g, c, [
    [331, 38, 39],
    [342, 82, 53],
    [356, 111, 62],
    [381, 109, 67],
    [418, 103, 71],
    [454, 99, 72],
    [519, 85, 60],
    [580, 81, 58],
    [597, 81, 56],
  ]);
  const long = id === 3 || id === 4;
  for (const s of [-1, 1]) {
    const x = s * 116;
    if (long) {
      profile(g, c, [
        [350, 2, 3, 96 * s],
        [364, 33, 43, x],
        [413, 38, 44, 121 * s],
        [502, 30, 33, 138 * s],
        [558, 28, 28, 152 * s, -5],
        [610, 31, 31, 171 * s],
        [688, 24, 24, 205 * s, 17],
        [703, 17, 17, 211 * s, 19],
      ]);
      profile(g, cream, [
        [674, 26, 27, 200 * s, 15],
        [696, 24, 24, 209 * s, 18],
        [706, 18, 19, 213 * s, 20],
      ]);
    } else if (id !== 5) {
      const puff = id === 0 || id === 2;
      profile(g, c, [
        [350, 1, 1, 98 * s],
        [359, 32, 38, x],
        [390, puff ? 48 : 35, puff ? 53 : 41, x],
        [416, puff ? 45 : 36, 45, 123 * s],
        [436, 34, 39, 125 * s],
      ]);
      profile(g, cream, [
        [425, 39, 45, 124 * s],
        [438, 35, 42, 125 * s],
        [443, 31, 36, 126 * s],
      ]);
    } else {
      for (let i = 0; i < 7; i++) {
        const a = i * 0.46;
        ball(g, cream, [s * (92 + 41 * Math.sin(a)), 388 - 33 * Math.cos(a), 38], 15, 18, 13);
      }
    }
    if (id === 0 || id === 2) {
      const collar = ball(g, cream, [s * 42, 363, 51], 45, 22, 14);
      collar.rotation.z = s * 0.45;
      collar.rotation.y = s * 0.33;
    }
    if (id === 1 || id === 3) {
      piping(
        g,
        cream,
        [
          [s * 93, 353, 40],
          [s * 62, 392, 56],
          [0, 435, 73],
        ],
        15,
      );
      piping(
        g,
        id === 1 ? '#3e4d85' : gold,
        [
          [s * 94, 350, 55],
          [s * 63, 392, 72],
          [0, 435, 89],
        ],
        3,
      );
    }
    if (id === 3) for (let i = 0; i < 3; i++) ball(g, gold, [s * 26, 466 + i * 36, 68 - i * 5], 7);
  }
  if (id === 4)
    profile(g, c, [
      [311, 36, 38],
      [332, 49, 44],
      [350, 77, 52],
    ]);
  if (id === 1) bow(g, '#d5425d', [0, 432, 90], 0.79);
  if (id === 0 || id === 2) for (let i = 0; i < 4; i++) ball(g, gold, [0, 428 + i * 40, 72 - i * 4], 5);
  if (id === 5)
    piping(
      g,
      cream,
      [
        [-94, 357, 36],
        [-56, 397, 62],
        [0, 408, 74],
        [56, 397, 62],
        [94, 357, 36],
      ],
      8,
    );
}

function bottom(g: T.Group, id: number, c: string) {
  if (id === 3) {
    profile(g, c, [
      [565, 85, 65],
      [605, 103, 72],
      [676, 124, 89],
      [709, 121, 85],
      [728, 107, 72],
      [745, 64, 28],
      [750, 0, 0],
    ]);
    for (const s of [-1, 1]) {
      profile(g, c, [
        [640, 43, 44, 55 * s],
        [691, 61, 69, 61 * s],
        [746, 65, 77, 64 * s],
        [812, 69, 82, 65 * s],
      ]);
      profile(g, cream, [
        [790, 70, 84, 65 * s],
        [814, 71, 85, 65 * s],
      ]);
      piping(
        g,
        cream,
        [
          [s * 66, 598, 55],
          [s * 84, 644, 60],
          [s * 115, 670, 35],
        ],
        4,
      );
    }
  } else {
    const length = [359, 274, 312, 0, 618, 388][id];
    const radius = [238, 171, 199, 0, 213, 222][id];
    const pleats = id === 1 ? 24 : 14;
    function skirt(a: number, t: number, extra = 0): Point {
      const fluting = (id === 1 ? 10 : 8) * Math.cos(a * pleats) * t;
      const r = 85 + (radius - 85) * (id === 0 ? Math.sin(t * 1.48) : Math.pow(t, 0.78)) + fluting + extra;
      const hem = id === 1 ? 0 : 5 * Math.cos(a * pleats) * t;
      return [r * Math.sin(a), 577 + length * t + hem, r * Math.cos(a) * (0.76 + 0.08 * t)];
    }
    const tiers = id === 5 ? [1, 0.73, 0.45] : [1];
    for (const end of tiers) {
      const lift = (v: number) => (end < 1 ? v * v * (1 - end) * 70 : 0);
      surface(g, c, 144, 24, (u, v) => skirt(u * tau, v * end, lift(v)));
      for (const offset of [0, 0.056]) {
        surface(g, offset === 0 ? cream : gold, 144, 2, (u, v) => {
          const t = (1 - offset) * end - (1 - v) * (offset === 0 ? 0.037 : 0.011);
          return skirt(u * tau, t, lift(t / end) + 2);
        });
      }
    }
    if (id === 2 || id === 0) {
      for (let i = 0; i < 14; i++) {
        const a = (tau * i) / 14;
        const pos = skirt(a, i % 2 === 0 ? 0.78 : 0.68, 4);
        if (id === 2) flower(g, cream, pos, 19).rotation.y = a;
        else ball(g, cream, pos, 6);
      }
    }
  }
  profile(g, id === 0 ? cream : c, [
    [559, 86, 63],
    [567, 89, 66],
    [589, 94, 70],
    [597, 97, 71],
  ]);
  if (id !== 3) bow(g, id === 0 ? c : cream, [0, 579, 74], 1);
  else ball(g, gold, [0, 577, 72], 8);
  bow(g, id === 0 ? cream : c, [0, 580, -76], 1.55).rotation.y = Math.PI;
}

function shoes(g: T.Group, id: number, c: string) {
  for (const s of [-1, 1]) {
    const foot = new T.Group();
    foot.position.x = s * 44;
    foot.rotation.y = s * 0.12;
    g.add(foot);
    const boot = id === 2 || id === 4;
    const sole = id === 1 ? cream : '#673f43';
    if (boot) {
      const y = id === 2 ? 1095 : 1260,
        r = id === 2 ? 48 : 32;
      profile(foot, c, [
        [y, r, r + 5, 6 * s, -6],
        [y + 44, r, r + 5, 6 * s, -6],
        [1321, 30, 33],
        [1350, 30, 36],
        [1400, 34, 51, 0, 18],
      ]);
      profile(foot, cream, [
        [y - 4, r + 3, r + 8, 6 * s, -6],
        [y + 26, r + 4, r + 8, 6 * s, -6],
      ]);
      for (let i = 0; i < 3; i++) ball(foot, gold, [s * r * 0.7, y + 44 + i * 25, r * 0.66], 5);
    }
    profile(foot, c, [
      [1347, 23, 25],
      [1361, 28, 35, 0, 6],
      [1385, 32, 64, 0, 32],
      [1397, 35, 82, 0, 46],
      [1420, 37, 86, 0, 49],
      [1432, 36, 86, 0, 49],
    ]);
    profile(foot, sole, [
      [1427, 37.5, 87, 0, 49],
      [1436, 37, 86, 0, 49],
      [1441, 31, 78, 0, 49],
      [1441, 0, 0, 0, 49],
    ]);
    if (id === 0 || id === 3) {
      profile(foot, c, [
        [1310, 23, 25],
        [1324, 24, 26],
      ]);
      if (id === 0) ball(foot, gold, [s * 20, 1317, 15], 6);
      else
        for (const k of [-1, 1])
          piping(
            foot,
            c,
            [
              [k * 20, 1322, 9],
              [0, 1340, 26],
              [-k * 22, 1362, 22],
            ],
            4,
          );
      bow(foot, id === 0 ? cream : c, [0, 1381, 89], 0.55).rotation.x = -0.79;
    } else if (id === 1) {
      for (let i = 0; i < 3; i++)
        piping(
          foot,
          cream,
          [
            [-22, 1372 + i * 7, 46 + i * 16],
            [0, 1362 + i * 8, 54 + i * 16],
            [22, 1372 + i * 7, 46 + i * 16],
          ],
          4,
        );
    } else if (id === 5) flower(foot, cream, [0, 1388, 100], 21).rotation.x = -0.86;
  }
}
