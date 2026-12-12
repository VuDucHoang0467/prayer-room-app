export const papers = [
  {
    file: "crane",
    name: "Hạc giấy",
    ink: "#a53017",
    body: "#4b251d",
    base: "#fff3dd",
  },
  {
    file: "garden",
    name: "Hoa nắng",
    ink: "#9d3a1d",
    body: "#354e35",
    base: "#fff6d6",
  },
  {
    file: "silence",
    name: "Mặt hồ",
    ink: "#175b57",
    body: "#193e40",
    base: "#fbf6dd",
  },
];
export const wishes = [
  "Mong mẹ luôn bình an. Dù đi bao xa, con vẫn nhớ những bữa cơm nhà mình.",
  "Cảm ơn mẹ vì những điều giản dị mà đến khi lớn, con mới hiểu.",
  "Hôm nay con chỉ muốn nói một điều. Con thương mẹ nhiều lắm.",
];
type Brush = CanvasRenderingContext2D;
export const width = 1800,
  height = 1260;
export type Design = {
  to: string;
  message: string;
  from: string;
  choice: number;
};
function image(file: string) {
  const img = new Image();
  img.src = "/paper/" + file + ".webp";
  return img.decode().then(() => img);
}
export async function getArt() {
  const [pictures, texture] = await Promise.all([
    Promise.all(papers.map((p) => image(p.file))),
    image("fibre"),
    document.fonts.load('600 92px "Dancing Script"', "Gửi mẹ, thương nhiều"),
    document.fonts.load("500 60px Lora", "Vẫn nhớ những bữa cơm nhà mình."),
  ]);
  return { pictures, texture };
}

const hand = '"Dancing Script",cursive';
function fitPen(ctx: Brush, max: number, limit: number, text: string) {
  let size = max;
  do {
    ctx.font = "600 " + size + "px " + hand;
    if (ctx.measureText(text).width <= limit) break;
    size -= 2;
  } while (size > 30);
}
function graphemes(word: string) {
  if (!("Segmenter" in Intl)) return Array.from(word);
  return Array.from(
    new Intl.Segmenter("vi", { granularity: "grapheme" }).segment(word),
    (part) => part.segment,
  );
}
function wrap(ctx: Brush, text: string, limit: number) {
  const lines: string[] = [];
  for (const paragraph of text.split(/\n+/)) {
    let line = "";
    for (const word of paragraph.trim().split(/\s+/u)) {
      const test = line ? line + " " + word : word;
      if (ctx.measureText(test).width <= limit) {
        line = test;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      // An unbroken word or emoji must stay inside the printed margins.
      for (const segment of graphemes(word)) {
        if (ctx.measureText(line + segment).width > limit && line) {
          lines.push(line);
          line = "";
        }
        line += segment;
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

export function draw(
  canvas: HTMLCanvasElement,
  art: Awaited<ReturnType<typeof getArt>>,
  card: Design,
) {
  const { to, message, from, choice } = card;
  const p = papers[choice];
  const pen = canvas.getContext("2d")!;
  const print = art.pictures[choice];
  const panel = 622,
    center = (width + panel) / 2;
  const max = 938;
  pen.fillStyle = p.base;
  pen.fillRect(0, 0, width, height);
  pen.save();
  pen.globalCompositeOperation = "multiply";
  pen.globalAlpha = 0.33;
  pen.fillStyle = pen.createPattern(art.texture, "repeat")!;
  pen.fillRect(0, 0, width, height);
  pen.restore();
  pen.drawImage(print, 0, 0, panel, height);
  const shade = pen.createLinearGradient(panel, 0, panel + 40, 0);
  shade.addColorStop(0, "#75270d22");
  shade.addColorStop(1, "#702a1200");
  pen.fillStyle = shade;
  pen.fillRect(panel, 0, 40, height);
  const foil = pen.createLinearGradient(panel, 0, width, height);
  ["#9c611e", "#d19642", "#975a19", "#f0bf67", "#aa6b24"].forEach((c, i) =>
    foil.addColorStop(i / 4, c),
  );
  pen.strokeStyle = pen.fillStyle = foil;
  pen.lineWidth = 3;
  pen.strokeRect(panel + 40, 40, width - panel - 80, height - 80);
  pen.lineWidth = 1.5;
  pen.strokeRect(panel + 50, 50, width - panel - 100, height - 100);
  for (const x of [panel + 50, width - 50])
    for (const y of [50, height - 50]) {
      pen.save();
      pen.translate(x, y);
      pen.scale(x < center ? 1 : -1, y < height / 2 ? 1 : -1);
      pen.fill(
        new Path2D("M0 0L52 0Q8 4 0 52ZM12 12Q49 11 49 49Q12 49 12 12Z"),
      );
      pen.restore();
    }
  function rule(y: number) {
    pen.save();
    pen.translate(center, y);
    pen.lineWidth = 2.2;
    pen.beginPath();
    pen.moveTo(-114, 0);
    pen.lineTo(-26, 0);
    pen.moveTo(26, 0);
    pen.lineTo(114, 0);
    pen.stroke();
    pen.rotate(Math.PI / 4);
    pen.fillRect(-9, -9, 18, 18);
    pen.restore();
  }
  rule(141);
  rule(height - 141);
  pen.textBaseline = "middle";
  pen.textAlign = "center";
  const salutation = to.trim() ? "Gửi " + to.trim() + "," : "";
  const signature = from.trim();
  pen.fillStyle = p.ink;
  if (salutation) {
    fitPen(pen, 121, max, salutation);
    pen.fillText(salutation, center, 275, max);
  }
  if (signature) {
    fitPen(pen, 101, max, signature);
    pen.fillText(signature, center, 981, max);
  }
  pen.fillStyle = p.body;
  const top = salutation ? 395 : 212,
    end = signature ? 852 : 1046;
  const text = message.trim();
  let size = 70,
    lines: string[] = [];
  do {
    pen.font = "500 " + size + "px Lora,serif";
    lines = wrap(pen, text, max);
    if (lines.length * size * 1.51 <= end - top) break;
    size -= 2;
  } while (size >= 36);
  if (lines.length * size * 1.51 > end - top) {
    // Keep very long messages legible even when pasted with many newlines.
    size = 46;
    do {
      pen.font = "500 " + size + "px Lora,serif";
      lines = wrap(pen, text.replace(/\s+/g, " "), max);
      if (lines.length * size * 1.51 <= end - top) break;
      size -= 2;
    } while (size >= 18);
  }
  const lead = size * 1.51;
  const y = (top + end) / 2 - ((lines.length - 1) * lead) / 2;
  lines.forEach((line, i) => pen.fillText(line, center, y + i * lead, max));
}
