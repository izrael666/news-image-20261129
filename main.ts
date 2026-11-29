// The World in One Page — Sunday, 29 November 2026.
// Draws a one-page newspaper front page (1024x1024 PNG) with its own
// 5x7 pixel font and its own PNG encoder. Node standard library only,
// no network, no clock: the same input always writes the same bytes.
const fs = require('node:fs');
const zlib = require('node:zlib');
const path = require('node:path');

const W = 1024;
const H = 1024;
const PAPER = [251, 250, 245];
const INK = [17, 17, 17];
const RED = [178, 35, 27];
const GREY = [107, 107, 102];
const LIGHT = [232, 231, 224];
const BLUE = [24, 62, 110];

// ---- canvas ---------------------------------------------------------------
const px = Buffer.alloc(W * H * 3);
function fillAll(c) {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = c[0]; px[i * 3 + 1] = c[1]; px[i * 3 + 2] = c[2];
  }
}
function setPix(x, y, c) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}
function fillRect(x, y, w, h, c) {
  const x0 = Math.max(0, x), y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w), y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) setPix(xx, yy, c);
  }
}
function hline(x, y, w, c, t) {
  fillRect(x, y, w, t || 1, c);
}
function vline(x, y, h, c, t) {
  fillRect(x, y, t || 1, h, c);
}
function box(x, y, w, h, c, t) {
  const th = t || 1;
  fillRect(x, y, w, th, c);
  fillRect(x, y + h - th, w, th, c);
  fillRect(x, y, th, h, c);
  fillRect(x + w - th, y, th, h, c);
}

// ---- 5x7 pixel font -------------------------------------------------------
// Each glyph is 5 columns; each column byte holds 7 rows, bit 0 = top row.
const FONT = {
  A: [0x7E, 0x09, 0x09, 0x09, 0x7E], B: [0x7F, 0x49, 0x49, 0x49, 0x36],
  C: [0x3E, 0x41, 0x41, 0x41, 0x22], D: [0x7F, 0x41, 0x41, 0x22, 0x1C],
  E: [0x7F, 0x49, 0x49, 0x49, 0x41], F: [0x7F, 0x09, 0x09, 0x09, 0x01],
  G: [0x3E, 0x41, 0x49, 0x49, 0x7A], H: [0x7F, 0x08, 0x08, 0x08, 0x7F],
  I: [0x00, 0x41, 0x7F, 0x41, 0x00], J: [0x20, 0x40, 0x41, 0x3F, 0x01],
  K: [0x7F, 0x08, 0x14, 0x22, 0x41], L: [0x7F, 0x40, 0x40, 0x40, 0x40],
  M: [0x7F, 0x02, 0x0C, 0x02, 0x7F], N: [0x7F, 0x04, 0x08, 0x10, 0x7F],
  O: [0x3E, 0x41, 0x41, 0x41, 0x3E], P: [0x7F, 0x09, 0x09, 0x09, 0x06],
  Q: [0x3E, 0x41, 0x51, 0x21, 0x5E], R: [0x7F, 0x09, 0x19, 0x29, 0x46],
  S: [0x46, 0x49, 0x49, 0x49, 0x31], T: [0x01, 0x01, 0x7F, 0x01, 0x01],
  U: [0x3F, 0x40, 0x40, 0x40, 0x3F], V: [0x1F, 0x20, 0x40, 0x20, 0x1F],
  W: [0x3F, 0x40, 0x38, 0x40, 0x3F], X: [0x63, 0x14, 0x08, 0x14, 0x63],
  Y: [0x07, 0x08, 0x70, 0x08, 0x07], Z: [0x61, 0x51, 0x49, 0x45, 0x43],
  '0': [0x3E, 0x51, 0x49, 0x45, 0x3E], '1': [0x00, 0x42, 0x7F, 0x40, 0x00],
  '2': [0x42, 0x61, 0x51, 0x49, 0x46], '3': [0x21, 0x41, 0x45, 0x4B, 0x31],
  '4': [0x18, 0x14, 0x12, 0x7F, 0x10], '5': [0x27, 0x45, 0x45, 0x45, 0x39],
  '6': [0x3C, 0x4A, 0x49, 0x49, 0x30], '7': [0x01, 0x71, 0x09, 0x05, 0x03],
  '8': [0x36, 0x49, 0x49, 0x49, 0x36], '9': [0x06, 0x49, 0x49, 0x29, 0x1E],
  ' ': [0, 0, 0, 0, 0], '.': [0x00, 0x60, 0x60, 0x00, 0x00],
  ',': [0x00, 0x50, 0x30, 0x00, 0x00], ';': [0x00, 0x49, 0x39, 0x00, 0x00],
  ':': [0x00, 0x36, 0x36, 0x00, 0x00], '!': [0x00, 0x00, 0x5F, 0x00, 0x00],
  '?': [0x02, 0x01, 0x51, 0x09, 0x06], "'": [0x00, 0x03, 0x00, 0x00, 0x00],
  '"': [0x00, 0x03, 0x00, 0x03, 0x00], '-': [0x00, 0x08, 0x08, 0x08, 0x00],
  '/': [0x20, 0x10, 0x08, 0x04, 0x02], '(': [0x00, 0x1C, 0x22, 0x41, 0x00],
  ')': [0x00, 0x41, 0x22, 0x1C, 0x00], '&': [0x36, 0x49, 0x55, 0x22, 0x50],
  '%': [0x23, 0x13, 0x08, 0x64, 0x62], '$': [0x24, 0x2A, 0x7F, 0x2A, 0x12],
  '#': [0x14, 0x7F, 0x14, 0x7F, 0x14], '@': [0x3E, 0x41, 0x5D, 0x55, 0x1E],
  '*': [0x00, 0x14, 0x08, 0x14, 0x00], '+': [0x00, 0x08, 0x3E, 0x08, 0x00],
  '=': [0x00, 0x14, 0x14, 0x14, 0x00],
  '\u2019': [0x00, 0x03, 0x00, 0x00, 0x00],
  '\u2013': [0x00, 0x08, 0x08, 0x08, 0x00],
  '\u2014': [0x08, 0x08, 0x08, 0x08, 0x08],
  '\u00B7': [0x00, 0x00, 0x18, 0x18, 0x00],
  '\u201C': [0x00, 0x03, 0x00, 0x03, 0x00],
  '\u201D': [0x00, 0x03, 0x00, 0x03, 0x00],
};
const FALLBACK = [0x7F, 0x41, 0x41, 0x41, 0x7F];
function glyphOf(ch) {
  const up = ch.toUpperCase();
  return FONT[up] || FONT[ch] || FALLBACK;
}
function textWidth(s, scale) {
  return s.length * 6 * scale - scale;
}
function drawChar(x, y, ch, scale, color) {
  const g = glyphOf(ch);
  for (let c = 0; c < 5; c++) {
    const col = g[c];
    for (let r = 0; r < 7; r++) {
      if (col & (1 << r)) fillRect(x + c * scale, y + r * scale, scale, scale, color);
    }
  }
}
function drawText(x, y, s, scale, color) {
  let cx = x;
  for (const ch of s) {
    if (ch !== ' ') drawChar(cx, y, ch, scale, color);
    cx += 6 * scale;
  }
  return cx;
}
function drawTextCentered(cx, y, s, scale, color) {
  drawText(cx - Math.floor(textWidth(s, scale) / 2), y, s, scale, color);
}
function wrapText(s, maxW, scale) {
  const words = s.split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (textWidth(test, scale) <= maxW || !cur) cur = test;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}
function drawPara(x, y, s, maxW, scale, color, lh) {
  const lines = wrapText(s, maxW, scale);
  const step = lh || Math.round(9 * scale);
  lines.forEach((ln, i) => drawText(x, y + i * step, ln, scale, color));
  return lines.length;
}

// ---- PNG encoder ----------------------------------------------------------
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG() {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    px.copy(raw, y * (1 + W * 3) + 1, y * W * 3, (y + 1) * W * 3);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---- the day's news: 50 stories -------------------------------------------
const LEAD = {
  tag: 'LEAD \u00B7 MADRID',
  head: 'Spain votes as far right nears power',
  dek: 'Spaniards cast ballots in a snap general election for 350 deputies and 209 senators. Polls put the conservative People\u2019s Party first \u2014 but governing will likely need the far-right Vox party, in sight of its strongest result ever.',
  stats: [
    ['350', 'DEPUTIES ELECTED'],
    ['209', 'SENATORS ELECTED'],
    ['1ST', 'PP AHEAD IN POLLS'],
  ],
};
const FEATURED = [
  {
    tag: 'JERUSALEM',
    head: 'Netanyahu and Eisenkot meet on unity deal',
    dek: 'The caretaker premier and his rival talk over a rotating premiership, with Eisenkot offered the first turn \u2014 hours after the offer was made public.',
  },
  {
    tag: 'STRAIT OF HORMUZ',
    head: 'Two tankers hit mines as blockade bites',
    dek: 'Iran\u2019s navy says a tanker caught fire after striking a mine east of the strait, with fighting in Yemen still raging and a US blockade in force.',
  },
  {
    tag: 'RIYADH',
    head: 'Pakistan sends troops to Saudi Arabia',
    dek: 'Islamabad deploys forces after Houthi missile and drone attacks, as a Houthi-led coalition threatens Saudi Red Sea ports.',
  },
  {
    tag: 'KYIV',
    head: 'Russia downs 1,246 drones in one night',
    dek: 'Moscow claims one of the war\u2019s biggest interception counts as Zelenskyy warns of an imminent major strike on the power grid.',
  },
];
const BRIEFS = [
  ['Duterte trial opens', 'Former Philippine president Rodrigo Duterte, 81, faces trial at the ICC in The Hague on crimes against humanity charges.'],
  ['Myanmar strikes kill 60', 'Airstrikes kill more than 60 people, including guests at a wedding, in the latest escalation of the civil war.'],
  ['Quake shakes Kamchatka', 'A magnitude 6.7 earthquake strikes Russia\u2019s Kamchatka peninsula early Sunday; no tsunami threat is seen.'],
  ['Taiwan counts local votes', 'The ruling party concedes the Taipei mayor race but makes gains elsewhere as China watches the results.'],
  ['US cartel hotline angers Mexico', 'The DEA opens anonymous tip lines in Mexico; its president calls the move interference over fentanyl.'],
  ['Drones repelled at UK base', 'US forces repel drones that approached a British air base used by American fighter jets.'],
  ['Puerto Rico takes to the streets', 'Thousands protest in San Juan over record power bills, the cost of living and failing services.'],
  ['COP31 ends without a fossil-fuel line', 'Climate talks in Antalya close two days late; the final text never mentions fossil fuels.'],
  ['Falklands oil bid fails 18-3', 'A sea-law tribunal rejects Argentina\u2019s bid to halt UK-licensed drilling at the Sea Lion field.'],
];
const REGIONS = [
  ['MIDDLE EAST', [
    'Israeli strike kills two MSF staff at a Gaza medical facility.',
    'Iran warns Iraq against serving Trump\u2019s agenda.',
    'Kuwait base drone attack called a false flag to widen the war.',
    'Armed men seize a cargo ship off Yemen, UK agency says.',
    'Saudi-led coalition says it hit assets behind Houthi attacks.',
    'Turkiye\u2019s foreign minister urges the Muslim world to shape the new order.',
  ]],
  ['EUROPE', [
    'France falls into recession as it wrestles its deficit.',
    'UK net migration drops to its lowest since 1997.',
    'Albania protest turns violent in student-led anti-government rally.',
    'Eight hurt, three held as activists clash with police in Tirana.',
    'Stockholm marchers demand an end to Israel\u2019s Gaza attacks.',
    'Meloni confronts Zelenskyy over the Benghazi incident.',
    'Russian-linked subversion in Europe grows 16%, report says.',
  ]],
  ['AFRICA', [
    'Uganda begins Africa\u2019s first trial of an mRNA Ebola vaccine.',
    'Cameroon women lead Red Friday marches against femicide.',
    'Algeria counts votes after local elections close.',
  ]],
  ['ASIA-PACIFIC', [
    'India\u2019s cabinet backs a women\u2019s reservation and delimitation bill.',
    'NAVYA 2.0 skill plan for young women launches in Haridwar.',
    'India\u2019s women beat China 3-1 to take the hockey Champions Trophy.',
    'India sweeps both junior world chess titles in Caracas.',
    'US military contractor detained for trespass in Okinawa.',
    'China\u2019s car output boom raises safety-standard questions.',
  ]],
  ['AMERICAS', [
    'Havana celebrates troubadour Silvio Rodriguez\u2019s 80th birthday.',
    'Beach Boys co-founder Mike Love dies at 85.',
    'Costa Rica bars the UN rapporteur on the Palestinian territories.',
    'Palmeiras beat Estudiantes 1-0 for a fourth Libertadores title.',
    'Son scores twice as LAFC win again.',
    'Eagles stun Cowboys 39-38 in a Thanksgiving thriller.',
    'Rio oil workers and Oakland dockers stand together over Cuba.',
  ]],
  ['MARKETS & TECH', [
    'Google: AI agents must use MCP servers for Workspace from February.',
    'Samsung shows its board a first look at a humanoid robot.',
    'DeepMind credits recursive self-improvement for its new models.',
    'SQL flaw found in a free e-government platform serving 2 billion.',
    'AI-written lawsuits are flooding German courts.',
    'Harvard study: strict school phone bans are working.',
    'Gazprom and Turkey\u2019s Botas extend their gas deal by three years.',
  ]],
];
const TOMORROW = 'TOMORROW: SPAIN COUNTS THE BALLOTS \u00B7 DUTERTE TRIAL CONTINUES \u00B7 TAIWAN RESULTS FINALISED \u00B7 COP31 FALLOUT';
const FOOTER = 'DRAWN BY CODE \u00B7 NO NETWORK \u00B7 50 STORIES \u00B7 SOURCES: REUTERS, AP, AFP, THE DAILY EDITION, ONE TURN';

// ---- layout -----------------------------------------------------------------
const MX = 28;
const CW = W - MX * 2;

function storyCount() {
  let n = 1 + FEATURED.length + BRIEFS.length;
  for (const [, items] of REGIONS) n += items.length;
  return n;
}

function drawMasthead() {
  drawTextCentered(512, 22, 'THE WORLD IN ONE PAGE', 4, INK);
  drawTextCentered(512, 58, 'SUNDAY, 29 NOVEMBER 2026 \u00B7 50 STORIES FROM ONE DAY', 2, GREY);
  hline(MX, 80, CW, INK, 2);
  hline(MX, 84, CW, INK, 1);
}

function drawLead() {
  const y0 = 96;
  drawText(MX, y0, LEAD.tag, 2, RED);
  drawText(MX, y0 + 22, LEAD.head, 3, INK);
  drawPara(MX, y0 + 52, LEAD.dek, CW, 2, INK, 20);
  const bw = Math.floor((CW - 26) / 3);
  LEAD.stats.forEach((st, i) => {
    const x = MX + i * (bw + 13);
    const y = y0 + 124;
    box(x, y, bw, 62, INK, 1);
    drawTextCentered(x + Math.floor(bw / 2), y + 10, st[0], 3, RED);
    drawTextCentered(x + Math.floor(bw / 2), y + 40, st[1], 1, GREY);
  });
  hline(MX, y0 + 198, CW, INK, 2);
}

function drawFeatured() {
  const y0 = 306;
  FEATURED.forEach((f, i) => {
    const y = y0 + i * 40;
    drawText(MX, y, f.tag, 1, RED);
    const tx = MX + textWidth(f.tag, 1) + 18;
    drawText(tx, y - 5, f.head, 2, INK);
    drawText(MX, y + 18, f.dek, 1, GREY);
  });
  hline(MX, y0 + 164, CW, INK, 1);
}

function drawBriefs() {
  const y0 = 480;
  drawText(MX, y0, 'IN BRIEF', 2, RED);
  const colW = Math.floor((CW - 24) / 3);
  BRIEFS.forEach((b, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = MX + col * (colW + 12);
    const y = y0 + 24 + row * 44;
    drawText(x, y, b[0], 1, INK);
    const lines = wrapText(b[1], colW - 14, 1);
    lines.slice(0, 3).forEach((ln, j) => drawText(x, y + 11 + j * 10, ln, 1, GREY));
  });
  hline(MX, y0 + 158, CW, INK, 1);
}

function drawRegions() {
  const y0 = 648;
  const colW = Math.floor((CW - 16) / 2);
  const rowH = 100;
  REGIONS.forEach((sec, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = MX + col * (colW + 16);
    const y = y0 + row * rowH;
    drawText(x, y, sec[0], 2, RED);
    sec[1].forEach((it, j) => {
      drawText(x, y + 20 + j * 10, '\u00B7 ' + it, 1, INK);
    });
  });
}

function drawTail() {
  fillRect(MX, 956, CW, 24, LIGHT);
  drawTextCentered(512, 963, TOMORROW, 1, INK);
  drawTextCentered(512, 992, FOOTER, 1, GREY);
}

// ---- self-check + main -------------------------------------------------------
function main() {
  const crypto = require('node:crypto');
  fillAll(PAPER);
  drawMasthead();
  drawLead();
  drawFeatured();
  drawBriefs();
  drawRegions();
  drawTail();
  const n = storyCount();
  if (n !== 50) throw new Error('story count is ' + n + ', expected 50');
  const png = encodePNG();
  if (png.length > 1048576) throw new Error('PNG is ' + png.length + ' bytes, over the 1 MiB cap');
  if (png[0] !== 0x89 || png[1] !== 0x50 || png[2] !== 0x4E || png[3] !== 0x47) {
    throw new Error('bad PNG signature');
  }
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || 'out';
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, 'entry.png');
  fs.writeFileSync(outFile, png);
  const sum = crypto.createHash('sha256').update(png).digest('hex');
  console.log('wrote ' + outFile + ' ' + png.length + ' bytes sha256 ' + sum + ' stories ' + n);
}

main();
