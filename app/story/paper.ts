import { CanvasTexture, SRGBColorSpace } from "three";

export type Pen = CanvasRenderingContext2D;
export function randomSource(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
}

export function painted(w: number, h: number, paint: (pen: Pen) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const p = c.getContext("2d")!;
  paint(p);
  const texture = new CanvasTexture(c);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function grain(p: Pen, intensity: number, seed: number) {
  const rnd = randomSource(seed),
    w = p.canvas.width,
    h = p.canvas.height;
  const data = p.getImageData(0, 0, w, h);
  for (let i = 0; i < data.data.length; i += 4) {
    const g = (rnd() + rnd() - 1) * intensity;
    data.data[i] += g;
    data.data[i + 1] += g;
    data.data[i + 2] += g;
  }
  p.putImageData(data, 0, 0);
  for (let i = 0; i < 6000; i++) {
    const x = rnd() * w,
      y = rnd() * h;
    p.fillStyle = rnd() > 0.5 ? "#571f1415" : "#ffffee35";
    p.fillRect(x, y, rnd() * 7 + 0.5, rnd() * 1.6);
  }
}

function gold(p: Pen) {
  const foil = p.createLinearGradient(
    0,
    0,
    p.canvas.width,
    p.canvas.height * 0.15,
  );
  for (const [i, color] of [
    "#c38338",
    "#f5cf82",
    "#ffe9a9",
    "#b97534",
    "#fff7c6",
    "#d19c47",
    "#f8db88",
    "#ac6329",
  ].entries())
    foil.addColorStop(i / 7, color);
  return foil;
}

// Line engraving on the envelope, stationery and the back of the folded sheet.
function sprig(
  p: Pen,
  x: number,
  y: number,
  r: number,
  scale: number,
  color: string | CanvasGradient,
) {
  p.save();
  p.translate(x, y);
  p.rotate(r);
  p.scale(scale, scale);
  p.strokeStyle = p.fillStyle = color;
  p.lineCap = "round";
  function stroke(d: string, width = 2) {
    p.lineWidth = width;
    p.stroke(new Path2D(d));
  }
  stroke(
    "M0 0 Q10 -126 165 -253 M41 -120 Q11 -192 28 -260 M67 -150 Q138 -174 200 -152 M104 -199 Q76 -240 98 -297 M24 -80 Q98 -109 156 -79",
    3,
  );
  function leaf(tx: number, ty: number, a: number, size: number) {
    p.save();
    p.translate(tx, ty);
    p.rotate(a);
    p.scale(size, size);
    const d = new Path2D("M0 0Q-16 -40 6 -77Q25 -32 0 0Z");
    p.fill(d);
    p.restore();
  }
  leaf(36, -132, -0.78, 0.87);
  leaf(23, -185, 0.34, 0.6);
  leaf(22, -207, -0.52, 0.66);
  leaf(24, -234, 0.07, 0.64);
  leaf(113, -160, 0.72, 0.89);
  leaf(140, -162, 1.11, 0.87);
  leaf(169, -159, 1.82, 0.6);
  leaf(199, -152, 1.66, 0.7);
  leaf(96, -214, -0.68, 0.56);
  leaf(93, -240, 0.35, 0.7);
  leaf(94, -276, 0.08, 0.74);
  leaf(59, -89, 1.8, 0.84);
  leaf(114, -91, 2, 0.55);
  for (const [tx, ty, sc] of [
    [170, -258, 1.02],
    [192, -78, 0.68],
    [12, -298, 0.45],
    [247, -165, 0.45],
    [101, -50, 0.31],
    [73, -326, 0.33],
  ]) {
    p.save();
    p.translate(tx, ty);
    p.scale(sc, sc);
    for (let i = 0; i < 8; i++) {
      p.rotate(Math.PI / 4);
      stroke("M0 -10 C-45 -56 -7 -60 0 -50 C12 -68 36 -43 0 -10Z", 2.8);
      stroke("M0 -10L-6 -35M2 -17L6 -39M-2 -17L-11 -28", 1.8);
    }
    p.beginPath();
    p.arc(0, 0, 9, 0, Math.PI * 2);
    p.fill();
    p.restore();
  }
  p.restore();
}
function flecks(p: Pen, count: number, seed: number) {
  const random = randomSource(seed);
  const { width: w, height: h } = p.canvas;
  p.save();
  for (let i = 0; i < count; i++) {
    const x = random() * w;
    const y =
      (0.78 -
        0.47 * (x / w) +
        0.13 * Math.sin(x / 125) +
        (random() + random() - 1) * 0.37) *
      h;
    const s = 0.75 + random() ** 5 * 8;
    p.globalAlpha = 0.5 + random() * 0.5;
    p.fillStyle = ["#d59535", "#edb552", "#b76824", "#fff2b1"][i % 4];
    p.beginPath();
    p.moveTo(x, y);
    p.lineTo(x + s * 0.69, y - s * 0.65);
    p.lineTo(x + s, y + s * 0.25);
    p.lineTo(x - s * 0.19, y + s);
    p.fill();
  }
  p.restore();
}

export function envelopePaper() {
  return painted(1536, 960, (p) => {
    const g = p.createLinearGradient(460, 0, 900, 980);
    g.addColorStop(0, "#ef6342");
    g.addColorStop(0.44, "#d93724");
    g.addColorStop(1, "#ad1b13");
    p.fillStyle = g;
    p.fillRect(0, 0, 1536, 960);
    const foil = gold(p);
    p.strokeStyle = foil;
    p.lineJoin = "round";
    for (const i of [32, 42]) {
      p.lineWidth = i === 32 ? 3 : 1.65;
      p.strokeRect(i, i, 1536 - i * 2, 960 - i * 2);
      p.beginPath();
      p.moveTo(i * 2, i);
      p.lineTo(768, 550 - i * 0.56);
      p.lineTo(1536 - i * 2, i);
      p.stroke();
    }
    p.save();
    p.globalAlpha = 0.24;
    for (let i = 0; i < 13; i++) {
      p.beginPath();
      p.moveTo(-8, 696 + 13 * i);
      p.bezierCurveTo(
        650,
        1124 - 12 * i,
        935,
        350 + i * 32,
        1570,
        700 + i * 10,
      );
      p.lineWidth = 1.8;
      p.stroke();
    }
    p.restore();
    sprig(p, 40, 934, 0.19, 1.37, foil);
    p.save();
    p.translate(1536, 0);
    p.scale(-1, 1);
    sprig(p, 45, 930, -0.09, 1.19, foil);
    p.restore();
    p.save();
    p.translate(860, -16);
    p.rotate(Math.PI * 0.91);
    sprig(p, 0, 0, 0.18, 0.64, foil);
    p.restore();
    p.fillStyle = foil;
    p.textAlign = "center";
    p.font = '600 107px "Dancing Script", cursive';
    p.fillText("Gửi mẹ", 768, 816);
    for (const dir of [-1, 1]) {
      p.beginPath();
      p.moveTo(768 + dir * 189, 798);
      p.lineTo(768 + dir * 288, 798);
      p.stroke();
      p.save();
      p.translate(768 + 189 * dir, 798);
      p.rotate(Math.PI / 4);
      p.fillRect(-5, -5, 10, 10);
      p.restore();
    }
    grain(p, 31, 11);
  });
}

export function letterPaper(back: boolean) {
  return painted(1024, 1024, (p) => {
    const g = p.createLinearGradient(0, 0, 1024, 980);
    g.addColorStop(0, "#f4dbaf");
    g.addColorStop(0.27, "#fff8e5");
    g.addColorStop(0.73, "#fff5db");
    g.addColorStop(1, "#ebc995");
    p.fillStyle = g;
    p.fillRect(0, 0, 1024, 1024);
    p.strokeStyle = "#bf8643";
    p.lineWidth = 2;
    for (const i of [28, 36]) p.strokeRect(i, i, 1024 - 2 * i, 1024 - 2 * i);
    if (back) {
      flecks(p, 1200, 26);
      sprig(p, 20, 992, 0.4, 1.6, gold(p));
      p.save();
      p.translate(1024, 1024);
      p.rotate(Math.PI);
      sprig(p, 20, 992, 0.1, 1.45, "#de963d");
      p.restore();
    } else {
      sprig(p, 83, 949, 0.5, 1.03, "#c86432");
      p.save();
      p.translate(1024, 1024);
      p.rotate(Math.PI);
      sprig(p, 70, 963, 0.24, 0.79, "#c99445");
      p.restore();
      p.strokeStyle = "#ad815b52";
      p.lineWidth = 1.8;
      for (const y of [262, 408, 526, 644]) {
        p.beginPath();
        p.moveTo(118, y);
        p.lineTo(887, y);
        p.stroke();
      }
      p.fillStyle = "#54251f";
      p.font = '600 112px "Dancing Script",cursive';
      p.fillText("Mẹ ơi,", 126, 241);
      p.font = '600 75px "Dancing Script",cursive';
      p.fillText("Hôm nay đi làm về,", 126, 391, 780);
      p.fillText("con nhớ bữa cơm nhà.", 126, 509, 780);
      p.fillStyle = "#9e2c1d";
      p.font = '600 89px "Dancing Script",cursive';
      p.fillText("Con thương mẹ.", 126, 633, 780);
      p.fillStyle = "#70362c";
      p.font = '600 86px "Dancing Script",cursive';
      p.fillText("Con", 666, 839);
      p.strokeStyle = "#824832";
      p.lineWidth = 3;
      p.stroke(new Path2D("M650 863 Q736 841 870 853 Q766 854 725 884"));
    }
    grain(p, 23, 135);
  });
}
