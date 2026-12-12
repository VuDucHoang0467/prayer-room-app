"use client";
import { MoonStar, Sunset } from "lucide-react";
import { useSyncExternalStore } from "react";

const key = "hiep-nguyen:sky";
let memory: boolean | undefined;
function read() {
  if (memory !== undefined) return memory;
  try {
    return localStorage.getItem(key) === "night";
  } catch {
    return false;
  }
}
function onChange(listener: () => void) {
  const storage = (e: StorageEvent) => {
    if (e.key === key || e.key === null) {
      memory = undefined;
      listener();
    }
  };
  window.addEventListener(key, listener);
  window.addEventListener("storage", storage);
  return () => {
    window.removeEventListener(key, listener);
    window.removeEventListener("storage", storage);
  };
}
export function useNight() {
  return useSyncExternalStore(onChange, read, () => false);
}
export function SkyMode() {
  const night = useNight();
  const title = night ? "Chuyển sang hoàng hôn" : "Chuyển sang đêm sao";
  function toggle() {
    memory = !night;
    try {
      localStorage.setItem(key, memory ? "night" : "dusk");
    } catch {}
    window.dispatchEvent(new Event(key));
  }
  return (
    <button
      type="button"
      className="sky-mode"
      aria-label={title}
      title={title}
      onClick={toggle}
    >
      {night ? <Sunset size={18} /> : <MoonStar size={18} />}
      <span>{night ? "Hoàng hôn" : "Đêm sao"}</span>
    </button>
  );
}
