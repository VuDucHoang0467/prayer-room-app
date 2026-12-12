"use client";
import { useMemo, useState, useRef, type FormEvent } from "react";
import {
  ChevronRight,
  ChevronLeft,
  PenLine,
  Trash2,
  Shuffle,
  LockKeyhole,
  Sprout,
  Plus,
  Check,
} from "lucide-react";
import { useMusic } from "../../music";
import { useMotion } from "../../sky/motion";
import { Bloom } from "./bloom";
import { parseEntries, useJournal, useJournalKey, type Entry } from "./journal";

// Each spread has nine permanent planting spots, far enough apart to tap.
const spots = [
  [51, 59, 1.09],
  [28, 47, 0.9],
  [70, 44, 0.88],
  [37, 72, 1.04],
  [77, 63, 1.07],
  [47, 39, 0.85],
  [60, 79, 1.16],
  [18, 64, 0.89],
  [87, 48, 0.8],
];
const prompts = [
  "Hôm nay, điều nhỏ bé nào khiến bạn mỉm cười?",
  "Có ai vừa làm một điều tử tế cho bạn?",
  "Khoảnh khắc nào bạn muốn giữ lại từ hôm nay?",
  "Bạn thấy biết ơn điều gì ở chính mình?",
];
const dateFormat = new Intl.DateTimeFormat("vi-VN", {
  month: "long",
  day: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
function createEntry(text: string, count: number): Entry {
  return {
    text,
    created: Date.now(),
    type: count % 4,
    id: crypto.randomUUID(),
  };
}
export default function Garden() {
  const journal = useJournalKey();
  return journal ? (
    <Plot key={journal} storage={journal} />
  ) : (
    <div className="plot" aria-busy="true">
      <h1>
        Vườn <em>biết ơn.</em>
      </h1>
      <div className="field-art" />
    </div>
  );
}

function Plot({ storage }: { storage: string }) {
  const { raw, save } = useJournal(storage);
  const entries = useMemo(() => parseEntries(raw), [raw]);
  const [selected, setSelected] = useState<string>();
  const [writing, setWriting] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [draft, setDraft] = useState("");
  const [revision, setRevision] = useState("");
  const [question, setQuestion] = useState(0);
  const [page, setPage] = useState<number>();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const { chime } = useMusic();
  const motion = useMotion();
  const writingArea = useRef<HTMLTextAreaElement>(null);
  const current = entries?.find((e) => e.id === selected);
  const count = entries?.length ?? 0;
  const total = Math.max(Math.ceil(count / spots.length), 1);
  const view = Math.min(page ?? total - 1, total - 1);
  const detail = !!current && !writing;
  const start = view * spots.length;
  const pageEntries = entries?.slice(start, start + spots.length) ?? [];
  function focusField() {
    requestAnimationFrame(() =>
      writingArea.current?.focus({ preventScroll: true }),
    );
  }
  function pick(id?: string) {
    setSelected(id);
    setWriting(false);
    setRemoving(false);
    setError("");
    setSaved("");
    if (!id) focusField();
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!entries) return;
    const text = (writing ? revision : draft).trim();
    if (!text) {
      setError("Viết một dòng trước khi trồng hoa nhé.");
      focusField();
      return;
    }
    if (writing && !current) {
      setError("Ghi chú này vừa bị xóa ở tab khác.");
      return;
    }
    const next: Entry = current
      ? { ...current, text }
      : createEntry(text, count);
    const result = save(
      current
        ? entries.map((entry) => (entry.id === next.id ? next : entry))
        : [...entries, next],
    );
    if (result) {
      setError(result);
      return;
    }
    if (!current) setPage(undefined);
    pick(next.id);
    setSaved(current ? "Đã lưu thay đổi." : "Một bông hoa vừa nở.");
    if (!current) setDraft("");
    chime();
  }
  function remove() {
    if (!current || !entries) return;
    const result = save(entries.filter((entry) => entry.id !== current.id));
    if (result) return setError(result);
    pick();
    setSaved("Đã xóa ghi chú và bông hoa.");
  }
  function turn(n: number) {
    setPage(n);
    pick(entries?.[n * spots.length]?.id);
  }
  return (
    <section className="plot">
      <div className="garden-copy">
        <h1>
          Vườn <em>biết ơn.</em>
        </h1>
        <p>Mỗi điều bạn ghi lại sẽ nở thành một bông hoa.</p>
        {entries === null ? (
          <p className="quiet-error" role="alert">
            Chưa thể đọc khu vườn này. Hãy kiểm tra quyền lưu dữ liệu của trình
            duyệt.
          </p>
        ) : detail ? (
          <article className="memory">
            <time dateTime={new Date(current.created).toISOString()}>
              {dateFormat.format(current.created)}
            </time>
            <blockquote>{current.text}</blockquote>
            {removing ? (
              <div className="remove-entry">
                <p>Xóa vĩnh viễn ghi chú và bông hoa này?</p>
                <div className="flex-tools">
                  <button
                    type="button"
                    className="ink-action"
                    onClick={() => setRemoving(false)}
                  >
                    Giữ lại
                  </button>
                  <button
                    type="button"
                    className="faint-action"
                    onClick={remove}
                  >
                    <Trash2 size={16} />
                    Xác nhận xóa
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex-tools">
                <button
                  type="button"
                  className="ink-action"
                  onClick={() => pick()}
                >
                  <Plus size={18} />
                  Trồng thêm
                </button>
                <button
                  className="faint-action"
                  onClick={() => {
                    setWriting(true);
                    setRevision(current.text);
                    setSaved("");
                    focusField();
                  }}
                >
                  <PenLine size={15} />
                  Sửa
                </button>
                <button
                  className="faint-action"
                  onClick={() => {
                    setRemoving(true);
                    setSaved("");
                  }}
                >
                  <Trash2 size={16} />
                  Xóa
                </button>
              </div>
            )}
          </article>
        ) : (
          <form className="plant-note" onSubmit={submit}>
            <div className="field-end">
              <label htmlFor="memory">
                {writing ? "Sửa ghi chú" : "Điều mình biết ơn"}
              </label>
              <small>{(writing ? revision : draft).length}/280</small>
            </div>
            <textarea
              ref={writingArea}
              id="memory"
              value={writing ? revision : draft}
              onChange={(e) => {
                (writing ? setRevision : setDraft)(e.target.value);
                setSaved("");
                setError("");
              }}
              rows={4}
              maxLength={280}
              placeholder={prompts[question]}
            />
            <div className="flex-tools">
              <button className="ink-action" disabled={raw === undefined}>
                {writing ? (
                  <>
                    <Check size={17} />
                    Lưu thay đổi
                  </>
                ) : (
                  <>
                    <Sprout size={19} />
                    Trồng hoa
                  </>
                )}
              </button>
              {writing ? (
                <button
                  className="faint-action"
                  type="button"
                  onClick={() => pick(current?.id)}
                >
                  Hủy
                </button>
              ) : (
                <button
                  className="faint-action"
                  type="button"
                  onClick={() => {
                    setQuestion((question + 1) % prompts.length);
                    focusField();
                  }}
                >
                  <Shuffle size={15} />
                  Đổi gợi ý
                </button>
              )}
            </div>
          </form>
        )}
        {error && (
          <p className="quiet-error" role="alert">
            {error}
          </p>
        )}
        <p className="plot-state" role="status">
          {saved}
        </p>
        <p className="device-hint">
          <LockKeyhole size={15} />
          Chỉ lưu trong trình duyệt này. Người dùng chung trình duyệt có thể đọc
          ghi chú.
        </p>
      </div>
      <div className="landscape">
        <div className="field-art">
          {pageEntries.map((entry, i) => {
            const [x, y, size] = spots[i];
            return (
              <button
                type="button"
                className="plant"
                key={entry.id}
                style={{
                  left: x + "%",
                  top: y + "%",
                  width: size * 15 + "%",
                  zIndex: Math.round(y),
                }}
                aria-pressed={selected === entry.id}
                disabled={writing}
                onClick={() => {
                  pick(entry.id);
                  const area = document.querySelector(".garden-copy");
                  if (area && area.getBoundingClientRect().top < 0)
                    area.scrollIntoView({
                      behavior: motion ? "smooth" : "instant",
                      block: "start",
                    });
                }}
                aria-label={
                  "Đọc bông hoa " +
                  (start + i + 1) +
                  ", " +
                  dateFormat.format(entry.created)
                }
                title={dateFormat.format(entry.created)}
              >
                <span className="stem" data-bloom={motion}>
                  <Bloom type={entry.type} lean={i % 2 ? 1 : -1} />
                </span>
              </button>
            );
          })}
          {count === 0 && entries && (
            <button
              className="plant-first"
              type="button"
              onClick={() => writingArea.current?.focus()}
            >
              <Plus size={25} />
              <span>Trồng bông hoa đầu tiên</span>
            </button>
          )}
        </div>
        <div className="field-end landscape-legend">
          <span>
            {count} bông hoa
            {count > 0 && (
              <span className="flower-hint"> · Chạm vào hoa để đọc lại</span>
            )}
          </span>
          {total > 1 && (
            <div className="flex-tools">
              <button
                disabled={view === 0 || writing}
                onClick={() => turn(view - 1)}
                aria-label="Trang vườn trước"
              >
                <ChevronLeft size={19} />
              </button>
              {view + 1} / {total}
              <button
                disabled={view === total - 1 || writing}
                onClick={() => turn(view + 1)}
                aria-label="Trang vườn sau"
              >
                <ChevronRight size={19} />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
