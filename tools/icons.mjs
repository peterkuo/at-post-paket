// Custom Austrian Post parcel & dimension icon for at-post-paket.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n;
      const v = (y + 0.5) / n;
      // Box outline [0.22..0.78] x [0.25..0.75] with tape flap and L-ruler accent
      const inBox = u >= 0.22 && u <= 0.78 && v >= 0.26 && v <= 0.74;
      const onBoxBorder = inBox && (u < 0.275 || u > 0.725 || v < 0.315 || v > 0.685);
      const onTape = u >= 0.43 && u <= 0.57 && v >= 0.26 && v <= 0.46;
      const onRulerBottom = u >= 0.22 && u <= 0.78 && v >= 0.79 && v <= 0.845;
      const onRulerLeft = u >= 0.125 && u <= 0.18 && v >= 0.26 && v <= 0.74;

      let color = 0x2e4f42; // Austrian forest green background
      if (onBoxBorder || onTape) color = 0xf5f3ec; // Warm cream parcel
      else if (onRulerBottom || onRulerLeft) color = 0xe3b34c; // Brass dimension ruler
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
