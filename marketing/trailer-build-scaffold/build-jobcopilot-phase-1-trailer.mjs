#!/usr/bin/env node
// Render the JobCopilot Phase 1 LinkedIn post trailer (1080x1080 square, 35s).
//
// Cloned from build-transparent-damage-trailer.mjs — same virtual-clock
// Playwright + ffmpeg pipeline. Differences:
//   - 1080x1080 viewport (LinkedIn square spec) instead of 1920x1080
//   - SCALE 1.5 (720→1080 instead of 1280→1920)
//   - Different scene + audio + output paths
//
// Output:
//   brand/goneidle-landing/launch/trailers/jobcopilot-phase-1.mp4

import { spawn, spawnSync } from 'child_process';
import { createServer } from 'http';
import {
  createReadStream,
  mkdirSync,
  mkdtempSync,
  rmSync,
  statSync,
} from 'fs';
import { tmpdir } from 'os';
import { join, dirname, extname, normalize, resolve } from 'path';
import { fileURLToPath } from 'url';

import { chromium } from 'playwright';

import { DURATION_SEC } from '../brand/goneidle-landing/launch/trailers/jobcopilot-phase-1/timeline.mjs';
import { renderAudio } from './render-jobcopilot-phase-1-audio.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '..');

// Scene authored under prototype/brand/goneidle-landing/ (tooling convenience)
// but JobCopilot is NOT a goneIdle product — output the MP4 to jobcopilot's
// own repo so the deliverable lives under the correct ownership.
const SITE_ROOT  = join(REPO_ROOT, 'brand', 'goneidle-landing');
const SCENE_HTML = '/launch/trailers/jobcopilot-phase-1/index.html';
const OUT_MP4    = 'C:/Users/ethan/Desktop/jobcopilot/marketing/jobcopilot-phase-1.mp4';

const W = 1080;
const H = 1080;
const SCALE = 1.5; // authored at 720x720
const FPS = 30;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.mjs':  'text/javascript; charset=utf-8',
  '.js':   'text/javascript; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png':  'image/png',
  '.svg':  'image/svg+xml',
};

function startStaticServer(root) {
  return new Promise((resolvePromise) => {
    const rootAbs = resolve(root);
    const server = createServer((req, res) => {
      try {
        const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
        const safe = normalize(join(rootAbs, urlPath));
        if (!safe.startsWith(rootAbs)) { res.writeHead(403).end('forbidden'); return; }
        const stat = statSync(safe);
        const file = stat.isDirectory() ? join(safe, 'index.html') : safe;
        const ext = extname(file).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        createReadStream(file).pipe(res);
      } catch {
        res.writeHead(404).end('not found');
      }
    });
    server.listen(0, '127.0.0.1', () => {
      resolvePromise({ server, port: server.address().port });
    });
  });
}

function ffmpegAvailable() {
  const r = spawnSync('ffmpeg', ['-version'], { shell: process.platform === 'win32' });
  return r.status === 0;
}

function runFfmpeg(args) {
  return new Promise((res, rej) => {
    const proc = spawn('ffmpeg', args, { shell: process.platform === 'win32' });
    const errs = [];
    proc.stderr.on('data', (c) => errs.push(c));
    proc.on('close', (code) => code === 0
      ? res()
      : rej(new Error(`ffmpeg exited ${code}\n${Buffer.concat(errs).toString('utf8')}`)));
    proc.on('error', rej);
  });
}

function pad(n, w) { return String(n).padStart(w, '0'); }

async function captureFrames({ url, outDir, width, height, fps, durationSec }) {
  const totalFrames = Math.round(durationSec * fps);
  const padW = String(totalFrames).length;

  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width, height } });
    const page = await context.newPage();

    await page.addInitScript((scale) => {
      window.__atelierDriven = true;
      window.__atelierScale = scale;
    }, SCALE);

    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__atelierReady !== undefined);
    await page.evaluate(() => window.__atelierReady);
    await page.waitForTimeout(150);

    for (let i = 0; i < totalFrames; i++) {
      const tSec = i / fps;
      await page.evaluate((t) => window.__atelierAdvance(t), tSec);
      const framePath = join(outDir, `frame-${pad(i, padW)}.png`);
      await page.screenshot({ path: framePath });
    }
    return { totalFrames, padW };
  } finally {
    await browser.close();
  }
}

async function main() {
  if (!ffmpegAvailable()) {
    console.error('ERROR: ffmpeg not in PATH.');
    process.exit(1);
  }

  mkdirSync(dirname(OUT_MP4), { recursive: true });

  const workDir = mkdtempSync(join(tmpdir(), 'tw-jobcopilot-'));
  const frameDir = join(workDir, 'frames');
  mkdirSync(frameDir, { recursive: true });
  const silentMp4 = join(workDir, 'silent.mp4');
  const audioWav  = join(workDir, 'audio.wav');

  const { server, port } = await startStaticServer(SITE_ROOT);
  const url = `http://127.0.0.1:${port}${SCENE_HTML}`;

  try {
    console.log(`▸ Capturing ${Math.round(DURATION_SEC * FPS)} frames (${DURATION_SEC}s @ ${FPS}fps, ${W}x${H})…`);
    console.log(`  url → ${url}`);
    const t0 = Date.now();
    const { padW } = await captureFrames({
      url,
      outDir: frameDir,
      width: W, height: H, fps: FPS, durationSec: DURATION_SEC,
    });
    const capSec = ((Date.now() - t0) / 1000).toFixed(1);
    console.log(`  captured in ${capSec}s · animation time = exact ${DURATION_SEC}s`);

    console.log('▸ Encoding silent MP4…');
    const inputPattern = join(frameDir, `frame-%0${padW}d.png`);
    await runFfmpeg([
      '-y',
      '-framerate', String(FPS),
      '-i', inputPattern,
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '17',
      '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart',
      silentMp4,
    ]);

    console.log('▸ Synthesizing audio…');
    const a = renderAudio(audioWav);
    console.log(`  wav · ${a.lengthSec.toFixed(2)}s · ${a.ticks} ticks · ${a.stings} sting`);

    console.log('▸ Muxing → final MP4 (H.264 + AAC, loudnorm → −25 LUFS)…');
    await runFfmpeg([
      '-y',
      '-i', silentMp4,
      '-i', audioWav,
      '-c:v', 'copy',
      '-af', 'loudnorm=I=-25:LRA=22:TP=-2.0',
      '-ar', '44100',
      '-c:a', 'aac', '-b:a', '192k',
      '-shortest',
      '-movflags', '+faststart',
      OUT_MP4,
    ]);
    console.log(`  MP4 → ${OUT_MP4}`);
  } finally {
    rmSync(workDir, { recursive: true, force: true });
    server.close();
  }

  console.log('\n✓ Done. Upload directly to LinkedIn.');
}

main().catch((e) => { console.error(e); process.exit(1); });
