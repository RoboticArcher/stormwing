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

## Step 2b · Sunlit Atolls environment art · 2026-12-31

- Added layered ocean washes, moving wave crests, glints, reef surf, beach towns, palms, lighthouses, cloud shadows, sunlight and a rain front. Kestrel and the weather fleet have new painted panels and rivets. Wing trails, a spinning propeller, muzzle flashes and pooled explosions with smoke and debris sit below hostile rounds and the white core.
- Tap **Launch** and steer as before. Look for gold stripes on supply scouts. **Controls → Reduce motion** or the system preference freezes the scenery and propeller, removes trails and flashes, and uses simple rings for explosions. Controls, saves and gun progression are unchanged.
- Captured the same unsteered flight at tick 181 in Chromium. Compare portrait 390 × 844 [before](shots/before-390x844.png) and [after](shots/after-390x844.png), or landscape 844 × 390 [before](shots/before-844x390.png) and [after](shots/after-844x390.png).
- Passed `npm run build`, `npm test` (12 cases) and `npm run smoke` (4 cases, including reduced motion and offline reload). Visually checked animated launch in Playwright WebKit in both orientations at simulated DPR 3 with the canvas capped at 720 × 960. Headless WebKit ran slowly here (about 7 animation callbacks/s). Lowering the WebGL texture limit did not improve it, so Phaser retains its default. Sustained 60 fps, touch latency and Home Screen play on a physical iPhone 12 remain unverified.
