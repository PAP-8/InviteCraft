import { EVENT_TYPE_LABELS, isDarkHex } from '../data/themes';
import type { InviteConfig } from '../types/invite';
import { formatEventDate, formatEventTime } from './calendar';

function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  focalPoint: string
) {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = focalPoint === 'left' ? 0 : focalPoint === 'right' ? img.width - sw : (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = focalPoint === 'top' ? 0 : focalPoint === 'bottom' ? img.height - sh : (img.height - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

/**
 * Generates and downloads a high-resolution 1080×1350 (4:5 portrait) PNG
 * invitation poster ready for WhatsApp status, Instagram, or sharing offline.
 * Uses pure HTML5 Canvas so zero external libraries or server rendering are needed.
 */
export async function downloadInvitePosterPng(invite: InviteConfig): Promise<void> {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is not supported in this browser.');

  const { content, media, sections, style, eventType } = invite;
  const isDark = isDarkHex(style.backgroundColor);

  // Wait for loaded web fonts so serif/display typography matches the preview.
  if (document.fonts && typeof document.fonts.ready === 'object') {
    await document.fonts.ready.catch(() => {});
  }

  // Background fill + subtle ambient glow
  ctx.fillStyle = style.backgroundColor;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width / 2, 220, 40, width / 2, 220, 560);
  glow.addColorStop(0, `${style.accentColor}26`);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Double decorative card border
  ctx.strokeStyle = `${style.accentColor}99`;
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 48, 48, width - 96, height - 96, 36);
  ctx.stroke();

  ctx.strokeStyle = `${style.accentColor}4D`;
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, 68, 68, width - 136, height - 136, 28);
  ctx.stroke();

  const headingFont =
    style.fontPairing === 'playful-rounded'
      ? '"Fredoka", system-ui, sans-serif'
      : style.fontPairing === 'clean-sans'
        ? '"Space Grotesk", system-ui, sans-serif'
        : style.fontPairing === 'editorial'
          ? '"DM Serif Display", Georgia, serif'
          : '"Cormorant Garamond", Georgia, serif';
  const bodyFont =
    style.fontPairing === 'playful-rounded'
      ? '"Nunito", system-ui, sans-serif'
      : style.fontPairing === 'clean-sans'
        ? '"Inter", system-ui, sans-serif'
        : '"Plus Jakarta Sans", system-ui, sans-serif';

  ctx.textAlign = 'center';
  let cursorY = 135;

  // Optional cover photo (only drawn when uploaded — zero empty placeholder!)
  if (media.coverPhoto?.url) {
    const img = await loadImageSafe(media.coverPhoto.url);
    if (img) {
      const pw = 340;
      const ph = 400;
      const px = (width - pw) / 2;
      const py = cursorY;
      ctx.save();
      drawRoundedRect(ctx, px, py, pw, ph, 170);
      ctx.clip();
      drawCoverImage(ctx, img, px, py, pw, ph, media.coverPhoto.focalPoint);
      ctx.restore();

      ctx.strokeStyle = style.accentColor;
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, px, py, pw, ph, 170);
      ctx.stroke();
      cursorY += ph + 62;
    }
  } else {
    cursorY += 70;
  }

  // Event type badge pill
  const badgeText = `${EVENT_TYPE_LABELS[eventType].toUpperCase()} INVITATION`;
  ctx.font = `700 20px ${bodyFont}`;
  const badgeW = Math.min(width - 200, ctx.measureText(badgeText).width + 64);
  ctx.fillStyle = `${style.accentColor}28`;
  drawRoundedRect(ctx, (width - badgeW) / 2, cursorY - 30, badgeW, 46, 23);
  ctx.fill();
  ctx.fillStyle = style.primaryColor;
  ctx.fillText(badgeText, width / 2, cursorY + 1);
  cursorY += 54;

  // Event Title
  if (content.title) {
    ctx.font = `600 24px ${bodyFont}`;
    ctx.fillStyle = isDark ? `${style.textColor}CC` : `${style.textColor}B3`;
    const titleLines = wrapCanvasText(ctx, content.title.toUpperCase(), width - 220);
    for (const line of titleLines.slice(0, 2)) {
      ctx.fillText(line, width / 2, cursorY);
      cursorY += 34;
    }
    cursorY += 16;
  }

  // Main Honoree / Couple Headline
  if (content.honorees) {
    ctx.font = `700 76px ${headingFont}`;
    ctx.fillStyle = style.primaryColor;
    const nameLines = wrapCanvasText(ctx, content.honorees, width - 200);
    for (const line of nameLines.slice(0, 2)) {
      ctx.fillText(line, width / 2, cursorY + 34);
      cursorY += 86;
    }
    cursorY += 12;
  }

  // Wedding Groom / Bride parents detail line (or Engagement/Birthday/Anniversary summary)
  const d = content.eventDetails;
  if (eventType === 'wedding' && d) {
    if (d.blessingsNote) {
      ctx.font = `italic 24px ${headingFont}`;
      ctx.fillStyle = `${style.textColor}CC`;
      const blessLines = wrapCanvasText(ctx, d.blessingsNote, width - 240);
      for (const l of blessLines.slice(0, 1)) {
        ctx.fillText(l, width / 2, cursorY);
        cursorY += 34;
      }
    }
    if (d.groomName || d.brideName) {
      cursorY += 10;
      ctx.font = `600 22px ${bodyFont}`;
      ctx.fillStyle = style.textColor;
      const groomLine = [d.groomName, d.groomParents ? `(${d.groomParents})` : ''].filter(Boolean).join(' ');
      const brideLine = [d.brideName, d.brideParents ? `(${d.brideParents})` : ''].filter(Boolean).join(' ');
      if (groomLine) {
        const gLines = wrapCanvasText(ctx, groomLine, width - 240);
        for (const l of gLines.slice(0, 2)) {
          ctx.fillText(l, width / 2, cursorY);
          cursorY += 30;
        }
      }
      ctx.fillStyle = style.accentColor;
      ctx.font = `700 20px ${bodyFont}`;
      ctx.fillText('WEDS', width / 2, cursorY + 2);
      cursorY += 32;
      ctx.fillStyle = style.textColor;
      ctx.font = `600 22px ${bodyFont}`;
      if (brideLine) {
        const bLines = wrapCanvasText(ctx, brideLine, width - 240);
        for (const l of bLines.slice(0, 2)) {
          ctx.fillText(l, width / 2, cursorY);
          cursorY += 30;
        }
      }
      cursorY += 14;
    }
  } else if (content.tagline) {
    ctx.font = `italic 30px ${headingFont}`;
    ctx.fillStyle = `${style.textColor}D9`;
    const tagLines = wrapCanvasText(ctx, content.tagline, width - 220);
    for (const l of tagLines.slice(0, 2)) {
      ctx.fillText(l, width / 2, cursorY + 6);
      cursorY += 40;
    }
    cursorY += 14;
  }

  // Divider line with center diamond
  ctx.strokeStyle = `${style.accentColor}99`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 140, cursorY);
  ctx.lineTo(width / 2 - 18, cursorY);
  ctx.moveTo(width / 2 + 18, cursorY);
  ctx.lineTo(width / 2 + 140, cursorY);
  ctx.stroke();

  ctx.fillStyle = style.accentColor;
  ctx.beginPath();
  ctx.moveTo(width / 2, cursorY - 9);
  ctx.lineTo(width / 2 + 9, cursorY);
  ctx.lineTo(width / 2, cursorY + 9);
  ctx.lineTo(width / 2 - 9, cursorY);
  ctx.closePath();
  ctx.fill();
  cursorY += 48;

  // Highlighted WHEN & WHERE info box
  const boxH = 220;
  const boxY = Math.min(cursorY, height - 355);
  ctx.fillStyle = isDark ? 'rgba(255,255,255,0.08)' : `${style.primaryColor}0D`;
  drawRoundedRect(ctx, 110, boxY, width - 220, boxH, 24);
  ctx.fill();
  ctx.strokeStyle = `${style.accentColor}77`;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top highlight stripe
  ctx.fillStyle = style.primaryColor;
  drawRoundedRect(ctx, 110, boxY, width - 220, 8, 4);
  ctx.fill();

  const dateText = formatEventDate(content.date);
  const timeText = [formatEventTime(content.time), formatEventTime(content.endTime)]
    .filter(Boolean)
    .join(' – ');

  ctx.fillStyle = style.primaryColor;
  ctx.font = `700 32px ${headingFont}`;
  ctx.fillText(dateText, width / 2, boxY + 62);

  if (timeText) {
    ctx.fillStyle = `${style.textColor}CC`;
    ctx.font = `600 22px ${bodyFont}`;
    ctx.fillText(timeText, width / 2, boxY + 98);
  }

  ctx.fillStyle = style.primaryColor;
  ctx.font = `700 28px ${bodyFont}`;
  const venueLines = wrapCanvasText(ctx, content.venueName || 'Venue TBA', width - 280);
  ctx.fillText(venueLines[0] || '', width / 2, boxY + 148);

  if (content.address) {
    ctx.fillStyle = `${style.textColor}B3`;
    ctx.font = `500 20px ${bodyFont}`;
    const addrLines = wrapCanvasText(ctx, content.address, width - 280);
    ctx.fillText(addrLines[0] || '', width / 2, boxY + 184);
  }

  // Optional Dress Code highlight line
  if (sections.showDressCode && sections.dressCode.title) {
    ctx.fillStyle = `${style.textColor}CC`;
    ctx.font = `600 20px ${bodyFont}`;
    ctx.fillText(`Dress Code: ${sections.dressCode.title}`, width / 2, height - 135);
  }

  // Subtle footer watermark
  ctx.fillStyle = `${style.textColor}88`;
  ctx.font = `500 18px ${bodyFont}`;
  ctx.fillText('Crafted with InviteCraft  •  </> by Pushkar Patil', width / 2, height - 92);

  let dataUrl: string;
  try {
    dataUrl = canvas.toDataURL('image/png');
  } catch {
    throw new Error(
      'Could not export image because the cover photo blocked cross-origin access. Re-upload the photo or use Export PDF.'
    );
  }

  const anchor = document.createElement('a');
  anchor.href = dataUrl;
  anchor.download = `${invite.slug || 'invitecraft'}-poster.png`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

function escapeHtml(raw: string | undefined): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Opens a clean, print-ready A4 PDF view via a hidden iframe (no popup blocker
 * issues and zero Builder Studio UI clutter) so users can click "Save as PDF".
 */
export function printInviteAsPdf(invite: InviteConfig): void {
  const { content, media, sections, style, eventType } = invite;
  const isDark = isDarkHex(style.backgroundColor);
  const d = content.eventDetails;
  const dateText = formatEventDate(content.date);
  const timeText = [formatEventTime(content.time), formatEventTime(content.endTime)]
    .filter(Boolean)
    .join(' – ');

  const cardBg = isDark ? 'rgba(255,255,255,0.08)' : `${style.primaryColor}0A`;
  const headingFamily =
    style.fontPairing === 'playful-rounded'
      ? "'Fredoka', system-ui, sans-serif"
      : style.fontPairing === 'clean-sans'
        ? "'Space Grotesk', system-ui, sans-serif"
        : style.fontPairing === 'editorial'
          ? "'DM Serif Display', Georgia, serif"
          : "'Cormorant Garamond', Georgia, serif";
  const bodyFamily =
    style.fontPairing === 'playful-rounded'
      ? "'Nunito', system-ui, sans-serif"
      : "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif";

  const coverHtml = media.coverPhoto?.url
    ? `<div style="margin:0 auto 24px;width:220px;height:270px;border-radius:120px 120px 16px 16px;overflow:hidden;border:2px solid ${escapeHtml(style.accentColor)};">
         <img src="${escapeHtml(media.coverPhoto.url)}" alt="" style="width:100%;height:100%;object-fit:${media.coverPhoto.fit === 'contain' ? 'contain' : 'cover'};object-position:${escapeHtml(media.coverPhoto.focalPoint)};" />
       </div>`
    : '';

  const eventDetailsHtml =
    eventType === 'wedding' && d && (d.groomName || d.brideName)
      ? `<div class="box">
           ${d.blessingsNote ? `<p style="font-style:italic;opacity:.8;margin:0 0 12px">${escapeHtml(d.blessingsNote)}</p>` : ''}
           <div class="couple">
             <div><span class="pill">THE GROOM</span><h3>${escapeHtml(d.groomName)}</h3>${d.groomParents ? `<p>${escapeHtml(d.groomParents)}</p>` : ''}</div>
             <div class="weds">&amp;</div>
             <div><span class="pill">THE BRIDE</span><h3>${escapeHtml(d.brideName)}</h3>${d.brideParents ? `<p>${escapeHtml(d.brideParents)}</p>` : ''}</div>
           </div>
           ${d.muhurthamTime ? `<p style="margin:12px 0 0;font-weight:700;color:${escapeHtml(style.primaryColor)}">${escapeHtml(d.muhurthamTime)}</p>` : ''}
         </div>`
      : '';

  const scheduleHtml =
    sections.showSchedule && sections.schedule.length > 0
      ? `<div class="section">
           <h2>Order of Events</h2>
           ${sections.schedule
             .map(
               (row) => `<div class="sch">
                 <strong>${escapeHtml(row.time)}</strong>
                 <div><b>${escapeHtml(row.title)}</b>${row.location ? ` — <span>${escapeHtml(row.location)}</span>` : ''}${row.note ? `<div style="font-size:12px;opacity:.75;margin-top:2px">${escapeHtml(row.note)}</div>` : ''}</div>
               </div>`
             )
             .join('')}
         </div>`
      : '';

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(content.honorees || content.title || 'Invitation')}</title>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,700;1,400&family=DM+Serif+Display&family=Fredoka:wght@500;700&family=Nunito:wght@400;600;700&family=Plus+Jakarta+Sans:wght@400;600;700&family=Space+Grotesk:wght@500;700&display=swap" rel="stylesheet" />
  <style>
    @page { size: A4 portrait; margin: 12mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; padding: 0; background: ${escapeHtml(style.backgroundColor)}; color: ${escapeHtml(style.textColor)}; font-family: ${bodyFamily}; }
    .sheet { border: 2px solid ${escapeHtml(style.accentColor)}; border-radius: 22px; padding: 34px 30px; text-align: center; }
    .inner { border: 1px solid ${escapeHtml(style.accentColor)}66; border-radius: 16px; padding: 28px 24px; }
    .pill { display: inline-block; padding: 4px 12px; border-radius: 999px; font-size: 10px; font-weight: 700; letter-spacing: .18em; text-transform: uppercase; background: ${escapeHtml(style.accentColor)}28; color: ${escapeHtml(style.primaryColor)}; }
    h1 { font-family: ${headingFamily}; font-size: 42px; line-height: 1.08; margin: 14px 0 8px; color: ${escapeHtml(style.primaryColor)}; }
    h2 { font-family: ${headingFamily}; font-size: 24px; margin: 0 0 12px; color: ${escapeHtml(style.primaryColor)}; }
    h3 { font-family: ${headingFamily}; font-size: 22px; margin: 6px 0 4px; color: ${escapeHtml(style.primaryColor)}; }
    .box { margin: 18px 0; padding: 16px; border: 1px solid ${escapeHtml(style.accentColor)}77; border-top: 4px solid ${escapeHtml(style.primaryColor)}; border-radius: 14px; background: ${cardBg}; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin: 18px 0; }
    .couple { display: grid; grid-template-columns: 1fr 48px 1fr; gap: 8px; align-items: center; }
    .couple p { font-size: 12px; opacity: .8; margin: 0; }
    .weds { font-family: ${headingFamily}; font-size: 28px; color: ${escapeHtml(style.accentColor)}; }
    .section { margin-top: 22px; }
    .sch { display: grid; grid-template-columns: 95px 1fr; gap: 12px; text-align: left; padding: 10px 14px; margin-bottom: 8px; border: 1px solid ${escapeHtml(style.accentColor)}55; border-left: 4px solid ${escapeHtml(style.primaryColor)}; border-radius: 10px; font-size: 13px; background: ${cardBg}; }
    .footer { margin-top: 26px; padding-top: 14px; border-top: 1px solid ${escapeHtml(style.accentColor)}44; font-size: 11px; opacity: .7; }
  </style>
</head>
<body>
  <div class="sheet"><div class="inner">
    ${coverHtml}
    <span class="pill">${escapeHtml(EVENT_TYPE_LABELS[eventType])} Invitation</span>
    ${content.title ? `<p style="font-size:12px;letter-spacing:.2em;text-transform:uppercase;opacity:.75;margin:14px 0 0">${escapeHtml(content.title)}</p>` : ''}
    ${content.honorees ? `<h1>${escapeHtml(content.honorees)}</h1>` : ''}
    ${content.tagline ? `<p style="font-family:${headingFamily};font-style:italic;font-size:18px;margin:0 0 12px;opacity:.85">${escapeHtml(content.tagline)}</p>` : ''}
    ${content.description ? `<p style="font-size:13px;line-height:1.55;max-width:520px;margin:0 auto 14px;opacity:.85">${escapeHtml(content.description)}</p>` : ''}
    ${eventDetailsHtml}
    <div class="grid">
      <div class="box" style="margin:0"><span class="pill">When</span><h3>${escapeHtml(dateText)}</h3><p style="font-size:12px;margin:0;opacity:.85">${escapeHtml(timeText || 'Time TBA')}</p></div>
      <div class="box" style="margin:0"><span class="pill">Where</span><h3>${escapeHtml(content.venueName || 'Venue TBA')}</h3><p style="font-size:12px;margin:0;opacity:.85">${escapeHtml(content.address)}</p></div>
    </div>
    ${scheduleHtml}
    ${(sections.showDressCode || sections.showGiftNote) ? `<div class="grid">
      ${sections.showDressCode ? `<div class="box" style="margin:0"><span class="pill">Dress Code</span><h3>${escapeHtml(sections.dressCode.title || 'Dress Code')}</h3><p style="font-size:12px;margin:0;opacity:.85">${escapeHtml(sections.dressCode.description)}</p></div>` : ''}
      ${sections.showGiftNote ? `<div class="box" style="margin:0"><span class="pill">Gift Note</span><h3>${escapeHtml(sections.giftNote.title || 'With Love')}</h3><p style="font-size:12px;margin:0;opacity:.85">${escapeHtml(sections.giftNote.message)}</p></div>` : ''}
    </div>` : ''}
    <div class="footer">
      ${content.hostContact ? `<div>Host Contact: ${escapeHtml(content.hostContact)}</div>` : ''}
      <div style="margin-top:4px">Crafted with InviteCraft • &lt;/&gt; by Pushkar Patil</div>
    </div>
  </div></div>
</body>
</html>`;

  const existing = document.getElementById('invitecraft-print-frame');
  if (existing) existing.remove();

  const iframe = document.createElement('iframe');
  iframe.id = 'invitecraft-print-frame';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    iframe.remove();
    throw new Error('Could not prepare PDF print preview.');
  }
  doc.open();
  doc.write(html);
  doc.close();

  // Wait briefly for fonts & inline/data URL images to settle before triggering Save as PDF.
  window.setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    window.setTimeout(() => iframe.remove(), 2000);
  }, 550);
}
