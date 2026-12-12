import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright-core";

const origin = process.env.TEST_ORIGIN || "http://127.0.0.1:3135";
const topic = {
  title: "Bình an cho gia đình",
  room_code: "BINH24",
  description: "Cùng cầu nguyện mỗi ngày.",
  topic_members: [{ count: 1 }],
  prayer_logs: [{ count: 4 }],
};

async function fixture(
  t,
  { webgl = true, mobile = false, reduced = false, suspendAudio = false } = {},
) {
  const browser = await chromium.launch({
    channel: process.env.TEST_BROWSER || "chrome",
    args: webgl ? [] : ["--disable-webgl"],
  });
  const ctx = await browser.newContext({
    locale: "vi-VN",
    reducedMotion: reduced ? "reduce" : "no-preference",
    viewport: mobile
      ? { width: 320, height: 720 }
      : { width: 1280, height: 800 },
    isMobile: mobile,
    hasTouch: mobile,
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (/shader error|validation error|GL_INVALID/i.test(m.text()))
      errors.push(m.text());
  });
  t.after(async () => {
    await browser.close();
    assert.deepEqual(errors, []);
  });
  // This suite checks browser semantics without creating database records.
  let prayers = 0;
  await ctx.routeWebSocket("**/realtime/**", () => {});
  await ctx.route("**/api", (route) => {
    const { action } = route.request().postDataJSON();
    const nickname = "Minh Châu";
    if (action === "pray") prayers++;
    const json = {
      login: { nickname, token: "offline-fixture" },
      list: [topic],
      room: {
        ...topic,
        id: "00000000-0000-0000-0000-000000000000",
        total: 4 + prayers,
        members: [{ id: "one", nickname, today: prayers, total: 4 + prayers }],
        logs: [],
        resetMs: 3600000,
      },
      pray: { ok: true },
    }[action];
    return route.fulfill({
      status: json ? 200 : 400,
      json: json ?? { error: "Yêu cầu không hợp lệ." },
    });
  });
  if (suspendAudio) {
    // A deterministic suspended context also exercises the policy path on
    // test browsers that allow autoplay for all origins.
    await page.addInitScript(() => {
      const Base = window.AudioContext;
      window.AudioContext = class extends Base {
        constructor(...args) {
          super(...args);
          void this.suspend();
        }
      };
    });
  }
  await page.goto(origin + "/chu-de");
  await page.waitForSelector(".entry");
  async function signIn() {
    await page.fill("#username", "minhchau");
    await page.fill("#password", "offline-fixture");
    await page.locator(".entry .gold").click();
    await page.waitForSelector(".enter-room");
  }
  return { page, signIn, prayers: () => prayers };
}
const stage = ".night-sky[data-ready] canvas";
async function drag(page) {
  const { x, y, width, height } = await page.locator(".lamp-hit").boundingBox();
  await page.mouse.move(x + width * 0.4, y + height * 0.5);
  await page.mouse.down();
  await page.mouse.move(x + width * 0.87, y + height * 0.48, { steps: 9 });
  await page.mouse.up();
  await page.waitForSelector(".night-sky[data-explored]");
}

test("Xem thử, xoay đèn, đổi cảnh và gửi một lượt bằng bàn phím", async (t) => {
  const { page, signIn, prayers } = await fixture(t);
  await page.waitForSelector(stage);
  await page.locator(".turn-lamp").click();
  await page.waitForSelector("[data-releasing]");
  assert.equal(prayers(), 0);
  await signIn();
  await page.waitForSelector(stage);
  await drag(page);
  assert.equal(new URL(page.url()).pathname, "/chu-de");
  await page.locator(".sky-mode").click();
  await page.locator(".lamp-hit").click();
  await page.waitForSelector(".pray-btn");
  await page.waitForSelector(stage);
  assert.equal(
    await page.locator(".night-sky").getAttribute("data-night"),
    "true",
  );
  assert.equal(await page.locator("canvas").count(), 1);
  await drag(page);
  await page.locator(".lamp-hit").press("ArrowLeft");
  assert.equal(prayers(), 0);
  await page.locator(".lamp-hit").press("Enter");
  await page.waitForSelector("[data-releasing]");
  await page.waitForFunction(
    () => document.querySelector(".metrics strong")?.textContent === "5",
  );
  assert.ok(await page.locator(".pray-btn").isDisabled());
  assert.equal(prayers(), 1);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator("[data-releasing]").waitFor({ state: "detached" });
  await page.locator(".focus-btn").click();
  assert.equal(await page.locator(".community").isVisible(), false);
  await page.keyboard.press("Escape");
  await page.waitForSelector(".community");
});
test("Chạm trên điện thoại vẫn hoạt động khi thiếu WebGL", async (t) => {
  const { page, signIn, prayers } = await fixture(t, {
    webgl: false,
    mobile: true,
  });
  await signIn();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.locator(".lamp-hit").tap();
  await page.waitForSelector(".pray-btn");
  assert.equal(await page.locator(stage).count(), 0);
  await page.locator(".lamp-hit").tap();
  await page.waitForFunction(
    () => document.querySelector(".metrics strong")?.textContent === "5",
  );
  assert.equal(prayers(), 1);
});

test("Bật hiệu ứng riêng cho trang khi thiết bị yêu cầu giảm chuyển động", async (t) => {
  const { page, signIn, prayers } = await fixture(t, { reduced: true });
  const control = page.getByRole("switch", { name: "Hiệu ứng chuyển động" });
  const moving = async () => {
    const screen = page.locator(stage);
    const first = await screen.screenshot();
    await delay(350);
    return !first.equals(await screen.screenshot());
  };
  await page.waitForSelector(stage);
  assert.equal(await control.isChecked(), false);
  assert.equal(await moving(), false);
  await control.click();
  assert.equal(await control.isChecked(), true);
  assert.equal(await moving(), true);
  await signIn();
  await page.locator(".enter-room").click();
  await page.waitForSelector(".pray-btn");
  await page.reload();
  await page.waitForSelector(".pray-btn");
  await page.waitForSelector(stage);
  assert.ok(
    await page.evaluate(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
  );
  assert.equal(await control.isChecked(), true);
  assert.equal(prayers(), 0);
  assert.ok(await moving());
  await page.locator(".pray-btn").click();
  await page.waitForSelector("[data-releasing]");
  assert.equal(prayers(), 1);
  await control.click();
  await page.locator("[data-releasing]").waitFor({ state: "detached" });
  assert.equal(await control.isChecked(), false);
  assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.waitForSelector('.shell[data-motion="full"]');
});
test("Bình an chờ thao tác khi trình duyệt chặn phát nhạc, ghi nhớ lệnh tạm dừng", async (t) => {
  const { page } = await fixture(t, { suspendAudio: true, mobile: true });
  await page.waitForSelector(stage);
  const selected = page
    .locator(".player button")
    .last()
    .locator("span")
    .first();
  assert.equal(await selected.textContent(), "Bình an");
  const play = page.getByRole("button", { name: "Phát nhạc nền", exact: true });
  const pause = page.getByRole("button", {
    name: "Tạm dừng nhạc",
    exact: true,
  });
  await play.waitFor();
  await page.locator(".sky-mode").tap();
  await pause.waitFor();
  await pause.tap();
  await play.waitFor();
  await page.reload();
  await page.waitForSelector(stage);
  await page.locator(".sky-mode").tap();
  await delay(300);
  assert.ok(await play.isVisible());
  await page.locator(".player button").last().tap();
  await page.locator(".sound-list button").last().tap();
  await pause.waitFor();
  assert.equal(await selected.textContent(), "Mưa đêm");
});
