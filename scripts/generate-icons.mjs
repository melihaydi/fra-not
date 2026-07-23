// Generates Android launcher icons (legacy + adaptive) and a Windows .ico
// from the existing purple mark in public/favicon.svg, so the Electron and
// Android builds ship a real app icon instead of the Capacitor default.
import sharp from 'sharp';
import pngToIco from 'png-to-ico';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const svgPath = resolve(root, 'public/favicon.svg');

const BG = { r: 0x06, g: 0x06, b: 0x08, alpha: 1 };

const androidRes = resolve(root, 'android/app/src/main/res');
const legacySizes = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
const foregroundSizes = { mdpi: 108, hdpi: 162, xhdpi: 216, xxhdpi: 324, xxxhdpi: 432 };

async function markBuffer(size, { padRatio }) {
  const markSize = Math.round(size * (1 - padRatio * 2));
  const mark = await sharp(svgPath, { density: 400 })
    .resize(markSize, markSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  return mark;
}

async function flatIcon(size) {
  const mark = await markBuffer(size, { padRatio: 0.12 });
  return sharp({ create: { width: size, height: size, channels: 4, background: BG } })
    .composite([{ input: mark, gravity: 'center' }])
    .png()
    .toBuffer();
}

async function foregroundIcon(size) {
  // Adaptive icons only guarantee the center ~66% survives masking.
  const mark = await markBuffer(size, { padRatio: 0.22 });
  return sharp({ create: { width: size, height: size, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: mark, gravity: 'center' }])
    .png()
    .toBuffer();
}

async function main() {
  for (const [density, size] of Object.entries(legacySizes)) {
    const buf = await flatIcon(size);
    const dir = resolve(androidRes, `mipmap-${density}`);
    writeFileSync(resolve(dir, 'ic_launcher.png'), buf);
    writeFileSync(resolve(dir, 'ic_launcher_round.png'), buf);
  }

  for (const [density, size] of Object.entries(foregroundSizes)) {
    const buf = await foregroundIcon(size);
    const dir = resolve(androidRes, `mipmap-${density}`);
    writeFileSync(resolve(dir, 'ic_launcher_foreground.png'), buf);
  }

  writeFileSync(
    resolve(androidRes, 'values/ic_launcher_background.xml'),
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#060608</color>\n</resources>\n`,
  );

  const buildDir = resolve(root, 'build');
  mkdirSync(buildDir, { recursive: true });
  const icoSizes = [16, 24, 32, 48, 64, 128, 256];
  const icoBuffers = await Promise.all(icoSizes.map((s) => flatIcon(s)));
  const icoBuf = await pngToIco(icoBuffers);
  writeFileSync(resolve(buildDir, 'icon.ico'), icoBuf);
  writeFileSync(resolve(buildDir, 'icon.png'), await flatIcon(512));

  // PWA / iOS home-screen icons (flat, opaque background — iOS ignores
  // transparency and Android's maskable variant needs a full-bleed bg anyway).
  const publicDir = resolve(root, 'public');
  const pwaSizes = [180, 192, 512];
  for (const size of pwaSizes) {
    writeFileSync(resolve(publicDir, `icon-${size}.png`), await flatIcon(size));
  }
  writeFileSync(resolve(publicDir, 'apple-touch-icon.png'), await flatIcon(180));

  console.log('Icons generated: android launcher icons + build/icon.ico + PWA icons');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
