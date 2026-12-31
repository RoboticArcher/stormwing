# Stormwing — owner design plan

Other working titles are **Thunder Post** and **Cloudbreak Squadron**. Recommended starting point is portrait-first, with landscape supported from the first flight. All numbers below are tuning targets.

## The promise

Fly a battered mail plane between island cities cut off by a permanent storm. An automated weather fleet mistakes every courier for an intruder. Shoot through its blockade, rescue downed pilots and relight a beacon at each destination. The hangar map gradually lights up with the routes you've reopened.

**Signature move — ride the lightning.** Slip along the edge of a bullet fan. Each near miss sparks a coil on the wing. At full charge the plane fires a four-second enhanced attack, then vents. A cautious player gets bursts from kills alone. A confident player can time one for the instant a battleship opens its armor.

## Three clocks

| Span | Player experience |
|---|---|
| 30 seconds | Shred a V of scouts, dodge a marked gun lane, skim the returning fan, then pick the first upgrade. The next wave puts the choice to work. |
| Five minutes | Launch with one plane and up to one unlocked hangar module. Fight four one-minute sectors with a midboss just before 2:00. Draft at 0:30, 1:00, 1:30, 2:00, 2:30, 3:00, 3:30 and 4:00. Face a roughly one-minute boss. Draft pauses and boss overtime are off the schedule. |
| Several weeks | Clear 12 routes, revisit rescues and clean flights, master four aircraft, finish weapon recipes and beat daily scores. Aim for a second plane in the first session and a first campaign clear in 2–4 hours. Mastery and higher difficulties supply the longer tail. |

**After every flight** show the decisive hit or best dodge, score versus personal best, EXP earned and the nearest unlock. One tap retries the route with fresh cards in under two seconds when loaded. Hangar is the other primary choice. No ads, purchases, gacha, fuel, waiting, streak loss or imposed daily limits.

## One-thumb flight

- Keep a fixed 3:4 combat field, 360 × 480 logical units. In portrait fit it above a blank thumb pad at least 112 CSS pixels deep. In landscape put the pad on the preferred side, instruments opposite. Center within safe areas and keep browser controls clear. Preserve enemy positions when rotating.
- Only the pad steers. Touch anchors the current plane, drag moves by relative distance, lift holds position, re-touch resets the anchor. Clamp at the pad boundary and pause if a drag leaves it toward combat. The thumb never needs to enter the flight area. Auto-fire continues throughout flight.
- Slow movements use 1:1 gain. Faster swipes ramp smoothly to 3× horizontal and 5× vertical, measured in field units per corresponding scaled pad unit. Provide sensitivity and left/right presets. No inertia. Show a white core of radius 4 inside the larger plane.
- A quick tap anywhere on the pad during active flight triggers **Thunderclap** if contact lasts under 160 ms and travels under 6 CSS pixels. Commit on release. Re-grips after menus never count. Offer a separate 48 px bomb button instead if taps misfire. Start with two bombs, cap three. Clear hostile bullets, damage armor and grant 1.2 seconds of safety.
- Start with three hull points. A hit removes one, cancels nearby shots and grants 1.5 seconds of immunity. Lose one gun level above Lv1 and scatter a recoverable POW. Keep sidearms intact. On blur, rotation or interrupted touch, pause and require a fresh contact plus countdown. Freeze drafts until the steering thumb lifts.

## Aircraft

| Plane | Main gun and trade-off | Full-charge attack | Unlock |
|---|---|---|---|
| Kestrel | Twin forward guns, forgiving width, average damage | Piercing crossfire | Start |
| Manta | Wide fan, weak at range against one target | Fan converges on the toughest target | Clear route 1 |
| Needle | Narrow rail shots pierce columns, weak flanks | Repeating rail echoes along the last firing lane | Rescue six pilots cumulatively |
| Atlas | Slow heavy shells, one extra hull, low fire rate | Two escort planes mirror each salvo | Clear world 2 |

All share movement and core size. Plane identity comes from positioning and fire patterns. The hangar offers a 30-second firing range with a swarm, armored column and boss target.

## Build a different plane every run

At each break, pause and show three large cards with current → next effect and any recipe. Choose one. One free redraw per flight. Two auxiliary slots and two passive slots supplement the leveling main gun. Each auxiliary has three ranks, each passive one. Pickups and draft levels reset on landing.

| Auxiliary | Rank I → II → III | Matching passive → automatic evolution at III |
|---|---|---|
| Rockets | Single seeker → pair → four-round rack | Fuse (+25% blast radius) → cluster rockets split on impact |
| Arc gun | Jump to one neighbor → two → four | Coil (+20% charge from kills) → lightning returns to the first target |
| Wing guns | Side fire → diagonal pairs → rear coverage | Gyro (+15% firing rate) → rotating ring of guns |
| Torpedo | Straight heavy shot → pierce → double launch | Lens (+25% armor damage) → each pierced plate emits a shockwave |

First draft offers three distinct auxiliaries. Later offers include an owned weapon upgrade when possible. At rank II, offer its missing passive next if a slot is open. Warn before filling the last slot with an incompatible part. No duplicates within a hand, capped ranks or unusable choices. Fill gaps with repeatable main-gun tuning (+8% base damage) or a repair if hurt. Eight picks can complete two recipes. Display both paths during pauses.

**Example run.** Take Arc, Arc II, Coil and Arc III. By the third sector, bolts bounce back into its engine. Spend the remaining picks on rockets for the final boss or sacrifice the second evolution to repair a cracked hull.

**Field drops.** Fly close and the drop glides toward you. Gold POW chips power the gun. Marked transports alternate a blue one-hit shield and a red bomb. Limit the field to one regular drop and one recovery chip. Bank skipped drops as points. Rescue pilots by staying in their ring for 0.7 seconds. All EXP and scrap bank automatically.

## Combat and route map

Build waves from scouts that dive in formation, snipers that show a line before locking aim, barges that emit fans, minelayers that deny lanes and shield drones that protect one target. Introduce each alone before pairing it. Never fire from offscreen. Give at least 0.7 seconds of warning for aimed lanes, a visible escape corridor at least 28 units wide on Standard and a lull before drafts. Repeat wave timing on retries.

Each world has a teaching route, a combined assault and a flagship route. The first two end with a shorter commander fight using one flagship mechanic. The third combines two mechanics, sheds armor at half health and exposes a vulnerable core. Boss health persists through phase changes. No instant-kill timeout.

| World | New pressure | Flagship and counterplay |
|---|---|---|
| Sunlit Atolls | Scouts and snipers over shallow reefs | **Breakwater** alternates turret lanes. Destroy one turret to open a permanent gap, then weave through the center fan. |
| Brass Canyon | Mines and armored trains | **Switchback** crosses on rails. Bait its marked cannon to one side, then shoot exposed couplings. |
| Aurora Strait | Shield pairs and rotating fans | **Glacier** shields alternate engines. Follow the unlit side as the fan reverses. |
| Eye of the Storm | Mixed escorts and sweeping beams | **Weather Crown** cycles earlier patterns. Break the outer generators, then skim the spiral as its eye opens. |

## Score, risk and difficulty

- **Chain.** A kill scores base points (100 scout, 500 elite, 5,000 boss) times the current multiplier. Every ten consecutive kills adds 1× up to 5×. Reset after 2.5 seconds idle or a hit. Boss damage refreshes the timer. Freeze it during scripted gaps.
- **Graze.** A bullet passing within 10 units of the core edge without hitting grants 25 points and 4 charge once, on exit. Kills grant 2 charge. At 100, trigger the plane special automatically. No charging while invulnerable or bursting. Bomb clears grant no grazes.
- **Medals.** One each per route and mode for clearing, rescuing all three pilots on a clear and clearing untouched. Each achieved condition adds 2,000 flat points that flight. Record bests by plane, route and difficulty. Medals unlock paint, never block the next route.
- **Cadet** gives five base hull, 25% slower bullets and optional automatic emergency bombs. **Standard** uses the values above. **Ace** opens per Standard clear, adds a formation variant and faster second boss phase. **Practice** repeats a seen boss phase with selectable gear and no rewards or records. Cadet clears advance the campaign.

## A hangar worth revisiting

| Track | Rules and payoff |
|---|---|
| Pilot EXP | 50 per completed sector, 100 for the boss, 100 per first medal. Level 1 to 50. Each next level costs 200 + 10 × current level. Levels 2, 3 and 4 open magnet, plating and capacitor respectively, then every fifth level grants a new livery or callsign. |
| Workshop | Earn 10 scrap per sector and 20 per boss. Buy three ranks each of magnet (+8 pickup radius), plating (+2 seconds of opening shield) or capacitor (+10 starting charge) for 40/100/180 scrap per rank. Equip one for free. No permanent damage ladder. |
| Plane mastery | Earn one mark per completed sector and two per clear on that plane. Ranks at 4/12/24/40/60 marks award a decal, alternate main gun with a trade-off, trail, challenge and gold finish. Kestrel can trade twin guns for a slower three-shot burst. |
| Daily sortie | UTC date and rules version fix route, loaner plane, Standard stats, unmodified gear, waves and draft seed. Unlimited retries, local best and split times. Archive by date. Same normal earnings, no exclusive rewards. |
| Achievements | Track visible milestones such as 50 grazes in one flight, four distinct evolutions discovered and a bomb-free flagship clear. Award permanent hangar trophies and show one near-complete goal after each run. |

Keep all completed-sector earnings on death or exit. A full clear yields six mastery marks, so ten clears master one plane. A single route can count toward pilot level, plane rank, a trophy and a medal simultaneously.

## Look, sound and impact

Painted travel-poster islands, chunky riveted aircraft and long cloud shadows. Keep terrain muted, friendly fire thin cyan, hostile rounds dark-rimmed coral with bright centers, the core white and pickups distinct in silhouette, color and icon. Render danger above every effect. Offer shape-based high contrast, reduced motion and separate sound/music levels.

Use an original propeller pulse with percussion layers entering at high chain and brass at boss reveal. Limit simultaneous gun voices. Let grazes climb in pitch and drop the engine mix just before a burst. Bank the plane on turns, peel panels off damaged engines and give the final boss hit a 70 ms freeze followed by rolling explosions. No camera shake during precision dodges. Start audio on the launch tap.

## Delivery, saves and performance

- **Phaser + TypeScript + Vite on Vercel.** Use WebGL sprites, authored wave data, separate seeded streams for waves and cards, fixed 60 Hz simulation and pooled projectiles. Sweep fast bullet paths against the core. Keep progression and scoring independent of rendering for replay tests.
- **Safari and installed PWA.** Cache the shell and downloaded routes for offline play. Activate updates in the hangar. Store versioned IndexedDB snapshots with a previous-good copy. Commit rewards and checkpoint together at each draft and boss entry. Save on background when possible. After interruption restore the last committed break. A run ID and sector index prevent duplicate payouts.
- **Ownership.** Local only. Request persistent storage where available. [WebKit can evict site data](https://webkit.org/blog/14403/updates-to-storage-policy/), so include validated save export/import, preview before replacement and a backup before migration. Test transfer between Safari and Home Screen. Never assume shared storage.
- **Provisional test device — iPhone 12.** Test both orientations in Safari and installed mode. Target 60 fps, 95th-percentile frame interval ≤20 ms and touch-to-motion ≤50 ms over 15 minutes with 350 hostile shots, 150 friendly shots and 40 enemies. Cap pixel ratio at 2. Reduce shadows, particles and background resolution first. Preserve every threat. Target ≤5 MB compressed first flight, playable within five seconds at 10 Mbps, cached retry under two seconds.

## Six playable releases

| Phase | Shippable result | Checks before expanding |
|---|---|---|
| 1. Flight test | One-minute Kestrel score attack with scouts, sniper, bomb, graze burst and retry | On iPhone, perform ten re-grips and ten intended bombs per orientation. Require zero accidental bombs, at least nine intended triggers, no jumps or covered core. Switch default to button if needed. |
| 2. First crossing | Complete five-minute Atolls route, commander, rescues, chain, medals, Cadet and Standard | Clear with base gun alone. Replay a recorded input sequence twice for identical score. Check all telegraphs, collision edges and interruptions during a boss. |
| 3. Build lab | Two planes, eight drafts, four evolutions and range | Simulate 1,000 seeds for legal hands. Reach all recipes, test a double evolution, verify no tap-through and compare boss times for weak and strong builds. |
| 4. Campaign preview | First six routes, all planes, hangar, EXP, saves and offline install | Unlock all planes on a fresh profile. Force-close during rewards, restore offline, migrate a prior save and round-trip an export. Verify no lost committed rewards or duplicates. |
| 5. Full campaign | Twelve routes, four flagships, mastery, trophies, Ace, Practice and finished sound | Complete each world without workshop bonuses. Check every plane against every flagship, mastery math, Practice isolation and accessibility settings. |
| 6. Daily edition | Daily and archived flights, local records, polished PWA on Vercel | Compare identical choices across both orientations and profiles. Test UTC rollover mid-flight, offline retry, update recovery and the 15-minute performance budget on device. |

## Owner summary

1. Fly a courier plane through a storm to reconnect twelve island routes.
2. Steer with one thumb below or beside the action while the guns fire automatically.
3. A flight lasts about five minutes, with the first upgrade after thirty seconds.
4. Skim bullets to charge a powerful attack, or play safely and charge it with kills.
5. Combine weapons and parts to build two upgraded weapons in one flight.
6. Learn four planes and take apart four giant machines piece by piece.
7. Keep progress from completed sections even when the plane goes down.
8. Chase medals, fifty pilot levels and a gold finish for each plane.
9. Try a daily challenge as often as you like, with no payments or waiting.
10. Test the first minute on your iPhone before building the rest.

## Three decisions for Trey

1. **Theme** — Keep Stormwing’s storm couriers, or go for a military ace squadron? I recommend couriers for a distinctive rescue mission.
2. **Preferred grip** — Prioritize portrait or landscape for tuning? I recommend portrait for one-handed reach. Both will work.
3. **Long-term power** — Keep the workshop to one equipped advantage or allow all three to stack in campaign? I recommend one so learning a boss stays valuable.

## Owner change (Trey, Dec 31, 2026): guns progress during the flight
- Upgrade drafts already happen mid-flight (every 30 s, 8 per flight), not between levels.
- NEW: the main gun is no longer fixed. Destroyed enemies and supply craft drop gold POW chips (Raiden/1942 style). Two chips fill one gun pip. The main gun climbs Lv1 to Lv5 within the flight (more streams, wider spread, faster fire, bigger rounds), visibly changing the plane's shot pattern and sound.
- Taking a hit drops the main gun one level and scatters a recoverable chip; it resets to Lv1 at the start of each flight. Excess chips at Lv5 become score and charge.
- Each plane levels its own way (Kestrel adds streams, Manta widens the fan, Needle thickens and adds piercing rails, Atlas adds shell size and splash). Drafts still add sidearms and evolutions on top.

## Owner clarity rule · Step 4b and later

- Keep one strip with four groups for hull, gun level, bombs and score with chain. Show Lightning around the plane. Use only the three field drops above.
- Teach one mechanic at a time with a single short line on first encounter. Give immediate feedback on collection. Keep the pause guide short.
- Drafts offer one choice at a time. Say what changes in a line on each card. Introduce a sidearm when chosen and keep recipes off the flight HUD.
- Equip one workshop part. Show its effect and cost in the hangar. Keep mastery progress and unlock details there too. Cut anything that still needs a long explanation.
