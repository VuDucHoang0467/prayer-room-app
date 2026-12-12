type Controls = {
  look(x: number, y: number): void;
  ripple(x: number, y: number): void;
  drag(angle: number, speed: number): void;
  settle(speed: number): void;
  spin(direction: number): void;
  preview(): void;
  hover(inside: boolean): void;
};

// Pointer events stay on the real link / submit button. A keyboard activation
// or an unmodified tap keeps the original form / navigation semantics.
export function gestures(
  host: HTMLElement,
  orbital: HTMLElement,
  controls: Controls,
) {
  const root = host.parentElement!;
  const events = new AbortController();
  const opts = { signal: events.signal };
  let press:
    | {
        id: number;
        x: number;
        y: number;
        stamp: number;
        last: number;
        velocity: number;
      }
    | undefined;
  let dragged = false;
  function hit(target: EventTarget | null) {
    return (
      target instanceof Element && target.closest<HTMLElement>(".lamp-hit")
    );
  }
  function finish(e: PointerEvent) {
    if (!press || e.pointerId !== press.id) return;
    if (dragged) {
      controls.settle(e.timeStamp - press.stamp > 100 ? 0 : press.velocity);
    }
    press = undefined;
    delete host.dataset.dragging;
  }
  root.addEventListener(
    "pointerdown",
    (e) => {
      if (
        e.button !== 0 ||
        !e.isPrimary ||
        !(e.target instanceof HTMLElement) ||
        e.target !== root
      )
        return;
      const r = host.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width,
        y = 1 - (e.clientY - r.top) / r.height;
      if (y >= 0 && y < 0.25) controls.ripple(x, y);
    },
    opts,
  );
  root.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType === "mouse" && !press) {
        const r = host.getBoundingClientRect();
        controls.look(
          (2 * (e.clientX - r.left)) / r.width - 1,
          1 - (2 * (e.clientY - r.top)) / r.height,
        );
      }
    },
    opts,
  );
  root.addEventListener("pointerleave", () => controls.look(0, 0), opts);
  orbital.addEventListener(
    "pointerover",
    (e) => {
      if (hit(e.target)) controls.hover(true);
    },
    opts,
  );
  orbital.addEventListener("pointerleave", () => controls.hover(false), opts);
  orbital.addEventListener("dragstart", (e) => e.preventDefault(), opts);
  orbital.addEventListener(
    "pointerdown",
    (e) => {
      const target = hit(e.target);
      if (!target || !e.isPrimary || e.button !== 0 || press) return;
      dragged = false;
      press = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        stamp: e.timeStamp,
        last: e.clientX,
        velocity: 0,
      };
      target.setPointerCapture(e.pointerId);
    },
    opts,
  );
  orbital.addEventListener(
    "pointermove",
    (e) => {
      if (!press || e.pointerId !== press.id) return;
      const dx = e.clientX - press.x,
        dy = e.clientY - press.y;
      if (!dragged && (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy))) return;
      dragged = true;
      host.dataset.dragging = "true";
      host.dataset.explored = "true";
      const dAngle = ((e.clientX - press.last) * 4.6) / orbital.offsetWidth;
      const dt = Math.max(8, e.timeStamp - press.stamp);
      press.velocity = 0.45 * press.velocity + (0.55 * dAngle * 1000) / dt;
      press.last = e.clientX;
      press.stamp = e.timeStamp;
      controls.drag(dAngle, press.velocity);
    },
    opts,
  );
  orbital.addEventListener("pointerup", finish, opts);
  orbital.addEventListener("pointercancel", finish, opts);
  orbital.addEventListener("lostpointercapture", finish, opts);
  orbital.addEventListener(
    "click",
    (e) => {
      const target = hit(e.target);
      if (!target) return;
      if (dragged && e.detail !== 0) {
        e.preventDefault();
        e.stopPropagation();
        dragged = false;
      } else if (target.matches(".turn-lamp")) {
        controls.preview();
      }
    },
    { ...opts, capture: true },
  );
  orbital.addEventListener(
    "keydown",
    (e) => {
      if (!hit(e.target) || !["ArrowRight", "ArrowLeft"].includes(e.key))
        return;
      e.preventDefault();
      e.stopPropagation();
      host.dataset.explored = "true";
      controls.spin(e.key === "ArrowRight" ? 1 : -1);
    },
    opts,
  );
  return () => events.abort();
}
