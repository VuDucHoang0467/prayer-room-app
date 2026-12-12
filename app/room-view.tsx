"use client";
import { createClient } from "@supabase/supabase-js";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Copy,
  Flame,
  History,
  LoaderCircle,
  UsersRound,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { api, Alert } from "./shared";
type Snapshot = {
  id: string;
  title: string;
  description: string | null;
  resetMs: number;
  total: number;
  members: { id: string; username: string; today: number; total: number }[];
  logs: {
    id: string;
    username: string;
    note: string | null;
    created_at: string;
  }[];
};
const format = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  hour: "2-digit",
  minute: "2-digit",
  day: "2-digit",
  month: "2-digit",
});
function Invite({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const [fallback, setFallback] = useState("");
  async function copy() {
    const link = location.origin + "/join/" + code;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setFallback(link);
    }
  }
  return (
    <>
      <div className="invite">
        <span>
          Mã phòng <strong>{code}</strong>
        </span>
        <button className="small" onClick={copy}>
          {copied ? <Check size={16} /> : <Copy size={16} />}
          {copied ? "Đã sao chép" : "Sao chép liên kết mời"}
        </button>
      </div>
      {fallback && (
        <input
          readOnly
          aria-label="Liên kết mời"
          onFocus={(e) => e.target.select()}
          value={fallback}
        />
      )}
    </>
  );
}
function Candle({
  token,
  code,
  total,
  refresh,
}: {
  token: string;
  code: string;
  total: number;
  refresh: () => void;
}) {
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [left, setLeft] = useState(0);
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
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="panel candle" onSubmit={pray}>
      <div className="candle-image" />
      <div aria-live="polite">
        <strong>{total.toLocaleString("vi-VN")}</strong>
        <p>Tổng lượt cầu nguyện</p>
      </div>
      <label className="sr-only" htmlFor="note">
        Lời nhắn ngắn (tuỳ chọn)
      </label>
      <input
        id="note"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        disabled={busy}
        placeholder="Lời nhắn ngắn (tuỳ chọn)"
        maxLength={240}
      />
      <button
        className={"gold w-full " + (left ? "lit" : "")}
        disabled={busy || !!left}
      >
        {busy ? (
          <LoaderCircle className="animate-spin" />
        ) : left ? (
          <>
            <Check /> Đã thắp nến · {left}s
          </>
        ) : (
          <>
            <Flame />
            Thắp nến cầu nguyện
          </>
        )}
      </button>
      <Alert message={error} />
    </form>
  );
}
export default function Room({ code, token }: { code: string; token: string }) {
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
    const db = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    let timer: ReturnType<typeof setTimeout>;
    const channel = db
      .channel("room:" + id)
      .on("broadcast", { event: "refresh" }, () => {
        clearTimeout(timer);
        timer = setTimeout(refresh, 100);
      })
      .subscribe((status) => setOnline(status === "SUBSCRIBED"));
    return () => {
      clearTimeout(timer);
      void db.removeChannel(channel);
    };
  }, [id, refresh]);
  return (
    <main className="container-main">
      <div className="flex justify-between items-center mb-6">
        <Link className="small" href="/">
          <ArrowLeft size={17} />
          Chủ đề của bạn
        </Link>
        {room && (
          <span className="live">
            <i className={online ? "bg-emerald-400" : "bg-amber-400"} />
            {online ? "Trực tuyến" : "Đang đồng bộ"}
          </span>
        )}
      </div>
      <Alert message={error} />
      {!room ? (
        error ? (
          <Link className="outline" href={"/join/" + encodeURIComponent(code)}>
            Tham gia phòng
          </Link>
        ) : (
          <LoaderCircle className="animate-spin mx-auto" />
        )
      ) : (
        <>
          <h1>{room.title}</h1>
          {room.description && (
            <p className="mt-3 whitespace-pre-wrap">{room.description}</p>
          )}
          <Invite code={code} />
          <div className="room-grid">
            <Candle {...{ code, token, refresh }} total={room.total} />
            <div className="grid gap-5 min-w-0">
              <section className="panel">
                <h2>
                  <UsersRound />
                  Thành viên ({room.members.length})
                </h2>
                <table>
                  <thead>
                    <tr>
                      <th>Thành viên</th>
                      <th>Hôm nay</th>
                      <th>Tổng cộng</th>
                    </tr>
                  </thead>
                  <tbody>
                    {room.members.map((m) => (
                      <tr key={m.id}>
                        <td>{m.username}</td>
                        <td>{m.today}</td>
                        <td>{m.total}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
              <section className="panel">
                <h2>
                  <History />
                  Hoạt động gần đây
                </h2>
                {!room.logs.length ? (
                  <p className="mt-4 text-sm">Chưa có lượt cầu nguyện nào.</p>
                ) : (
                  <ul>
                    {room.logs.map((log) => (
                      <li key={log.id}>
                        <Flame size={18} />
                        <div className="flex-1 min-w-0">
                          <strong>{log.username}</strong> đã thắp nến
                          {log.note && <p className="mt-1">{log.note}</p>}
                        </div>
                        <time dateTime={log.created_at}>
                          {format.format(new Date(log.created_at))}
                        </time>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        </>
      )}
    </main>
  );
}
