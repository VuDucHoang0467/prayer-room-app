import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  MathUtils,
  Mesh,
  PerspectiveCamera,
  Points,
  Scene,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { createOrbit } from "./orbit";
import { createLake } from "./lake";
import { createLamp } from "./lamp";
import { createLights } from "./lights";
import { gestures } from "./gestures";

export type SkyView = {
  kind: "open" | "pray" | "decoration";
  code?: string;
  total?: number;
  focus: boolean;
  motion: boolean;
  night: boolean;
  meter: () => number;
  sound: number;
};
export type SkyHandle = { update(view: SkyView): void; disconnect(): void };

const cameraZ = 9;
const quarterTurn = Math.PI / 2;
const { clamp, radToDeg } = MathUtils;
async function buildStage() {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", {
    antialias: true,
    alpha: false,
  });
  if (!context) return null;
  const panorama = await new TextureLoader().loadAsync("/dusk.webp");
  const renderer = new WebGLRenderer({
    canvas,
    context,
    alpha: false,
    antialias: true,
  });
  const camera = new PerspectiveCamera(32, 1, 0.1, 120);
  camera.position.z = cameraZ;
  camera.updateMatrixWorld();
  const scene = new Scene();
  const light = {
    seconds: { value: 0 },
    fire: { value: 0 },
    night: { value: 0 },
    bend: { value: 0 },
    focus: { value: 0 },
    score: { value: 0 },
  };
  const lake = createLake(panorama, light);
  const lights = createLights(light);
  const lamp = createLamp(light);
  const orbit = createOrbit(light, lights.uniforms.height);
  lamp.group.add(orbit);
  scene.add(lake.mesh, lights.ambient, lamp.group, lights.lotus);
  const dispose = () => {
    scene.traverse((node) => {
      if (node instanceof Mesh || node instanceof Points) {
        node.geometry.dispose();
        node.material.dispose();
      }
    });
    lamp.embroidery.dispose();
    panorama.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
  try {
    await renderer.compileAsync(scene, camera);
  } catch (e) {
    dispose();
    throw e;
  }
  return {
    renderer,
    canvas,
    camera,
    scene,
    light,
    lake,
    lights,
    lamp,
    orbit,
    dispose,
  };
}
type Stage = NonNullable<Awaited<ReturnType<typeof buildStage>>>;

// Route changes share one WebGL context. Only the currently mounted hero
// owns the canvas. Allow a short gap between the two Next.js route trees.
let pending: ReturnType<typeof buildStage> | undefined;
let active: SkyHandle | undefined;
let disposeTimer: number | undefined;
function release() {
  if (active || disposeTimer !== undefined) return;
  disposeTimer = window.setTimeout(() => {
    disposeTimer = undefined;
    const idle = pending;
    pending = undefined;
    void idle?.then((stage) => stage?.dispose());
  }, 12000);
}

export async function mountSky(
  host: HTMLElement,
  getView: () => SkyView,
  signal: AbortSignal,
) {
  const stage = await (pending ??= buildStage().catch(() => null));
  if (signal.aborted || !host.isConnected || !stage) {
    release();
    return;
  }
  active?.disconnect();
  window.clearTimeout(disposeTimer);
  disposeTimer = undefined;
  const handle = attach(stage, host, getView());
  active = handle;
  signal.addEventListener("abort", handle.disconnect, { once: true });
  return handle;
}

function attach(stage: Stage, host: HTMLElement, initial: SkyView): SkyHandle {
  const { renderer, canvas, camera, scene, light, lake, lights, lamp } = stage;
  const { group, joint } = lamp;
  const orbit = stage.orbit;
  const { uniforms: water } = lake;
  const { uniforms: sparks } = lights;
  const orbital = host.querySelector<HTMLElement>(".orbital")!;
  const surface = host.querySelector<HTMLElement>(".sky-surface")!;

  const pointer = new Vector2();
  const projection = new Vector3();
  const pose = {
    arrival: 0,
    x: 0,
    y: 0,
    z: 0,
    scale: 1,
    twist: 0,
    spin: 0,
    zoom: 1,
    tilt: 0,
    hover: 0,
  };
  const scroll = { progress: 0 };
  const scrolling = ScrollTrigger.create({
    trigger: host,
    start: "top top",
    end: "bottom top",
    onUpdate: (self) => {
      scroll.progress = self.progress;
    },
  });
  let visible = true,
    lost = renderer.getContext().isContextLost(),
    connected = true,
    running = false;
  let width = 0,
    height = 0,
    radius = 0,
    ratio = 1,
    quality = 1;
  let last = 0,
    slow = 0,
    frames = 0;
  let sway = 0,
    speed = 0;
  let view = initial;
  let entrance: gsap.core.Timeline | undefined,
    ritual: gsap.core.Timeline | undefined;
  let skyTransition: gsap.core.Timeline | undefined;
  surface.appendChild(canvas);
  const drawable = () =>
    connected &&
    visible &&
    !document.hidden &&
    !lost &&
    width > 0 &&
    height > 0;
  function resolution() {
    const cap = water.compact.value ? 2 : 1.65;
    ratio =
      Math.min(
        window.devicePixelRatio,
        cap,
        Math.sqrt(2300000 / (width * height)),
      ) * quality;
    renderer.setSize(
      Math.floor(width * ratio),
      Math.floor(height * ratio),
      false,
    );
    sparks.height.value = canvas.height;
  }
  function resize() {
    const box = host.getBoundingClientRect();
    const b = orbital.getBoundingClientRect();
    width = box.width;
    height = box.height;
    if (!width || !height || !b.width) return;
    const compact = window.innerWidth < 760;
    water.compact.value = sparks.compact.value = compact ? 1 : 0;
    water.aspect.value = sparks.aspect.value = width / height;
    water.horizon.value = compact ? 0.18 : 0.244;
    const cx = b.left - box.left + b.width * 0.5;
    const cy = b.top - box.top + b.height * 0.41;
    radius = b.width * (compact ? 0.404 : 0.43);
    water.anchor.value.set(cx / width, 1 - cy / height);
    // An off-axis frustum centres the optical axis on the silk, even though
    // its screen position is dictated by the responsive HTML controls.
    camera.fov = radToDeg(2 * Math.atan(height / (2 * radius * cameraZ)));
    camera.setViewOffset(
      width,
      height,
      width / 2 - cx,
      height / 2 - cy,
      width,
      height,
    );
    resolution();
    draw(0);
  }
  function draw(dt: number) {
    if (!drawable()) return;
    const motion = !view.motion ? 0 : 1;
    light.seconds.value += dt;
    const travel = scroll.progress * motion;
    sparks.travel.value = pose.arrival + travel * 0.76;
    if (water.tapAge.value < 2) water.tapAge.value += dt;
    const t = light.seconds.value;
    const level = view.sound === -1 || !view.motion ? 0 : view.meter();
    light.score.value +=
      (level - light.score.value) *
      (1 - Math.exp(-dt * (level > light.score.value ? 13 : 4)));
    const rain = view.sound === 2 ? 1 : 0;
    water.rain.value += (rain - water.rain.value) * (1 - Math.exp(-dt * 2.1));
    light.focus.value = clamp((pose.zoom - 1) / 0.19, 0, 1);
    orbit.visible = light.focus.value > 0.002;
    const look = water.look.value;
    look.lerp(pointer, 1 - Math.exp(-dt * 3.8));
    sparks.look.value.copy(look);
    const wind = Math.sin(t * 1.52) * 0.064 + Math.sin(t * 2.6) * 0.025;
    const rotation =
      (0.047 * Math.sin(0.88 * t) + 0.053 * look.x) * motion + pose.tilt;
    speed +=
      (-34 * (sway + rotation - wind) + pose.tilt * 3.6 - 6 * speed) * dt;
    sway += speed * dt;
    light.bend.value = clamp(
      (sway * 1.75 + wind + pose.tilt * 1.2) * motion,
      -0.6,
      0.6,
    );
    group.position.set(
      pose.x + (0.04 * Math.cos(t * 0.93) + 0.115 * look.x) * motion,
      pose.y + (0.07 * Math.sin(t * 1.33) + 0.042 * look.y) * motion,
      pose.z,
    );
    group.rotation.set(
      -0.055 + (0.03 * Math.sin(t) + 0.13 * look.y) * motion,
      pose.spin +
        pose.twist +
        travel * 1.64 +
        (0.122 * Math.sin(t * 0.76) + 0.24 * look.x) * motion,
      rotation,
      "ZXY",
    );
    joint.rotation.set((0.055 + wind * 0.65) * motion, 0, sway * motion);
    const scale = pose.scale * pose.zoom * (1 + pose.hover * 0.041);
    group.scale.setScalar(scale);
    group.visible = scale > 0.005;
    projection.copy(group.position).project(camera);
    water.lamp.value.set(
      (projection.x + 1) * 0.5,
      (projection.y + 1) * 0.5,
      ((radius / height) * scale * cameraZ) / (cameraZ - pose.z),
    );
    water.zoom.value =
      1 +
      travel * 0.125 +
      pose.arrival * 0.033 +
      (pose.zoom - 1) * 0.29 +
      pose.hover * 0.012;
    lights.lotus.scale.setScalar(pose.zoom * 0.94);
    water.bloom.value = sparks.bloom.value;
    renderer.render(scene, camera);
  }
  function tick() {
    const now = performance.now(),
      elapsed = now - last;
    if (elapsed < 14) return;
    last = now;
    draw(Math.min(0.05, elapsed * 0.001));
    // Limit GPU cost on very high-density displays and software renderers.
    if (quality > 0.62 && elapsed < 350) {
      if (elapsed > 36) slow++;
      if (++frames >= 45) {
        if (slow > 28) {
          quality *= 0.78;
          resolution();
        }
        frames = slow = 0;
      }
    }
  }
  function playback() {
    const next = drawable() && view.motion;
    if (next !== running) {
      running = next;
      if (running) {
        last = performance.now();
        gsap.ticker.add(tick);
      } else gsap.ticker.remove(tick);
    }
    if (drawable()) draw(0);
  }
  function stopRitual() {
    ritual?.kill();
    ritual = undefined;
    lights.lotus.visible = false;
    light.fire.value = 0;
    sparks.bloom.value = 0;
    water.ripple.value = 4;
    Object.assign(pose, { x: 0, y: 0, z: 0, scale: 1, twist: 0, arrival: 0 });
    delete host.dataset.releasing;
  }
  function arrive(fresh: boolean) {
    entrance?.kill();
    stopRitual();
    pose.spin = 0;
    if (!view.motion) return;
    entrance = gsap
      .timeline({ defaults: { ease: "power3.out" } })
      .fromTo(
        pose,
        {
          arrival: fresh ? 1.12 : 0.81,
          y: fresh ? -1.34 : -0.13,
          z: fresh ? -4.4 : 1.65,
          twist: fresh ? -2.05 : -1.2,
        },
        {
          y: 0,
          z: 0,
          twist: 0,
          arrival: 0,
          duration: fresh ? 1.96 : 1.42,
          ease: "power3.out",
        },
      )
      .fromTo(light.fire, { value: 0.37 }, { value: 0, duration: 1.46 }, 0)
      .fromTo(
        water.ripple,
        { value: 0 },
        { value: 3, duration: 3, ease: "none" },
        0,
      );
  }
  function releaseLamp() {
    if (!view.motion) return;
    if (ritual?.isActive() && ritual.time() < 2.88) return;
    entrance?.kill();
    stopRitual();
    host.dataset.releasing = "true";
    lights.lotus.visible = true;
    ritual = gsap
      .timeline({ defaults: { ease: "power2.out" }, onComplete: stopRitual })
      .to(pose, { scale: 1.065, y: -0.13, duration: 0.31 }, 0)
      .to(light.fire, { value: 0.88, duration: 0.33 }, 0)
      .to(light.fire, { value: 0, duration: 1.56 }, 0.34)
      .fromTo(
        water.ripple,
        { value: 0 },
        { value: 2.95, duration: 2.95, ease: "none" },
        0,
      )
      .to(
        pose,
        {
          x: 0.98,
          y: 5.3,
          z: -14,
          twist: 2.6,
          scale: 0.24,
          duration: 1.64,
          ease: "power2.inOut",
        },
        0.28,
      )
      .to(pose, { scale: 0, duration: 0.28 }, 1.92)
      .fromTo(
        sparks.bloom,
        { value: 0 },
        { value: 1, duration: 2.13, ease: "none" },
        0.61,
      )
      .set(
        pose,
        { scale: 0.1, y: -1.4, x: 0, z: -3.7, twist: -1.5, spin: 0 },
        2.2,
      )
      .to(
        pose,
        {
          scale: 1,
          x: 0,
          y: 0,
          z: 0,
          twist: 0,
          duration: 1.02,
          ease: "power3.out",
        },
        2.2,
      );
  }
  function changeSky(night: boolean, animate: boolean) {
    skyTransition?.kill();
    water.star.value = -1;
    if (!animate || !view.motion) {
      light.night.value = Number(night);
      return;
    }
    skyTransition = gsap
      .timeline()
      .to(light.night, {
        value: Number(night),
        duration: 1.65,
        ease: "power2.inOut",
      })
      .fromTo(
        water.star,
        { value: 0 },
        { value: 1, ease: "power1.inOut", duration: 1.34 },
        0.58,
      );
  }
  function update(next: SkyView) {
    if (!connected) return;
    if (next.motion !== view.motion) {
      view = next;
      reset();
      if (view.motion) {
        // Give immediate feedback without creating a prayer.
        arrive(false);
        changeSky(next.night, true);
      }
      return;
    }
    const switched = view.kind !== next.kind || view.code !== next.code;
    if (switched && next.code) arrive(false);
    if (next.focus !== view.focus) {
      const zoom = next.focus ? 1.19 : 1;
      if (!view.motion) pose.zoom = zoom;
      else
        gsap.to(pose, {
          zoom,
          duration: 0.9,
          ease: "power3.inOut",
          overwrite: "auto",
        });
    }
    if (next.night !== view.night) changeSky(next.night, true);
    if (
      !switched &&
      next.kind === "pray" &&
      view.total !== undefined &&
      (next.total ?? 0) > view.total
    )
      releaseLamp();
    sparks.count.value = Math.min(next.total ?? 16, 28);
    view = next;
    if (!view.motion) draw(0);
  }
  function settle(velocity: number) {
    const target =
      Math.round(
        (pose.spin + clamp(velocity * 0.12, -quarterTurn, quarterTurn)) /
          quarterTurn,
      ) * quarterTurn;
    if (!view.motion) {
      pose.spin = target;
      pose.tilt = 0;
      draw(0);
    } else {
      gsap.to(pose, {
        spin: target,
        tilt: 0,
        duration: 0.84,
        ease: "power3.out",
        overwrite: "auto",
      });
    }
  }
  const unbind = gestures(host, orbital, {
    ripple(x, y) {
      if (view.motion && y < water.horizon.value) {
        water.tap.value.set(x, y);
        water.tapAge.value = 0;
      }
    },
    look(x, y) {
      if (view.motion) pointer.set(clamp(x, -1, 1), clamp(y, -1, 1));
    },
    drag(angle, velocity) {
      gsap.killTweensOf(pose, "spin,tilt");
      pose.spin += angle;
      if (!view.motion) draw(0);
      else pose.tilt = clamp(-velocity * 0.012, -0.18, 0.18);
    },
    settle,
    spin(dir) {
      settle((dir * quarterTurn) / 0.12);
    },
    preview() {
      if (!view.motion) settle(quarterTurn / 0.12);
      else if (view.kind === "decoration") releaseLamp();
    },
    hover(inside) {
      if (view.motion)
        gsap.to(pose, {
          hover: Number(inside),
          duration: 0.56,
          overwrite: "auto",
          ease: "power2.out",
        });
    },
  });
  function reset() {
    entrance?.kill();
    stopRitual();
    gsap.killTweensOf(pose);
    water.tapAge.value = 4;
    pointer.set(0, 0);
    water.look.value.set(0, 0);
    pose.zoom = view.focus ? 1.19 : 1;
    pose.hover = pose.tilt = sway = speed = light.score.value = 0;
    water.rain.value = !view.motion ? 0 : Number(view.sound === 2);
    sparks.count.value = Math.min(view.total ?? 16, 28);
    changeSky(view.night, false);
    playback();
  }
  function contextLost(e: Event) {
    e.preventDefault();
    lost = true;
    delete host.dataset.ready;
    playback();
  }
  function restored() {
    lost = false;
    resize();
    playback();
    host.dataset.ready = "true";
  }
  const observer = new ResizeObserver(() => {
    resize();
    playback();
  });
  observer.observe(host);
  observer.observe(orbital);
  const intersection = new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    playback();
  });
  intersection.observe(host);
  document.addEventListener("visibilitychange", playback);

  canvas.addEventListener("webglcontextlost", contextLost);
  canvas.addEventListener("webglcontextrestored", restored);
  reset();
  arrive(light.seconds.value === 0);
  resize();
  playback();
  if (!lost) host.dataset.ready = "true";
  const handle = {
    update,
    disconnect() {
      if (!connected) return;
      connected = false;
      playback();
      observer.disconnect();
      scrolling.kill();
      intersection.disconnect();
      unbind();
      document.removeEventListener("visibilitychange", playback);

      canvas.removeEventListener("webglcontextlost", contextLost);
      canvas.removeEventListener("webglcontextrestored", restored);
      entrance?.kill();
      skyTransition?.kill();
      stopRitual();
      gsap.killTweensOf(pose);
      canvas.remove();
      delete host.dataset.ready;
      if (active === handle) active = undefined;
      release();
    },
  };
  return handle;
}
