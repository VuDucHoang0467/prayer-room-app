import * as THREE from "three";
import { painted, randomSource } from "./paper";

const { smoothstep: step } = THREE.MathUtils;
const turn = 2 * Math.PI;
function bud() {
  const geometry = new THREE.PlaneGeometry(1, 1, 10, 14);
  const pos = geometry.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) * 2,
      y = pos.getY(i) + 0.5;
    const u =
      x * 0.396 * Math.pow(Math.sin(Math.PI * y), 0.36) * (0.39 + y * 0.94);
    pos.setXYZ(
      i,
      u,
      y - 0.5 + 0.12 * u - 0.046 * Math.exp(-x * x * 36) * y * y,
      0.24 * x * x * y + 0.22 * Math.sin(y * 4) + 0.17 * u * y,
    );
  }
  geometry.computeVertexNormals();
  const paper = painted(128, 128, (p) => {
    const g = p.createRadialGradient(56, 112, 2, 46, 100, 103);
    g.addColorStop(0, "#9e1611");
    g.addColorStop(0.25, "#cf2c14");
    g.addColorStop(0.74, "#ff6f47");
    g.addColorStop(1, "#ffb090");
    p.fillStyle = g;
    p.fillRect(0, 0, 128, 128);
    p.strokeStyle = "#ffe2b546";
    for (let i = -17; i < 18; i++) {
      p.beginPath();
      p.moveTo(64 + 3 * i, 128);
      p.quadraticCurveTo(42 + 4 * i, 62, 60 + 5 * i, 0);
      p.stroke();
    }
  });
  return {
    geometry,
    mat: new THREE.MeshStandardMaterial({
      map: paper,
      side: THREE.DoubleSide,
      roughness: 0.81,
      emissive: 0x400d08,
    }),
  };
}

function balloon() {
  return painted(160, 160, (p) => {
    const glow = p.createRadialGradient(80, 80, 10, 80, 80, 80);
    glow.addColorStop(0, "#ffae44d0");
    glow.addColorStop(0.41, "#ff853940");
    glow.addColorStop(1, "#f3692600");
    p.fillStyle = glow;
    p.fillRect(0, 0, 160, 160);
    const flame = p.createLinearGradient(0, 54, 0, 110);
    flame.addColorStop(0, "#ff7e37");
    flame.addColorStop(0.44, "#ffb347");
    flame.addColorStop(0.83, "#fff7be");
    flame.addColorStop(1, "#ffdf67");
    p.fillStyle = flame;
    p.fill(
      new Path2D("M58 60 Q54 49 80 49 Q106 49 102 60 L96 104 Q80 110 64 104Z"),
    );
    p.strokeStyle = "#ffd984";
    p.lineWidth = 2;
    p.stroke(new Path2D("M70 52 L73 104 M90 52 L87 104"));
    p.fillStyle = "#e25817";
    p.beginPath();
    p.ellipse(80, 105, 16, 4, 0, 0, turn);
    p.fill();
    p.fillStyle = "#fff8b2";
    p.beginPath();
    p.ellipse(80, 105, 9, 4, 0, 0, turn);
    p.fill();
  });
}
function spark() {
  return painted(48, 48, (p) => {
    const glow = p.createRadialGradient(24, 24, 0, 24, 24, 24);
    glow.addColorStop(0, "#fffedf");
    glow.addColorStop(0.23, "#ffe097");
    glow.addColorStop(0.4, "#fca81aa1");
    glow.addColorStop(1, "#ffce3700");
    p.fillStyle = glow;
    p.fillRect(0, 0, 48, 48);
  });
}

export function air(scene: THREE.Scene) {
  const rnd = randomSource(831);
  const { geometry, mat } = bud();
  const petals = new THREE.InstancedMesh(geometry, mat, 14);
  const glints = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(),
    new THREE.MeshBasicMaterial({
      map: spark(),
      transparent: true,
      depthWrite: false,
    }),
    150,
  );
  const lanterns = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(),
    new THREE.MeshBasicMaterial({
      map: balloon(),
      transparent: true,
      depthWrite: false,
    }),
    39,
  );
  for (const model of [petals, glints, lanterns]) {
    model.frustumCulled = false;
    model.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(model);
  }
  const dummy = new THREE.Object3D();
  const seeds = Array.from({ length: glints.count }, () => [
    rnd(),
    rnd(),
    rnd(),
    rnd(),
    rnd(),
  ]);
  const color = new THREE.Color();
  for (let i = 0; i < petals.count; i++)
    petals.setColorAt(i, color.set(i % 3 === 0 ? 0xda4230 : 0xffdfce));
  function flight(
    p: number,
    time: number,
    centerX: number,
    centerY: number,
    scale: number,
    width: number,
    height: number,
    phone: boolean,
  ) {
    const night = step(p, 2.24, 2.78);
    petals.visible = night < 1;
    lanterns.visible = night > 0;
    const open = step(p, 0.06, 0.81),
      fold = step(p, 1.09, 1.88);
    const turnPaper = open - fold;
    for (let i = 0; i < seeds.length; i++) {
      const [a, b, c, d, e] = seeds[i];
      if (i < petals.count && petals.visible) {
        const t = i * 2.4 + time * (0.09 + 0.088 * d) + p * 2.7;
        const r = (2.93 + d * 0.95) * scale;
        const dx = Math.cos(t) * r * (phone ? 1 : 0.79),
          dy = Math.sin(t) * r * (phone ? 0.54 : 0.63);
        const size =
          (0.125 + 0.37 * c * c) * scale * (1 - night) * (1 - 0.55 * turnPaper);
        const placeX = centerX + dx,
          placeY = centerY + dy + 0.08 * Math.sin(time + b * turn);
        const room = phone
          ? Math.min(height * 0.39 - Math.abs(placeY), placeY - height * 0.015)
          : Math.min(
              height * 0.401 - Math.abs(placeY),
              Math.abs(placeX) - width * 0.058,
            );
        dummy.position.set(placeX, placeY, (a - 0.49) * 2.4 - turnPaper * 1.6);
        dummy.rotation.set(
          time * 0.56 + c * 8 + p * 3,
          0.5 * time + i * 2 + p * 5,
          t + a * 4,
        );
        dummy.scale.setScalar(size * step(room, 0, 0.27));
        dummy.updateMatrix();
        petals.setMatrixAt(i, dummy.matrix);
      }
      if (i < lanterns.count && lanterns.visible) {
        const f =
          (time * (0.014 + a * 0.022) + e * 0.95 + 0.58 + night * 0.71) % 1;
        const x =
          (phone ? 0.48 - a : 0.53 - 0.55 * a) +
          0.047 * Math.cos(time * 0.38 + b * 6.28 + i);
        dummy.position.set(x * width, (f - 0.37) * height, -2.4 + c * 1.6);
        dummy.rotation.set(0, 0, 0.21 * Math.sin(6 * a + time * 0.53));
        const visible = phone
          ? step(f, 0.39, 0.59) * (1 - step(f, 0.9, 1))
          : step(f, 0, 0.12) * (1 - step(f, 0.84, 0.98));
        dummy.scale.setScalar(
          (0.11 + c ** 3 * 0.65) * night * visible * (phone ? 0.68 : 1),
        );
        dummy.updateMatrix();
        lanterns.setMatrixAt(i, dummy.matrix);
      }
      const t = time * (0.12 + 0.06 * e) + b * turn + i * 0.51 + p * 5;
      const radius = (2 + 1.9 * c) * scale;
      const spread = Math.sin(Math.PI * turnPaper);
      const x = centerX + Math.cos(t) * radius * (0.95 + 0.49 * spread);
      const y =
        centerY + Math.sin(t) * radius * 0.47 + (a - 0.5) * scale * 2.24;
      dummy.position.set(x, y, Math.cos(t * 2) * 1.4);
      dummy.rotation.set(0, 0, t);
      dummy.scale.setScalar(
        (0.017 + d ** 4 * 0.11) *
          scale *
          (0.69 + 0.32 * Math.sin(time * 2 + a * 24)) *
          (0.66 + spread + night),
      );
      dummy.updateMatrix();
      glints.setMatrixAt(i, dummy.matrix);
    }
    glints.instanceMatrix.needsUpdate = true;
    if (petals.visible) petals.instanceMatrix.needsUpdate = true;
    if (lanterns.visible) lanterns.instanceMatrix.needsUpdate = true;
  }
  return flight;
}
