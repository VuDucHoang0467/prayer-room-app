import * as THREE from "three";
import { envelopePaper, painted } from "./paper";

const turn = Math.PI * 2;
const halfW = 2.4,
  halfH = 1.5;

// Hand-stamped rim. A surface of revolution with a scalloped, irregular edge.
function seal() {
  const group = new THREE.Group();
  const wax = new THREE.MeshStandardMaterial({
    color: 0xb62212,
    metalness: 0.18,
    roughness: 0.31,
  });
  const foil = new THREE.MeshStandardMaterial({
    color: 0xffcb65,
    metalness: 0.37,
    roughness: 0.25,
    emissive: 0x673b0c,
  });
  const rings = [
    [0, 0],
    [0.4, 0.002],
    [0.45, 0.02],
    [0.46, 0.045],
    [0.438, 0.086],
    [0.41, 0.114],
    [0.374, 0.111],
    [0.348, 0.076],
    [0.33, 0.066],
    [0, 0.066],
  ];
  const xyz = [],
    idx = [];
  const segments = 128;
  for (const [i, [r, z]] of rings.entries()) {
    for (let j = 0; j < segments; j++) {
      const t = (j / segments) * turn;
      const uneven =
        Math.sin(5 * t) +
        0.55 * Math.cos(9 * t) +
        0.26 * Math.sin(14 * t) +
        0.17 * Math.cos(26 * t);
      const k = i > 0 && i < 8 ? Math.sin(((i - 1) * Math.PI) / 7) : 0;
      const a = r + 0.021 * k * uneven;
      xyz.push(Math.cos(t) * a, Math.sin(t) * a, z + 0.011 * k * uneven);
      if (i) {
        const b = i * segments + j,
          c = i * segments + ((j + 1) % segments);
        idx.push(b - segments, c - segments, b, b, c - segments, c);
      }
    }
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(xyz, 3));
  geom.setIndex(idx);
  geom.computeVertexNormals();
  group.add(new THREE.Mesh(geom, wax));
  for (const r of [0.287, 0.319]) {
    const line = new THREE.Mesh(new THREE.TorusGeometry(r, 0.007, 6, 72), foil);
    line.position.z = 0.074;
    group.add(line);
  }
  // Embossed lotus and leaf veins in the wax.
  for (let i = -2; i <= 2; i++) {
    const length = i === 0 ? 0.325 : Math.abs(i) === 1 ? 0.267 : 0.225;
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.bezierCurveTo(-0.059, 0.079, -0.062, length * 0.66, 0, length);
    shape.bezierCurveTo(0.064, length * 0.64, 0.057, 0.09, 0, 0);
    const petal = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, {
        depth: 0.014,
        bevelThickness: 0.008,
        bevelSize: 0.004,
        bevelSegments: 3,
        curveSegments: 10,
      }),
      foil,
    );
    petal.position.set(
      i * 0.012,
      -0.098 - 0.017 * Math.abs(i),
      0.112 - 0.013 * Math.abs(i),
    );
    petal.rotation.z = -0.66 * i;
    group.add(petal);
  }
  const underline = new THREE.CatmullRomCurve3(
    [
      [-0.154, -0.16],
      [0, -0.202],
      [0.154, -0.16],
    ].map(([x, y]) => new THREE.Vector3(x, y, 0.081)),
  );
  group.add(
    new THREE.Mesh(
      new THREE.TubeGeometry(underline, 32, 0.009, 8, false),
      foil,
    ),
  );
  const shadow = painted(128, 128, (p) => {
    const g = p.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#310500e5");
    g.addColorStop(0.65, "#3508009c");
    g.addColorStop(1, "#30050000");
    p.fillStyle = g;
    p.fillRect(0, 0, 128, 128);
  });
  const shade = new THREE.Mesh(
    new THREE.PlaneGeometry(1.26, 1.26),
    new THREE.MeshBasicMaterial({
      map: shadow,
      transparent: true,
      depthWrite: false,
    }),
  );
  shade.position.set(0.012, -0.047, -0.001);
  group.add(shade);
  return group;
}

export function envelope() {
  const group = new THREE.Group();
  const paper = envelopePaper();
  const lining = new THREE.MeshStandardMaterial({
    color: 0x821409,
    roughness: 0.87,
    side: THREE.DoubleSide,
  });
  type Point = [number, number];
  const tl: Point = [-halfW, halfH],
    tr: Point = [halfW, halfH],
    bl: Point = [-halfW, -halfH],
    br: Point = [halfW, -halfH];
  const hinge = new THREE.Group();
  hinge.position.set(0, halfH, 0.102);
  group.add(hinge);
  function panel(corners: Point[], z: number, tint: number, fold = false) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        corners.flatMap(([x, y]) => [x, y - (fold ? halfH : 0), 0]),
        3,
      ),
    );
    geo.setAttribute(
      "uv",
      new THREE.Float32BufferAttribute(
        corners.flatMap(([x, y]) => [
          x / (halfW * 2) + 0.5,
          y / (halfH * 2) + 0.5,
        ]),
        2,
      ),
    );
    const mat = new THREE.MeshStandardMaterial({
      map: paper,
      color: tint,
      roughness: 0.85,
      side: THREE.DoubleSide,
    });
    const face = new THREE.Mesh(geo, mat);
    face.position.z = z;
    (fold ? hinge : group).add(face);
    return face;
  }
  // Thin edge highlights and occlusion on the overlapping folds.
  function seam(
    parent: THREE.Group,
    points: Point[],
    z: number,
    color: number,
    width: number,
  ) {
    const path = new THREE.CurvePath<THREE.Vector3>();
    const vs = points.map(
      ([x, y]) => new THREE.Vector3(x, y - (parent === hinge ? halfH : 0), z),
    );
    for (let i = 1; i < vs.length; i++)
      path.add(new THREE.LineCurve3(vs[i - 1], vs[i]));
    parent.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(path, 24, width, 6, false),
        new THREE.MeshStandardMaterial({ color }),
      ),
    );
  }
  const inside = new THREE.Mesh(
    new THREE.BoxGeometry(4.797, 2.995, 0.019),
    lining,
  );
  inside.position.z = -0.092;
  group.add(inside);
  panel([bl, [0.39, 0.015], tl], 0.051, 0xe8b79e);
  panel([tr, [-0.39, 0.015], br], 0.049, 0xdaad97);
  panel([bl, br, [0, 0.22]], 0.073, 0xffebd4);
  seam(group, [bl, [0, 0.22], br], 0.068, 0x74120b, 0.014);
  seam(group, [bl, [0, 0.22], br], 0.08, 0xf66948, 0.006);
  // Shadow fades as the flap separates from the pocket.
  const shade = panel([tl, [0, -0.34], tr], 0.086, 0x3d0b09);
  shade.material.transparent = true;
  shade.material.depthWrite = false;
  panel([tl, [0, -0.278], tr], 0, 0xfff5ee, true);
  seam(hinge, [tl, [0, -0.278], tr], 0.002, 0xff9260, 0.008);
  const wax = seal();
  wax.position.set(0, -1.625, 0.013);
  hinge.add(wax);
  return {
    group,
    open(angle: number) {
      hinge.rotation.x = -angle * Math.PI * 1.025;
      hinge.position.z =
        0.102 - 0.198 * THREE.MathUtils.smoothstep(angle, 0.52, 0.99);
      shade.material.opacity = Math.max(0, 1 - angle * 8) * 0.56;
    },
  };
}
