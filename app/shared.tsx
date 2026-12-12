export type Session = { token: string; nickname: string };
export const sessionKey = "hiep-nguyen:session:v2";
// Keep the return destination local to this tab and account.
function roomKey(token: string) {
  return "hiep-nguyen:room:" + token.split(".")[0];
}
export function lastRoom(token: string) {
  try {
    return sessionStorage.getItem(roomKey(token));
  } catch {
    return null;
  }
}
export function rememberRoom(token: string, code: string) {
  try {
    sessionStorage.setItem(roomKey(token), code);
  } catch {
    // The newest membership is a usable fallback without tab storage.
  }
}
export function remember(session: Session | null) {
  try {
    if (session) localStorage.setItem(sessionKey, JSON.stringify(session));
    else localStorage.removeItem(sessionKey);
  } catch {
    throw new Error("Hãy cho phép trình duyệt lưu dữ liệu để tiếp tục.");
  }
  window.dispatchEvent(new Event("storage"));
}
export async function api<T>(
  action: string,
  token: string,
  params: Record<string, unknown> = {},
): Promise<T> {
  let response;
  try {
    response = await fetch("/api", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify({ action, ...params }),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Error("Không thể kết nối. Hãy kiểm tra mạng và thử lại.");
  }
  if (
    token &&
    response.status === 401 &&
    JSON.parse(localStorage.getItem(sessionKey) ?? "null")?.token === token
  )
    remember(null);
  const result = await response.json().catch(() => null);
  if (!response.ok || !result)
    throw new Error(result?.error || "Chưa thể xử lý. Vui lòng thử lại.");
  return result;
}
export function Alert({ message }: { message: string }) {
  return message ? (
    <p role="alert" className="text-rose-300 my-2 text-sm">
      {message}
    </p>
  ) : null;
}
