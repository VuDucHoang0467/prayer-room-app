"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  AudioLines,
  Check,
  ChevronDown,
  CloudRain,
  Music2,
  Pause,
  Piano,
  Play,
  Volume2,
  VolumeX,
  Waves,
} from "lucide-react";

const pieces = [
  { name: "Bình an", detail: "Phím đàn dịu nhẹ", icon: Piano },
  { name: "Bên hồ", detail: "Sóng nước và hòa âm", icon: Waves },
  { name: "Mưa đêm", detail: "Tiếng mưa và chuông ngân", icon: CloudRain },
];

// Compose in D major with a shared pentatonic melody. All times use the audio clock.
const chords = [
  [38, 45, 54, 57, 64],
  [33, 45, 52, 59, 61],
  [35, 42, 54, 57, 62],
  [31, 43, 50, 57, 59],
  [40, 47, 55, 59, 62],
  [42, 45, 52, 57, 62],
  [31, 38, 54, 57, 59],
  [33, 40, 55, 59, 62],
];
const tune = [
  [69, 0, 66, 64, 62, 0, 0, 64],
  [64, 0, 61, 0, 59, 0, 0, 0],
  [62, 0, 66, 0, 69, 71, 0, 69],
  [66, 0, 0, 62, 59, 0, 0, 0],
  [59, 62, 64, 0, 66, 0, 0, 64],
  [62, 0, 0, 57, 62, 0, 0, 0],
  [66, 0, 69, 0, 71, 0, 69, 66],
  [64, 0, 0, 62, 64, 0, 0, 0],
];
function instrument(ctx: AudioContext, track: number, volume: number) {
  const master = ctx.createGain();
  master.gain.value = volume;
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 512;
  const samples = new Float32Array(analyser.fftSize);
  master.connect(analyser).connect(ctx.destination);
  const hall = ctx.createConvolver();
  const impulse = ctx.createBuffer(
    2,
    Math.floor(ctx.sampleRate * 3.6),
    ctx.sampleRate,
  );
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < data.length; i++)
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
  }
  hall.buffer = impulse;
  const wet = ctx.createGain();
  wet.gain.value = 0.48;
  hall.connect(wet).connect(master);
  const noise = ctx.createBuffer(2, ctx.sampleRate * 6, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const samples = noise.getChannelData(ch);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  if (track !== 0) {
    const waves = ctx.createBufferSource();
    waves.buffer = noise;
    waves.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = track === 1 ? 650 : 3900;
    const bed = ctx.createGain();
    bed.gain.value = track === 1 ? 0.12 : 0.054;
    const swell = ctx.createOscillator(),
      depth = ctx.createGain();
    swell.frequency.value = track === 1 ? 0.105 : 0.06;
    depth.gain.value = track === 1 ? 0.09 : 0.012;
    swell.connect(depth).connect(bed.gain);
    waves.connect(filter).connect(bed).connect(master);
    swell.start();
    waves.start();
  }
  function note(
    midi: number,
    at: number,
    amplitude: number,
    kind: "pad" | "key" | "bell",
    pan: number,
  ) {
    const pad = kind === "pad",
      bell = kind === "bell";
    const voice = ctx.createStereoPanner();
    voice.pan.value = pan;
    voice.connect(master);
    voice.connect(hall);
    const partials = pad
      ? [1, 1.003, 2]
      : bell
        ? [1, 2.004, 3.01]
        : [1, 2.001, 3.002, 4.01];
    partials.forEach((ratio, i) => {
      const oscillator = ctx.createOscillator(),
        gain = ctx.createGain();
      const strength =
        amplitude * (pad ? [1, 0.54, 0.14] : [1, 0.27, 0.11, 0.045])[i];
      oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12) * ratio;
      const attack = pad ? 1.65 : bell ? 0.08 : 0.016;
      const duration = pad ? 8 : bell ? 5 : 4 / (1 + 0.5 * i);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(strength, at + attack);
      if (pad) gain.gain.setValueAtTime(strength * 0.85, at + 3.4);
      gain.gain.exponentialRampToValueAtTime(0.00001, at + duration);
      oscillator.connect(gain).connect(voice);
      oscillator.start(at);
      oscillator.stop(at + duration + 0.01);
    });
  }
  const beat = [0.64, 0.8, 0.72][track];
  let bar = 0,
    next = ctx.currentTime + 0.03;
  function schedule() {
    if (next < ctx.currentTime) next = ctx.currentTime + 0.03;
    while (next < ctx.currentTime + 2) {
      const index = bar % 8,
        chord = chords[index];
      chord.forEach((pitch, i) =>
        note(
          pitch,
          next + i * 0.065,
          (i === 0 ? 0.058 : 0.026) * (track === 1 ? 1.4 : 1),
          "pad",
          (i - 2) * 0.26,
        ),
      );
      if (track === 0) {
        [0, 1, 2, 3, 4, 3, 2].forEach((n, i) =>
          note(
            chord[n],
            next + i * beat + 0.02,
            i === 0 ? 0.092 : 0.045,
            "key",
            -0.34,
          ),
        );
      }
      tune[index].forEach((pitch, i) => {
        if (!pitch || (track === 1 && i !== 0) || (track === 2 && i % 2))
          return;
        const lift = track === 2 || (bar % 24 >= 16 && i === 0) ? 12 : 0;
        note(
          pitch + lift,
          next + i * beat + 0.035,
          track === 0 ? 0.112 : 0.062,
          track === 0 ? "key" : "bell",
          0.28,
        );
      });
      next += beat * 8;
      bar++;
    }
  }
  schedule();
  const timer = window.setInterval(schedule, 800);
  return {
    ctx,
    // Sample the generated score, never an input device.
    meter() {
      if (ctx.state !== "running") return 0;
      analyser.getFloatTimeDomainData(samples);
      let sum = 0;
      for (const sample of samples) sum += sample * sample;
      return Math.min(1, Math.sqrt(sum / samples.length) * 14);
    },
    setVolume(value: number) {
      master.gain.setTargetAtTime(value, ctx.currentTime, 0.06);
    },
    chime() {
      [74, 81, 86].forEach((pitch, i) =>
        note(
          pitch,
          ctx.currentTime + 0.02 + i * 0.19,
          0.09,
          "bell",
          i * 0.35 - 0.35,
        ),
      );
    },
    dispose() {
      clearInterval(timer);
      void ctx.close();
    },
  };
}

type Sound = {
  track: number;
  volume: number;
  playing: boolean;
  error: string;
  play: (track: number) => void;
  adjust: (value: number) => void;
  chime: () => void;
  meter: () => number;
};
const MusicContext = createContext<Sound | null>(null);
export const useMusic = () => useContext(MusicContext)!;
export function MusicProvider({ children }: { children: ReactNode }) {
  const player = useRef<ReturnType<typeof instrument> | null>(null);
  const [playing, setPlaying] = useState(false);
  const [track, setTrack] = useState(0);
  const [volume, setVolume] = useState(45);
  const [error, setError] = useState("");
  useEffect(() => {
    const readPreferences = requestAnimationFrame(() => {
      try {
        const prefs = JSON.parse(
          localStorage.getItem("hiep-nguyen:music") || "null",
        );
        if (
          prefs &&
          Number.isInteger(prefs.track) &&
          pieces[prefs.track] &&
          Number.isFinite(prefs.volume)
        ) {
          setTrack(prefs.track);
          setVolume(Math.max(0, Math.min(100, prefs.volume)));
        }
      } catch {}
    });
    return () => {
      cancelAnimationFrame(readPreferences);
      player.current?.dispose();
      player.current = null;
    };
  }, []);
  function save(track: number, volume: number) {
    try {
      localStorage.setItem(
        "hiep-nguyen:music",
        JSON.stringify({ track, volume }),
      );
    } catch {}
  }
  function adjust(value: number) {
    setVolume(value);
    player.current?.setVolume(value / 100);
    save(track, value);
  }
  async function play(choice: number) {
    setError("");
    try {
      if (choice !== track) {
        player.current?.dispose();
        player.current = null;
        setTrack(choice);
        save(choice, volume);
      }
      if (!player.current)
        player.current = instrument(new AudioContext(), choice, volume / 100);
      const engine = player.current;
      if (playing && choice === track) await engine.ctx.suspend();
      else await engine.ctx.resume();
      if (player.current === engine) setPlaying(engine.ctx.state === "running");
    } catch {
      setPlaying(false);
      setError("Chưa thể phát âm thanh. Hãy thử lại.");
    }
  }
  return (
    <MusicContext.Provider
      value={{
        track,
        playing,
        volume,
        play,
        adjust,
        error,
        meter: () => player.current?.meter() ?? 0,
        chime: () => {
          if (playing) player.current?.chime();
        },
      }}
    >
      {children}
    </MusicContext.Provider>
  );
}

export function MusicControl() {
  const { track, volume, playing, play, adjust, error } = useMusic();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <div className={"music" + (playing ? " playing" : "")} ref={box}>
      <div className="player">
        <button
          aria-label={playing ? "Tạm dừng nhạc" : "Phát nhạc nền"}
          title={playing ? "Tạm dừng nhạc" : "Phát nhạc nền"}
          onClick={() => {
            play(track);
            if (!playing) setOpen(true);
          }}
        >
          {playing ? (
            <Pause size={15} fill="currentColor" />
          ) : (
            <Play size={15} fill="currentColor" />
          )}
        </button>
        <button
          ref={toggle}
          aria-label={
            (playing ? pieces[track].name : "Nhạc nền") +
            " · Chọn nhạc và âm lượng"
          }
          onClick={() => setOpen(!open)}
          aria-expanded={open}
        >
          <span>{playing ? pieces[track].name : "Nhạc nền"}</span>
          {playing ? (
            <span className="equalizer">
              <i />
              <i />
              <i />
              <i />
            </span>
          ) : (
            <AudioLines size={17} />
          )}
          <ChevronDown size={14} />
        </button>
      </div>
      {open && (
        <section className="popup sound-list" aria-label="Nhạc nền">
          <h3>
            <Music2 size={18} />
            Nhạc nền
          </h3>
          {pieces.map(({ name, detail, icon: Icon }, i) => (
            <button
              className={i === track ? "chosen" : ""}
              key={name}
              onClick={() => play(i)}
            >
              <Icon size={20} />
              <span>
                {name}
                <small>{detail}</small>
              </span>
              {i === track ? (
                playing ? (
                  <Pause size={16} />
                ) : (
                  <Check size={16} />
                )
              ) : (
                <Play size={15} />
              )}
            </button>
          ))}
          <label className="volume">
            {volume ? <Volume2 size={18} /> : <VolumeX size={18} />}
            <input
              type="range"
              min={0}
              max={100}
              value={volume}
              aria-label="Âm lượng"
              onChange={(e) => adjust(+e.target.value)}
            />
            {volume}%
          </label>
          {error && <p role="alert">{error}</p>}
        </section>
      )}
    </div>
  );
}
