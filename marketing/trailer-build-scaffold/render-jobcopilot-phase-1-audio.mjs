#!/usr/bin/env node
// JobCopilot Phase 1 trailer audio — v12 (user-approved 2026-05-06).
//
// All sample-engine plumbing (voice stealing, IIR lowpass, dual-LFO
// ambient bed, WAV i/o) lives in scripts/trailers/sample-engine.mjs.
// This file is just JobCopilot's call-site personality:
//   - which Freesound CC0 samples land at which timeline cues
//   - per-call gain calibration (see manifest.json for sample peak dBs)
//   - jobcopilot-specific lowpass cutoffs (5kHz on clicks, 4.5kHz on typer)
//
// Sample → call-site mapping:
//   ambient-bed  → continuous sub-bass bed, dual-LFO swing
//   click-soft   → arrivals, IDE-land, CTA, label-complete  [LPF 5kHz]
//   click-snap   → emphasis (scrape-done, p3-spotlight, stat chips) [LPF 5kHz]
//   whoosh       → 4 scene transitions (subtle UI swing)
//   draft        → 8 drafts in PROBLEM beat
//   typewriter   → typing window 5.40-7.90, clipped to 0.07s/tick [LPF 4.5kHz]
//
// Final loudness is set by loudnorm I=-25 LUFS in the build script's mux.

import { dirname, resolve } from 'path';
import { pathToFileURL, fileURLToPath } from 'url';

import { createSampleEngine, writeWav } from './trailers/sample-engine.mjs';
import {
  DURATION_SEC,
  PHASE,
} from '../brand/goneidle-landing/launch/trailers/jobcopilot-phase-1/timeline.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SR = 44100;
const TAIL_SEC = 0.6;
const TOTAL_SAMPLES = Math.ceil((DURATION_SEC + TAIL_SEC) * SR);

const engine = createSampleEngine({
  sr: SR,
  totalSamples: TOTAL_SAMPLES,
  samplesRoot: resolve(__dirname, 'trailers', 'samples', 'jobcopilot'),
});
const { addSample, addAmbientBed, flushChannels, resetChannels } = engine;

// PRNG for typewriter jitter (seeded → deterministic across renders)
let _seed = 0x4a3c8df1;
function rand() {
  _seed = (_seed * 1664525 + 1013904223) >>> 0;
  return _seed / 0xffffffff;
}

const LPF_CLICK = 5000;
const LPF_TYPER = 4500;

export function renderAudio(outPath) {
  _seed = 0x4a3c8df1; // reset PRNG so renders are byte-identical
  const buf = new Float32Array(TOTAL_SAMPLES);
  resetChannels();

  // ── Ambient bed — sub-bass rumble, dual-LFO swing keeps RMS dynamic.
  addAmbientBed('ambient-bed', {
    gain: 0.04,
    fadeIn: 1.5,
    fadeOut: 2.5,
    crossfade: 2.0,
  });

  // ── HOOK — 3 line-arrival clicks
  addSample(PHASE.HOOK_IN + 1.10, 'click-soft', { gain: 0.42, lowpass: LPF_CLICK });
  addSample(PHASE.HOOK_IN + 1.95, 'click-soft', { gain: 0.38, lowpass: LPF_CLICK });
  addSample(PHASE.HOOK_IN + 2.65, 'click-soft', { gain: 0.32, lowpass: LPF_CLICK });
  // Whoosh into PROBLEM
  addSample(PHASE.PROB_IN - 0.30, 'whoosh', { gain: 0.30 });

  // ── PROBLEM — JD scrape clicks + 8 draft swooshes
  addSample(PHASE.PROB_IN + 0.30, 'click-soft', { gain: 0.32, lowpass: LPF_CLICK }); // url paste
  addSample(PHASE.PROB_IN + 1.10, 'click-soft', { gain: 0.18, lowpass: LPF_CLICK }); // scrape pulse
  addSample(PHASE.PROB_IN + 2.25, 'click-snap', { gain: 0.10, lowpass: LPF_CLICK }); // scrape done
  // 8 draft cards flashing past — 0.23s sample at 1.30s spacing.
  addSample(PHASE.PROB_IN + 0.40, 'draft', { gain: 0.12 });
  addSample(PHASE.PROB_IN + 1.70, 'draft', { gain: 0.11 });
  addSample(PHASE.PROB_IN + 3.00, 'draft', { gain: 0.12 });
  addSample(PHASE.PROB_IN + 4.30, 'draft', { gain: 0.11 });
  addSample(PHASE.PROB_IN + 5.60, 'draft', { gain: 0.10 });
  addSample(PHASE.PROB_IN + 6.90, 'draft', { gain: 0.10 });
  addSample(PHASE.PROB_IN + 8.20, 'draft', { gain: 0.09 });
  addSample(PHASE.PROB_IN + 9.50, 'draft', { gain: 0.08 });

  // PROB → CODE whoosh
  addSample(PHASE.CODE_IN - 0.30, 'whoosh', { gain: 0.34 });

  // ── CODE — IDE-land + 12 line reveals + typewriter run + 3 trailing dots
  addSample(PHASE.CODE_IN + 0.85, 'click-soft', { gain: 0.40, lowpass: LPF_CLICK });
  const lineStarts = [0.85, 1.10, 1.35, 1.95, 2.20, 2.45, 2.80, 3.10, 3.35, 3.55, 3.80, 4.05];
  for (const ls of lineStarts) {
    addSample(PHASE.CODE_IN + ls + 0.09, 'click-soft', { gain: 0.20, lowpass: LPF_CLICK });
  }
  // Typewriter — match scene typing window (5.40 → 7.90).
  // Clip each tick to 0.07s; at 0.085s spacing, 15ms of silence between
  // ticks prevents overlap-tone build-up. LPF 4.5kHz takes brittle metal off.
  const typewriterStart = PHASE.CODE_IN + 5.40;
  const typewriterDur = 2.50;
  const tickInterval = 0.085;
  for (let t = 0; t < typewriterDur; t += tickInterval) {
    addSample(typewriterStart + t, 'typewriter', {
      gain: 0.022 + rand() * 0.014,
      dur: 0.07,
      lowpass: LPF_TYPER,
    });
  }
  // Three trailing-dot clicks (matches "..." reveal at 8.20+)
  addSample(PHASE.CODE_IN + 8.20, 'click-soft', { gain: 0.22, lowpass: LPF_CLICK });
  addSample(PHASE.CODE_IN + 8.60, 'click-soft', { gain: 0.22, lowpass: LPF_CLICK });
  addSample(PHASE.CODE_IN + 9.00, 'click-soft', { gain: 0.22, lowpass: LPF_CLICK });

  // CODE → SOL whoosh
  addSample(PHASE.SOL_IN - 0.40, 'whoosh', { gain: 0.36 });

  // ── SOLUTION — 3 panel-land clicks + 2 spotlight transitions
  addSample(PHASE.SOL_IN + 1.95, 'click-soft', { gain: 0.42, lowpass: LPF_CLICK }); // p1 lands
  addSample(PHASE.SOL_IN + 3.35, 'click-soft', { gain: 0.42, lowpass: LPF_CLICK }); // p2 lands
  addSample(PHASE.SOL_IN + 4.75, 'click-snap', { gain: 0.12, lowpass: LPF_CLICK }); // p3 + spotlight
  addSample(PHASE.SOL_BULLETS,  'click-soft', { gain: 0.32, lowpass: LPF_CLICK });
  addSample(PHASE.SOL_TIMELINE, 'click-soft', { gain: 0.32, lowpass: LPF_CLICK });

  // SOL → PAY whoosh (loudest single transition — checkmark reveal)
  addSample(PHASE.PAY_IN + 0.30, 'whoosh', { gain: 0.42 });
  // Label-complete click
  addSample(PHASE.PAY_IN + 1.85, 'click-soft', { gain: 0.26, lowpass: LPF_CLICK });
  // 4 stat-chip clicks — sharp emphasis bookends the piece's voice
  addSample(PHASE.PAY_IN + 2.10, 'click-snap', { gain: 0.08, lowpass: LPF_CLICK });
  addSample(PHASE.PAY_IN + 2.35, 'click-snap', { gain: 0.08, lowpass: LPF_CLICK });
  addSample(PHASE.PAY_IN + 2.60, 'click-snap', { gain: 0.08, lowpass: LPF_CLICK });
  addSample(PHASE.PAY_IN + 2.85, 'click-snap', { gain: 0.10, lowpass: LPF_CLICK });

  // ── CTA — 2 closing clicks (mirror the hook click voice)
  addSample(PHASE.CTA_IN + 1.10, 'click-soft', { gain: 0.40, lowpass: LPF_CLICK });
  addSample(PHASE.CTA_IN + 2.20, 'click-soft', { gain: 0.28, lowpass: LPF_CLICK });

  flushChannels(buf);
  writeWav(outPath, buf, SR);

  return {
    lengthSec: TOTAL_SAMPLES / SR,
    bedSec: DURATION_SEC,
  };
}

// CLI
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = process.argv[2] || 'C:/tmp/jobcopilot-phase-1.wav';
  const stats = renderAudio(out);
  console.log(`✓ ${out} · ${stats.lengthSec.toFixed(2)}s · bed ${stats.bedSec.toFixed(1)}s`);
}
