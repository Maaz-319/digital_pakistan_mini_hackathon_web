const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { UPLOAD_DIR, MAX_UPLOAD_BYTES } = require('../config');

const JPEG_MAGIC = [0xff, 0xd8, 0xff];
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function detectImageType(buffer) {
  if (buffer.length >= 3 && JPEG_MAGIC.every((b, i) => buffer[i] === b)) {
    return { mime: 'image/jpeg', ext: 'jpg' };
  }
  if (buffer.length >= 8 && PNG_MAGIC.every((b, i) => buffer[i] === b)) {
    return { mime: 'image/png', ext: 'png' };
  }
  return null;
}

function parseImageUpload(payload, label) {
  if (!payload || typeof payload !== 'object' || typeof payload.dataBase64 !== 'string') {
    return { error: `${label} is required.` };
  }

  let base64 = payload.dataBase64.trim();
  let declaredMime = typeof payload.mimeType === 'string' ? payload.mimeType.trim().toLowerCase() : '';

  const dataUrlMatch = base64.match(/^data:([^;]+);base64,(.+)$/i);
  if (dataUrlMatch) {
    if (!declaredMime) declaredMime = dataUrlMatch[1].toLowerCase();
    base64 = dataUrlMatch[2];
  }

  if (declaredMime && declaredMime !== 'image/jpeg' && declaredMime !== 'image/png') {
    return { error: `${label} must be a JPG or PNG image.` };
  }

  // Reject clearly oversized base64 strings before decoding
  const maxBase64Len = Math.ceil((MAX_UPLOAD_BYTES * 4) / 3) + 64;
  if (!base64 || base64.length > maxBase64Len) {
    return { error: `${label} must be 500 KB or smaller.` };
  }

  let buffer;
  try {
    buffer = Buffer.from(base64, 'base64');
  } catch {
    return { error: `${label} is not a valid image file.` };
  }

  if (buffer.length === 0) {
    return { error: `${label} is empty.` };
  }
  if (buffer.length > MAX_UPLOAD_BYTES) {
    return { error: `${label} must be 500 KB or smaller.` };
  }

  const detected = detectImageType(buffer);
  if (!detected) {
    return { error: `${label} must be a valid JPG or PNG image.` };
  }

  if (declaredMime && declaredMime !== detected.mime) {
    return { error: `${label} file content does not match its image type.` };
  }

  return { buffer, mime: detected.mime, ext: detected.ext };
}

function saveUploadBuffer(buffer, ext) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const fileName = `${crypto.randomUUID()}.${ext}`;
  const fullPath = path.resolve(UPLOAD_DIR, fileName);
  fs.writeFileSync(fullPath, buffer);
  return fileName;
}

function deleteUploadQuietly(fileName) {
  if (!fileName) return;
  try {
    const resolved = resolveUploadPath(fileName);
    if (resolved && fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
  } catch {
    // ignore cleanup failures
  }
}

function resolveUploadPath(fileName) {
  if (typeof fileName !== 'string' || !fileName) return null;
  const safeBase = path.basename(fileName);
  if (safeBase !== fileName) return null;
  const baseDir = path.resolve(UPLOAD_DIR);
  const target = path.resolve(baseDir, safeBase);
  if (!target.startsWith(baseDir + path.sep)) return null;
  return target;
}

module.exports = {
  parseImageUpload,
  saveUploadBuffer,
  deleteUploadQuietly,
  resolveUploadPath,
};
