import * as THREE from "three";
import { envelope } from "./envelope";
import { foldedLetter } from "./crane";
import { air } from "./air";
import { painted } from "./paper";

const { smoothstep: step, lerp: mix, damp } = THREE.MathUtils;
const pi = Math.PI;
const depth = 15,
  height = 6;
const fov = (2 * Math.atan(height / (2 * depth)) * 180) / pi;

function contactShadow() {
  const map = painted(256, 80, (ctx) => {
    ctx.scale(1, 80 / 256);
    const g = ctx.createRadialGradient(128, 128, 1, 128, 128, 128);
    g.addColorStop(0, "#592014aa");
    g.addColorStop(0.56, "#74321940");
    g.addColorStop(1, "#753c1000");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  });
  return new THREE.Mesh(
    new THREE.PlaneGeometry(),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
}

export function mountStage(container: HTMLDivElement, lost: () => void) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  if (!context) return null;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 42);
  camera.position.z = depth;
  const scene = new THREE.Scene();
  const hemi = new THREE.HemisphereLight(0xfff7ee, 0xffcfb4, 1.53);
  const sun = new THREE.DirectionalLight(0xfff6ed, 2.38);
  const rim = new THREE.DirectionalLight(0xffdfae, 2.23);
  sun.position.set(-4, 6, 7);
  rim.position.set(3, 4, -3);
  const cover = envelope();
  const note = foldedLetter();
  const shade = contactShadow();
  const drift = air(scene);
  scene.add(sun, hemi, rim, cover.group, note.sheet, shade);
  const flock = Array.from({ length: 5 }, () => {
    const other = note.sheet.clone();
    scene.add(other);
    return other;
  });
  let width = 0,
    phone = false,
    progress = 0,
    clock = 0,
    flying = false,
    hidden = false,
    offscreen = false,
    disposed = false;
  let x = 0,
    y = 0,
    targetX = 0,
    targetY = 0;
  function resize() {
    const w = container.clientWidth,
      h = container.clientHeight;
    if (!h || !w) return;
    const aspect = w / h;
    phone = aspect < 0.96;
    width = height * aspect;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    const density = Math.min(
      window.devicePixelRatio || 1,
      2,
      Math.sqrt(2150000 / (w * h)),
    );
    renderer.setSize(Math.round(w * density), Math.round(h * density), false);
    draw();
  }
  function draw() {
    if (!width || disposed || hidden || offscreen) return;
    const p = progress,
      time = flying ? clock : 0;
    const intro = flying
      ? Math.sin(pi * step(clock, 0, 1.9)) * (1 - step(p, 0, 0.25))
      : 0;
    const release = step(p, 0.33, 0.76);
    const open = step(p, 0.08, 0.352);
    const emerge = step(p, 0.16, 0.94),
      fold = step(p, 1.115, 1.907),
      night = step(p, 2.21, 2.94);
    const pass = Math.sin(pi * night),
      bank = Math.sin(pi * fold);
    const fromCenter = phone ? 0 : width * 0.215;
    const rest = phone ? 1.195 : 0.035;
    const eScale =
      (phone ? Math.min(0.61, width * 0.158) : Math.min(width * 0.09, 1.042)) *
      (1 - 0.166 * open);
    const nScale = phone
      ? Math.min(0.563, width * 0.182)
      : Math.min(width * 0.109, 0.995);
    const bScale = phone
      ? Math.min(0.71, width * 0.192)
      : Math.min(width * 0.103, 1.035);
    const size = mix(mix(eScale, nScale, emerge), bScale, fold);
    const xx =
      fromCenter * (1 - 2 * emerge + 2 * fold - 0.155 * night) +
      x * size * 0.13;
    const yy =
      rest +
      (phone ? 0.04 : 0.074) * emerge +
      0.11 * Math.sin(time * 1.65) * size +
      size * (0.099 * bank + 0.295 * night);
    const turn = 0.12 * Math.sin(time * 0.65) + x * 0.16;
    const tilt = (0.035 * Math.cos(time * 0.78) - y * 0.13) * (1 - fold);
    const roll = 0.026 * Math.sin(0.83 * time);

    const body = cover.group;
    body.visible = p < 0.97;
    const bx = xx + eScale * release * 0.72;
    const drop = step(p, 0.625, 0.928) * (height * 0.63 + eScale * 2);
    const by =
      yy - (release * 2.63 + open * 0.57) * eScale - drop + intro * 0.219;
    const bz = -0.26 * release - step(p, 0.616, 0.815) * 1.57 - intro * 0.19;
    body.position.set(bx, by, bz);
    body.scale.setScalar(eScale);
    body.rotation.set(
      -0.13 + tilt + 0.25 * open + 0.31 * release + 0.25 * intro,
      -0.17 + turn + 0.53 * release - 0.28 * intro,
      -0.163 + roll + 0.15 * open + 0.27 * release + 0.14 * intro,
      "ZXY",
    );
    cover.open(open);
    const sheet = note.sheet;
    // First the note clears the pocket along its local Y axis. Only then
    // can the paper turn independently without cutting through a flap.
    sheet.visible = p > 0.077;
    if (sheet.visible) {
      const rise = release * 2.994 * eScale;
      sheet.position
        .set(0, rise, 0)
        .applyEuler(body.rotation)
        .add(body.position);
      // The pocket continues falling after the sheet is free.
      sheet.position.y += drop;
      const pull = step(p, 0.61, 0.96);
      const flip = step(fold, 0, 0.91);
      const flight = step(p, 2.12, 2.93);
      const push = Math.pow(pass, 3);
      sheet.position.lerp(
        new THREE.Vector3(
          xx - size * pass * 0.92,
          yy + 0.75 * size * pass,
          -1.1 * night + 7 * push,
        ),
        pull,
      );
      sheet.position.z += step(p, 0.6, 0.73) * (1 - step(p, 0.76, 0.98)) * 1.28;
      sheet.scale.setScalar(
        mix(eScale * 0.728, mix(nScale, bScale, fold), pull) *
          (1 + bank * 0.083 + push * 0.74 - night * 0.42),
      );
      sheet.rotation.set(
        mix(body.rotation.x, 0.067 + tilt, pull) +
          0.56 * fold +
          0.31 * bank +
          0.45 * pass,
        mix(body.rotation.y, 0.06 + turn * 0.51, pull) -
          2 * pi * flip -
          0.18 * fold -
          0.15 * night +
          flight * pi * 2,
        mix(body.rotation.z, 0.121 + roll, pull) -
          0.22 * fold +
          0.61 * bank +
          0.42 * pass +
          0.101 * night,
        "ZXY",
      );
      note.pose(
        fold,
        (0.235 * Math.sin(time * 2.47 + p * 6.18) - 0.026) * fold +
          0.42 * Math.sin(night * 9),
      );
    }
    for (const [i, other] of flock.entries()) {
      other.visible = night > 0.55;
      if (other.visible) {
        const offset = (i % 2 ? 1 : -1) * (1 + i * 0.22);
        other.position.set(
          xx + offset * size * 1.48,
          yy + (i - 2) * size * 0.63 + 0.14 * Math.sin(time + i * pi * 0.62),
          -2.48,
        );
        other.scale.setScalar(
          step(night, 0.55, 0.91) * size * (i % 2 ? 0.085 : 0.121),
        );
        other.rotation.set(
          0.32 + 0.23 * Math.cos(i + time * 0.75),
          0.18 * i,
          0.3 * Math.sin(time * 0.58 + i * 13),
        );
      }
    }
    const sx = xx + 0.14 * size;
    shade.position.set(
      sx,
      rest -
        size * (2.09 + 0.144 * emerge - 0.396 * fold) +
        (phone ? 0.07 : 0.0),
      -0.84,
    );
    shade.scale.set(
      size * (4.612 - 0.465 * emerge + 0.21 * fold),
      size * 0.63,
      1,
    );
    shade.material.opacity =
      (0.48 + 0.061 * Math.sin(time * 1.65)) *
      (1 - 0.7 * bank) *
      (1 - night) *
      (1 - intro) *
      (1 - Math.sin(pi * emerge) * 0.81);
    drift(p, time, xx, yy, size, width, height, phone);
    renderer.render(scene, camera);
  }
  let previous = 0,
    looping = false;
  function tick(now: number) {
    const dt = previous ? Math.min(0.067, (now - previous) * 0.001) : 0;
    previous = now;
    clock += dt;
    x = damp(x, targetX, 4, dt);
    y = damp(y, targetY, 4, dt);
    draw();
  }
  function playback() {
    const run = flying && !hidden && !offscreen && !disposed;
    if (looping !== run) {
      previous = 0;
      looping = run;
      renderer.setAnimationLoop(run ? tick : null);
    }
    if (!run) draw();
  }
  function pointer(e: PointerEvent) {
    if (!flying || e.pointerType !== "mouse" || offscreen) return;
    targetX = (e.clientX / innerWidth) * 2 - 1;
    targetY = (e.clientY / innerHeight) * 2 - 1;
  }
  function visibility() {
    hidden = document.hidden;
    playback();
  }
  function loss(e: Event) {
    e.preventDefault();
    lost();
  }
  canvas.addEventListener("webglcontextlost", loss);
  window.addEventListener("pointermove", pointer, { passive: true });
  document.addEventListener("visibilitychange", visibility);
  const bounds = new ResizeObserver(resize);
  const onscreen = new IntersectionObserver(([entry]) => {
    offscreen = !entry.isIntersecting;
    playback();
  });
  bounds.observe(container);
  onscreen.observe(container);
  resize();
  container.appendChild(canvas);
  return {
    seek(value: number) {
      progress = value;
      if (!looping) draw();
    },
    effects(on: boolean) {
      flying = on;
      if (!on) x = y = targetX = targetY = 0;
      playback();
    },
    destroy() {
      disposed = true;
      renderer.setAnimationLoop(null);
      bounds.disconnect();
      onscreen.disconnect();
      window.removeEventListener("pointermove", pointer);
      canvas.removeEventListener("webglcontextlost", loss);
      document.removeEventListener("visibilitychange", visibility);
      canvas.remove();
      const trash = new Set<{ dispose: () => void }>();
      scene.traverse((o) => {
        if (o instanceof THREE.InstancedMesh) trash.add(o);
        if (o instanceof THREE.Mesh) {
          trash.add(o.geometry);
          trash.add(o.material);
          if (o.material.map) trash.add(o.material.map);
        }
      });
      note.dispose();
      trash.forEach((item) => item.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
