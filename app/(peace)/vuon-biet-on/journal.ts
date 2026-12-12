import { useSyncExternalStore } from "react";
import { sessionKey } from "../../shared";

const prefix = "hiep-nguyen:garden:v1:";
export type Entry = { id: string; created: number; text: string; type: number };
function subscribe(change: () => void) {
  window.addEventListener("storage", change);
  window.addEventListener("garden-change", change);
  return () => {
    window.removeEventListener("storage", change);
    window.removeEventListener("garden-change", change);
  };
}
// Keep anonymous notes separate. The name and the session signature are
// intentionally not part of the journal key or its contents.
function journalKey() {
  try {
    const session = JSON.parse(localStorage.getItem(sessionKey) ?? "null");
    const id = session?.token?.includes(".")
      ? session.token.split(".")[0]
      : undefined;
    return prefix + (id || "guest");
  } catch {
    return prefix + "guest";
  }
}
const server = () => undefined;
export function useJournalKey() {
  return useSyncExternalStore(subscribe, journalKey, server);
}

function read(key: string) {
  try {
    return localStorage.getItem(key) ?? "[]";
  } catch {
    return null;
  }
}
export function parseEntries(value: string | null | undefined): Entry[] | null {
  if (value === null) return null;
  try {
    const rows = JSON.parse(value ?? "[]");
    if (
      !Array.isArray(rows) ||
      !rows.every(
        (row) =>
          row &&
          typeof row.id === "string" &&
          typeof row.text === "string" &&
          Number.isFinite(row.created) &&
          row.created > 0 &&
          row.created < 8.64e15 &&
          Number.isInteger(row.type) &&
          row.type >= 0 &&
          row.type < 4,
      )
    )
      return null;
    return rows;
  } catch {
    return null;
  }
}
export function useJournal(key: string) {
  const raw = useSyncExternalStore(subscribe, () => read(key), server);
  function save(entries: Entry[]) {
    if (key !== journalKey() || raw !== read(key))
      return "Vườn vừa thay đổi ở tab khác. Vui lòng xem lại trước khi lưu.";
    try {
      localStorage.setItem(key, JSON.stringify(entries));
    } catch {
      return "Trình duyệt chưa lưu được. Hãy kiểm tra dung lượng hoặc quyền lưu trên máy.";
    }
    window.dispatchEvent(new Event("garden-change"));
    return "";
  }
  return { raw, save };
}
