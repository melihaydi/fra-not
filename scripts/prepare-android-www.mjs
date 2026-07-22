// Builds the web app and stages it as dist-android/, where app.html
// (the actual React app, also used by Electron) replaces the marketing
// index.html so the Android app opens straight into the workspace.
import { cpSync, copyFileSync, rmSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const dist = resolve(root, 'dist');
const distAndroid = resolve(root, 'dist-android');

if (existsSync(distAndroid)) {
  rmSync(distAndroid, { recursive: true, force: true });
}

cpSync(dist, distAndroid, { recursive: true });
copyFileSync(resolve(distAndroid, 'app.html'), resolve(distAndroid, 'index.html'));

console.log('dist-android ready (app.html -> index.html)');
