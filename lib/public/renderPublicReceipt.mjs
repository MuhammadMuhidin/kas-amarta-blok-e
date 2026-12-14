export function renderPublicReceipt(canvas, data, scale = 2) {
  const w = 440, l = 24, r = 416, mid = 220;
  const green = '#00864b', dark = '#0f172a', muted = '#475569', line = '#cbd5e1';
  const trash = Number(data.trashAmount) > 0, proof = Boolean(data.proofId);
  const extra = (proof ? 32 : 0) + (trash ? 22 : 0);
  const h = 420 + extra;
  canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale);
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Canvas tidak tersedia');
  c.scale(scale, scale);
  c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
  function text(s, x, y, size = 13, weight = 400, color = dark, align = 'left', max = 392) {
    s = String(s ?? '');
    c.textAlign = align; c.textBaseline = 'alphabetic';
    do { c.font = `${weight} ${size}px Arial, Helvetica, sans-serif`; if (c.measureText(s).width <= max || size <= 8) break; size -= .5; } while (true);
    c.fillStyle = color; c.fillText(s, x, y, max);
  }
  function center(s, x, y, size, weight, color, max) { text(s, x, y, size, weight, color, 'center', max); }
  function rule(x1, y1, x2, y2, dashed = false) {
    c.beginPath(); c.strokeStyle = line; c.lineWidth = .8; c.setLineDash(dashed ? [3, 3] : []);
    c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]);
  }
  function pill(x, y, width, height, radius, fill, stroke) {
    c.beginPath(); c.roundRect(x, y, width, height, radius); c.fillStyle = fill; c.fill();
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = .8; c.stroke(); }
  }
  function icon(kind, x, y, size = 18) {
    c.save(); c.translate(x, y); c.scale(size / 24, size / 24); c.strokeStyle = green; c.lineWidth = 1.7; c.lineCap = 'round'; c.lineJoin = 'round';
    const paths = { calendar:'M5 5H19Q21 5 21 7V19Q21 21 19 21H5Q3 21 3 19V7Q3 5 5 5ZM7 2V8M17 2V8M3 11H21M8 15H9M15 15H16M8 18H9', document:'M6 3H14L20 9V21H6Q4 21 4 19V5Q4 3 6 3ZM14 3V9H20M8 13H16M8 17H14', home:'M2 11L12 3L22 11M5 9V21H19V9M10 21V14H14V21', layers:'M12 3L22 8L12 13L2 8ZM2 12L12 17L22 12M2 16L12 21L22 16', clock:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M12 6V12L17 15', check:'M5 12L10 17L20 6' };
    if (kind === 'check') c.lineWidth = 3;
    c.stroke(new Path2D(paths[kind])); c.restore();
  }
  function field(kind, label, value, x, y, max, bold = false) {
    icon(kind, x, y - 3); text(label, x + 28, y + 3, 10.5, 400, muted, 'left', max - 28);
    text(value, x + 28, y + 21, 14, bold ? 700 : 400, dark, 'left', max - 28);
  }
  // Layered green waves are drawn as vectors, not embedded images.
  c.fillStyle = '#78cda0'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w, 25); c.bezierCurveTo(330, -3, 190, 47, 0, 25); c.closePath(); c.fill();
  const grad = c.createLinearGradient(0, 0, w, 0); grad.addColorStop(0, '#07984e'); grad.addColorStop(1, '#159c55');
  c.fillStyle = grad; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.bezierCurveTo(290, 34, 190, 11, 100, 15); c.bezierCurveTo(55, 15, 24, 17, 0, 29); c.closePath(); c.fill();
  center(data.subtitle, mid, 45, 13, 500, muted, 392); center(data.title, mid, 72, 20, 800, dark, 392);
  const period = `Periode: ${data.periodDisplay}`;
  c.font = '600 15px Arial, Helvetica, sans-serif'; const pw = Math.min(c.measureText(period).width, 260); const px = mid - (pw + 26) / 2;
  rule(l, 93, px - 10, 93); rule(px + pw + 36, 93, r, 93); icon('calendar', px, 82, 19); text(period, px + 25, 99, 15, 600, green, 'left', 260);
  let y = 123;
  field('document', 'ID Pembayaran', data.paymentId, l, y, 238);
  rule(252, y - 1, 252, y + 25);
  const bx = 294, by = y + 1, bw = 112, bh = 28;
  pill(bx, by, bw, bh, 14, '#dcf7e7', '#76cd8e');
  icon('check', bx + 16, by + 6, 16);
  c.font = '700 16px Arial, Helvetica, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  const m = c.measureText('LUNAS'); const a = m.actualBoundingBoxAscent || 12, d = m.actualBoundingBoxDescent || 0;
  c.fillStyle = green; c.fillText('LUNAS', bx + 72, by + (bh + a - d) / 2);
  y += 42;
  if (proof) { text('ID Bukti (Ref)', l + 28, y - 2, 10.5, 400, muted); text(data.proofId, l + 28, y + 14, 12, 400, dark, 'left', 364); y += 32; }
  rule(l, y, r, y); y += 14;
  field('home', 'Nomor Rumah', data.house, l, y, 182, true); rule(mid, y - 2, mid, y + 25);
  field('calendar', 'Tanggal Pembayaran', data.paymentDate, mid + 14, y, 182); y += 37;
  rule(l, y, r, y, true); y += 21;
  text('Iuran Kas', l + 3, y, 14, 400); text(data.cashDisplay, r - 3, y, 14, 700, dark, 'right', 190); y += 22;
  if (trash) { text('Iuran Sampah', l + 3, y, 14); text(data.trashDisplay, r - 3, y, 14, 700, dark, 'right', 190); y += 22; }
  pill(l - 6, y - 8, r - l + 12, 34, 11, '#dff7e8'); text('TOTAL', l + 6, y + 15, 19, 800, green); text(data.totalDisplay, r - 6, y + 15, 19, 800, green, 'right', 230); y += 37;
  rule(l, y, r, y, true); y += 14;
  field('layers', 'Diterbitkan oleh', 'Sistem Kas Amarta', l, y, 188, true); rule(mid, y - 2, mid, y + 25);
  field('clock', 'Diunduh pada', data.downloadedAt, mid + 14, y, 182, true); y += 50;
  center('Dokumen ini diterbitkan secara elektronik.', mid, y, 10.5, 400, muted, 392); y += 16;
  if (data.receiptNo) center(`No. Kuitansi: ${data.receiptNo}`, mid, y, 10.5, 400, muted, 392);
  c.fillStyle = '#d4f3e4'; c.beginPath(); c.moveTo(0, h - 14); c.bezierCurveTo(100, h - 33, 200, h + 6, 300, h - 12); c.bezierCurveTo(360, h - 24, 410, h - 25, w, h - 13); c.lineTo(w, h); c.lineTo(0, h); c.closePath(); c.fill();
  return canvas;
}
