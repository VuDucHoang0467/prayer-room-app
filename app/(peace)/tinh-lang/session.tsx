"use client";
import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import { ArrowRight, Pause, Play, RotateCcw } from "lucide-react";
import { useMotion } from "../../sky/motion";
import { useMusic } from "../../music";

function Lotus() {
  return (
    <svg
      className="breathing-lotus"
      viewBox="-200 -200 400 400"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="jade" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#fff8c5" stopOpacity=".74" />
          <stop offset=".48" stopColor="#7ddbcc" stopOpacity=".4" />
          <stop offset="1" stopColor="#004737" stopOpacity=".09" />
        </linearGradient>
        <linearGradient id="sunrise" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#fff1bc" stopOpacity=".85" />
          <stop offset=".54" stopColor="#f4c562" stopOpacity=".26" />
          <stop offset="1" stopColor="#126f5b" stopOpacity=".06" />
        </linearGradient>
        <radialGradient id="core">
          <stop stopColor="#052d33" />
          <stop offset=".78" stopColor="#0d3c3b" stopOpacity=".97" />
          <stop offset="1" stopColor="#15463c" />
        </radialGradient>
        <path
          id="silence-petal"
          d="M0 -176 C84 -119 47 -65 0 -37 C-47 -65 -84 -119 0 -176Z"
          stroke="#ffe5a2"
          strokeWidth=".85"
        />
        <g id="ray">
          <path d="M0 -180v-11" stroke="#ffe4a3" strokeWidth="1" />
          <circle cy="-192" r="1.5" fill="#fff8c1" />
        </g>
      </defs>
      <g className="lotus-rays">
        {Array.from({ length: 48 }, (_, i) => (
          <use key={i} href="#ray" transform={"rotate(" + i * 7.5 + ")"} />
        ))}
      </g>
      {[0, 1].map((layer) => (
        <g
          key={layer}
          className={layer ? "lotus-in" : "lotus-out"}
          fill={layer ? "url(#sunrise)" : "url(#jade)"}
        >
          {Array.from({ length: 12 }, (_, i) => (
            <use
              key={i}
              href="#silence-petal"
              transform={"rotate(" + (i * 30 + layer * 15) + ")"}
            />
          ))}
        </g>
      ))}
      <circle r="81" fill="url(#core)" stroke="#f9da94" strokeWidth="1.5" />
      <circle
        r="75"
        fill="none"
        stroke="#ebca8799"
        strokeWidth=".85"
        strokeDasharray="1 3"
      />
      <circle
        className="lotus-dial"
        r="86"
        fill="none"
        stroke="#fff1ab"
        strokeLinecap="round"
        strokeWidth="3"
        transform="rotate(-90)"
        pathLength="1"
        strokeDasharray="1"
        strokeDashoffset="1"
      />
    </svg>
  );
}

type Status = "idle" | "running" | "paused" | "finished";
const duration = 10000;
function formatTime(seconds: number) {
  return (
    String(Math.floor(seconds / 60)).padStart(2, "0") +
    ":" +
    String(seconds % 60).padStart(2, "0")
  );
}
export default function Session() {
  const [minutes, setMinutes] = useState(1);
  const [status, setStatus] = useState<Status>("idle");
  const [elapsed, setElapsed] = useState(0);
  const progress = useRef(0);
  const flower = useRef<HTMLDivElement>(null);
  const motion = useMotion();
  const { chime } = useMusic();
  const bell = useRef(chime);
  useEffect(() => {
    bell.current = chime;
  }, [chime]);
  const total = minutes * 60000;
  const running = status === "running",
    done = status === "finished",
    idle = status === "idle";
  useEffect(() => {
    const element = flower.current!;
    let task = 0,
      previous = -1;
    const dial = element.querySelector<SVGElement>(".lotus-dial")!;
    const start = performance.now() - progress.current;
    function tick() {
      const now = performance.now();
      if (running) {
        progress.current = Math.min(total, now - start);
        const second = Math.floor(progress.current / 1000);
        if (second !== previous) {
          previous = second;
          setElapsed(second);
        }
      }
      const t = progress.current;
      const breath = idle
        ? (now % duration) / duration
        : (t % duration) / duration;
      const phase = breath < 0.4 ? breath / 0.4 : (1 - breath) / 0.6;
      const bloom = motion ? (1 - Math.cos(Math.PI * phase)) * 0.5 : 0.76;
      element.style.setProperty("--open", String(bloom));
      dial.style.strokeDashoffset = String(1 - t / total);
      if (running && t >= total) {
        setStatus("finished");
        bell.current();
        return;
      }
      if (running || (idle && motion)) task = requestAnimationFrame(tick);
    }
    task = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(task);
  }, [idle, running, total, motion]);
  function reset(value = minutes) {
    setMinutes(value);
    setStatus("idle");
    progress.current = 0;
    setElapsed(0);
  }
  function toggle() {
    if (done) {
      reset();
      return;
    }
    if (idle) bell.current();
    setStatus(running ? "paused" : "running");
  }
  const phrase = idle
    ? "Sẵn sàng"
    : done
      ? "Trọn vẹn"
      : running
        ? elapsed % 10 < 4
          ? "Hít vào"
          : "Thở ra"
        : "Tạm dừng";
  return (
    <section className="still-lake">
      <h1>
        {done
          ? "Cảm ơn bạn"
          : minutes === 1
            ? "Một phút"
            : minutes === 3
              ? "Ba phút"
              : "Năm phút"}{" "}
        <em>{done ? "đã dừng lại." : "tĩnh lặng."}</em>
      </h1>
      <p>
        {done
          ? "Bạn muốn ghi lại điều gì của hôm nay?"
          : !motion
            ? "Làm theo lời nhắc ở giữa bông hoa, với nhịp thở bạn thấy thoải mái."
            : "Hít vào khi hoa nở, thở ra khi hoa khép. Cứ theo nhịp bạn thấy thoải mái."}
      </p>
      <div ref={flower} className="breath">
        <Lotus />
        <div className="quiet-clock">
          <span role="status">{phrase}</span>
          <time role="timer" dateTime={"PT" + (total / 1000 - elapsed) + "S"}>
            {formatTime(total / 1000 - elapsed)}
          </time>
        </div>
      </div>
      {idle && (
        <div className="lengths" role="group" aria-label="Thời lượng">
          {[1, 3, 5].map((n) => (
            <button
              key={n}
              onClick={() => reset(n)}
              aria-pressed={n === minutes}
            >
              {n} phút
            </button>
          ))}
        </div>
      )}
      <div className="flex-tools">
        <button className="ink-action" onClick={toggle}>
          {done ? (
            <RotateCcw size={17} />
          ) : running ? (
            <Pause size={16} fill="currentColor" />
          ) : (
            <Play size={16} fill="currentColor" />
          )}
          {idle
            ? "Bắt đầu"
            : running
              ? "Tạm dừng"
              : done
                ? "Thử lại"
                : "Tiếp tục"}
        </button>
        {!idle && !done && (
          <button className="faint-action" onClick={() => reset()}>
            <RotateCcw size={16} />
            Đặt lại
          </button>
        )}
        {done && (
          <Link className="faint-action" href="/vuon-biet-on">
            Tới vườn biết ơn <ArrowRight size={16} />
          </Link>
        )}
      </div>
    </section>
  );
}
