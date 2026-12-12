"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  MoveDown,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { Brand } from "../brand";
import { MusicControl, useMusic } from "../music";
import { MotionSwitch, useMotion, motionEnabled } from "../sky/motion";
import type { mountStage } from "./stage";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const chapters = [
  {
    name: "Phong thư",
    lines: ["Một lời", "chưa gửi."],
    text: "Ở thành phố, con đã viết bao nhiêu lá thư. Lá nào cũng bắt đầu bằng hai tiếng “Mẹ ơi”.",
  },
  {
    name: "Nét chữ",
    lines: ["Hôm nay,", "con viết."],
    text: "Chẳng có chuyện gì lớn cả. Chỉ là chiều nay, con đi ngang một căn bếp có mùi canh chua.",
  },
  {
    name: "Nếp gấp",
    lines: ["Gấp thành", "cánh hạc."],
    text: "Ngày bé, mẹ dạy con gấp hạc giấy. Giờ đến lượt con gửi một điều ước về nhà.",
  },
  {
    name: "Đường về",
    lines: ["Bình an", "về bên mẹ."],
    text: "Đêm nay, mong căn bếp nhà mình còn sáng đèn. Còn bạn, bạn muốn gửi lời cho ai?",
  },
];
type Scene = NonNullable<ReturnType<typeof mountStage>>;
type Controls = { go: (n: number) => void; play: () => void; stop: () => void };

export default function Story() {
  const track = useRef<HTMLElement>(null),
    surface = useRef<HTMLDivElement>(null);
  const stage = useRef<Scene | null>(null),
    progress = useRef(0);
  const controls = useRef<Controls | null>(null);
  const motion = useMotion();
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  const music = useMusic();
  const chime = useRef(music.chime);
  useEffect(() => {
    chime.current = music.chime;
  }, [music]);
  useEffect(() => {
    const box = surface.current!;
    let alive = true;
    function unload() {
      delete box.dataset.ready;
      stage.current?.destroy();
      stage.current = null;
    }
    async function prepare() {
      try {
        const [{ mountStage }] = await Promise.all([
          import("./stage"),
          document.fonts.load(
            '600 75px "Dancing Script"',
            "Gửi mẹ, đi làm về.",
          ),
        ]);
        if (!alive) return;
        const scene = mountStage(box, unload);
        if (!scene) return;
        stage.current = scene;
        scene.seek(progress.current);
        scene.effects(motionEnabled());
        box.dataset.ready = "";
      } catch {
        unload();
      }
    }
    // Links to the collection can skip the cost of WebGL altogether.
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || !alive) return;
        near.disconnect();
        void prepare();
      },
      { rootMargin: "120px" },
    );
    near.observe(box);
    return () => {
      alive = false;
      near.disconnect();
      unload();
    };
  }, []);
  useEffect(() => stage.current?.effects(motion), [motion]);
  useGSAP(
    () => {
      const root = track.current!;
      const stageBox = root.querySelector<HTMLElement>(".paper-stage")!;
      const cards = Array.from(root.querySelectorAll<HTMLElement>(".chapter"));
      const floors = Array.from(
        root.querySelectorAll<HTMLElement>(".page-wash"),
      );
      const header = root.querySelector<HTMLElement>(".book-header")!;
      const footer = root.querySelector<HTMLElement>(".story-footer")!;
      const actions = root.querySelector<HTMLElement>(".play-row")!;
      const dial = root.querySelector<HTMLElement>(".chapter-progress")!;
      const clock = { value: 0 };
      let last = -1;
      function scene() {
        const p = clock.value;
        progress.current = p;
        stage.current?.seek(p);
        const n = Math.round(p);
        const top = String(Math.round(p - 0.122)),
          bottom = String(Math.round(p + 0.122));
        if (header.dataset.tone !== top) header.dataset.tone = top;
        if (footer.dataset.tone !== bottom) footer.dataset.tone = bottom;
        if (n !== last) {
          if (
            last !== -1 &&
            n > last &&
            motion &&
            stageBox.getBoundingClientRect().top >= 0
          )
            chime.current();
          last = n;
          setActive(n);
          stageBox.dataset.chapter = String(n);
          for (const [i, card] of cards.entries()) card.inert = i !== n;
        }
        dial.style.setProperty("--read", String(p / 3));
      }
      const timeline = gsap.timeline({
        paused: true,
        onUpdate: scene,
        defaults: { ease: "none" },
      });
      timeline.to(clock, { value: 3, duration: 3 }, 0);
      for (const [i, card] of cards.entries()) {
        const lines = card.querySelectorAll(".chapter-line, p");
        if (i > 0) {
          timeline.fromTo(
            floors[i - 1],
            { yPercent: 100, y: 0 },
            { yPercent: 0, y: 0, duration: 0.64, ease: "power2.inOut" },
            i - 0.82,
          );
          timeline.fromTo(
            card,
            { autoAlpha: 0 },
            { autoAlpha: 1, duration: 0.28 },
            i - 0.43,
          );
          timeline.fromTo(
            lines,
            { yPercent: 46, rotate: 1.6 },
            {
              yPercent: 0,
              rotate: 0,
              stagger: 0.05,
              duration: 0.31,
              ease: "power3.out",
            },
            i - 0.42,
          );
        }
        if (i < 3) {
          timeline.to(
            lines,
            {
              yPercent: -44,
              rotate: -2,
              stagger: 0.03,
              duration: 0.31,
              ease: "power2.in",
            },
            i + 0.066,
          );
          timeline.to(card, { autoAlpha: 0, duration: 0.26 }, i + 0.14);
          timeline.to(actions, { autoAlpha: 0, duration: 0.19 }, i + 0.21);
          timeline.to(actions, { autoAlpha: 1, duration: 0.24 }, i + 0.625);
        }
      }
      const length = () => root.offsetHeight - stageBox.offsetHeight;
      const trigger = ScrollTrigger.create({
        trigger: root,
        start: "top top",
        end: () => "+=" + length(),
        invalidateOnRefresh: true,
        ...(motion
          ? { animation: timeline, scrub: 0.4 }
          : {
              onUpdate: (self: ScrollTrigger) =>
                timeline.time(Math.round(self.progress * 3)),
            }),
      });
      timeline.time(
        motion ? trigger.progress * 3 : Math.round(trigger.progress * 3),
      );
      scene();
      if (motion && window.scrollY < 5 && !root.dataset.entered) {
        root.dataset.entered = "true";
        gsap.from(cards[0].querySelectorAll(".chapter-line>span, p>span"), {
          yPercent: 104,
          opacity: 0,
          stagger: 0.103,
          duration: 1.04,
          ease: "power3.out",
          clearProps: "all",
        });
      }
      const prints =
        root.nextElementSibling?.querySelectorAll(".print-link") ?? [];
      if (motion && prints.length && window.scrollY < length()) {
        gsap.from(prints, {
          autoAlpha: 0,
          y: 84,
          rotation: (i) => (1 - i) * 3,
          transformOrigin: "50% 110%",
          duration: 0.93,
          stagger: 0.128,
          ease: "power3.out",
          scrollTrigger: {
            trigger: prints[0].closest("section")!,
            start: "top 85%",
            once: true,
          },
          clearProps: "opacity,transform,visibility,transformOrigin",
        });
      }
      const moving = { at: 0 };
      let transport: gsap.core.Timeline | null = null;
      function stop() {
        transport?.kill();
        transport = null;
        setPlaying(false);
      }
      function scroll() {
        window.scrollTo({
          top: trigger.start + (length() * moving.at) / 3,
          behavior: "instant",
        });
      }
      function go(n: number) {
        stop();
        moving.at = trigger.progress * 3;
        if (!motion) {
          moving.at = n;
          scroll();
          return;
        }
        transport = gsap
          .timeline({ onUpdate: scroll, onComplete: stop })
          .to(moving, {
            at: n,
            duration: Math.min(2.45, 0.61 + 0.81 * Math.abs(n - moving.at)),
            ease: "power2.inOut",
          });
      }
      function play() {
        stop();
        moving.at = trigger.progress * 3;
        if (!motion) {
          go(Math.min(3, last + 1));
          return;
        }
        if (moving.at >= 2.98) {
          moving.at = 0;
          scroll();
        }
        setPlaying(true);
        transport = gsap.timeline({ onUpdate: scroll, onComplete: stop });
        for (let i = Math.floor(moving.at) + 1; i <= 3; i++) {
          transport.to(moving, {
            at: i,
            duration:
              (i === 1 ? 4.38 : 4.08) *
              Math.max(0.26, Math.min(1, i - moving.at)),
            ease: "power1.inOut",
          });
          if (i < 3) transport.to({}, { duration: 2.02 });
        }
      }
      controls.current = { go, play, stop };
      function key(e: KeyboardEvent) {
        if (
          e.defaultPrevented ||
          e.ctrlKey ||
          e.altKey ||
          e.metaKey ||
          e.target instanceof HTMLInputElement ||
          window.scrollY > trigger.end + 2
        )
          return;
        if (e.target instanceof HTMLElement && e.target.closest(".collection"))
          return;
        const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (dir) {
          e.preventDefault();
          go(gsap.utils.clamp(0, 3, last + dir));
        } else if (
          [
            "Escape",
            "PageUp",
            "PageDown",
            "ArrowDown",
            "ArrowUp",
            "Home",
            "End",
            " ",
          ].includes(e.key) &&
          !(e.key === " " && e.target instanceof HTMLButtonElement)
        )
          stop();
      }
      function suspend() {
        if (document.hidden) stop();
      }
      function touch(e: PointerEvent) {
        if (!(e.target as Element).closest("button,a,.music")) stop();
      }
      window.addEventListener("wheel", stop, { passive: true });
      window.addEventListener("touchmove", stop, { passive: true });
      window.addEventListener("keydown", key);
      window.addEventListener("pointerdown", touch);
      document.addEventListener("visibilitychange", suspend);
      return () => {
        transport?.kill();
        controls.current = null;
        window.removeEventListener("keydown", key);
        window.removeEventListener("pointerdown", touch);
        window.removeEventListener("wheel", stop);
        window.removeEventListener("touchmove", stop);
        document.removeEventListener("visibilitychange", suspend);
      };
    },
    { scope: track, dependencies: [motion], revertOnUpdate: true },
  );
  function next() {
    if (active === 3) {
      controls.current?.stop();
      document
        .getElementById("goc-binh-an")
        ?.scrollIntoView({ behavior: motion ? "smooth" : "instant" });
      return;
    }
    controls.current?.go(active + 1);
  }
  return (
    <section
      ref={track}
      className="story-track shell"
      id="cau-chuyen"
      aria-label="Câu chuyện Một lời chưa gửi"
      data-motion={motion ? "full" : "reduced"}
    >
      <div className="paper-stage book" data-chapter={active}>
        <div className="page-wash red-paper" />
        <div className="page-wash blue-paper" />
        <div className="page-wash village">
          <div className="moon-disc" />
        </div>
        <div className="live-paper" aria-hidden="true" ref={surface} />
        <div className="paper-still" aria-hidden="true" />
        <div className="paper-grain" aria-hidden="true" />
        <header className="book-header book-inner">
          <Brand />
          <nav aria-label="Khám phá">
            <button
              className="nav-story"
              onClick={() => controls.current?.go(0)}
            >
              Câu chuyện
            </button>
            <a href="#goc-binh-an" onClick={() => controls.current?.stop()}>
              Góc bình an
            </a>
          </nav>
          <MusicControl />
          <Link className="room-door" href="/chu-de">
            Vào phòng <ArrowUpRight size={17} />
          </Link>
        </header>
        <div className="book-inner chapter-set" aria-live="polite">
          {chapters.map(({ lines, text }, i) => {
            const Heading = i === 0 ? "h1" : "h2";
            return (
              <article className="chapter" key={i} aria-hidden={active !== i}>
                <Heading>
                  <span className="chapter-line">
                    <span>{lines[0]}</span>
                  </span>{" "}
                  <em className="chapter-line">
                    <span>{lines[1]}</span>
                  </em>
                </Heading>
                <p>
                  <span>{text}</span>
                </p>
                {i === 1 && (
                  <span className="sr-only">
                    Mẹ ơi, hôm nay đi làm về, con nhớ bữa cơm nhà. Con thương
                    mẹ.
                  </span>
                )}
              </article>
            );
          })}
          <div className="play-row">
            {active === 3 && !playing ? (
              <>
                <Link href="/thiep" className="ink-action">
                  Viết một tấm thiệp <ArrowUpRight size={19} />
                </Link>
                <button
                  className="replay"
                  onClick={() => controls.current?.go(0)}
                >
                  <RotateCcw size={17} />
                  Xem lại
                </button>
              </>
            ) : (
              <button
                className="ink-action"
                onClick={() => {
                  if (playing) controls.current?.stop();
                  else controls.current?.play();
                }}
              >
                {playing ? (
                  <>
                    <Pause size={16} fill="currentColor" />
                    Tạm dừng
                  </>
                ) : motion ? (
                  <>
                    <Play size={16} fill="currentColor" />
                    {active === 0 ? "Xem câu chuyện" : "Xem tiếp"}
                  </>
                ) : (
                  <>
                    Chương tiếp <ArrowRight size={17} />
                  </>
                )}
              </button>
            )}
            {active !== 3 && (
              <a
                className="mobile-collection"
                href="#goc-binh-an"
                onClick={() => controls.current?.stop()}
              >
                Góc bình an <ArrowDown size={15} />
              </a>
            )}
          </div>
        </div>
        <button
          className="touch-art"
          tabIndex={-1}
          aria-label={
            ["Mở phong thư", "Gấp hạc giấy", "Thả hạc bay", "Mở góc bình an"][
              active
            ]
          }
          onClick={next}
        />
        <footer className="book-inner story-footer">
          <nav className="chapter-progress" aria-label="Các chương">
            <div className="thread">
              <i />
            </div>
            {chapters.map(({ name }, i) => (
              <button
                key={name}
                onClick={() => controls.current?.go(i)}
                aria-label={"Chương " + (i + 1) + ". " + name}
                aria-current={active === i ? "step" : undefined}
              >
                0{i + 1}
              </button>
            ))}
          </nav>
          <button
            className="scroll-hint"
            onClick={playing ? () => controls.current?.stop() : next}
          >
            {playing ? (
              <>
                <Pause fill="currentColor" size={15} />
                Dừng tự phát
              </>
            ) : (
              <>
                <MoveDown size={17} />{" "}
                {active === 3 ? "Góc bình an" : "Cuộn để khám phá"}
              </>
            )}
          </button>
          <div
            className="switch-holder"
            onClickCapture={() => controls.current?.stop()}
          >
            <MotionSwitch inRoom={false} />
          </div>
          <div className="paging">
            {playing ? (
              <button
                className="portable-stop"
                onClick={() => controls.current?.stop()}
                aria-label="Dừng tự phát"
              >
                <Pause size={17} fill="currentColor" />
              </button>
            ) : null}
            <button
              onClick={() => controls.current?.go(Math.max(0, active - 1))}
              aria-label="Chương trước"
              disabled={active === 0}
            >
              <ArrowLeft size={19} />
            </button>
            <button
              onClick={next}
              aria-label={active === 3 ? "Tới góc bình an" : "Chương tiếp theo"}
            >
              {active === 3 ? (
                <ArrowDown size={19} />
              ) : (
                <ArrowRight size={19} />
              )}
            </button>
          </div>
        </footer>
      </div>
    </section>
  );
}
