import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright-core";

const origin = process.env.TEST_ORIGIN || "http://127.0.0.1:3135";
const button = (p, name) => p.getByRole("button", { name, exact: true });
const phone = { width: 390, height: 844 };
async function open(
  t,
  path,
  { size, webgl = true, reduced = false, clock = false } = {},
) {
  const browser = await chromium.launch({
    channel: process.env.TEST_BROWSER || "chrome",
    args: webgl ? [] : ["--disable-webgl"],
  });
  const page = await browser.newPage({
    viewport: size || { width: 1440, height: 900 },
    locale: "vi-VN",
    hasTouch: !!size,
    isMobile: !!size,
    reducedMotion: reduced ? "reduce" : "no-preference",
  });
  page.setDefaultTimeout(18000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (
      /hydration failed|shader error|GL_INVALID|validation error/i.test(
        m.text(),
      )
    )
      errors.push(m.text().slice(0, 180));
  });
  page.on("response", (r) => {
    if (r.status() >= 400 && r.url().includes("/paper/")) errors.push(r.url());
  });
  t.after(async () => {
    await browser.close();
    assert.deepEqual(errors, []);
  });
  if (clock) await page.clock.install();
  await page.goto(origin + path);
  await page
    .locator('button[role="switch"]')
    .first()
    .waitFor({ state: "attached" });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  return page;
}

async function at(page, n) {
  await page.waitForFunction((i) => {
    const section = document.querySelector(".paper-stage");
    const r = Number(
      document
        .querySelector(".chapter-progress")
        ?.style.getPropertyValue("--read"),
    );
    const el = document.querySelectorAll(".chapter")[i];
    return (
      section?.dataset.chapter === String(i) &&
      Math.abs(r * 3 - i) < 0.03 &&
      getComputedStyle(el).visibility === "visible" &&
      Number(getComputedStyle(el).opacity) > 0.95
    );
  }, n);
}
async function fits(page) {
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  );
}
test("Mở thư, dừng, tiếp tục đến cảnh làng, cuộn ngược và mở thiệp", async (t) => {
  const page = await open(t, "/");
  await page.waitForSelector(".live-paper[data-ready] canvas");
  await at(page, 0);
  await button(page, "Xem câu chuyện").click();
  await at(page, 1);
  await button(page, "Tạm dừng").click();
  const paused = await page.evaluate(() => scrollY);
  await delay(500);
  assert.equal(await page.evaluate(() => scrollY), paused);
  await button(page, "Xem tiếp").click();
  await at(page, 2);
  await at(page, 3);
  await page.getByRole("link", { name: "Viết một tấm thiệp" }).waitFor();
  assert.ok(Math.abs((await page.locator(".village").boundingBox()).y) < 1);
  await page.keyboard.press("ArrowLeft");
  await at(page, 2);
  await page.mouse.wheel(0, -5000);
  await at(page, 0);
  await button(page, "Chương 4. Đường về").click();
  await at(page, 3);
  await page.getByRole("link", { name: "Viết một tấm thiệp" }).click();
  await page.waitForSelector("#wish");
  await fits(page);
  assert.equal(await page.locator(".live-paper canvas").count(), 0);
});
test("Điện thoại thiếu WebGL, giảm chuyển động, lối tắt và phòng cũ", async (t) => {
  const page = await open(t, "/", {
    size: { width: 320, height: 568 },
    webgl: false,
    reduced: true,
  });
  await at(page, 0);
  await fits(page);
  const motion = page.getByRole("switch");
  assert.equal(await motion.isChecked(), false);
  await page.waitForSelector(".chapter-progress[style]");
  await button(page, "Mở phong thư").tap();
  await at(page, 1);
  assert.equal(await page.locator(".live-paper canvas").count(), 0);
  assert.ok(
    await page.locator(".paper-still").evaluate(async (el) => {
      const img = new Image();
      img.src = getComputedStyle(el).backgroundImage.split('"')[1];
      await img.decode();
      return img.naturalWidth > 500 && img.src.includes("letter.webp");
    }),
  );
  await motion.tap();
  await page.waitForSelector('.story-track[data-motion="full"]');
  await page.reload();
  await page.waitForSelector('.story-track[data-motion="full"]');
  assert.equal(await motion.isChecked(), true);
  await page.locator(".mobile-collection").tap();
  await page.waitForFunction(
    () =>
      document.querySelector("#goc-binh-an").getBoundingClientRect().top < 3,
  );
  await page.locator(".collection-title a").tap();
  await page.waitForSelector("#username");
  assert.equal(new URL(page.url()).pathname, "/chu-de");
  await page.locator(".brand").tap();
  await page.waitForSelector(".story-track");
  await at(page, 0);
});
test("Tĩnh lặng giữ số giây khi tạm dừng, đặt lại và kết thúc", async (t) => {
  const page = await open(t, "/tinh-lang", { size: phone, clock: true });
  await page.waitForSelector(".breath");
  await fits(page);
  const time = page.getByRole("timer");
  await button(page, "3 phút").click();
  assert.equal(await time.innerText(), "03:00");
  await button(page, "Bắt đầu").click();
  await page.clock.fastForward(6200);
  await page.getByText("Thở ra", { exact: true }).waitFor();
  await button(page, "Tạm dừng").click();
  const remaining = await time.innerText();
  await page.clock.fastForward(9500);
  assert.equal(await time.innerText(), remaining);
  await button(page, "Tiếp tục").click();
  await button(page, "Đặt lại").click();
  await button(page, "1 phút").click();
  await button(page, "Bắt đầu").click();
  await page.clock.fastForward(61000);
  await page.getByText("Trọn vẹn", { exact: true }).waitFor();
  assert.equal(await time.innerText(), "00:00");
  await page.getByRole("link", { name: "Tới vườn biết ơn" }).click();
  await page.locator("#memory").waitFor();
});
test("Vườn cục bộ, lật trang, xem, sửa, xác nhận xóa, tách khách và tài khoản", async (t) => {
  const page = await open(t, "/vuon-biet-on", { size: phone });
  await page.waitForSelector("#memory");
  await fits(page);
  const api = [];
  page.on("request", (r) => {
    if (new URL(r.url()).pathname === "/api") api.push(r.url());
  });
  await button(page, "Trồng hoa").click();
  await page.locator(".plot").getByRole("alert").waitFor();
  for (let n = 1; n <= 10; n++) {
    if (n > 1) await button(page, "Trồng thêm").click();
    await page.fill("#memory", "Một niềm vui " + n);
    await button(page, "Trồng hoa").click();
    await page.getByText("Một niềm vui " + n, { exact: true }).waitFor();
  }
  assert.equal(await page.locator(".plant").count(), 1);
  await button(page, "Trang vườn trước").click();
  assert.equal(await page.locator(".plant").count(), 9);
  await page.locator(".plant").nth(4).tap();
  await page.getByText("Một niềm vui 5", { exact: true }).waitFor();
  await button(page, "Sửa").click();
  await page.fill("#memory", "Mẹ vừa gọi điện.");
  await button(page, "Lưu thay đổi").click();
  await page.reload();
  await button(page, "Trang vườn trước").click();
  await page.locator(".plant").nth(4).tap();
  await page.getByText("Mẹ vừa gọi điện.", { exact: true }).waitFor();
  await button(page, "Xóa").click();
  await button(page, "Giữ lại").click();
  assert.equal(await page.locator(".plant").count(), 9);
  await button(page, "Xóa").click();
  await button(page, "Xác nhận xóa").click();
  await page.getByText("Đã xóa ghi chú và bông hoa.").waitFor();
  assert.equal(await page.locator(".plant").count(), 9);
  await page.evaluate(() => {
    localStorage.setItem(
      "hiep-nguyen:session:v2",
      JSON.stringify({ token: "test-account.offline" }),
    );
    window.dispatchEvent(new Event("storage"));
  });
  await page.locator(".plant-first").waitFor();
  assert.equal(await page.locator(".plant").count(), 0);
  assert.deepEqual(api, []);
});
test("Thiệp tiếng Việt có đủ ba tranh, xem lớn và xuất ảnh PNG tại máy", async (t) => {
  const page = await open(t, "/thiep", { size: phone });
  await page.waitForSelector("#wish");
  await fits(page);
  await page.getByLabel("Người nhận").fill("Minh Châu");
  await page
    .locator("#wish")
    .fill("Một ngày bình an nhé!\n" + "Chúc bạn luôn vui vẻ. ".repeat(7));
  let previous = "";
  for (const name of ["Hoa nắng", "Mặt hồ", "Hạc giấy"]) {
    await button(page, name).click();
    await page.locator(".card-print:enabled").waitFor();
    const color = await page
      .locator(".card-print canvas")
      .evaluate((c) =>
        c.getContext("2d").getImageData(210, 354, 1, 1).data.toString(),
      );
    assert.notEqual(color, previous);
    previous = color;
  }
  await button(page, "Xem lớn").click();
  await page.getByRole("dialog").waitFor();
  await page.keyboard.press("Escape");
  const file = page.waitForEvent("download");
  await button(page, "Tải thiệp PNG").click();
  const download = await file;
  const bytes = await readFile(await download.path());
  assert.equal(bytes.toString("ascii", 1, 4), "PNG");
  assert.equal(bytes.readUInt32BE(16), 1800);
  assert.equal(bytes.readUInt32BE(20), 1260);
});
