"use client";
import { useEffect, useState } from "react";
import { Check, Copy, Link2 } from "lucide-react";

export function Invite({ code, online }: { code: string; online?: boolean }) {
  const [copied, setCopied] = useState("");
  const [fallback, setFallback] = useState("");
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(""), 2500);
    return () => clearTimeout(timer);
  }, [copied]);
  async function copy(kind: "code" | "link") {
    const content = kind === "code" ? code : location.origin + "/join/" + code;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(kind);
      setFallback("");
    } catch {
      setCopied("");
      setFallback(content);
    }
  }
  return (
    <>
      <div className="invite">
        {online !== undefined && (
          <span className={"live" + (online ? " online" : "")}>
            <i />
            {online ? "Trực tuyến" : "Đang đồng bộ"}
          </span>
        )}
        <button
          type="button"
          onClick={() => copy("code")}
          title="Sao chép mã phòng"
          aria-label={"Sao chép mã phòng " + code}
        >
          <span>Mã phòng</span> <b>{code}</b>
          {copied === "code" ? <Check /> : <Copy />}
        </button>
        <button
          aria-label={
            copied === "link" ? "Đã sao chép" : "Sao chép liên kết mời"
          }
          className="invite-link"
          type="button"
          title="Sao chép liên kết mời"
          onClick={() => copy("link")}
        >
          {copied === "link" ? (
            <>
              <Check />
              Đã sao chép
            </>
          ) : (
            <>
              <Link2 />
              <span className="invite-long">Sao chép liên kết mời</span>
              <span className="invite-mini">Liên kết mời</span>
            </>
          )}
        </button>
      </div>
      <span role="status" className="sr-only">
        {copied === "code"
          ? "Đã sao chép mã phòng"
          : copied === "link"
            ? "Đã sao chép liên kết mời"
            : ""}
      </span>
      {fallback && (
        <input
          readOnly
          aria-label="Sao chép thủ công"
          onClick={(e) => e.currentTarget.select()}
          onFocus={(e) => e.target.select()}
          value={fallback}
        />
      )}
    </>
  );
}
