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

## Step 3 · First crossing, Part A · 2026-12-31

- Replaced the one-minute attack with four authored Sunlit Atolls sectors and a one-minute beacon approach. Petrel arrives at 1:41, locks a gun lane and fires alternating fans. Shoot it down for 5,000 base points before it withdraws. Added changing light, rain, a working lighthouse and original aircraft, raft and pickup art. Steering and POW progression are unchanged.
- Choose **Standard** or **Cadet** before launch. Cadet gives five hull and 25% slower rounds. Turn off automatic emergency bombs in **Controls**. Settings and separate local bests persist without overwriting old score-attack records.
- Hold the core in each green SOS ring for 0.7 seconds to rescue three pilots. Destroy gold transports and fly within 48 units of their drops for POW plus cycling six-second rapid fire, a one-hit shield or a bomb. Excess bombs score 250.
- Passed `npm run build`, `npm test` (18 cases) and `npm run smoke` (5 Chromium cases at 390 × 844 and 844 × 390). Replayed 18,000 ticks of Standard steering and bomb inputs twice with identical minute splits, a Petrel kill and a rescue. Visually checked the midboss, SOS ring and beacon approach in Chromium.
- Checked Cadet launch and pause in Playwright WebKit in both orientations. Physical iPhone 12 Safari, installed PWA play, sustained 60 fps, touch latency and difficulty balance remain unverified. The final commander and medals are outside Part A.

## Step 4 · First crossing, Part B · 2026-12-31

- Breakwater replaces the timed approach at 4:00. Its painted batteries track and lock in turn. Move off the red line, shoot a side gun to silence it for good, then weave through the alternating fans and hit the exposed core for double damage. The fight allows overtime. A short hit stop and rolling explosions precede the beacon lighting. Steering and POW progression are unchanged.
- Clear, rescue all three on a clear, or clear untouched for 2,000 points each. Each first medal per difficulty adds 100 EXP. The title shows the selected mode’s best and medal count. Results show this flight’s medals, closest graze and time, score difference, EXP and the nearest projected unlock by progress fraction. Aircraft and workshop unlocks are previews for later steps. The v2 logbook banks sector EXP and rescues, keeps a previous snapshot and carries forward v1 Kestrel bests.
- Passed `npm run build`, `npm test` (22 cases) and `npm run smoke` (6 Chromium cases at 390 × 844 and 844 × 390). Replayed a full Standard clear twice and beat Breakwater untouched with Lv1 in overtime. Checked both phases visually and used accelerated Playwright WebKit flights to verify reduced motion, boss pause, rotation, resume, retry and first versus repeat rewards.
- Physical iPhone 12 Safari, installed PWA play, sustained frame rate, touch latency and human difficulty tuning remain unverified.

## Step 4b · Clarity pass · 2026-12-31

- Fly close to pull in gold POW, blue shields and red bombs. Two POW fill a gun pip. A hit above Lv1 scatters a chip worth the lost level. One ordinary drop and one recovery chip can coexist. Skipped drops bank 100 points each. Transports alternate shields and bombs.
- Read hull, gun, bombs and score with chain in one strip. Watch the cyan ring fill for automatic Lightning. First encounters show one tip at a time above the steering area. Pickups show their effect beside the plane. Pause for the short guide, route clock and rescue count. Steering and tap thresholds are unchanged.
- Checked the production build and 23 Vitest cases. The new drop timing changed the replay, so its pre-boss sweep moved from 110 to 108 field units. Both Standard replays still rescue a pilot and defeat Petrel and Breakwater.
- Passed all six Chromium smoke checks, including a four-group HUD limit in both orientations. See [portrait 390 × 844](shots/clarity-390x844.png), [landscape 844 × 390 with reduced motion](shots/clarity-844x390.png) and [pause help](shots/clarity-pause.png).
- Physical iPhone 12 Safari, installed PWA play, sustained frame rate, touch latency and human balance remain unverified.

## Step 5 · Build lab · 2026-12-31

- Every 30 seconds through 4:00, lift your thumb, choose one of three cards and touch the pad to fly again. One free redraw per flight changes the offer when another legal hand exists. Pause to check both recipes. Match Rockets with Fuse, Arc gun with Coil, Wing guns with Gyro or Torpedo with Lens to evolve automatically at rank III.
- Two sidearms and two parts survive hits and reset on retry. POW still drives the main gun. Repair cannot restore the untouched medal. If full hull and full slots leave only one upgrade plus damage tuning, the third choice adds 8% main gun firing rate.
- Open **Hangar** to try either courier against a swarm, armor and a boss for 30 seconds without saving rewards. Clear Sunlit Atolls on either difficulty to equip Manta. Its fan widens with POW and focuses on the toughest target during Lightning. Existing v2 clears count, medals stay shared and best scores are separate by plane and difficulty.
- The production build and 31 Vitest cases passed, including 1,000 seeded flights, all recipes, double evolutions and eight exact stops. Stationary invulnerable Lv1 Kestrel took 85.05 seconds against Breakwater alone and 21 seconds with evolved rockets and torpedoes, including entry and destruction.
- Passed nine Chromium smoke tests at 390 × 844 and 844 × 390. Inspected the hangar, Manta and both card layouts. Verified thumb release, redraw, rotation, re-grip, prior clears and offline launch. Physical iPhone 12 Safari, installed PWA, sustained 60 fps, latency and human balance remain unverified.

## Step 6 · Campaign preview, Part A · 2026-12-31

- Tap **Route map** above Launch to choose a crossing. Clear on Cadet or Standard to light its beacon and open the next route. Existing Atolls clears still count for route 1. The v2 logbook keeps per-route medals by difficulty and separate bests for each plane.
- Routes 1 and 2 teach the batteries and fans before Breakwater on route 3. In Brass Canyon, shoot drifting mines and dodge armored trains over the river and trestles. Bait Switchback’s cannon on route 6, dodge after lock and hit the glowing couplings. Both flagships shed armor at half health.
- Rescue six pilots across flights for Needle’s piercing rails and Lightning echoes. Clear route 6 for Atlas’s extra hull, splash shells and Lightning escorts. Try either in **Hangar → Firing range**. POW levels the main gun in flight. Steering and the four-group HUD are unchanged.
- Passed the production build and 35 Vitest cases. Ten of 11 Chromium smoke cases passed together at 390 × 844 and 844 × 390. The Cadet POW tip timed out during concurrent browser checks and passed alone on rerun. Visually checked both Switchback phases and both layouts.
- An accelerated fresh-profile Chromium run with scripted steering, immunity and automatic picks cleared all six Cadet routes. All six beacons and four aircraft remained available after reload. Human balance, physical iPhone 12 Safari, installed PWA play, sustained frame rate and latency remain unverified.

## Step 7 · Campaign preview, Part B · 2026-12-31

- Open **Hangar** to see pilot level, EXP, scrap and aircraft locks. Clear route 1 for Manta, rescue six pilots for Needle and clear route 6 for Atlas. Every fifth level through 50 earns a selectable callsign. Steering, POW and the flight HUD are unchanged.
- **Workshop** opens Magnet, Plating and Capacitor at levels 2, 3 and 4. Sectors pay 50 EXP and 10 scrap, bosses add 100 EXP and 20 scrap, and first medals add 100 EXP each. Ranks cost 40/100/180 scrap. Buying with an empty slot equips the part. Swap or remove it free.
- IndexedDB v3 retains older records and a previous snapshot. Each draft, redraw, pick and boss entry saves the flight and earnings together. Resume the last committed break after interruption or end the flight and keep banked rewards. The range has no workshop effects or payouts.
- In Safari use **Share → Add to Home Screen** and launch once online. Check **Hangar → Saves** for offline readiness. Export a JSON file to transfer permanent progress, loadout and controls between installations. Import validates and previews before replacement and keeps a backup. Active flights stay local.
- Passed the production build and 42 Vitest cases, including aborted writes, duplicate claims, backup recovery, migration, replay through all eight breaks, and a fresh six-route Cadet transfer with scripted steering and immunity.
- All 13 Chromium smoke cases passed across two runs at 390 × 844 and 844 × 390. The first process stopped after 12 passes, then the export and workshop case passed separately. Checked both hangar layouts and offline recovery after redraw and selection. Physical iPhone 12 Safari, installed play, transfer between Safari and Home Screen, sustained frame rate, latency and human balance remain unverified.

## Step 8 · Full campaign, Part A · 2026-12-31

- Clear Brass Canyon to fly Frost Sound, Prism Fjord and Aurora Strait. Shoot the drone at the end of the purple link to drop a barge’s shield. Follow Glacier’s unshielded engine as the fan reverses, then hit the exposed core. Layered sea ice, aurora reflections and snow stop moving with reduced motion.
- Select a plane in **Hangar → Aircraft**, then open **Mastery**. Earn one mark per completed sector and two more per clear. At 4/12/24/40/60 marks earn a wing star, alternate gun, aurora trail, flight trial and gold finish. Switch guns or paint for free. The trial asks for a clear using the alternate gun without spending a bomb.
- Kestrel fires three quick volleys with a longer reload. Manta trades pellets for focus, Needle spreads damage across more rails and Atlas fires smaller shells faster. Try the equipped gun in the range. Steering, POW, workshop slots and HUD are unchanged. Existing v3 pilots start mastery at zero and keep their previous records.
- Passed the production build, all 47 Vitest cases and four targeted Chromium smoke checks covering the map, save import, mastery settings and launch at 390 × 844 and 844 × 390. Inspected both Glacier phases. Scripted invulnerable flights cleared all nine routes and defeated Glacier with each stock Lv1 plane without workshop parts or drafts.
- Physical iPhone 12 Safari, installed PWA performance, touch latency and human difficulty remain unverified.

## Step 9 · Full campaign, Part B · 2026-12-31

- Clear Aurora Strait to fly Squall Line, Black Spire and Eye of the Storm. Move outside the dotted beam path before it fires. Break both gold generators on Weather Crown, crack the center armor and skim the spiral to hit the eye.
- Clear a route on Standard to unlock Ace there. Ace adds a crossing wing each sector and faster second phases. **Hangar → Log** tracks four trophies and offers Practice for boss phases you’ve reached. Choose gun level and up to two evolved sidearms. Practice uses Standard settings and your equipped plane and part. Retry repeats the phase without saving scores or rewards.
- Previous v3 clears count for beacons, Practice and Ace eligibility. Other trophies track flights from this update onward. **Controls** has separate music and effects levels, high-contrast shaped rounds and reduced motion. Percussion joins at chain ×3 and brass enters at boss reveal. Steering, POW progression and the four-group HUD are unchanged.
- Production build and 56 Vitest cases passed. Scripted invulnerable flights cleared all twelve routes with drafts. Separate tests defeated each flagship with every stock Lv1 plane without drafts or workshop parts. Tests also covered beam timing, Practice isolation, v3 saves, trophies and synchronized music layers.
- Six targeted Chromium smoke checks passed at 390 × 844 and 844 × 390, covering re-grips, map navigation, save import, both Crown phases, Practice and Ace. Physical iPhone 12 Safari, installed PWA play, sustained frame rate, touch latency, on-device audio balance and human difficulty remain unverified.

## Step 10 · Daily edition · 2026-12-31

- Tap **Daily** beside Hangar. Use the arrows or calendar to replay a past UTC date. The date and rules version set the route, loaner, waves and cards. Every attempt starts on Standard with the stock Lv1 gun and no workshop part. Midnight leaves the current flight, checkpoint and **Retry** on the original date.
- **Daily records** shows the highest score and the fastest time to each milestone across attempts. The clock counts flight time through Petrel’s defeat, half boss health and the final hit. Menus and the victory animation add no time. Standard medals, unlocks and earnings count as usual. Daily scores stay separate from campaign bests and travel with the v3 export.
- Updated Home Screen details and offline help. A waiting update can take over at the title after saves finish and dialogs close. Reduced work on paused screens, lower-resolution mist and light layers, and early rejection of distant shots keep the full threat count and steering intact.
- Compared all four planes against all twelve bosses at Lv1, Lv3 with rank II rockets and Lv5 using scripted aim and immunity. Adjusted armor damage and removed duplicate Atlas splash against bosses. The Lv3 Weather Crown times narrowed from 36–68 to 48–63 seconds. Recheck with `STORMWING_BALANCE=1 npm test -- src/balance.test.ts --silent=false`.
- The compressed build totals about 482 KB against a 5 MB budget. In Node, 54,000 synthetic steps with 350 hostile rounds, 150 friendly shots and 40 enemies took about 0.025 ms per step at the 95th percentile, down from 0.076 ms. Repeat with `STORMWING_SOAK=1 npm test -- src/pressure.test.ts --silent=false`. This measures simulation only.
- A cold Chromium launch at simulated 10 Mbps with 40 ms latency enabled Launch in 1.7 seconds and reached two animation frames after tapping by 3.5 seconds. Playwright WebKit opened the archive, launched Atlas and paused in both orientations at simulated 3× pixel density with a 720 × 960 canvas.
- The production build and all 64 Vitest cases passed. All 20 Chromium smoke cases passed across two runs at 390 × 844 and 844 × 390. The first run exposed an immediate-reload race after leaving a restored flight. The title now waits for the exit save. Rechecked recovery, daily rollover, offline retry, steering, results, Practice and update activation.
- Physical iPhone 12 Safari and Home Screen installation, save transfer between them, human difficulty, and a sustained 15-minute session remain unverified. Device targets are 60 fps, a 95th-percentile frame interval of 20 ms or less, and at most 50 ms from touch to motion.

## For Trey

Tap **Launch** to keep flying the campaign, or **Daily** to borrow today’s plane. Everyone gets the same route and starting gear. Drag on the pad as usual. Two gold POW chips raise your gun one level, up to Lv5. If you take a hit, grab the chip that flies loose to recover the lost level.

Try as often as you like. Missed a day? Pick it on the calendar. Your best score and quickest times stay on this device, and you keep what you earned in completed sectors. There’s no streak to lose.

To play offline, use **Share → Add to Home Screen** in Safari and open the game once online. Check **Hangar → Saves** for offline readiness. Export there before switching between Safari and the installed game, then import the file in the other copy.
