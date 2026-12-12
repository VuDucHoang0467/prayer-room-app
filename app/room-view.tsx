"use client";
import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  Feather,
  Flame,
  History,
  LoaderCircle,
  Maximize2,
  Minimize2,
  MessageCircle,
  Search,
  Sun,
  UsersRound,
  X,
  ArrowLeft,
  UserRoundPlus,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { api, Alert, rememberRoom } from "./shared";
import { Avatar } from "./avatar";
import { useMusic } from "./music";
import { Sky, useRitual } from "./lantern";
import { Invite } from "./invite";

// One browser client per tab. A quick return to the same room must wait for
// the old channel to leave before subscribing to that room again.
function createRoomClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
let roomClient: ReturnType<typeof createRoomClient> | undefined;
const leaving = new Map<string, Promise<unknown>>();

type Snapshot = {
  id: string;
  title: string;
  description: string | null;
  resetMs: number;
  total: number;
  members: { id: string; nickname: string; today: number; total: number }[];
  logs: {
    id: string;
    nickname: string;
    note: string | null;
    created_at: string;
  }[];
};

const zone = "Asia/Ho_Chi_Minh";
const clock = new Intl.DateTimeFormat("vi-VN", {
  timeZone: zone,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const calendar = new Intl.DateTimeFormat("vi-VN", {
  timeZone: zone,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});
const count = (n: number) => n.toLocaleString("vi-VN");
function Time({ value, now }: { value: string; now: number }) {
  const date = new Date(value);
  const minutes = Math.max(0, Math.floor((now - date.getTime()) / 60000));
  const day = calendar.format(date);
  const exact = day + " · " + clock.format(date);
  const text =
    minutes === 0
      ? "Vừa xong"
      : minutes < 60
        ? minutes + " phút trước"
        : day === calendar.format(now)
          ? clock.format(date)
          : day === calendar.format(now - 86400000)
            ? "Hôm qua · " + clock.format(date)
            : exact;
  return (
    <time title={exact} dateTime={value}>
      {text}
    </time>
  );
}

function PrayerHero({
  room,
  token,
  code,
  online,
  loadError,
  refresh,
  focus,
  toggle,
}: {
  room: Snapshot | undefined;
  loadError: string;
  token: string;
  code: string;
  online: boolean;
  refresh: () => void;
  focus: boolean;
  toggle: () => void;
}) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [left, setLeft] = useState(0);
  const { chime } = useMusic();
  useEffect(() => {
    if (!left) return;
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);
  async function pray(event: FormEvent) {
    event.preventDefault();
    if (left || busy) return;
    setBusy(true);
    setError("");
    try {
      await api("pray", token, { code, note });
      setLeft(3);
      setNote("");
      refresh();
    } catch (e) {
      setError((e as Error).message);
      return;
    } finally {
      setBusy(false);
    }
    chime();
  }
  const scope = useRitual(room?.total, focus);
  if (!room)
    return (
      <section
        ref={scope}
        className="sanctuary ritual"
        aria-label="Phòng cầu nguyện"
      >
        <Sky />
        <div className="hero-content">
          {loadError ? (
            <>
              <Alert message={loadError} />
              <Link
                className="outline w-fit"
                href={"/join/" + encodeURIComponent(code)}
              >
                <UserRoundPlus size={17} /> Tham gia phòng
              </Link>
            </>
          ) : (
            <div className="waiting" role="status">
              <LoaderCircle size={21} className="animate-spin" /> Đang mở phòng…
            </div>
          )}
        </div>
      </section>
    );
  const today = room.members.reduce((sum, m) => sum + m.today, 0);
  return (
    <section
      ref={scope}
      className={"sanctuary ritual" + (left ? " lit" : "")}
      aria-label="Phòng cầu nguyện"
    >
      <Sky
        action="pray"
        disabled={busy || !!left}
        code={code}
        total={room.total}
        focus={focus}
      />
      <button
        className="focus-btn"
        type="button"
        aria-label={focus ? "Thoát chế độ tĩnh tâm" : "Chế độ tĩnh tâm"}
        title={focus ? "Thoát chế độ tĩnh tâm" : "Chế độ tĩnh tâm"}
        onClick={toggle}
      >
        {focus ? <Minimize2 /> : <Maximize2 />}
      </button>
      <div className="hero-content scene-enter">
        <Invite code={code} online={online} />
        <h1>{room.title}</h1>
        {room.description && <p className="description">{room.description}</p>}
        <form id="candle-form" className="composer" onSubmit={pray}>
          <div className="with-icon">
            <Feather size={18} />
            <input
              aria-label="Lời nhắn ngắn (tuỳ chọn)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={busy}
              placeholder="Gửi lời nhắn (tuỳ chọn)"
              maxLength={240}
            />
            {note && (
              <button
                aria-label="Xóa lời nhắn"
                onClick={() => setNote("")}
                type="button"
              >
                <X size={17} />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="gold pray-btn"
            disabled={busy || !!left}
          >
            {busy ? (
              <>
                <LoaderCircle size={20} className="animate-spin" />
                Đang thắp nến…
              </>
            ) : left ? (
              <>
                <Check size={20} />
                Đã thắp nến · {left}s
              </>
            ) : (
              <>
                <Flame size={21} fill="currentColor" />
                Thắp nến cầu nguyện
              </>
            )}
          </button>
        </form>
        <Alert message={error || loadError} />
      </div>
      <div className="room-foot scene-enter">
        <div className="metrics" aria-live="polite">
          <div>
            <Flame />
            <strong key={room.total}>{count(room.total)}</strong>
            <span>lượt cầu nguyện</span>
          </div>
          <div>
            <Sun />
            <strong key={today}>{count(today)}</strong>
            <span>hôm nay</span>
          </div>
          <div>
            <UsersRound />
            <strong>{room.members.length}</strong>
            <span>thành viên</span>
          </div>
        </div>
        <a
          href="#community"
          onClick={(e) => {
            e.preventDefault();
            document.getElementById("community")?.scrollIntoView({
              behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                ? "instant"
                : "smooth",
            });
          }}
        >
          Hoạt động nhóm <ArrowDown size={16} />
        </a>
      </div>
    </section>
  );
}

function Activity({ logs }: { logs: Snapshot["logs"] }) {
  const [notes, setNotes] = useState(false);
  const [limit, setLimit] = useState(5);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = setInterval(tick, 15000);
    window.addEventListener("focus", tick);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", tick);
    };
  }, []);
  const visible = logs.filter((log) => !notes || log.note);
  return (
    <section className="panel activity">
      <div className="section-heading">
        <h2>
          <History />
          Hoạt động gần đây
        </h2>
        <div className="segmented" aria-label="Lọc hoạt động">
          <button
            aria-pressed={!notes}
            onClick={() => {
              setNotes(false);
              setLimit(5);
            }}
          >
            Tất cả
          </button>
          <button
            aria-pressed={notes}
            onClick={() => {
              setNotes(true);
              setLimit(5);
            }}
          >
            <MessageCircle size={14} />
            Lời nhắn
          </button>
        </div>
      </div>
      {visible.length === 0 ? (
        <div className="quiet">
          {notes ? <MessageCircle /> : <Flame />}
          <p>
            {notes
              ? "Chưa có lời nhắn trong các lượt gần đây."
              : "Hãy thắp ngọn nến đầu tiên cho chủ đề này."}
          </p>
        </div>
      ) : (
        <ul className="timeline">
          {visible.slice(0, limit).map((log) => (
            <li key={log.id}>
              <div className="portrait">
                <Avatar name={log.nickname} />
                <Flame size={14} fill="currentColor" />
              </div>
              <div className="entry-text">
                <div>
                  <strong>{log.nickname}</strong> <span>đã thắp nến</span>
                </div>
                {log.note && <p>{log.note}</p>}
              </div>
              <Time value={log.created_at} now={now} />
            </li>
          ))}
        </ul>
      )}
      {visible.length > limit && (
        <button className="more" onClick={() => setLimit(limit + 5)}>
          Xem thêm <ChevronDown size={16} />
        </button>
      )}
    </section>
  );
}
function Members({
  members,
  me,
}: {
  members: Snapshot["members"];
  me: string;
}) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ field: "today" | "total"; desc: boolean }>(
    { field: "total", desc: true },
  );
  const filtered = members
    .filter((m) =>
      m.nickname.toLowerCase().includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => (b[sort.field] - a[sort.field]) * (sort.desc ? 1 : -1));
  return (
    <section className="panel members">
      <div className="section-heading">
        <h2>
          <UsersRound />
          Thành viên <span className="count">{members.length}</span>
        </h2>
      </div>
      {(members.length > 5 || query) && (
        <div className="with-icon find-member">
          <Search size={17} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm thành viên"
            aria-label="Tìm thành viên"
          />
        </div>
      )}
      <table>
        <thead>
          <tr>
            <th>Tên hiển thị</th>
            {(["today", "total"] as const).map((field) => (
              <th
                key={field}
                aria-sort={
                  sort.field !== field
                    ? "none"
                    : sort.desc
                      ? "descending"
                      : "ascending"
                }
              >
                <button
                  onClick={() =>
                    setSort({ field, desc: field !== sort.field || !sort.desc })
                  }
                >
                  {field === "today" ? "Hôm nay" : "Tổng cộng"}
                  {sort.field === field &&
                    (sort.desc ? <ArrowDown /> : <ArrowUp />)}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filtered.map((m) => (
            <tr key={m.id}>
              <td>
                <div>
                  <Avatar name={m.nickname} />
                  <span>
                    {m.nickname}
                    {m.id === me && <small> (Bạn)</small>}
                  </span>
                </div>
              </td>
              <td>{count(m.today)}</td>
              <td>
                <strong>{count(m.total)}</strong>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!filtered.length && (
        <p className="p-4 text-sm">Không tìm thấy thành viên.</p>
      )}
    </section>
  );
}

export default function Room({ code, token }: { code: string; token: string }) {
  const [focus, setFocus] = useState(false);
  const [tab, setTab] = useState("feed");
  useEffect(() => {
    if (!focus) return;
    const exit = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFocus(false);
    };
    window.addEventListener("keydown", exit);
    return () => window.removeEventListener("keydown", exit);
  }, [focus]);
  function toggle() {
    setFocus((v) => !v);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  const [room, setRoom] = useState<Snapshot>();
  const [error, setError] = useState("");
  const [online, setOnline] = useState(false);
  const sequence = useRef(0);
  const refresh = useCallback(async () => {
    const seq = ++sequence.current;
    try {
      const data = await api<Snapshot>("room", token, { code });
      if (seq === sequence.current) {
        setRoom(data);
        setError("");
      }
    } catch (e) {
      if (seq === sequence.current) setError((e as Error).message);
    }
  }, [token, code]);
  const id = room?.id;
  useEffect(() => {
    if (id) rememberRoom(token, code);
  }, [id, token, code]);
  useEffect(() => {
    const load = () => {
      if (!document.hidden) void refresh();
    };
    const initial = setTimeout(load, 0);
    window.addEventListener("focus", load);
    document.addEventListener("visibilitychange", load);
    const poll = setInterval(load, online ? 60000 : 8000);
    return () => {
      clearTimeout(initial);
      clearInterval(poll);
      window.removeEventListener("focus", load);
      document.removeEventListener("visibilitychange", load);
    };
  }, [refresh, online]);
  useEffect(() => {
    if (!room) return;
    const midnight = setTimeout(refresh, room.resetMs + 50);
    return () => clearTimeout(midnight);
  }, [room, refresh]);
  useEffect(() => {
    if (!id) return;
    const db = (roomClient ??= createRoomClient());
    let closed = false;
    let timer: ReturnType<typeof setTimeout>;
    let channel: ReturnType<typeof db.channel> | undefined;
    async function connect(roomId: string) {
      await leaving.get(roomId);
      if (closed) return;
      channel = db
        .channel("room:" + roomId)
        .on("broadcast", { event: "refresh" }, () => {
          if (closed) return;
          clearTimeout(timer);
          timer = setTimeout(refresh, 100);
        })
        .subscribe((status) => {
          if (!closed) setOnline(status === "SUBSCRIBED");
        });
    }
    void connect(id);
    return () => {
      closed = true;
      clearTimeout(timer);
      if (channel) {
        leaving.set(
          id,
          db.removeChannel(channel).finally(() => leaving.delete(id)),
        );
      }
    };
  }, [id, refresh]);

  return (
    <main className={"container-main room-page" + (focus ? " focused" : "")}>
      <div className="mobile-back">
        <Link className="small" href="/">
          <ArrowLeft size={16} />
          Chủ đề của tôi
        </Link>
      </div>
      <PrayerHero
        {...{ room, token, code, refresh, focus, toggle }}
        online={online && !error}
        loadError={error}
      />
      {room && (
        <div id="community" className="community" data-tab={tab}>
          <div className="mobile-tabs">
            <button
              aria-pressed={tab === "feed"}
              onClick={() => setTab("feed")}
            >
              <History size={17} />
              Hoạt động
            </button>
            <button
              aria-pressed={tab === "members"}
              onClick={() => setTab("members")}
            >
              <UsersRound size={17} />
              Thành viên ({room.members.length})
            </button>
          </div>
          <Activity logs={room.logs} />
          <Members members={room.members} me={token.split(".")[0]} />
        </div>
      )}
    </main>
  );
}
