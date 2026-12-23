const zlib = require('node:zlib');

// Minimal 5x7 uppercase bitmap font for obvious DEMO placeholder PNGs (zero dependencies)
const FONT = {
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11100', '10010', '10001', '10001', '10001', '10010', '11100'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
};

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function drawText(pixels, width, height, text, startY, scale, color) {
  const upper = text.toUpperCase();
  const charW = 6 * scale;
  const totalW = upper.length * charW - scale;
  let xCursor = Math.floor((width - totalW) / 2);

  for (const ch of upper) {
    const glyph = FONT[ch] || FONT[' '];
    for (let gy = 0; gy < 7; gy++) {
      for (let gx = 0; gx < 5; gx++) {
        if (glyph[gy][gx] !== '1') continue;
        for (let sy = 0; sy < scale; sy++) {
          for (let sx = 0; sx < scale; sx++) {
            const px = xCursor + gx * scale + sx;
            const py = startY + gy * scale + sy;
            if (px < 0 || py < 0 || px >= width || py >= height) continue;
            const idx = (py * width + px) * 3;
            pixels[idx] = color[0];
            pixels[idx + 1] = color[1];
            pixels[idx + 2] = color[2];
          }
        }
      }
    }
    xCursor += charW;
  }
}

function createPlaceholderPng({ line1, line2, bg, accent }) {
  const width = 320;
  const height = 200;
  const pixels = Buffer.alloc(width * height * 3);

  // Fill background + crisp border + top band
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 3;
      const isBorder = x < 8 || y < 8 || x >= width - 8 || y >= height - 8;
      const isTopBand = y >= 8 && y < 44;
      const c = isBorder || isTopBand ? accent : bg;
      pixels[idx] = c[0];
      pixels[idx + 1] = c[1];
      pixels[idx + 2] = c[2];
    }
  }

  drawText(pixels, width, height, 'DEMO ONLY', 15, 3, [255, 255, 255]);
  drawText(pixels, width, height, line1, 78, 3, accent);
  drawText(pixels, width, height, line2, 126, 2, [60, 72, 66]);
  drawText(pixels, width, height, 'NOT A REAL DOC', 162, 2, [140, 60, 50]);

  // Build PNG scanlines (filter byte 0 per row)
  const stride = width * 3;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const compressed = zlib.deflateSync(raw, { level: 6 });

  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function generatePlaceholderBuffers() {
  return {
    photo: createPlaceholderPng({
      line1: 'DEMO PHOTO',
      line2: 'PLACEHOLDER IMAGE',
      bg: [232, 244, 239],
      accent: [11, 110, 79],
    }),
    cnic: createPlaceholderPng({
      line1: 'B-FORM/CNIC',
      line2: 'SAMPLE PLACEHOLDER',
      bg: [250, 240, 227],
      accent: [166, 92, 18],
    }),
    domicile: createPlaceholderPng({
      line1: 'DOMICILE',
      line2: 'SAMPLE PLACEHOLDER',
      bg: [234, 241, 252],
      accent: [29, 78, 216],
    }),
    noc: createPlaceholderPng({
      line1: 'NO OBJECTION',
      line2: 'SAMPLE NOC',
      bg: [234, 241, 252],
      accent: [29, 78, 216],
    }),
  };
}

module.exports = {
  generatePlaceholderBuffers,
};
