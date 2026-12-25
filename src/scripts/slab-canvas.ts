// slab-canvas.ts - a topic as one long slab, like the boxes in the diagrams, drawn on a canvas

export const SLAB_H = 26;
const SLAB_D = 5;
export const PARTITIONS = 3;
const ROW_H = SLAB_H / PARTITIONS;
const FONT = '400 12px "Geist Mono", ui-monospace, Menlo, monospace';

// ink only on the short edges: that many long parallel ink lines shimmer
export function slab(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, side: string, ink: string) {
  const [b, d] = [y + SLAB_H, SLAB_D];
  const parts: [string, string][] = [
    [`M${x0},${y}H${x1}V${b}H${x0}Z`, "#fff"],
    [`M${x0},${b}H${x1}L${x1 + d},${b + d}H${x0 + d}Z`, "#dcdad3"],
    [`M${x1},${y}L${x1 + d},${y + d}V${b + d}L${x1},${b}Z`, side],
  ];
  for (const [path, fill] of parts) {
    ctx.fillStyle = fill;
    ctx.fill(new Path2D(path));
  }
  ctx.strokeStyle = "#b5b2a8";
  ctx.stroke(new Path2D(`M${x0},${y}H${x1}M${x0 + d},${b + d}H${x1 + d}`));
  ctx.strokeStyle = ink;
  ctx.stroke(new Path2D(`M${x0},${y}V${b}L${x0 + d},${b + d}M${x1},${y}L${x1 + d},${y + d}V${b + d}L${x1},${b}Z`));
}

// runs draw clipped to the slab's face, inside its outline
export function onFace(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, draw: () => void) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0 + 0.5, y + 0.5, x1 - x0 - 1, SLAB_H - 1);
  ctx.clip();
  draw();
  ctx.restore();
}

// the stretch of a partition not consumed yet, tinted, from the consumer's offset to the end
export function waitingStretch(
  ctx: CanvasRenderingContext2D, x: number, x1: number, y: number, partition: number, color: string, ink: string,
) {
  const top = y + partition * ROW_H;
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.14;
  ctx.fillRect(x, top, x1 - x, ROW_H);
  ctx.globalAlpha = 1;
  ctx.fillStyle = ink;
  ctx.fillRect(x - 1, top, 2, ROW_H);
}

export function stripe(ctx: CanvasRenderingContext2D, x: number, y: number, partition: number, width: number) {
  ctx.fillRect(x, y + partition * ROW_H + 1.5, width, ROW_H - 3);
}

export function setup(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.clearRect(0, 0, w, h);
  ctx.font = FONT;
  ctx.textBaseline = "middle";
  ctx.lineWidth = 1;
  ctx.lineJoin = "round";
}

export type RowLayout = { stacked: boolean; w: number; x0: number; x1: number; y: (i: number) => number };

// names sit left of the slabs, or above them where it is narrow. the canvas height in css follows this.
// right: room for the count beside a slab
export function rowLayout(canvas: HTMLCanvasElement, w: number, right: number): RowLayout {
  const stacked = getComputedStyle(canvas).getPropertyValue("--stacked").trim() === "1";
  return stacked
    ? { stacked, w, x0: 0.5, x1: w - 6.5, y: (i) => 20.5 + i * 60 }
    : { stacked, w, x0: 172.5, x1: w - right - 0.5, y: (i) => 4.5 + i * 42 };
}

export function rowLabel(
  ctx: CanvasRenderingContext2D, row: RowLayout, i: number, name: string, note: string, count: string,
  [nameColor, noteColor, countColor]: [string, string, string],
) {
  const y = row.y(i);
  const text = (t: string, x: number, ty: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillText(t, x, ty);
  };
  if (row.stacked) {
    text(name, 0, y - 11, nameColor);
    const noteX = ctx.measureText(name).width + 10;
    const countX = row.w - ctx.measureText(count).width;
    if (noteX + ctx.measureText(note).width + 10 <= countX) text(note, noteX, y - 11, noteColor);
    text(count, countX, y - 11, countColor);
  } else {
    text(name, 0, y + 7, nameColor);
    text(note, 0, y + 22, noteColor);
    text(count, row.x1 + 14, y + SLAB_H / 2 + 1, countColor);
  }
}
