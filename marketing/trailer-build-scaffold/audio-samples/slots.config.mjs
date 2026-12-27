// JobCopilot Phase 1 LinkedIn trailer — slot personality.
//
// All 6 slots are PINNED to the v12-approved Freesound IDs (user-approved
// 2026-05-06). Re-running curate produces byte-identical samples.
//
// To research alternatives for a slot: set freesound_id to null and run:
//   node scripts/curate-trailer-samples.mjs jobcopilot <slot>
// The script will search by `query` and pick the top CC0 result.
//
// Brand: dev-tool, dark navy + violet→azure gradient, restrained,
// AI/Claude-adjacent. NOT bell-y, NOT spacey, NOT microwave-static-y,
// NOT cinema-trailer-y.

export default {
  project: 'jobcopilot',
  description: 'JobCopilot Phase 1 LinkedIn trailer — dev-tool brand (dark navy, violet→azure, restrained, AI-adjacent).',
  slots: [
    {
      slot: 'ambient-bed',
      freesound_id: 512560,         // tec_studio "Low Rumble_loop_cut"
      query: 'low rumble loop',
      minDur: 10, maxDur: 60,
      note: 'Sub-bass rumble bed (~95% energy <500Hz). NOT white noise (reads as microwave static).',
    },
    {
      slot: 'click-soft',
      freesound_id: 528561,         // Jummit "Soft UI Button Click"
      query: 'ui click button soft',
      minDur: 0.05, maxDur: 0.40,
      note: 'Line/panel arrival clicks. Soft, definite, not bell-y.',
    },
    {
      slot: 'click-snap',
      freesound_id: 655157,         // bernhoftbret "Clicking 4"
      query: 'click snap',
      minDur: 0.05, maxDur: 0.40,
      note: 'Sharper snap-click for stat chips and emphasis hits.',
    },
    {
      slot: 'whoosh',
      freesound_id: 562191,         // gristi "snd_swing_whoosh"
      query: 'transition swoosh',
      minDur: 0.20, maxDur: 0.70,
      note: 'Light UI swing for scene transitions. NOT cinema-trailer whoosh.',
    },
    {
      slot: 'draft',
      freesound_id: 582895,         // ironcross32 "Short Woosh 04"
      query: 'interface swipe short',
      minDur: 0.10, maxDur: 0.50,
      note: 'Quick UI swipe for the 8 drafts flashing past in PROBLEM beat. NOT rubby paper-on-table (compounds into wall of rustle).',
    },
    {
      slot: 'typewriter',
      freesound_id: 360602,         // cabled_mess "Typewriter snippet 02"
      query: 'typewriter key',
      minDur: 0.03, maxDur: 0.30,
      note: 'Per-keystroke during cover-letter typing window. Clipped to 0.07s/tick at render time.',
    },
  ],
};
