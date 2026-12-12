import test from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY);
async function api(action, token, fields = {}, status = 200) {
  const r = await fetch(
    (process.env.TEST_ORIGIN || "http://127.0.0.1:3135") + "/api",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      body: JSON.stringify({ action, ...fields }),
    },
  );
  assert.equal(r.status, status, action + " returned " + r.status);
  return r.json();
}
test("Phòng riêng, Realtime, lượt trong ngày và giới hạn tần suất", async (t) => {
  const name = "Ánh " + randomUUID().slice(0, 16),
    guest = "Bình " + randomUUID().slice(0, 16);
  const passcode = randomUUID();
  const ids = [];
  t.after(async () => {
    await anon.removeAllChannels();
    if (ids.length) {
      await admin
        .from("topics")
        .delete()
        .eq("created_by", ids[0])
        .throwOnError();
      await admin.from("users").delete().in("id", ids).throwOnError();
    }
  });
  const { token: a } = await api("login", "", { username: "  " + name + " " });
  ids.push(a.split(".")[0]);
  const { token: b } = await api("login", "", { username: guest });
  ids.push(b.split(".")[0]);
  assert.equal(
    (await api("login", "", { username: name.toLowerCase() })).username,
    name,
  );
  await api("list", a + "x", {}, 401);
  const { code } = await api("create", a, { title: "Kiểm thử", passcode });
  const rooms = await api("list", a);
  assert.equal(rooms[0].room_code, code);
  assert.equal(rooms[0].topic_members[0].count, 1);
  assert.ok(!JSON.stringify(rooms).includes("passcode"));
  await api("join", b, { code, passcode: "sai" }, 403);
  await api("room", b, { code }, 403);
  await api("pray", b, { code }, 403);
  const room = await api("room", a, { code });
  assert.ok(!("passcode" in room));
  assert.ok((await anon.from("topics").select("*")).error);
  assert.ok((await anon.from("prayer_logs").select("*")).error);
  let signals = 0;
  const channel = anon
    .channel("room:" + room.id)
    .on("broadcast", { event: "refresh" }, () => signals++);
  await new Promise((resolve, reject) =>
    channel.subscribe((status) =>
      status === "SUBSCRIBED" ? resolve() : reject(new Error(status)),
    ),
  );
  await api("join", b, { code: code.toLowerCase(), passcode });
  await api("join", b, { code, passcode });
  await api("pray", b, { code, note: "Bình an" });
  await api("pray", b, { code }, 429);
  await delay(600);
  assert.ok(signals >= 2, "Chưa nhận đủ hai thông báo Realtime");
  const updated = await api("room", a, { code });
  assert.equal(updated.members.length, 2);
  assert.equal(updated.logs[0].note, "Bình an");
  assert.equal(updated.members[0].username, guest);
  assert.equal(updated.members[0].today, 1);
  assert.equal(updated.total, 1);
  const now = Date.parse(updated.logs[0].created_at);
  const offset = 7 * 3600000;
  const midnight = Math.floor((now + offset) / 86400000) * 86400000 - offset;
  assert.ok(Math.abs(midnight + 86400000 - now - updated.resetMs) < 30000);
  await admin
    .from("prayer_logs")
    .insert(
      Array.from({ length: 22 }, (_, i) => ({
        topic_id: room.id,
        user_id: ids[0],
        created_at: new Date(midnight - 1 - i * 4000).toISOString(),
      })),
    )
    .throwOnError();
  const final = await api("room", a, { code });
  assert.equal(final.logs.length, 20);
  assert.equal(final.members[0].today, 0);
  assert.equal(final.members[0].total, 22);
  assert.equal(final.total, 23);
  const parallel = await Promise.allSettled([
    api("pray", a, { code }),
    api("pray", a, { code }),
  ]);
  assert.equal(parallel.filter((p) => p.status === "fulfilled").length, 1);
  assert.equal((await api("room", a, { code })).total, 24);
});
