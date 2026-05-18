import { Framebuffer } from "./framebuffer";
import type { InkColorName } from "./colors";

function drawSun(framebuffer: Framebuffer, cx: number, cy: number): void {
  framebuffer.fillRect(cx - 12, cy - 12, 24, 24, "yellow");
  framebuffer.fillRect(cx - 2, cy - 28, 4, 10, "yellow");
  framebuffer.fillRect(cx - 2, cy + 18, 4, 10, "yellow");
  framebuffer.fillRect(cx - 28, cy - 2, 10, 4, "yellow");
  framebuffer.fillRect(cx + 18, cy - 2, 10, 4, "yellow");
}

function drawStatusDot(framebuffer: Framebuffer, x: number, y: number, color: InkColorName): void {
  framebuffer.fillRect(x, y, 12, 12, color);
  framebuffer.strokeRect(x, y, 12, 12, "black", 1);
}

export function renderMockDashboard(): Framebuffer {
  const fb = new Framebuffer("white");

  fb.fillRect(0, 0, 800, 480, "white");
  fb.strokeRect(10, 10, 780, 460, "black", 4);
  fb.fillRect(20, 20, 760, 56, "black");
  fb.drawText(36, 34, "BUNCEINK DAILY FRAME", "white", 3, 2);
  fb.drawText(540, 34, "APR 04 2026 00:10", "yellow", 2, 1);

  const photoX = 26;
  const photoY = 92;
  const photoW = 500;
  const photoH = 300;

  fb.fillRect(photoX, photoY, photoW, 120, "blue");
  fb.fillRect(photoX, photoY + 120, photoW, 90, "yellow");
  fb.fillRect(photoX, photoY + 210, photoW, 90, "green");

  fb.fillRect(photoX + 44, photoY + 36, 56, 56, "yellow");
  fb.fillRect(photoX + 80, photoY + 196, 196, 84, "green");
  fb.fillRect(photoX + 214, photoY + 150, 132, 140, "red");
  fb.fillRect(photoX + 234, photoY + 184, 40, 106, "white");
  fb.fillRect(photoX + 290, photoY + 182, 26, 32, "blue");
  fb.fillRect(photoX + 336, photoY + 124, 88, 166, "black");
  fb.fillRect(photoX + 448, photoY + 132, 42, 158, "red");

  for (let stripe = 0; stripe < 8; stripe += 1) {
    const stripeX = photoX + 18 + stripe * 60;
    fb.fillRect(stripeX, photoY + 244, 10, 34, stripe % 2 === 0 ? "black" : "blue");
  }

  fb.strokeRect(photoX, photoY, photoW, photoH, "black", 4);
  fb.fillRect(photoX + 12, photoY + photoH - 42, 290, 30, "black");
  fb.drawText(photoX + 26, photoY + photoH - 34, "IMMICH FEATURED", "white", 2, 1);

  const rightX = 546;
  const cardW = 224;

  fb.fillRect(rightX, 92, cardW, 116, "white");
  fb.strokeRect(rightX, 92, cardW, 116, "black", 3);
  drawSun(fb, rightX + 46, 144);
  fb.drawText(rightX + 84, 110, "WEATHER", "black", 2, 1);
  fb.drawText(rightX + 84, 136, "SUNNY 21C", "red", 3, 1);
  fb.drawText(rightX + 84, 170, "AQI 42 GOOD", "green", 2, 1);

  fb.fillRect(rightX, 224, cardW, 108, "white");
  fb.strokeRect(rightX, 224, cardW, 108, "black", 3);
  fb.drawText(rightX + 18, 242, "HOME", "black", 2, 1);
  drawStatusDot(fb, rightX + 18, 274, "green");
  fb.drawText(rightX + 40, 276, "DOOR LOCKED", "black", 2, 1);
  drawStatusDot(fb, rightX + 18, 300, "blue");
  fb.drawText(rightX + 40, 302, "WIFI ONLINE", "black", 2, 1);

  fb.fillRect(rightX, 348, cardW, 98, "white");
  fb.strokeRect(rightX, 348, cardW, 98, "black", 3);
  fb.drawText(rightX + 18, 366, "FAMILY", "black", 2, 1);
  drawStatusDot(fb, rightX + 18, 398, "yellow");
  fb.drawText(rightX + 40, 400, "MOM HOME", "black", 2, 1);
  drawStatusDot(fb, rightX + 18, 422, "red");
  fb.drawText(rightX + 40, 424, "1 TODO ITEM", "black", 2, 1);

  fb.fillRect(20, 428, 510, 32, "black");
  fb.drawText(34, 438, "RAW PREVIEW MATCHES DEVICE BUFFER", "white", 2, 1);

  return fb;
}
