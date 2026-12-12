"use client";
import {
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
  type FormEvent,
} from "react";
import { Download, Maximize2, X, Shuffle, Check } from "lucide-react";
import {
  draw,
  getArt,
  height,
  width,
  papers,
  wishes,
  type Design,
} from "./print";

export default function Editor() {
  const [art, setArt] = useState<Awaited<ReturnType<typeof getArt>>>();
  const [problem, setProblem] = useState("");
  const [status, setStatus] = useState("");
  const [sample, setSample] = useState(0);
  const [card, setCard] = useState<Design>({
    to: "Mẹ",
    from: "Con",
    message: wishes[0],
    choice: 0,
  });
  const canvas = useRef<HTMLCanvasElement>(null);
  const enlarged = useRef<HTMLCanvasElement>(null);
  const preview = useRef<HTMLDialogElement>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    void getArt().then(
      (assets) => {
        if (alive) setArt(assets);
      },
      () => {
        if (alive)
          setProblem("Chưa tải được tranh. Hãy kiểm tra kết nối mạng.");
      },
    );
    return () => {
      alive = false;
    };
  }, [attempt]);
  useLayoutEffect(() => {
    if (!art || !canvas.current) return;
    draw(canvas.current, art, card);
  }, [art, card]);
  function update(data: Partial<Design>) {
    setCard((old) => ({ ...old, ...data }));
    setStatus("");
  }
  function open() {
    if (!canvas.current || !enlarged.current || !art) return;
    enlarged.current.getContext("2d")?.drawImage(canvas.current, 0, 0);
    preview.current?.showModal();
  }
  function download(e: FormEvent) {
    e.preventDefault();
    if (!card.message.trim()) {
      setStatus("Viết lời nhắn để hoàn thành tấm thiệp.");
      return;
    }
    if (!art || !canvas.current) return;
    const a = document.createElement("a");
    a.download = "hiep-nguyen-" + papers[card.choice].file + ".png";
    a.href = canvas.current.toDataURL("image/png");
    a.click();
    setStatus("Đã tạo ảnh PNG 1800 × 1260 để bạn gửi cho người thương.");
  }
  const description = [card.to && "Gửi " + card.to, card.message, card.from]
    .filter(Boolean)
    .join(". ");
  return (
    <section className="card-desk">
      <header>
        <h1>
          Thiệp <em>yêu thương.</em>
        </h1>
        <p>Chọn một bức tranh, viết một lời nhắn rồi tải thiệp về máy.</p>
      </header>
      <div className="card-view">
        <button
          className="card-print"
          disabled={!art}
          aria-label="Xem thiệp lớn"
          onClick={open}
        >
          <canvas
            width={width}
            height={height}
            role="img"
            aria-label={description}
            ref={canvas}
          />
          <span>
            <Maximize2 size={18} />
          </span>
        </button>
        {problem && (
          <p className="quiet-error" role="alert">
            {problem}{" "}
            <button
              type="button"
              onClick={() => {
                setAttempt((n) => n + 1);
                setProblem("");
              }}
            >
              Thử lại
            </button>
          </p>
        )}
        <div className="design-options" role="group" aria-label="Chọn tranh">
          {papers.map(({ file, name }, i) => (
            <button
              type="button"
              key={file}
              aria-pressed={card.choice === i}
              onClick={() => update({ choice: i })}
            >
              <i style={{ backgroundImage: "url(/paper/" + file + ".webp)" }}>
                {card.choice === i && <Check size={19} strokeWidth={3} />}
              </i>
              {name}
            </button>
          ))}
        </div>
      </div>
      <form onSubmit={download} className="paper-fields">
        <label>
          Người nhận
          <input
            maxLength={32}
            placeholder="Tên người bạn muốn gửi"
            value={card.to}
            onChange={(e) => update({ to: e.target.value })}
          />
        </label>
        <div>
          <div className="field-end">
            <label htmlFor="wish">Lời nhắn</label>
            <small>{card.message.length}/200</small>
          </div>
          <textarea
            id="wish"
            rows={4}
            required
            value={card.message}
            onChange={(e) => update({ message: e.target.value })}
            maxLength={200}
            placeholder="Một điều mình muốn nói…"
            onInvalid={(e) =>
              e.currentTarget.setCustomValidity(
                "Hãy viết vài dòng cho người nhận.",
              )
            }
            onInput={(e) => e.currentTarget.setCustomValidity("")}
          />
          <button
            type="button"
            className="faint-action swap-wish"
            onClick={() => {
              const i = (sample + 1) % wishes.length;
              setSample(i);
              update({ message: wishes[i] });
            }}
          >
            <Shuffle size={14} />
            Đổi lời mẫu
          </button>
        </div>
        <label>
          Ký tên
          <input
            maxLength={32}
            placeholder="Tên bạn"
            value={card.from}
            onChange={(e) => update({ from: e.target.value })}
          />
        </label>
        <div className="flex-tools">
          <button className="ink-action" disabled={!art}>
            <Download size={18} />
            Tải thiệp PNG
          </button>
          <button
            className="faint-action"
            type="button"
            onClick={open}
            disabled={!art}
          >
            <Maximize2 size={15} /> Xem lớn
          </button>
        </div>
        <p role="status">
          {status || "Lời nhắn và ảnh được tạo ngay trên thiết bị của bạn."}
        </p>
      </form>
      <dialog
        className="full-post"
        ref={preview}
        aria-label="Xem thiệp"
        onClick={(e) => {
          if (e.target === preview.current) preview.current.close();
        }}
      >
        <button
          type="button"
          aria-label="Đóng"
          onClick={() => preview.current?.close()}
        >
          <X size={25} />
        </button>
        <canvas
          ref={enlarged}
          width={width}
          height={height}
          role="img"
          aria-label={description}
        />
      </dialog>
    </section>
  );
}
