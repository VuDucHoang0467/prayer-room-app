"use client";
import { memo, useRef } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function useLanternScene(ready = true) {
  const scope = useRef<HTMLElement>(null);
  useGSAP(
    () => {
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const el = scope.current!;
        const scene = el.querySelector(".night-sky")!;
        const light = el.querySelector(".drift-lamp")!;
        const ease = "power3.out";
        gsap
          .timeline({ defaults: { duration: 1.1, ease } })
          .from(".sun-light", { scale: 0.48, opacity: 0, duration: 1.5 })
          .from(
            ".arrival",
            { yPercent: 60, opacity: 0, rotation: -12, duration: 1.6 },
            0.05,
          );
        gsap.to(light, {
          yPercent: -4,
          rotation: 3,
          duration: 3.4,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
        gsap.to(".depth", {
          yPercent: 19,
          ease: "none",
          scrollTrigger: {
            trigger: el,
            start: "top top",
            end: "bottom top",
            scrub: 0.6,
          },
        });
        const move = gsap.quickTo(".parallax", "x", { duration: 1.25, ease });
        const tilt = gsap.quickTo(".parallax", "rotation", {
          duration: 1.25,
          ease,
        });
        function follow(e: PointerEvent) {
          if (e.pointerType !== "mouse") return;
          const dx = e.clientX / innerWidth - 0.5;
          move(dx * 55);
          tilt(dx * 9);
        }
        const reset = () => {
          move(0);
          tilt(0);
        };
        el.addEventListener("pointermove", follow);
        el.addEventListener("pointerleave", reset);
        const observer = new ResizeObserver(() => ScrollTrigger.refresh());
        observer.observe(scene);
        return () => {
          observer.disconnect();
          el.removeEventListener("pointermove", follow);
          el.removeEventListener("pointerleave", reset);
        };
      });
      return () => media.revert();
    },
    { scope },
  );
  useGSAP(
    () => {
      if (!ready) return;
      const media = gsap.matchMedia();
      media.add("(prefers-reduced-motion: no-preference)", () => {
        const el = scope.current!;
        const ease = "power3.out";
        gsap.from(".scene-enter", {
          y: 24,
          opacity: 0,
          duration: 0.68,
          stagger: 0.08,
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
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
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

// Symmetric silk panels drawn between elliptical hoops.
const Lamp = memo(function Lamp() {
  return (
    <svg viewBox="0 0 400 540" className="silk" aria-hidden="true">
      <defs>
        <radialGradient id="paper" cx=".48" cy=".65" r=".67">
          {[
            "#ffffdb",
            "#ffec93",
            "#ffad38",
            "#ef541a",
            "#9b1514",
            "#480d19",
          ].map((c, i) => (
            <stop
              key={c}
              offset={[0, 0.23, 0.48, 0.71, 0.93, 1][i]}
              stopColor={c}
            />
          ))}
        </radialGradient>
        <linearGradient id="brass">
          {[
            "#501516",
            "#b44e17",
            "#ffe38a",
            "#bd692d",
            "#773115",
            "#401015",
          ].map((c, i) => (
            <stop key={c} offset={i / 5} stopColor={c} />
          ))}
        </linearGradient>
        <clipPath id="shade">
          <path d="M146 63 C-34 95 -22 333 146 380 Q200 392 254 380 C422 333 434 95 254 63 Q200 51 146 63" />
        </clipPath>
        <filter id="fiber">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".63"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
      </defs>
      <path
        d="M179 48Q200 -1 221 48"
        fill="none"
        stroke="url(#brass)"
        strokeWidth="5"
      />
      <g fill="url(#brass)" stroke="#ffa943" strokeWidth="1.4">
        <rect x="144" y="40" width="112" height="34" rx="10" />
        <rect x="134" y="53" width="132" height="9" rx="4" />
        <rect x="144" y="368" width="112" height="31" rx="10" />
        <rect x="136" y="381" width="128" height="8" rx="4" />
      </g>
      <g clipPath="url(#shade)">
        <rect width="400" height="400" fill="url(#paper)" />
        <rect
          width="400"
          height="400"
          filter="url(#fiber)"
          opacity=".26"
          style={{ mixBlendMode: "multiply" }}
        />
        {Array.from({ length: 43 }, (_, i) => (
          <path
            key={i}
            d={`M0 ${52 + i * 8} q200 ${36 - i * 0.38} 400 0`}
            fill="none"
            stroke="#711404"
            strokeOpacity=".21"
            strokeWidth="1.35"
          />
        ))}
        {[-1, -0.91, -0.68, -0.36, 0, 0.36, 0.68, 0.91, 1].map((k) => (
          <path
            key={k}
            d={`M${200 + k * 55} 56 C${200 + k * 222} 98 ${200 + k * 225} 331 ${200 + k * 55} 386`}
            stroke="#901b09"
            opacity=".38"
            strokeWidth="2.4"
            fill="none"
          />
        ))}
        {[0, 1].map((i) => (
          <g
            key={i}
            transform={i ? "translate(0 444) scale(1 -1)" : ""}
            fill="none"
            stroke="#832312"
            strokeWidth="3"
          >
            <path d="M25 70 Q200 112 375 70 M25 77 Q200 119 375 77" />
            {Array.from({ length: 13 }, (_, j) => (
              <path
                key={j}
                d="M-11 0 L0 14 11 0"
                transform={`translate(${200 + (j - 6) * 22} ${97 - (j - 6) ** 2 * 0.3})`}
              />
            ))}
          </g>
        ))}
        <g fill="#9d3318" opacity=".83" transform="translate(200 243)">
          {[-64, -34, 0, 34, 64].map((k) => (
            <path
              key={k}
              d="M0 39 Q-32 3 0 -40 Q32 3 0 39"
              transform={`rotate(${k} 0 39)`}
              stroke="#ffe59b"
              strokeWidth="2.6"
            />
          ))}
          <path d="M-48 40Q0 72 48 40Q0 57 -48 40" />
        </g>
      </g>
      <g className="fringe">
        <path stroke="#fcac47" strokeWidth="3" d="M200 398v46" />
        <circle cx="200" cy="419" r="10" fill="url(#brass)" />
        {Array.from({ length: 21 }, (_, i) => (
          <path
            key={i}
            d={`M${194 + i * 0.6} 440 q-3 45 ${i * 1.5 - 13} ${71 + (i % 5) * 3}`}
            stroke={["#fb7624", "#ac2610", "#fda94a"][i % 3]}
            strokeWidth="2"
          />
        ))}
        <rect
          x="191"
          y="433"
          width="18"
          height="15"
          rx="3"
          fill="url(#brass)"
        />
      </g>
    </svg>
  );
});
// Round the ridges once, so a new render only moves the existing layers.
const ridges = ["#913f42", "#622637", "#381729", "#200f1d"].map((fill, k) => {
  const points = Array.from({ length: 701 }, (_, i) => {
    const x = i * 2;
    const y =
      95 +
      k * 52 -
      75 * Math.cos(x / 260 + k * 0.55) -
      30 * Math.sin(x / 90 + k * 4) -
      13 * Math.cos(x / 31 + k) -
      6 * Math.sin(x / 12) -
      4 * Math.sin(x * 1.31 + k) -
      4 * Math.sin(x / 3);
    return x + "," + Math.round(y);
  }).join(" ");
  return { fill, points: "0,320 " + points + " 1400,320" };
});

type SkyAction =
  | { action?: "decoration" }
  | { action: "open"; code: string }
  | { action: "pray"; disabled: boolean };
export const Sky = memo(function Sky(props: SkyAction) {
  return (
    <div className="night-sky">
      <div className="depth" aria-hidden="true">
        <div className="sun-disc">
          <div className="sun-light" />
        </div>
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
      <svg
        aria-hidden="true"
        className="mountains"
        viewBox="0 0 1400 320"
        preserveAspectRatio="none"
      >
        {ridges.map(({ fill, points }) => (
          <polygon key={fill} fill={fill} points={points} />
        ))}
      </svg>
      <div className="orbital">
        <div className="lamp-zoom">
          <div className="flare" />
          <div className="parallax">
            <div className="arrival">
              <div className="drift-lamp">
                <div className="release">
                  <Lamp />
                </div>
              </div>
            </div>
          </div>
          {props.action === "open" ? (
            <Link
              href={"/room/" + props.code}
              className="lamp-hit"
              aria-label="Vào phòng bằng đèn trời"
            >
              <span>Vào phòng</span>
            </Link>
          ) : (
            props.action === "pray" && (
              <button
                disabled={props.disabled}
                className="lamp-hit"
                type="submit"
                form="candle-form"
                aria-label="Thắp nến bằng đèn trời"
                title="Thắp nến cầu nguyện"
              >
                <span>Thắp nến</span>
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
});
