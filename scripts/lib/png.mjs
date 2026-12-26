import { deflateSync } from 'node:zlib';

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

// Standard IEEE 802.3 CRC-32 lookup table
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) !== 0 ? (0xedb88320 ^ (c >>> 1)) >>> 0 : (c >>> 1) >>> 0;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = (CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)) >>> 0;
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);

  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);

  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

/**
 * Encodes an RGBA pixel buffer into a valid PNG Buffer using pure Node.js (node:zlib).
 *
 * @param {number} width - Image width in pixels.
 * @param {number} height - Image height in pixels.
 * @param {Uint8Array | Uint8ClampedArray} rgba - Flat RGBA byte array of length width * height * 4.
 * @returns {Buffer} Valid PNG binary buffer.
 */
export function encodePng(width, height, rgba) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
    throw new RangeError(`Invalid PNG dimensions: ${width}x${height}`);
  }
  const expectedLength = width * height * 4;
  if (!rgba || rgba.length !== expectedLength) {
    throw new RangeError(
      `Invalid RGBA buffer length: expected ${expectedLength}, got ${rgba ? rgba.length : 0}`
    );
  }

  // IHDR: width (4), height (4), bitDepth=8, colorType=6 (RGBA), compression=0, filter=0, interlace=0
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type: Truecolour with alpha (RGBA)
  ihdr[10] = 0; // compression method: deflate
  ihdr[11] = 0; // filter method: adaptive
  ihdr[12] = 0; // interlace method: none

  // Raw scanlines with filter byte 0 (None) prepended to each row
  const stride = width * 4;
  const raw = Buffer.allocUnsafe(height * (stride + 1));
  const src = rgba instanceof Uint8Array ? rgba : new Uint8Array(rgba.buffer, rgba.byteOffset, rgba.byteLength);

  for (let y = 0; y < height; y++) {
    const dstOff = y * (stride + 1);
    raw[dstOff] = 0; // Filter type 0 (None)
    const srcOff = y * stride;
    raw.set(src.subarray(srcOff, srcOff + stride), dstOff + 1);
  }

  const compressed = deflateSync(raw, { level: 9 });

  return Buffer.concat([
    PNG_SIGNATURE,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0))
  ]);
}

/**
 * Encodes an RGBA pixel buffer into a base64 PNG data URI.
 *
 * @param {number} width
 * @param {number} height
 * @param {Uint8Array | Uint8ClampedArray} rgba
 * @returns {string}
 */
export function toDataUri(width, height, rgba) {
  return `data:image/png;base64,${encodePng(width, height, rgba).toString('base64')}`;
}
