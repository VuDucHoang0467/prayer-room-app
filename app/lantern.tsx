"use client";
import { memo, useEffect, useRef } from "react";
import { MoveHorizontal } from "lucide-react";
import { useMusic } from "./music";
import { useNight } from "./sky/mode";
import type { SkyHandle, SkyView } from "./sky/world";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function useLanternScene(ready = true) {
  const scope = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      if (!ready) return;
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const el = scope.current!;
        const ease = "power3.out";
        const items = el.querySelectorAll(
          ".entry form > *, .hero-content.scene-enter > *, .room-foot, .feature.scene-enter",
        );
        gsap.from(items, {
          y: 30,
          opacity: 0,
          duration: 0.84,
          stagger: 0.074,
          ease,
          clearProps: "opacity,transform",
        });
        const community = el.parentElement?.querySelector(".community");
        if (community) {
          gsap.from(community, {
            y: 56,
            opacity: 0,
            duration: 0.9,
            ease,
            clearProps: "opacity,transform",
            scrollTrigger: { trigger: community, start: "top 98%", once: true },
          });
        }
      });
      return () => media.revert();
    },
    { scope, dependencies: [ready], revertOnUpdate: true },
  );
  return scope;
}

export function useRitual(total: number | undefined, focus: boolean) {
  const scope = useLanternScene(total !== undefined);
  const last = useRef(total);
  useGSAP(
    () => {
      const previous = last.current;
      last.current = total;
      if (total === undefined || previous === undefined || total <= previous)
        return;
      if (
        matchMedia("(prefers-reduced-motion: reduce)").matches ||
        scope.current?.querySelector(".night-sky[data-ready]")
      )
        return;
      gsap
        .timeline({ defaults: { ease: "power2.out" } })
        .fromTo(
          ".flare",
          { opacity: 0, scale: 0.5 },
          { opacity: 1, scale: 1.35, duration: 0.45 },
        )
        .to(".flare", { opacity: 0, duration: 1.2 }, 0.45)
        .to(
          ".release",
          {
            yPercent: -155,
            xPercent: 26,
            scale: 0.25,
            rotation: 12,
            duration: 1.95,
            ease: "power2.inOut",
          },
          0.15,
        )
        .to(".release", { opacity: 0, duration: 0.38 }, 1.58)
        .fromTo(
          ".release",
          { opacity: 0, yPercent: 64, xPercent: 0, scale: 0.78, rotation: -7 },
          {
            yPercent: 0,
            xPercent: 0,
            scale: 1,
            opacity: 1,
            rotation: 0,
            duration: 0.96,
            immediateRender: false,
          },
          2,
        );
    },
    { scope, dependencies: [total], revertOnUpdate: true },
  );
  useGSAP(
    () => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap.to(".lamp-zoom", {
        scale: focus ? 1.19 : 1,
        duration: 0.85,
        ease: "power3.inOut",
      });
    },
    { scope, dependencies: [focus] },
  );
  return scope;
}

type SkyAction =
  | { action?: "decoration"; preview?: boolean }
  | { action: "open"; code: string; total: number }
  | {
      action: "pray";
      disabled: boolean;
      code: string;
      total: number;
      focus: boolean;
    };
export const Sky = memo(function Sky(props: SkyAction) {
  const host = useRef<HTMLDivElement>(null);
  const controller = useRef<SkyHandle | undefined>(undefined);
  const night = useNight();
  const { playing, track, volume, meter } = useMusic();
  const sound = playing && volume > 0 ? track : -1;
  const view = useRef<SkyView>({
    kind: "decoration",
    focus: false,
    night,
    sound,
    meter,
  });
  useEffect(() => {
    view.current = {
      kind: props.action ?? "decoration",
      sound,
      meter,
      night,
      focus: props.action === "pray" && props.focus,
      code: "code" in props ? props.code : undefined,
      total: "total" in props ? props.total : undefined,
    };
    controller.current?.update(view.current);
  }, [props, night, sound, meter]);
  useEffect(() => {
    const signal = new AbortController();
    const element = host.current!;
    import("./sky/world")
      .then(({ mountSky }) => {
        if (!signal.signal.aborted)
          return mountSky(element, () => view.current, signal.signal);
      })
      .then((handle) => {
        if (handle && !signal.signal.aborted) {
          controller.current = handle;
          handle.update(view.current);
        }
      })
      .catch(() => {
        // The HTML controls and the lightweight illustration remain available.
        delete element.dataset.ready;
      });
    return () => {
      signal.abort();
      controller.current = undefined;
    };
  }, []);
  return (
    <div className="night-sky" ref={host} data-night={night}>
      <div className="sky-surface" aria-hidden="true" />
      <div className="depth" aria-hidden="true">
        {Array.from({ length: 26 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 37) % 100) + "%",
              top: ((i * 23) % 98) + "%",
              animationDelay: -i * 2.17 + "s",
              animationDuration: 14 + (i % 7) * 3 + "s",
              width: 3 + (i % 5) ** 2 + "px",
            }}
          />
        ))}
      </div>

      <div className="orbital">
        <div className="lamp-zoom">
          <div className="flare" />
          <div className="parallax">
            <div className="arrival">
              <div className="drift-lamp">
                <div className="release">
                  <div className="silk" aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>
          {props.action === "open" ? (
            <Link
              href={"/room/" + props.code}
              draggable={false}
              className="lamp-hit"
              aria-label="Vào phòng bằng đèn trời"
              aria-keyshortcuts="ArrowLeft ArrowRight"
            >
              <span>Vào phòng</span>
            </Link>
          ) : props.action === "pray" ? (
            <button
              disabled={props.disabled}
              className="lamp-hit"
              type="submit"
              form="candle-form"
              aria-label="Thắp nến bằng đèn trời"
              aria-keyshortcuts="ArrowLeft ArrowRight"
            >
              <span>Thắp nến</span>
            </button>
          ) : props.preview ? (
            <button
              className="lamp-hit turn-lamp"
              type="button"
              aria-label="Thử thả đèn"
              aria-keyshortcuts="ArrowLeft ArrowRight"
            >
              <span>Thử thả đèn</span>
            </button>
          ) : null}
        </div>
        <div className="spin-hint" aria-hidden="true">
          <MoveHorizontal size={17} /> Kéo để xoay
        </div>
      </div>
    </div>
  );
});
