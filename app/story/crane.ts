import * as THREE from "three";
import { letterPaper } from "./paper";

type Coord = [number, number, number];
type Point = {
  paper: Coord;
  pleat: Coord;
  bird: Coord;
  wing: number;
  position: THREE.Vector3;
};
const { smoothstep: step, lerp } = THREE.MathUtils;

// The whole letter is one sheet. The four corners of its diamond crease
// pattern become the beak, tail and two wing tips. Adjacent faces retain
// their shared vertices when folding, even when the scroll reverses.
export function foldedLetter() {
  const front = letterPaper(false),
    reverse = letterPaper(true);
  const points: Point[] = [],
    triangles: Point[] = [],
    colors: number[] = [],
    uvs: number[] = [];
  function point(u: number, v: number, pleat: Coord, bird: Coord, wing = 0) {
    const p = {
      paper: [u, v, 0] as Coord,
      pleat,
      bird,
      wing,
      position: new THREE.Vector3(),
    };
    points.push(p);
    return p;
  }
  function face(a: Point, b: Point, c: Point, tone = 1) {
    const tri = [a, b, c];
    const [u, v] = a.paper,
      [s, t] = b.paper,
      [x, y] = c.paper;
    if ((s - u) * (y - v) - (t - v) * (x - u) < 0) tri.reverse();
    for (const pt of tri) {
      const [u, v] = pt.paper;
      uvs.push(0.5 + (u - v) * 0.5, 0.5 + (u + v) * 0.5);
      colors.push(tone, tone * tone, tone * tone * tone);
      triangles.push(pt);
    }
  }

  const peak = point(0, 0, [0, 0.31, 0], [0, 0.46, 0]);
  const keel: Point[][] = [],
    hinges: Point[][] = [];
  for (const [i, z] of [1, -1].entries()) {
    const stern = z > 0 ? -1 : 1;
    const a = point(
      -0.192,
      stern * 0.192,
      [-0.48, -0.49, z * 0.08],
      [-0.68, -0.4, z * 0.18],
    );
    const b = point(
      0.192,
      stern * 0.192,
      [0.48, -0.49, z * 0.08],
      [0.65, -0.4, z * 0.18],
    );
    const left = point(
      -0.5,
      stern * 0.5,
      [-0.65, -0.15, z * 0.33],
      [-0.74, -0.16, z * 0.33],
      z,
    );
    const right = point(
      0.5,
      stern * 0.5,
      [0.66, -0.15, z * 0.33],
      [0.74, -0.16, z * 0.33],
      z,
    );
    keel[i] = [a, b];
    hinges[i] = [left, right];
    const tip = point(
      0,
      stern,
      [0.18, 1.99, z * 0.28],
      [1.14, 0.44, z * 2.76],
      z,
    );
    const ridge = point(
      0,
      stern * 0.31,
      [0.08, -0.31, z * 0.35],
      [0.07, -0.07, z * 0.39],
      z,
    );
    const valley = point(
      0.096,
      stern * 0.377,
      [0.18, -0.29, z * 0.27],
      [0.28, -0.17, z * 0.36],
      z,
    );
    face(a, peak, b, 0.98);
    face(a, b, ridge, 0.8);
    face(left, a, ridge, 0.84);
    face(ridge, b, valley, 0.95);
    face(valley, b, right, 0.81);
    face(left, ridge, tip);
    face(ridge, valley, tip, 0.935);
    face(valley, right, tip, 0.99);
  }
  for (const [j, x] of [-1, 1].entries()) {
    const [a, b] = [keel[0][j], keel[1][j]];
    const [left, right] = [hinges[0][j], hinges[1][j]];
    face(peak, a, b, 0.86);
    // A reverse fold separates the head and beak from the long neck.
    const pocket = point(
      x * 0.48,
      0,
      [x * 0.42, -0.03, 0],
      [x * 0.36, -0.17, 0],
    );
    const edge = point(x * 0.39, 0, [x * 0.79, -0.36, 0], [x * 0.77, -0.29, 0]);
    face(a, edge, b, 0.83);
    const line = [1, -1].map((z, i) => {
      const k = i === 0 ? a : b,
        m = i === 0 ? left : right;
      const base = point(
        x * 0.623,
        -z * 0.377,
        [x * 0.72, -0.09, z * 0.12],
        [x * 0.72, -0.32, z * 0.073],
      );
      face(k, m, base, 0.76);
      face(k, base, edge, 0.85);
      face(edge, base, pocket, 0.74);
      return base;
    });
    if (x === 1) {
      const end = point(1, 0, [1.61, 0.96, 0], [2.38, 0.88, 0]);
      face(line[0], pocket, end);
      face(line[1], pocket, end, 0.94);
    } else {
      const bend = point(-0.84, 0, [-1.24, 0.74, 0], [-1.36, 1.12, 0]);
      const inside = point(-0.794, 0, [-1.13, 0.58, 0], [-1.25, 0.95, 0]);
      const end = point(-1, 0, [-1.64, 1.11, 0], [-2.09, 0.92, 0]);
      for (const [i, z] of [1, -1].entries()) {
        const pinch = point(
          -0.864,
          -z * 0.136,
          [-1.35, 0.73, z * 0.03],
          [-1.46, 0.989, z * 0.041],
        );

        face(line[i], pocket, inside);
        face(line[i], inside, pinch, 0.98);
        face(inside, pinch, bend, 0.82);
        face(pinch, bend, end, 0.96);
      }
    }
  }

  const geom = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(
    new Float32Array(triangles.length * 3),
    3,
  ).setUsage(THREE.DynamicDrawUsage);
  const tint = new THREE.BufferAttribute(new Float32Array(colors.length), 3);
  geom.setAttribute("position", position);
  geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geom.setAttribute("color", tint);
  const mat = new THREE.MeshStandardMaterial({
    map: front,
    side: THREE.DoubleSide,
    vertexColors: true,
    roughness: 0.86,
  });
  const sheet = new THREE.Mesh(geom, mat);
  sheet.frustumCulled = false;
  let lastFold = -1;
  function pose(fold: number, wingAngle: number) {
    if (lastFold === fold && fold === 0) return;
    mat.map = fold < 0.291 ? front : reverse;
    const spread = step(fold, 0.42, 1);
    const crease = step(fold, 0, 0.57);
    if (fold !== lastFold) {
      for (let i = 0; i < colors.length; i++)
        tint.array[i] = lerp(1, colors[i], crease);
      tint.needsUpdate = true;
      lastFold = fold;
    }
    const angle = wingAngle * spread,
      cs = Math.cos(angle),
      sn = Math.sin(angle);
    for (const pt of points) {
      const [u, v] = pt.paper,
        [px, py, pz] = pt.pleat,
        [bx, by, bz] = pt.bird;
      const w = pt.wing;
      const hingeY = -0.4,
        hingeZ = 0.18;
      const lift = w
        ? hingeY + (by - hingeY) * cs + (w * bz - hingeZ) * sn
        : by;
      const depth = w
        ? w * (hingeZ + (w * bz - hingeZ) * cs - (by - hingeY) * sn)
        : bz;
      const raised = step(
        fold,
        0.05 + 0.09 * Math.abs(u),
        0.45 + 0.12 * Math.abs(u),
      );
      const mountain = Math.sin(raised * Math.PI);
      pt.position.set(
        lerp(lerp(1.8 * (u - v), px, raised), bx, spread),
        lerp(lerp(1.8 * (u + v), py, raised), lift, spread),
        lerp(
          lerp(0, pz, raised) + mountain * (Math.abs(u) - Math.abs(v)) * 1.35,
          depth,
          spread,
        ),
      );
    }
    for (const [i, pt] of triangles.entries())
      pt.position.toArray(position.array, i * 3);
    position.needsUpdate = true;
    geom.computeVertexNormals();
  }
  return {
    sheet,
    pose,
    dispose() {
      front.dispose();
      reverse.dispose();
    },
  };
}
