// Shared timeline for the JobCopilot Phase 1 LinkedIn trailer (v2).
// 50s, 1080x1080 square, kinetic-product variant (cream + Geist).
//
// v2 changes from v1:
//   - +15s for breathing room (long dwells, code beat)
//   - new CODE beat shows actual scrape→prompt→stream pipeline
//   - between-beat transitions are kinetic (slide/scale/mask), not opacity-only
//
// HTML scene + audio renderer both read these constants.

export const DURATION_SEC = 48.5;

// Beat boundaries (seconds). All renders are pure functions of t.
export const TRANSITION_SEC = 0.7;

// v7: PROB extended +1.5s (per "leave the job post 1.5 longer seconds").
// Everything after PROB_OUT shifts +1.5s.

export const PHASE = {
  HOOK_IN:    0.00,
  HOOK_OUT:   5.50,

  PROB_IN:    5.00,
  PROB_OUT:  15.00,    // 10s problem (was 8.5s)

  CODE_IN:   14.50,
  CODE_OUT:  26.50,    // 12s

  SOL_IN:    26.00,
  SOL_OUT:   38.00,    // 12s
  SOL_DRAFTER:  30.75, // SOL_IN + 4.75
  SOL_BULLETS:  32.25, // SOL_IN + 6.25
  SOL_TIMELINE: 33.75, // SOL_IN + 7.75

  PAY_IN:    37.50,
  PAY_OUT:   44.00,    // 6.5s payoff

  CTA_IN:    43.50,
  CTA_OUT:   48.50,    // 5s CTA
};

// Authoring vs render dimensions.
// Scene authored at 720x720 logical, recorder applies __atelierScale (1.5x)
// to capture at 1080x1080 (LinkedIn-square spec).
export const AUTHORING_W = 720;
export const AUTHORING_H = 720;
export const RENDER_W = 1080;
export const RENDER_H = 1080;
export const SCALE = RENDER_W / AUTHORING_W;
