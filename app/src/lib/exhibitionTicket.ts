export interface TicketRenderInput {
  ticketNo: string;
  dateLabel: string;
  plateNo: string;
  wordmark: string;
  monogram: string;
  colorKey: string;
  portraitUrl: string;
  figureName: string;
  figureNameEn: string;
  era: string;
  field: string;
  mbti: string;
  archetype: string;
  question: string;
  lang: 'zh' | 'en';
}

export interface BarcodeBar {
  x: number;
  width: number;
  height: number;
}

export interface RenderedExhibitionTicket {
  blob: Blob;
  dataUrl: string;
  usedPortrait: boolean;
  filename: string;
}

export const COLOR_FIELD_HEX: Record<string, string> = {
  charcoal: '#1F1D1A',
  cobalt: '#1D42C4',
  vermilion: '#C8261B',
  emerald: '#184E3B',
  plum: '#3F1C3D',
  amber: '#B87A10',
  slate: '#263F4E',
  silver: '#6B6C6A',
  linen: '#D8D0C2',
};

export function getTicketDateInfo(): { compact: string; label: string } {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return { compact: `${y}${m}${d}`, label: `${y}-${m}-${d}` };
}

export function buildTicketNumber(dateCompact: string, mbti: string, plateIdx: number): string {
  const num = String((plateIdx >= 0 ? plateIdx : 0) + 1).padStart(2, '0');
  const suffix = mbti.trim().toUpperCase().slice(0, 1) || 'A';
  return `WAM-${dateCompact}-${num}${suffix}`;
}

/**
 * Generates deterministic vertical barcode bars encoding a ticket string.
 * Shared by both the live SVG preview and the exported JPG canvas.
 */
export function buildBarcodeBars(code: string, totalWidth = 360, height = 56): BarcodeBar[] {
  let seed = 2166136261;
  for (let i = 0; i < code.length; i += 1) {
    seed ^= code.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }

  const nextRand = () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };

  const bars: BarcodeBar[] = [];
  let cursor = 0;
  // Guard bars at start
  bars.push({ x: cursor, width: 3, height });
  cursor += 6;
  bars.push({ x: cursor, width: 2, height });
  cursor += 6;

  while (cursor < totalWidth - 16) {
    const r = nextRand();
    const w = r > 0.72 ? 5 : r > 0.42 ? 3.2 : 1.8;
    const gap = r > 0.6 ? 4.2 : r > 0.25 ? 2.8 : 2.1;
    const barH = cursor % 4 === 0 ? height : height - 4;
    if (cursor + w <= totalWidth - 12) {
      bars.push({ x: cursor, width: w, height: barH });
    }
    cursor += w + gap;
  }

  // Guard bars at end
  bars.push({ x: totalWidth - 10, width: 2, height });
  bars.push({ x: totalWidth - 4, width: 3, height });
  return bars;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const chars = Array.from(text);
  const lines: string[] = [];
  let current = '';

  for (let i = 0; i < chars.length; i += 1) {
    const candidate = current + chars[i];
    if (ctx.measureText(candidate).width > maxWidth && current.length > 0) {
      lines.push(current);
      if (lines.length === maxLines - 1) {
        const rest = chars.slice(i).join('');
        let last = rest;
        while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 1) {
          last = last.slice(0, -1);
        }
        lines.push(rest.length > last.length ? `${last}…` : last);
        return lines;
      }
      current = chars[i];
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

function loadImageWithTimeout(
  url: string,
  timeoutMs: number,
  crossOrigin: 'anonymous' | null
): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    let settled = false;
    const img = new Image();
    if (crossOrigin) {
      img.crossOrigin = crossOrigin;
    }
    img.referrerPolicy = 'no-referrer';

    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(null);
      }
    }, timeoutMs);

    img.onload = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          resolve(img);
        } else {
          resolve(null);
        }
      }
    };

    img.onerror = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        resolve(null);
      }
    };

    img.src = url;
  });
}

async function loadPortraitForCanvas(rawUrl: string): Promise<HTMLImageElement | null> {
  if (!rawUrl) return null;

  // 1) Load via locked-down same-origin portrait proxy FIRST (zero CORS taint!)
  const proxiedUrl = `/api/portrait-proxy?url=${encodeURIComponent(rawUrl)}`;
  const viaProxy = await loadImageWithTimeout(proxiedUrl, 8000, 'anonymous');
  if (viaProxy) return viaProxy;

  // 2) Fallback: direct CORS-safe load (useful in local Vite dev without /api)
  return loadImageWithTimeout(rawUrl, 3500, 'anonymous');
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawTicketCanvas(
  ctx: CanvasRenderingContext2D,
  input: TicketRenderInput,
  portraitImg: HTMLImageElement | null
): void {
  const W = 720;
  const H = 1240;
  const padX = 48;
  const ticketX = padX;
  const ticketY = 44;
  const ticketW = W - padX * 2; // 624
  const ticketH = H - 88; // 1152
  const tearY = 636;
  const notchR = 22;
  const bgHex = '#DED8CE';
  const fieldHex = COLOR_FIELD_HEX[input.colorKey] || '#1F1D1A';
  const isLightField = input.colorKey === 'linen';

  // Solid outer warm sand museum plinth backdrop (important for JPEG, no transparency)
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, W, H);

  // Subtle drop shadow under ticket
  ctx.save();
  ctx.shadowColor = 'rgba(26, 22, 18, 0.22)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 14;
  drawRoundedRectPath(ctx, ticketX, ticketY, ticketW, ticketH, 16);
  ctx.fillStyle = '#F5F1E8';
  ctx.fill();
  ctx.restore();

  // Clip everything inside the rounded ticket body
  ctx.save();
  drawRoundedRectPath(ctx, ticketX, ticketY, ticketW, ticketH, 16);
  ctx.clip();

  // ===== TOP MAIN VISUAL (~50% height) =====
  ctx.fillStyle = fieldHex;
  ctx.fillRect(ticketX, ticketY, ticketW, tearY - ticketY);

  // Top museum index strip
  ctx.fillStyle = isLightField ? 'rgba(30,27,24,0.8)' : 'rgba(255,255,255,0.88)';
  ctx.font = '700 15px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`EXHIBITION NO. 01 · PLATE ${input.plateNo}`, ticketX + 32, ticketY + 42);
  ctx.textAlign = 'right';
  ctx.fillText('ADMISSION TICKET', ticketX + ticketW - 32, ticketY + 42);

  // Giant white subtle display keyword behind portrait
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isLightField ? 'rgba(30,27,24,0.08)' : 'rgba(255,255,255,0.16)';
  const kwSize = input.wordmark.length >= 7 ? 96 : 118;
  ctx.font = `900 ${kwSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
  ctx.fillText(input.wordmark.toUpperCase(), W / 2, ticketY + 266);
  ctx.restore();

  // Centered portrait frame (or graceful editorial typographic fallback)
  const frameW = 300;
  const frameH = 384;
  const frameX = (W - frameW) / 2;
  const frameY = ticketY + 96;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#23201D';
  ctx.fillRect(frameX, frameY, frameW, frameH);
  ctx.restore();

  if (portraitImg) {
    // Draw grayscale high-contrast cover crop (top-weighted for face)
    const imgRatio = portraitImg.naturalWidth / Math.max(1, portraitImg.naturalHeight);
    const frameRatio = frameW / frameH;
    let sx = 0;
    let sy = 0;
    let sw = portraitImg.naturalWidth;
    let sh = portraitImg.naturalHeight;

    if (imgRatio > frameRatio) {
      sw = portraitImg.naturalHeight * frameRatio;
      sx = (portraitImg.naturalWidth - sw) / 2;
    } else {
      sh = portraitImg.naturalWidth / frameRatio;
      sy = Math.max(0, (portraitImg.naturalHeight - sh) * 0.14);
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(frameX, frameY, frameW, frameH);
    ctx.clip();
    ctx.filter = 'grayscale(100%) contrast(1.12)';
    ctx.drawImage(portraitImg, sx, sy, sw, sh, frameX, frameY, frameW, frameH);
    ctx.filter = 'none';
    ctx.restore();
  } else {
    // Editorial typographic fallback block (guaranteed safe when offline/blocked)
    ctx.save();
    ctx.fillStyle = '#1E1B18';
    ctx.fillRect(frameX, frameY, frameW, frameH);
    ctx.strokeStyle = 'rgba(215, 184, 122, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(frameX + 14, frameY + 14, frameW - 28, frameH - 28);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.font = '700 22px -apple-system, sans-serif';
    ctx.fillText(input.wordmark.toUpperCase(), W / 2, frameY + 84);

    ctx.fillStyle = '#F5F2EB';
    ctx.font = '700 132px "Songti SC", "Noto Serif SC", Georgia, serif';
    ctx.fillText(input.monogram, W / 2, frameY + frameH / 2 + 6);

    ctx.fillStyle = '#D7B87A';
    ctx.font = '600 16px Georgia, serif';
    ctx.fillText(input.figureNameEn.toUpperCase(), W / 2, frameY + frameH - 54);
    ctx.restore();
  }

  // Subtle hairline frame border around portrait
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(frameX, frameY, frameW, frameH);

  // Caption line inside bottom of color-field visual
  ctx.fillStyle = isLightField ? 'rgba(30,27,24,0.8)' : 'rgba(255,255,255,0.88)';
  ctx.font = '600 14px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${input.era}  ·  ${input.field}`, W / 2, tearY - 34);

  // ===== LOWER TICKET STUB (#F5F1E8) =====
  ctx.fillStyle = '#F5F1E8';
  ctx.fillRect(ticketX, tearY, ticketW, ticketY + ticketH - tearY);

  // Header
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9E7E43';
  ctx.font = '700 13px -apple-system, sans-serif';
  ctx.fillText(
    input.lang === 'zh'
      ? '女性觉醒博物馆 · Women’s Awakening Museum'
      : "WOMEN'S AWAKENING MUSEUM",
    ticketX + 36,
    tearY + 48
  );

  // Pioneer Name + Right MBTI badge
  ctx.fillStyle = '#1E1B18';
  ctx.font = '700 34px "Songti SC", "Noto Serif SC", Georgia, serif';
  ctx.fillText(input.figureName, ticketX + 36, tearY + 96);

  ctx.fillStyle = '#6E665C';
  ctx.font = '500 15px Georgia, serif';
  ctx.fillText(input.figureNameEn, ticketX + 36, tearY + 124);

  // MBTI + Archetype Pill
  const badgeText = `${input.mbti} · ${input.archetype}`;
  ctx.font = '700 14px -apple-system, "PingFang SC", sans-serif';
  const badgeW = Math.min(220, ctx.measureText(badgeText).width + 28);
  const badgeX = ticketX + ticketW - 36 - badgeW;
  const badgeY = tearY + 72;
  ctx.fillStyle = '#1E1B18';
  ctx.fillRect(badgeX, badgeY, badgeW, 38);
  ctx.fillStyle = '#D7B87A';
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, badgeX + badgeW / 2, badgeY + 24);

  // Hairline separator
  ctx.strokeStyle = 'rgba(30,27,24,0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(ticketX + 36, tearY + 148);
  ctx.lineTo(ticketX + ticketW - 36, tearY + 148);
  ctx.stroke();

  // Visitor's Explored Question
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9E7E43';
  ctx.font = '700 13px -apple-system, sans-serif';
  ctx.fillText(input.lang === 'zh' ? '本次探索的问题' : 'QUESTION EXPLORED', ticketX + 36, tearY + 180);

  ctx.fillStyle = '#1E1B18';
  ctx.font = '700 24px "Songti SC", "Noto Serif SC", Georgia, serif';
  const qLines = wrapLines(ctx, `「${input.question}」`, ticketW - 72, 2);
  let qY = tearY + 218;
  for (const line of qLines) {
    ctx.fillText(line, ticketX + 36, qY);
    qY += 34;
  }

  ctx.fillStyle = '#736A5F';
  ctx.font = '400 15px "Songti SC", "PingFang SC", sans-serif';
  ctx.fillText(
    input.lang === 'zh'
      ? '你现在的纠结，有人已经走过。'
      : 'The doubt you carry today has already been walked through.',
    ticketX + 36,
    tearY + 292
  );

  // Ticket metadata + round dashed vermilion seal
  ctx.fillStyle = '#82796E';
  ctx.font = '600 12px -apple-system, sans-serif';
  ctx.fillText('TICKET NO.', ticketX + 36, tearY + 340);
  ctx.fillText('DATE', ticketX + 260, tearY + 340);

  ctx.fillStyle = '#1E1B18';
  ctx.font = '700 18px Georgia, serif';
  ctx.fillText(input.ticketNo, ticketX + 36, tearY + 366);
  ctx.fillText(input.dateLabel, ticketX + 260, tearY + 366);

  // Round dashed vermilion museum seal stamp
  const sealX = ticketX + ticketW - 86;
  const sealY = tearY + 338;
  ctx.save();
  ctx.translate(sealX, sealY);
  ctx.rotate(-0.16);
  ctx.strokeStyle = '#B6261E';
  ctx.lineWidth = 2.2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#B6261E';
  ctx.textAlign = 'center';
  ctx.font = '700 15px "Songti SC", "Noto Serif SC", serif';
  ctx.fillText('觉醒', 0, -4);
  ctx.fillText('藏印', 0, 16);
  ctx.restore();

  // ===== BOTTOM BARCODE FOOTER =====
  const footerLineY = tearY + 402;
  ctx.strokeStyle = 'rgba(30,27,24,0.16)';
  ctx.lineWidth = 1;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(ticketX + 36, footerLineY);
  ctx.lineTo(ticketX + ticketW - 36, footerLineY);
  ctx.stroke();
  ctx.setLineDash([]);

  const barcodeW = 390;
  const barcodeH = 54;
  const barcodeX = (W - barcodeW) / 2;
  const barcodeY = footerLineY + 26;
  const bars = buildBarcodeBars(input.ticketNo, barcodeW, barcodeH);
  ctx.fillStyle = '#1E1B18';
  for (const bar of bars) {
    ctx.fillRect(barcodeX + bar.x, barcodeY, bar.width, bar.height);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#5C554C';
  ctx.font = '600 13px "SFMono-Regular", Menlo, Consolas, monospace';
  ctx.fillText(input.ticketNo, W / 2, barcodeY + barcodeH + 22);

  ctx.fillStyle = '#9E7E43';
  ctx.font = '600 14px Georgia, serif';
  ctx.fillText('awakening.mangofolio.com', W / 2, barcodeY + barcodeH + 46);

  ctx.restore(); // End ticket clip

  // ===== PHYSICAL PERFORATED TEAR LINE & SEMICIRCULAR PUNCHED NOTCHES =====
  ctx.save();
  ctx.strokeStyle = 'rgba(245, 241, 232, 0.9)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(ticketX + notchR + 8, tearY);
  ctx.lineTo(ticketX + ticketW - notchR - 8, tearY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Punched semicircular notches matching backdrop
  ctx.fillStyle = bgHex;
  ctx.beginPath();
  ctx.arc(ticketX, tearY, notchR, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ticketX + ticketW, tearY, notchR, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function canvasToJpegBlob(canvas: HTMLCanvasElement, quality = 0.92): Promise<Blob | null> {
  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), 'image/jpeg', quality);
    } catch {
      resolve(null);
    }
  });
}

function exportCanvasAsJpeg(canvas: HTMLCanvasElement, quality = 0.92): Promise<{ blob: Blob; dataUrl: string } | null> {
  return new Promise((resolve) => {
    try {
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      canvasToJpegBlob(canvas, quality).then((blob) => {
        if (blob && dataUrl.startsWith('data:image/jpeg')) {
          resolve({ blob, dataUrl });
        } else {
          resolve(null);
        }
      });
    } catch {
      resolve(null);
    }
  });
}

/**
 * Generates a crisp 720x1240 collectible Exhibition Ticket Stub JPEG (.jpg, 0.92 quality).
 * Loads portraits via the locked-down same-origin `/api/portrait-proxy` first so the canvas
 * is never CORS-tainted and the real B&W portrait is preserved for WeChat/mobile long-press saving.
 */
export async function renderExhibitionTicket(
  input: TicketRenderInput
): Promise<RenderedExhibitionTicket> {
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 1240;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const safeMbti = input.mbti.trim().toLowerCase().replace(/[^a-z0-9]/g, '') || 'ticket';
  const filename = `awakening-ticket-${safeMbti}.jpg`;

  const portraitImg = await loadPortraitForCanvas(input.portraitUrl);
  if (portraitImg) {
    drawTicketCanvas(ctx, input, portraitImg);
    const exported = await exportCanvasAsJpeg(canvas, 0.92);
    if (exported) {
      return {
        blob: exported.blob,
        dataUrl: exported.dataUrl,
        usedPortrait: true,
        filename,
      };
    }
  }

  // Guaranteed clean fallback (never tainted!)
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawTicketCanvas(ctx, input, null);
  const fallback = await exportCanvasAsJpeg(canvas, 0.92);
  if (!fallback) {
    throw new Error('Failed to export exhibition ticket JPG');
  }
  return {
    blob: fallback.blob,
    dataUrl: fallback.dataUrl,
    usedPortrait: false,
    filename,
  };
}

/** Backwards-compatible alias for callers expecting the previous function name. */
export const renderExhibitionTicketBlob = renderExhibitionTicket;
