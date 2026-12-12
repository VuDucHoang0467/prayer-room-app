"use client";
import { Sparkles } from "lucide-react";
import { useSyncExternalStore } from "react";

const key = "hiep-nguyen:motion";
const query = "(prefers-reduced-motion: reduce)";
let cached: boolean | undefined;

// The OS setting is the default. A visitor may opt into motion for just this
// site, even when Windows has disabled animation in the rest of the system.
export function motionEnabled() {
  if (cached !== undefined) return cached;
  try {
    const preference = localStorage.getItem(key);
    if (preference === "on" || preference === "off") return preference === "on";
  } catch {}
  return !matchMedia(query).matches;
}
function subscribe(changed: () => void) {
  const system = matchMedia(query);
  function fromTab(event: StorageEvent) {
    if (event.key === key || event.key === null) {
      cached = undefined;
      changed();
    }
  }
  system.addEventListener("change", changed);
  window.addEventListener("storage", fromTab);
  window.addEventListener(key, changed);
  return () => {
    system.removeEventListener("change", changed);
    window.removeEventListener("storage", fromTab);
    window.removeEventListener(key, changed);
  };
}
export function useMotion() {
  return useSyncExternalStore(subscribe, motionEnabled, () => false);
}
function toggle() {
  const enabled = !motionEnabled();
  // Return to following the device once both settings agree.
  cached = enabled === !matchMedia(query).matches ? undefined : enabled;
  try {
    if (cached === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, cached ? "on" : "off");
  } catch {
    cached = enabled;
  }
  window.dispatchEvent(new Event(key));
}
export function MotionSwitch({ inRoom }: { inRoom: boolean }) {
  const enabled = useMotion();
  return (
    <button
      type="button"
      className="motion-switch"
      data-room={inRoom}
      onClick={toggle}
      role="switch"
      aria-checked={enabled}
      aria-label="Hiệu ứng chuyển động"
      title={
        enabled
          ? "Tắt hiệu ứng chuyển động cho Hiệp Nguyện"
          : "Bật hiệu ứng chuyển động cho Hiệp Nguyện"
      }
    >
      <Sparkles aria-hidden="true" size={16} />
      Hiệu ứng
      <span aria-hidden="true" />
    </button>
  );
}
