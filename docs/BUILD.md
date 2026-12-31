# Stormwing build log

## Step 1 · Kestrel flight scaffold · 2026-12-31

- Added Phaser 3, TypeScript, Vite, Vitest and Playwright. The static PWA caches the shell and original artwork. IndexedDB keeps versioned controls and a previous copy. Flight uses a fixed 60 Hz simulation, pooled twin shots and seeded scenery.
- Tap **Launch**. Drag on the pad below the 360 × 480 field or beside it in landscape. Lift to hold position and touch again to re-anchor. Kestrel fires Lv1 twin guns automatically. Touch the pad after a pause to start a three-second countdown. **Controls** adjusts sensitivity, landscape hand and reduced motion.
- Checked with `npm run build`, `npm test` (5 logic tests) and `npm run smoke` (3 Chromium tests on the built site). Tested 390 × 844 and 844 × 390, steering, re-grip, rotation, resume, offline reload and saved controls. Also checked launch and resume in Playwright WebKit in both orientations.
- Physical iPhone 12 Safari, Home Screen installation, sustained frame rate and touch latency remain unverified. This step covers free flight only.
