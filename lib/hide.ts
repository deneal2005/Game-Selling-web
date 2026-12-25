/** An area to hide, as parts of the picture's width and height. */
export type Area = { x: number; y: number; w: number; h: number };
const clamp = (n: number, max: number) => Math.min(max, Math.max(0, n));

/**
 * Where the game's profile screen puts the photo, name, ID, place and squad. The game scales that corner with the height of the
 * screen, so a single screenshot is measured by its height. A tall collage has the profile across its top, measured by its width.
 */
export const nameSpot = (width: number, height: number): Area => {
  const k = width / height;
  return k > 1 ? { x: 0.3 / k, y: 0.1, w: 0.54 / k, h: 0.3 } : { x: 0.15, y: 0.045 * k, w: 0.235, h: 0.135 * k };
};
export const moveArea = (a: Area, dx: number, dy: number): Area => ({ ...a, x: clamp(a.x + dx, 1 - a.w), y: clamp(a.y + dy, 1 - a.h) });
export const sizeArea = (a: Area, dx: number, dy: number): Area => ({ ...a, w: Math.max(0.03, clamp(a.w + dx, 1 - a.x)), h: Math.max(0.015, clamp(a.h + dy, 1 - a.y)) });

/** Draws the picture with each area boiled down to eight colours, so it looks frosted and nothing under it can be read back. */
export function paint(canvas: HTMLCanvasElement | OffscreenCanvas, picture: ImageBitmap, areas: Area[]) {
  const c = canvas.getContext("2d") as CanvasRenderingContext2D;
  const { width: W, height: H } = canvas;
  c.imageSmoothingQuality = "high";
  c.drawImage(picture, 0, 0, W, H);
  for (const a of areas) {
    const [x, y, w, h] = [a.x * W, a.y * H, a.w * W, a.h * H].map(Math.round);
    const tiny = new OffscreenCanvas(6, 4);
    tiny.getContext("2d")!.drawImage(canvas, x, y, w, h, 0, 0, 6, 4);
    c.fillStyle = "#191d27";
    c.fillRect(x, y, w, h);
    c.globalAlpha = 0.6;
    c.drawImage(tiny, 1, 1, 4, 2, x, y, w, h);
    c.globalAlpha = 1;
  }
}
