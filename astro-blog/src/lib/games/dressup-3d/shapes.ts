import * as T from 'three';

// Work in the reference illustration's proportions, with y increasing downwards.
export type Point = [number, number, number];
export type Ring = [y: number, width: number, depth: number, x?: number, z?: number];
type Finish = string | T.Material;
export const tau = 2 * Math.PI;
export const gold = '#f5b456';
export const cream = '#fff6e7';
const sphere = new T.SphereGeometry(1, 24, 16);
const materials = new Map<string, T.Material>();

function material(color: Finish) {
  if (typeof color !== 'string') return color;
  if (!materials.has(color)) {
    materials.set(
      color,
      new T.MeshPhongMaterial({
        color,
        side: T.DoubleSide,
        shininess: 32,
        specular: color === gold ? 0xffedd0 : 0x161315,
      }),
    );
  }
  return materials.get(color)!;
}

export function clear(group: T.Group) {
  group.traverse((child) => {
    if (child instanceof T.Mesh && child.geometry !== sphere) child.geometry.dispose();
  });
  group.clear();
}

export function ball(parent: T.Group, color: Finish, [x, y, z]: Point, w: number, h = w, d = w) {
  const item = new T.Mesh(sphere, material(color));
  item.position.set(x, -y, z);
  item.scale.set(w, h, d);
  parent.add(item);
  return item;
}

export function piping(parent: T.Group, color: Finish, points: Point[], radius: number, closed = false) {
  const path = new T.CatmullRomCurve3(
    points.map(([x, y, z]) => new T.Vector3(x, -y, z)),
    closed,
  );
  const geo = new T.TubeGeometry(path, Math.max(16, points.length * 3), radius, 8, closed);
  parent.add(new T.Mesh(geo, material(color)));
}

export function surface(
  parent: T.Group,
  color: Finish,
  cols: number,
  rows: number,
  point: (u: number, v: number) => Point,
  closed = true,
) {
  const geo = new T.BufferGeometry();
  const positions = [],
    indices = [],
    uv = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const u = i / cols,
        v = j / rows;
      const [x, y, z] = point(u, v);
      positions.push(x, -y, z);
      uv.push(u, 1 - v);
      if (i < cols && j < rows) {
        const a = j * (cols + 1) + i,
          b = a + cols + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  if (closed) {
    const n = geo.getAttribute('normal');
    for (let j = 0; j <= rows; j++) {
      const i = j * (cols + 1);
      const avg = new T.Vector3()
        .fromBufferAttribute(n, i)
        .add(new T.Vector3().fromBufferAttribute(n, i + cols))
        .normalize();
      n.setXYZ(i, avg.x, avg.y, avg.z);
      n.setXYZ(i + cols, avg.x, avg.y, avg.z);
    }
  }
  parent.add(new T.Mesh(geo, material(color)));
  return geo;
}

// Smooth elliptical cross sections with independent center offsets for bent limbs.
export function profile(parent: T.Group, color: Finish, rings: Ring[], steps = 4) {
  const size = new T.CatmullRomCurve3(
    rings.map(([y, w, d]) => new T.Vector3(y, w, d)),
    false,
    'catmullrom',
  );
  const center = new T.CatmullRomCurve3(
    rings.map(([, , , x, z]) => new T.Vector3(x ?? 0, 0, z ?? 0)),
    false,
    'catmullrom',
  );
  surface(parent, color, 40, (rings.length - 1) * steps, (u, v) => {
    const { x: y, y: w, z: d } = size.getPoint(v);
    const { x, z } = center.getPoint(v);
    const a = (u - 0.5) * tau;
    return [x + w * Math.sin(a), y, z + d * Math.cos(a)];
  });
}

export function bow(parent: T.Group, color: string, at: Point, scale: number, tilt = 0) {
  const g = new T.Group();
  g.position.set(at[0], -at[1], at[2]);
  g.scale.setScalar(scale);
  g.rotation.z = tilt;
  parent.add(g);
  for (const s of [-1, 1]) {
    ball(g, color, [s * 24, -4, 0], 23, 18, 10).rotation.z = s * 0.35;
    ball(g, color, [s * 16, 18, -3], 10, 24, 5).rotation.z = s * 0.55;
    piping(
      g,
      cream,
      [
        [s * 9, -2, 7],
        [s * 22, -8, 10],
        [s * 32, -6, 10],
      ],
      1.4,
    );
  }
  ball(g, gold, [0, 0, 5], 12);
  ball(g, cream, [0, 0, 12], 8);
  return g;
}

export function flower(parent: T.Group, color: string, at: Point, size: number) {
  const g = new T.Group();
  g.position.set(at[0], -at[1], at[2]);
  parent.add(g);
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5;
    ball(
      g,
      color,
      [Math.sin(a) * size * 0.55, -Math.cos(a) * size * 0.55, 0],
      size * 0.37,
      size * 0.52,
      size * 0.28,
    ).rotation.z = -a;
  }
  ball(g, gold, [0, 0, size * 0.2], size * 0.33);
  return g;
}
