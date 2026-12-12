import { CanvasTexture, RepeatWrapping } from "three";

// UV artwork for the silk. The red channel is ink density, green is metallic
// embroidery. The lamp shader lights the two materials independently.
export function brocade() {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 1024;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#000";
  c.fillRect(0, 0, 2048, 1024);
  c.lineCap = "round";
  c.lineJoin = "round";
  c.scale(1, 1.5);
  const ink = "#ef0000",
    gold = "#00ff00";
  function mark(path: string, fill: string, stroke = "", width = 2) {
    const curve = new Path2D(path);
    if (fill) {
      c.fillStyle = fill;
      c.fill(curve);
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke(curve);
    }
  }
  function dot(x: number, y: number, r: number, color = gold) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function rotate(angle: number, draw: () => void) {
    c.save();
    c.rotate(angle);
    draw();
    c.restore();
  }
  function lotus() {
    c.save();
    c.translate(0, 72);
    for (const i of [-3, 3, -2, 2, -1, 1, 0]) {
      rotate(i * 0.398, () => {
        c.save();
        c.scale(1 - Math.abs(i) * 0.024, 1 - Math.abs(i) * 0.104);
        mark(
          "M0 0 C-63 -50 -31 -103 0 -161 C31 -103 63 -50 0 0Z",
          ink,
          gold,
          3,
        );
        mark("M0 -9 Q-49 -64 0 -144 Q-25 -66 0 -9Z", gold);
        mark("M0 -14 Q20 -76 1 -127 M7 -23 Q38 -69 12 -113", "", gold, 1.4);
        dot(0, -172, 3.2);
        c.restore();
      });
    }
    mark(
      "M-126 -22 Q-86 23 0 18 Q86 23 126 -22 Q76 13 0 2 Q-76 13 -126 -22Z",
      ink,
      gold,
      2,
    );
    mark("M-49 27 Q0 44 49 27 Q0 56 -49 27", ink);
    dot(0, 50, 4.5, ink);
    dot(0, 63, 2.5, ink);
    c.restore();
    for (const r of [146, 152]) {
      c.strokeStyle = r === 146 ? ink : gold;
      c.lineWidth = r === 146 ? 1.5 : 2;
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.stroke();
    }
    for (let i = 0; i < 64; i++)
      rotate((i * Math.PI) / 32, () => {
        dot(0, -160, i % 4 ? 1.6 : 3.1, i % 4 ? ink : gold);
        if (i % 8 === 0) mark("M0 -166 Q-3 -179 0 -199 Q3 -179 0 -166", gold);
      });
  }
  function flower(x: number, y: number, size: number) {
    c.save();
    c.translate(x, y);
    c.rotate(x * 0.16);
    c.scale(size, size);
    for (let i = 0; i < 5; i++)
      rotate((i * Math.PI * 2) / 5, () => {
        mark(
          "M0 0C-17 -8 -14 -29 -3 -27 L0 -24 L4 -27C14 -29 17 -8 0 0",
          gold,
          ink,
          1.4,
        );
        mark("M0 0L1 -13", "", ink, 1.7);
      });
    dot(0, 0, 6, ink);
    dot(0, 0, 3);
    c.restore();
  }
  function branch() {
    mark(
      "M-180 179 Q-93 136 -46 42 C-18 -33 55 -78 181 -116 Q52 -86 5 -54 Q-28 -23 -53 32 Q-99 129 -180 166Z",
      ink,
    );
    mark(
      "M-124 140C-53 86 -140 -84 -84 -105 M-96 35Q-136 -29 -185 -24 M-23 6 Q86 -23 103 26 M35 -73 Q18 -167 70 -185 M111 -96Q145 -150 200 -143",
      "",
      ink,
      4.8,
    );
    for (const [x, y, scale] of [
      [-88, -100, 0.94],
      [-171, -21, 0.76],
      [-94, -39, 0.6],
      [69, -187, 1.03],
      [36, -134, 0.58],
      [115, -98, 0.75],
      [99, 24, 1.07],
      [49, -9, 0.59],
      [165, -146, 0.6],
      [-60, 44, 0.7],
      [-22, -6, 0.87],
    ]) {
      flower(x, y, scale);
      for (let j = 0; j < 4; j++)
        dot(x + Math.sin(j * 8 + x) * 34, y + Math.cos(j * 8 + x) * 38, 2.3);
    }
    for (const [x, y] of [
      [-94, 79],
      [-97, -12],
      [34, -105],
      [65, -80],
      [71, 3],
      [-29, 0],
      [9, -61],
      [-110, 116],
    ]) {
      c.save();
      c.translate(x, y);
      c.rotate(y * 0.1);
      mark("M0 0 Q-24 -9 -38 -46 Q1 -34 0 0", ink, gold, 1.7);
      c.restore();
    }
  }
  function moonGarden() {
    c.save();
    c.rotate(-0.28);
    mark(
      "M64 -127 A141 141 0 1 0 125 65 A133 133 0 0 1 64 -127Z",
      ink,
      gold,
      3.4,
    );
    mark("M-94 -88 Q-198 56 -9 129 Q-169 63 -94 -88Z", gold);
    for (const [x, y, r] of [
      [-48, -28, 12],
      [104, -69, 9],
      [10, -112, 8],
      [21, 72, 5],
      [98, 9, 7],
      [-6, -56, 4],
    ]) {
      c.save();
      c.translate(x, y);
      c.scale(r * 0.1, r * 0.1);
      mark("M0 -19Q2 -2 11 0Q2 2 0 19Q-2 2 -11 0Q-2 -2 0 -19Z", gold, ink, 1.6);
      c.restore();
    }
    c.restore();
    for (const [x, y, s] of [
      [22, 3, 1],
      [79, -58, 0.54],
      [121, -1, 0.38],
    ]) {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      mark(
        "M-83 -26Q-47 -44 -4 -5Q25 -39 64 -26Q29 -27 3 16L-4 20Q-41 -23 -83 -26Z",
        ink,
        gold,
        1.5,
      );
      c.restore();
    }
    for (const [x, y] of [
      [-116, 78],
      [96, 125],
      [-4, 148],
    ]) {
      c.save();
      c.translate(x, y);
      mark(
        "M-62 8H55Q79 4 63 -8Q53 -16 44 -8Q26 -44 1 -13Q-15 -20 -19 -5H-38",
        gold,
        ink,
        2,
      );
      mark("M-52 18H25 M-15 26H52", "", ink, 2);
      c.restore();
    }
  }
  // Draw both halves at the seam so the motif wraps around the back.
  for (let i = 0; i <= 4; i++) {
    c.save();
    c.translate(512 * i, 341);
    if (i % 2) branch();
    else if (i === 2) lotus();
    else moonGarden();
    c.restore();
  }
  // Repeating gilded scallops follow the two ends of the globe.
  for (const bottom of [false, true]) {
    c.save();
    if (bottom) {
      c.translate(2048, 682);
      c.rotate(Math.PI);
    }
    c.fillStyle = ink;
    c.fillRect(0, 0, 2048, 18);
    for (const y of [14, 21, 58, 63, 69]) {
      c.fillStyle = gold;
      c.fillRect(0, y, 2048, 2);
    }
    for (let i = 0; i < 32; i++) {
      c.save();
      c.translate(i * 64, 0);
      mark("M0 25L29 41L0 56L-29 41Z", ink, gold, 2.4);
      mark("M0 29L12 41L0 52L-12 41Z", gold);
      mark(
        "M-32 70 Q-26 88 -12 88 Q-2 88 0 108 Q2 88 12 88 Q26 88 32 70",
        ink,
        gold,
        2.5,
      );
      dot(0, 114, 3.5);
      c.restore();
    }
    c.restore();
  }
  const map = new CanvasTexture(canvas);
  map.wrapS = RepeatWrapping;
  map.anisotropy = 4;
  return map;
}
