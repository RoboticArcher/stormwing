# Stormwing build log

## Step 1 · Kestrel flight scaffold · 2026-12-31

- Added Phaser 3, TypeScript, Vite, Vitest and Playwright. The static PWA caches the shell and original artwork. IndexedDB keeps versioned controls and a previous copy. Flight uses a fixed 60 Hz simulation, pooled twin shots and seeded scenery.
- Tap **Launch**. Drag on the pad below the 360 × 480 field or beside it in landscape. Lift to hold position and touch again to re-anchor. Kestrel fires Lv1 twin guns automatically. Touch the pad after a pause to start a three-second countdown. **Controls** adjusts sensitivity, landscape hand and reduced motion.
- Checked with `npm run build`, `npm test` (5 logic tests) and `npm run smoke` (3 Chromium tests on the built site). Tested 390 × 844 and 844 × 390, steering, re-grip, rotation, resume, offline reload and saved controls. Also checked launch and resume in Playwright WebKit in both orientations.
- Physical iPhone 12 Safari, Home Screen installation, sustained frame rate and touch latency remain unverified. This step covers free flight only.

## Step 2 · Kestrel score attack · 2026-12-31

- Added a repeatable 60-second flight with diving scouts, telegraphed snipers, swept core collisions, three hull points, chain scoring, original sprites, reduced-motion effects and synthesized sounds. Results show the final hit or surviving hull, flight stats and a versioned local best. **Retry** starts fresh.
- Drag to dodge. Tap the pad briefly for Thunderclap, or choose **Button** in **Controls**. Skim coral rounds and destroy aircraft to trigger four seconds of piercing crossfire. Chain kills within 2.5 seconds for up to 5× points.
- Two gold POW chips raise the gun one level up to Lv5. A hit costs one level above Lv1 and scatters a chip worth that level. At Lv5 each extra chip grants 250 points and 8 charge when charging is allowed.
- Checked the production build, 12 Vitest cases including a deterministic full-minute replay, and four Playwright smoke cases at 390 × 844 and 844 × 390. The combined smoke run was interrupted after three passes, and the fourth passed separately. Also checked launch, results and retry in Playwright WebKit in both orientations.
- Physical iPhone 12 Safari and installed PWA testing remain open, including ten re-grips and ten intended bombs per orientation, touch latency, sound balance and sustained 60 fps.
