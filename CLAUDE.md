# Menti Dünyaları – working rules for Claude Code

A browser 3D game where school subjects become game worlds, built by a teacher and four students in an AI Club.
The player controls Menti (the club's blue cow mascot). Learning happens through missions, never through quiz screens.
The teacher works only on an Android tablet and is a beginner: explain things in simple language, step by step.
Reply in the language the teacher writes in (usually Turkish).

## Independent project
- This project is separate from AI Exam Survival (`serefcancakirr-spec/ai-exam-survival`, aiexamsurvival.com.tr).
  The teacher decided (12 Dec 2026): nothing is shared with that site except Menti. Its stage numbers, saved data,
  domain and design rules do not apply here. Never change that repository from work on this game.
- Menti's drawing was copied from that project: `src/menti/menti-art.tsx` (keep Menti's colours and shape).
- Design document (teacher approved the direction): "Menti Dünyaları – Oyun Tasarım Belgesi" (Claude Docs).
- Teacher's big plan (12 Dec 2026, approved): different games for grades 9, 10 and 11 per subject of the MEB Maarif programs
  (Matematik, Fizik, Kimya, Biyoloji, Tarih, Coğrafya, Türk Dili ve Edebiyatı = 21 worlds; English, Felsefe, Din Kültürü maybe later),
  Menti is the main character, built from five reusable game types (Keşif, Laboratuvar, Bulmaca ve inşa, Zaman yolculuğu, Hikâye).
  Every mission names a real MEB outcome code (never "MEB onaylı"). First full world: 11th grade Biology "Dolaşım" (circulatory system
  is in the BİY.11 program). A link from AI Exam Survival's home page comes only when the first world is playable (a separate,
  small stage in that repository, with its own approval).

## How we work (always)
- Work in numbered stages called "Oyun Aşaması N". Before a stage: explain the plan and wait for approval.
- Before editing: make a backup tag (`backup/before-oyun-N`).
- After a stage: typecheck, build, run all tests (`bash tests/run-tests.sh`), give screenshots, the address and tablet testing steps.
- Never start the next stage without the teacher's approval.
- No live AI, paid APIs, API keys, accounts, servers or databases unless the teacher approves.
- Saved data (localStorage) – never rename, never change the shape. Teacher approved (13 Dec 2026, "A"):
  `menti-dunyalari:progress:v1` = `{version: 1, missions: {"<world>/<mission>": ISO date}, archive: {"<card id>": ISO date}}`
  (`src/game/progress.ts`), only on this device. Written only when a card is scanned or a mission is finished, never by a visit.
  A value that cannot be read is never overwritten (shown as a note on the world's start screen). "İlerlememi sil" (with "Evet, sil"
  / "Vazgeç") removes only this key. Any other key needs the teacher's approval first.
- No files or fonts from other sites (privacy): system fonts only; free CC0 assets only after the teacher approves them.
- Never invent statistics. Curriculum links use real MEB outcome codes (checked by tests when missions arrive).

## The game
- Vite 7 + React 19 + TypeScript + Three.js (React Three Fiber 9, @react-three/postprocessing). pnpm.
- Run locally: `pnpm install`, `pnpm run dev` (or `pnpm run build` + `PORT=4190 pnpm run serve`). Typecheck: `pnpm run typecheck`.
- Tests: `bash tests/run-tests.sh` (typecheck, build, logic tests in `tests/model` with node:test, browser tests in
  `tests/browser` with Playwright and software WebGL). Expected after Oyun Aşaması 15: logic 144/144, oyun1-test 48/48, oyun3-test 59/59,
  oyun4-test 54/54, oyun5-test 41/41, oyun6-test 55/55, oyun7-test 56/56, oyun8-test 55/55, oyun9-test 63/63, oyun10-test 50/50, oyun11-test 61/61, oyun12-test 61/61, oyun13-test 66/66, oyun14-test 68/68, oyun15-test 70/70, pages-test 7/7 (a test that stops early is counted as a failure). oyun4-test plays "İlk Damla" with a test player (steers to the marked cell,
  holds E); oyun5-test plays "Dört Oda" (steers to the exits by the HUD's `data-exit-dx/dy`, tries one wrong exit, holds Space in tubes);
  oyun6-test plays "Nefes Teslimatı" (steers to the marked air sac by `data-alv-dx/dy`, holds E / R there when `data-alv-in` is true) and
  checks the layout of the runner's step with progress put in storage before the page opens; oyun7-test plays "Kas Acil Durumu" the same way
  (E / R next to the marked muscle fibre; `data-fibre-most` = most cells given to one fibre in the sprint) and checks the sprint step's layout;
  oyun8-test plays "Tam Tur" (R in the lungs and the muscle, then builds the map with one wrong tap) and checks the first step's and the map
  window's layout (`data-signs` on the canvas = signposts shown); oyun9-test plays the Physics laboratory mission "Batmayan Ayakkabı"
  with clicks (one wrong prediction and one wrong conclusion; `lab-screen` has `data-phase`, `data-busy`, `data-board`; notebook rows have
  `data-sink`); oyun10-test plays mission 2 "Derinlik" the same way (notebook rows have `data-pressure`); oyun11-test plays mission 3
  "Baraj ve Su Kulesi" with the stations in a free order, leaving halfway and going on (`data-phase="pick"`, `data-station`,
  notebook rows have `data-result`); oyun12-test plays mission 4 "Açık Hava Basıncı" in its fixed order (`data-air` = the experiment
  on the bench); oyun13-test plays mission 5 "Kaldırma Kuvveti" with its "Tasarla" step first in every experiment
  (`data-phase="design"`, `button-design-<n>`, notebook rows have `data-result` and `data-force`); oyun14-test plays mission 6
  "Arşimet İlkesi" with "Hipotez kur" in place of "Tahmin et" (`data-arch` = the experiment on the bench; notebook rows have
  `data-result` and `data-force`); oyun15-test plays mission 7 "Bernoulli İlkesi" with "Tahmin et → Gözle → Açıkla" (`data-flow` =
  the experiment on the bench; notebook rows have `data-result` and `data-speed`).
  The browser tests pick a mission's button inside its card (`[data-testid=mission-ilk-damla] [data-testid=button-start]`). The test machine draws only 1–6 frames a second (no graphics card): never judge smoothness from it.
- Website: `.github/workflows/deploy-pages.yml` publishes `dist` on every push to `main`:
  https://serefcancakirr-spec.github.io/menti-dunyalari/ (BASE_PATH from actions/configure-pages; 404.html = index.html).
  Needs a public repository and Settings → Pages → Source "GitHub Actions" (teacher chose the github.io address, no custom domain).

## Code map
- `src/game/*` pure logic, tested, no 3D drawing: `flow.ts` (heartbeat 75 bpm, flow speed, boost), `vessel.ts` (closed winding tube,
  radius 3.2, frames with "up" near the sky so the camera never rolls), `quality.ts` (low/medium/high, automatic step down below 28 fps,
  step up from medium at 50+ fps since Oyun Aşaması 2), `fps.ts` (smoothness meter), `joystick.ts`, `avoid.ts` (cells make way for the capsule
  and keep the camera's view clear), `fade.ts` (cells between the camera and Menti become see-through, `cellOpacity` by depth), `looks.ts` (the vessel's only look A "Derin kırmızı", blinking), `worlds.ts` (grades, subjects, game types,
  the 21 worlds, which are open, addresses `?sinif=11` / `?dunya=11-biyoloji`), `problem.ts` (messages when the 3D part stops),
  `mission.ts` (missions "İlk Damla", "Dört Oda", "Nefes Teslimatı", "Kas Acil Durumu" and "Tam Tur": steps and goals, archive card texts approved by the teacher,
  outcomes BİY.11.2.6 / BİY.11.2.7, scanning rules, Menti's notes `HEART_NOTES`, `BREATH_NOTES`, `MUSCLE_NOTES` and `TOUR_NOTES`, `evidenceFound`, `isSprint`,
  `isMap`, `placeOfStep` = lungs or muscle for the step), `tour.ts` (Oyun Aşaması 8: the circulation map's ten `STOPS` with hints and oxygen,
  `OFFERED` order, `tapStop`, `stopAt(piece, zone)` for the small map), `muscle.ts`
  (Oyun Aşaması 7: the muscle's oxygen "az / normal" (`muscleLevel`, `muscleAfterRelease`), the sprint (`SPRINT_SECONDS` 60, counted only in
  the muscle; heartbeat 75 → 120; `FIBRE_LIMIT` 2 cells per fibre in the sprint, `fibreOpen`), the model at the end `BODY_MODEL`), `breath.ts`
  (Oyun Aşaması 6: the air sacs along the lung part (`createAlveoli`, never straight up or down; Oyun Aşaması 7: `createSpots(heart, 'lung' | 'body')`
  also places the muscle fibres in the body part of the aorta loop, `gasTube`, `gasZone`), the air sac to go to
  (`nearestAlveolus`, `LOAD_RANGE`), "Yükle" (`LOAD_SECONDS` per cell), slower swimming in the lung capillaries (`LUNG_SLOW`, `LOAD_SLOW`),
  Menti's meter (`co2Of`, `levelOf`: only "az / normal / çok", never numbers; the runner's extra carbon dioxide `RUNNER_EXTRA`,
  breathing faster while it is "çok"), the three observations of the evidence notebook `EVIDENCE`; imports only types from heart.ts so the
  HUD does not pull the 3D library into the first page), `heart.ts` (Oyun Aşaması 5: the heart as a closed loop of rooms (spheres) and tubes,
  exits with signposts, valves opening with the beat (`valveOpen`: "lüp" closes the atrioventricular valves and opens the half-moon
  valves, "dup" the other way round), oxygen along the way, Menti's movement `stepHeart`, the cells' flow line), `progress.ts`
  (saved progress). `tests/data/biy11-outcomes.json` = the official 11th grade Biology outcome list (from tymm.meb.gov.tr, copied from
  AI Exam Survival's test data); `mission.test.ts` checks the mission's code and text against it., `runtime.ts` (shared per-frame values, not React state).
- `src/scene/*` 3D: `GameCanvas.tsx` (loaded only after "Başla"), `Vessel.tsx` (wall picture drawn by `wall-texture.ts`),
  `BloodCells.tsx` (biconcave red cells, white cells near the wall, platelets, plasma specks; only cells near the capsule exist;
  the nearest cell of the wanted kind ahead becomes the mission target), `cell-fade.ts` (every cell kind, also `HeartCells`, is drawn by
  a solid mesh and a see-through mesh for the cells near the camera, drawn far to near; the ringed target cell stays at least 60% visible), `Mission3D.tsx` (target ring, scanning),
  `menti-parts.tsx` (3D Menti head with the painted white blaze and cheek patches, blinking eyes, dark-blue outlines, arms),
  `Heart.tsx` (rooms with openings cut in a sphere, tube walls per zone, lungs with air sacs (`makeLungTexture`), heart muscle
  (`makeMuscleTexture`), valves with leaflets, closed wrong exits, signposts (only the current room's), red cells coloured by oxygen),
  `HeartPlayer.tsx` (movement, camera and lights in the heart; reports events: enter, pass, wait, wrong, wall, zone; start place per mission;
  in Nefes Teslimatı the nearest air sac and the slower lungs), `Lungs.tsx` (Oyun Aşaması 6: breathing air sacs with a rim, fading near the
  camera, the ring on the air sac to go to, `BreathDriver` (fills "Tara"/"Yükle" there), `GasPuffs` (oxygen dots into the blood, grey
  carbon dioxide dots into the air sac, the other way in the muscle); `HeartCells` puts every loaded red cell in front of Menti and makes it bright red,
  or dark red when it gives its oxygen), `Muscle.tsx` (Oyun Aşaması 7: bundles of three striped muscle fibres with nuclei and a capillary wound
  round them, contracting with the runner's steps, faster in the sprint; ring on the fibre to go to; a fibre that had its 2 cells dims).
  Oyun Aşaması 8: `HeartPlayer` takes `spots` per place and follows `runtime.breath.place`; `HeartWalls signs={false}` in Tam Tur;
  `src/ui/TourMap.tsx` (`TourMap` SVG of both loops, `MapBuilder` window, `MapKey`; the HUD's `MiniMap` lights the places Menti passed),
  `MentiCapsule.tsx` (Menti in a glass capsule, hands on a control handle; the diver Menti 2 of Oyun Aşaması 2 is in git history,
  tag `backup/before-oyun-3`), `GameCanvas.tsx` also reports a lost graphics context, `Player.tsx` (movement, intro camera swing, chase camera, lights from the look).
- Oyun Aşaması 9, the laboratory (9th grade Physics): `src/game/lab.ts` (pure: the block's faces, forces, P = F / A in pascal, the sand
  model `sinkOf` = 3 mm per 1000 Pa, the four experiments `BATMAYAN_EXPERIMENTS` with predictions, set-ups and conclusions (wrong ones
  have `why`), `labPhase`, `FREE_ROWS`, `LAB_NOTES`); `src/lab/LabGame.tsx` (the lab screen: Tahmin et → Ölç → Sonuç, Menti's note,
  "Deney defteri"; nothing saved but the cards) and `src/lab/LabScene.tsx` (lazy 3D: bench, glass tray of sand, brick, weight discs,
  nail, chalkboard "P = ?" → "P = F / A", window, flasks; 1 unit = 10 cm), `src/lab/LabMenti.tsx` (a whole standing Menti in an open
  lab coat with goggles on the forehead and a clipboard; moods `idle` points at the tray, `watch` looks at it while measuring, `happy`
  hops with both arms up; `lab-screen` has `data-mood`). A mission with `scene: 'lab'` (App)
  shows `LabGame` instead of the 3D swimming game; no heartbeat sound, no steering keys.
  Oyun Aşaması 10: `src/game/lab-liquid.ts` (pure: liquids alkol 800, su 1000, tuzlu su 1200 kg/m³, vessels geniş kap / ince tüp / huni,
  `liquidPressure` = h · d · g, `formulaText`, `DERINLIK_EXPERIMENTS`, `LIQUID_FREE_ROWS`); `Experiment<S>` and `LabRow<S>` are generic.
  `LabGame` picks the experiments by mission (`KITS`: kind `sand` or `liquid`, `formulaStep` = the step from which the board shows the
  formula) and the notebook (`SandNotebook` / `LiquidNotebook`); `LabScene kind="liquid"` draws vessels (1 unit = 18 cm) with the
  digital pressure probe hanging on a cable from a clamp on the rim (sensor drawn over the liquid), marks every 10 cm, a paper tag
  and the meter on the bench with the reading.
  Oyun Aşaması 11: `src/game/lab-daily.ts` (pure: the four stations, `DailySetup`, `dailyPressure` / `dailyResult` / `dailyCells`,
  `DAILY_EXPERIMENTS`, `DAILY_FREE_ROWS`); `Mission.pick` = the student picks the order: App keeps `picked` (steps finished in this
  attempt; `step` = how many; on start the stations whose cards are saved count as finished unless all are, then a replay starts
  fresh), `LabGame` shows the station picker (`button-station-<id>`, "← Başka istasyon seç" before predicting) and `DailyNotebook`;
  `LabScene kind="daily"` draws `src/lab/LabStations.tsx` (tower + three houses, two dam lakes, syringe lifts, connected vessels;
  small models of all four while choosing). Missions 1 and 2 keep their fixed order.
  Oyun Aşaması 12: `src/game/lab-air.ts` (pure: `AirSetup` with `kind` torricelli / dag / karsilastir / oda, `isaPressure` = International
  Standard Atmosphere, `airResult` / `airCells`, `AIR_EXPERIMENTS`, `AIR_FREE_ROWS`, `AIR_NOTES`); `LabScene kind="air"` with `air` = the
  experiment draws `src/lab/LabAir.tsx` (mercury tubes and dish, the mountain with barometers, the water and air columns with dots for
  density, two rooms with a paddle wheel); `Slot.latest` = the newest measurement (the rooms show only that one); `AirNotebook` in LabGame.
  Oyun Aşaması 13: `src/game/lab-buoy.ts` (pure: `BuoySetup` {block al/fe/cu, fluid, part ¼ / ½ / 1, depth}, `weightAir`, `buoyancy` =
  V · d · g, `weightIn`, `buoyCells`, `BUOY_EXPERIMENTS`, `BUOY_FREE_ROWS`, `BUOY_NOTES`); `Experiment.design` (optional: the fair-test
  question and three plans, one ok) gives the phase `design` before `predict` (`labPhase(..., designed)`; older missions have none and
  show three phases); `LabScene kind="buoy"` draws `src/lab/LabBuoy.tsx` (a stand, a spring dynamometer whose spring shortens as the block
  goes under, the block on a thread, a beaker; the buoyant force on the bench in front of the beaker); `BuoyNotebook` in LabGame.
  Oyun Aşaması 14: `src/game/lab-arch.ts` (pure: `ArchSetup` {arch tasma/model/fark/tac, body al100/al200/altin/tac/gumus, fluid, part,
  depth}, `BODIES`, `archWeight`, `displaced`, `archBuoyancy`, `faceForces` (top/bottom pressure and force on the 25 cm² faces),
  `densityOf`, `archResult`, `ARCH_COLUMNS` / `archCells` per kind, `ARCH_EXPERIMENTS`, `ARCH_FREE_ROWS`, `ARCH_NOTES`, `archBoard`);
  `Experiment.hypothesis` (optional) renames "Tahmin et" to "Hipotez kur" and its notes and texts; `LabBuoy.tsx` now exports
  `HangStand` (a generic stand with `Hang`: overflow spout and a scale with a cup, the crown, up/down force arrows on the faces) and
  `useEase`; `LabScene kind="arch"` draws `src/lab/LabArch.tsx` (`ArchBench`); `ArchNotebook` in LabGame (columns of the newest kind).
  Oyun Aşaması 15: `src/game/lab-flow.ts` (pure: `FlowSetup` {flow hortum/boru/kagit/cati, value = nozzle or section cm², or air m/s},
  `speedOf`, `hoseRange`, `pipeColumn`, `wallPressure`, `airDrop` (½ · 1,2 · v²), `paperGap` (a simple model, 6 − 0,4 · v cm),
  `roofForce`, `flowResult`, `FLOW_COLUMNS` / `flowCells`, `FLOW_EXPERIMENTS`, `FLOW_FREE_ROWS`, `FLOW_NOTES`, `flowBoard`);
  `Experiment.observe` (optional) renames "Ölç" / "Sonuç" to "Gözle" / "Açıkla" and their notes (the whole flow kit, free mode too);
  `LabScene kind="flow"` (+ `flow` prop) draws `src/lab/LabFlow.tsx` (`FlowBench`: hose and jet over a tray, one glass pipe with three
  sections and standpipes, two hanging papers and a straw, a model house with a spring-held roof and a fan); `FlowNotebook` in LabGame.
- `src/ui/*` `Hub.tsx` (worlds screen: grade buttons, 7 world cards, "Yakında"), `WorldIntro.tsx` (a world's start screen with one card
  per mission (`mission-<id>`: status, outcome, start button, its Menti Arşivi), "← Dünyalar"), `Problem.tsx` (`SceneGuard` catches errors in the 3D part, `ProblemPanel`: "Bir sorun oldu" / "Görüntü durdu" /
  "Yeni sürüm var" with "Düşük kalitede yeniden dene", "Sayfayı yenile", "Dünyalara dön"), `MissionUI.tsx` ("Tara" button,
  "Yükle" button (`button-load`, R key), new card, Menti Arşivi, the evidence notebook (`button-evidence` "Kanıt · n/3" beside "Arşiv",
  `evidence-overlay`), mission finished (with the evidence in Nefes Teslimatı)), HUD (mission box with Menti's meter `breath-meter` in
  Nefes Teslimatı) (smoothness meter, quality buttons, sound, pause; Menti's short note `hud-note` in the heart), stick and boost button. `src/audio/heartbeat.ts` Web Audio
  heartbeat and flow rumble, created only after the first tap.

## Where we are
- Oyun Aşaması 1 (technical trial: vessel, Menti capsule, touch controls, smoothness meter): built and tested,
  backup tag `backup/before-oyun-1` (local only); merged into `main` (PR #1), deployed, tested on the tablet (Orta and Yüksek both smooth,
  sound works) and approved by the teacher. Automatic quality did not step up on the tablet, so Oyun Aşaması 2 lowered the step-up limit to 50.
- Oyun Aşaması 2 (visual samples; plan approved): looks A "Derin kırmızı", B "Sinematik" (darker, glowing capillaries, film grain),
  C "Canlı doku" (brighter, wet wall); Menti 1 (capsule, improved) and Menti 2 (diver). Chosen on the title screen or in the pause window,
  or by address `?gorunum=a|b|c&menti=1|2`; nothing saved. Built and tested, backup tag `backup/before-oyun-2` (local only);
  merged into `main` (PR #2), deployed. On the tablet the first try showed only sound, no picture (the browser still had parts of the
  old version); closing and opening the page again fixed it. Teacher chose look A and Menti 1 (A was Claude's recommendation).
- Oyun Aşaması 3 (plan approved 12 Dec 2026): worlds screen "Menti Dünyaları" (grade 9/10/11 → 7 subject worlds with their game type;
  only 11th grade Biology "Dolaşım" open as "Deneme", the others "Yakında"), look A and Menti 1 only (picker, B, C and the diver removed),
  addresses and the browser's back button, safety net (message instead of an empty screen; lost graphics context; old version → "Sayfayı
  yenile"). Nothing saved. Built and tested, backup tag `backup/before-oyun-3` (local only); merged into `main` (PR #3), deployed,
  tested on the tablet and approved by the teacher ("Uygun").
- Oyun Aşaması 4 (plan approved 13 Dec 2026; saving A; card texts approved): mission 1 "İlk Damla: Kanın içinde ne var?"
  (BİY.11.2.6): scan alyuvar → akyuvar → trombosit → plazma; a ring marks the nearest cell of the wanted kind, "Tara" (hold; E key)
  fills in 1.5 s within 3.2 units; each scan adds a Menti Arşivi card (the game stands still while it is open); the end shows Menti
  cheering, the summary (homeostazi) and the outcome code; then free roaming. Platelets added (24/40/70 by quality).
  Built and tested, backup tag `backup/before-oyun-4` (local only); merged into `main` (PR #4), deployed.
  Fix after the tablet test (15 Dec 2026, teacher: "tara arkada kalıyor, süre uzun"): scan 0.8 s (`SCAN_SECONDS`), range 4.5
  (`SCAN_RANGE`), a cell up to 5 units behind stays the target (`MARK_BEHIND`), a scan let go halfway empties in 2 s
  (`SCAN_EMPTY_SECONDS`); while "Tara" is held near the marked cell (not with "Hızlan", not for plasma) Menti slows to that cell's
  speed (`scanSpeed`, `runtime.slowed`, HUD `data-slowed`). Backup tag `backup/before-oyun-4-duzeltme` (local only); merged into
  `main` (PR #5), deployed, tested on the tablet and approved by the teacher ("tarama artık yetişiyor").
- Oyun Aşaması 5 (plan and the five card texts approved 16 Dec 2026; sample pictures of the rooms, the waiting rule and the "lüp-dup"
  note approved the same day): mission 2 "Dört Oda: Kan kalpte hangi yolu izler?" (BİY.11.2.6). Menti starts in the vena cava and swims
  sağ kulakçık → (triküspit) → sağ karıncık → (akciğer atardamarı kapakçığı) → akciğer atardamarı → lungs (the blood turns bright red)
  → akciğer toplardamarları → sol kulakçık → (mitral) → sol karıncık → (aort kapakçığı) → aorta → body (dark again) → venae cavae → loop.
  Every room has signposted exits on its far wall: the right one has a valve, Menti waits at it while it is closed and the flow carries
  it through when it opens (no timing skill needed); wrong exits are closed walls, Menti swims back a little and explains why.
  Cards: Sağ kulakçık, Sağ karıncık, Sol kulakçık, Sol karıncık (entering each room) and Kapakçıklar (through the aortic valve); then the
  summary of the small and big circulation; free roaming in the loop. Both missions can be played in any order; same saved key and shape
  (new card ids, mission key `11-biyoloji/dort-oda`). Backup tag `backup/before-oyun-5` (local only); merged into `main` (PR #6), deployed,
  tested on the tablet and approved by the teacher ("Denedim, çalışıyor"). The test runner now counts a browser test that stops early as a failure.
- Oyun Aşaması 6 (plan approved 18 Dec 2026 with A = the runner's step stays in this mission; sample pictures, the five card texts and
  the extra notes approved 21 Dec 2026): mission 3 "Nefes Teslimatı: Kan akciğerde nasıl oksijen alır?" (BİY.11.2.7, the design document's
  mission 3). Menti starts just before the right ventricle: 1) through the pulmonary valve (card Akciğer atardamarı: an artery with
  blood poor in oxygen), 2) "Tara" at a marked air sac in the lungs (Alveol), 3) "Yükle" next to the air sacs: 5 red cells turn bright
  red, oxygen dots go in, carbon dioxide out (Gaz alışverişi), 4) "Koşucu hızlanıyor": carbon dioxide "çok", the air sacs breathe faster,
  5 more cells bring it back (Soluk alma merkezi), 5) into the left atrium (Hemoglobin). Evidence notebook (3 observations, worked out
  from the cards and the cells loaded in the step: nothing new is saved). Same saved key and shape (mission key `11-biyoloji/nefes-teslimati`).
  Backup tag `backup/before-oyun-6` (local only); merged into `main` (PR #7), deployed, tested on the tablet and approved by the teacher.
- Oyun Aşaması 6 fix (feedback the teacher passed on: "the blood cells fill the screen as they come up to it, they could be more
  transparent"; before/after picture approved 23 Dec 2026): cells between the camera and Menti fade the closer they come (down to 25%,
  never invisible), in all three missions and for every cell kind; Menti and the cells around and ahead of it stay solid.
  New logic test `fade.test.ts`. Backup tag `backup/before-oyun-6-duzeltme` (local only); merged into `main` (PR #8), deployed.
- Oyun Aşaması 7 (teacher chose A = finish Biology; plan, the five card texts, 60 s sprint, no penalty and the model screen approved
  25 Dec 2026; after the sample pictures the teacher chose at most 2 red cells per fibre in the sprint and asked for more detailed fibres):
  mission 4 "Kas Acil Durumu: Çalışan kas oksijeni nasıl alır?" (BİY.11.2.6). Menti starts in the pulmonary vein: 1) into the left atrium
  (Akciğer toplardamarı), 2) through the aortic valve (Aort), 3) "Tara" at a marked muscle fibre in the leg muscle capillaries (Kılcal damar),
  4) "Bırak" next to the fibres: 5 red cells turn dark red, oxygen dots go into the muscle, carbon dioxide into the blood, the muscle's oxygen
  goes "az" → "normal" (Dokuda gaz alışverişi), 5) the runner sprints: heartbeat 120, 60 seconds (counted only in the muscle), 5 cells, at most
  2 per fibre (Egzersizde dolaşım). Time out = "Süre bitti, kas yoruldu. Tekrar dene": the clock and the count start again, nothing is erased.
  End screen: model of the systemic circulation (`BodyModel`). Same saved key and shape (mission key `11-biyoloji/kas-acil-durumu`).
  Backup tag `backup/before-oyun-7` (local only); merged into `main` (PR #9), deployed, tested on the tablet and approved by the teacher.
- Oyun Aşaması 8 (plan, the five card texts, hidden signposts (1A) and the map built by the student (2A) approved 26 Dec 2026; sample
  pictures and the map with 10 stops instead of the planned 8 approved the same day): mission 5 "Tam Tur: Kan vücutta nasıl tam bir tur
  atar?" (BİY.11.2.6), the last mission of the Biology world. Menti starts in the vena cava, no signposts (Menti only asks "Kan buradan
  nereye gider?" in each room; wrong exits explain why): 1) "Yükle" 3 cells in the lungs (Küçük dolaşım), 2) into the left ventricle
  (Sol karıncık duvarı), 3) "Bırak" 3 cells in the leg muscle (Büyük dolaşım), 4) back into the right atrium (Ana toplardamarlar),
  5) the map window: the student taps the 9 stops after the right atrium in order, a wrong tap shows the next stop's hint
  (Dolaşım ve homeostazi). A small map in the mission box lights the places passed (not saved). End screen shows the student's map.
  Same saved key and shape (mission key `11-biyoloji/tam-tur`). Backup tag `backup/before-oyun-8` (local only); merged into `main`
  (PR #10), deployed, tested on the tablet and approved by the teacher. The Biology world "Dolaşım" is complete (5 missions).
- Oyun Aşaması 9 (teacher chose 9th grade Physics "Akışkanlar", game type Laboratuvar; plan, the card texts of mission 1, one bright
  school laboratory (A) and "Tahmin et → Ölç → Sonuç" (A) approved 27 Dec 2026; sample pictures and the four experiments approved the same
  day): world `9-fizik` opens (FİZ.9.3, 7 outcomes planned as 6 missions: 1 basınç, 2 durgun sıvılarda basınç, 3 günlük hayat, 4 açık hava
  basıncı, 5 kaldırma kuvveti (9.3.5 + 9.3.6), 6 Bernoulli; one mission per stage, each plan and its cards approved first). Mission 1
  "Batmayan Ayakkabı: Neden bazı ayakkabılar kara daha az batar?" (FİZ.9.3.1): four experiments with a 20 × 10 × 5 cm, 2 kg block on sand:
  1) the three faces (Yüzey alanı), 2) 0–2 extra 20 N weights (Kuvvet), 3) A = wide + 2 weights vs B = narrow (Basınç, P = F / A),
  4) a 2 N nail with a 1 mm² tip vs the 60 N block (Keskin uçlar). Real forces and pressures (g = 10); the depth is a simple model and
  the notebook says so. Predictions are not saved; same saved key and shape (mission key `9-fizik/batmayan-ayakkabi`). Official list for
  the test: `tests/data/fiz9-outcomes.json`. Backup tag `backup/before-oyun-9` (local only); merged into `main` (PR #11), deployed,
  tested on the tablet and approved by the teacher ("Çalışıyor").
- Lab Menti redrawn (teacher: "Menti oyun içinde çok kötü duruyor"; before/after pictures approved 27 Dec 2026, uploaded on its own
  before Oyun Aşaması 10): the white egg-shaped body became a whole Menti in an open lab coat (`LabMenti.tsx`, three moods).
  Backup tag `backup/before-menti-lab` (local only).
- Oyun Aşaması 10 (planned and approved 27 Dec 2026; sample pictures approved the same day, with the probe on a cable instead of a
  rod so it does not cover the chalkboard): mission 2 "Derinlik: Dalgıçlar derine indikçe neden zorlanır?"
  (FİZ.9.3.2; the program suggests free diving records and vurgun). Same lab and "Tahmin et → Ölç → Sonuç"; tool = a digital pressure
  probe lowered into the liquid (teacher's choice A; shows only the liquid's pressure, açık hava basıncı is mission 4; no side-wall force
  calculations, as the program says). Experiments: 1) water at 10/20/30 cm (Derinlik), 2) alcohol 800, water 1000, salt water 1200 kg/m³
  at 20 cm (Yoğunluk), 3) a wide vessel, a thin tube and a funnel, 20 cm water each (Kabın şekli), 4) A alcohol 35 cm 2,800 Pa,
  B water 30 cm 3,000 Pa, C salt water 20 cm 2,400 Pa (Sıvı basıncı, P = h · d · g); board "P = ?" until experiment 4.
  Approved card texts: Derinlik "Durgun bir sıvıda derine indikçe sıvı basıncı artar. Derinlik iki katına çıkarsa sıvı basıncı da iki
  katına çıkar." Yoğunluk "Aynı derinlikte yoğunluğu büyük olan sıvının basıncı daha büyüktür. Tuzlu suda aynı derinlikteki basınç saf
  sudakinden fazladır." Kabın şekli "Sıvı basıncı kabın şekline, genişliğine ve sıvının miktarına bağlı değildir. Aynı sıvıda aynı
  derinlikteki bütün noktalarda basınç aynıdır." Sıvı basıncı "Durgun sıvılarda basınç P = h · d · g ile hesaplanır: h derinlik (m),
  d sıvının yoğunluğu (kg/m³), g yer çekimi ivmesi (yaklaşık 10 N/kg)." The board shows "P = h · d · g" in free measuring
  (11 set-ups; the notebook shows the last one worked out). Mission key `9-fizik/derinlik`. Backup tag `backup/before-oyun-10` (local only);
  merged into `main` (PR #13), deployed, tested on the tablet and approved by the teacher ("Çalışıyor").
- Oyun Aşaması 11 (plan, order A = the student picks the station, and the card texts approved 28 Dec 2026; sample pictures approved the
  same day): mission 3 "Baraj ve Su Kulesi: Sıvı basıncı günlük hayatta nasıl işimize yarar?" (FİZ.9.3.3, an inquiry outcome: choose
  what you are curious about, ask, collect information, check whether it is right, infer; the program names su cendereleri and hidrolik
  sistemler, its enrichment a syringe and serum-hose hydraulic system). Four stations, each "Tahmin et → Ölç → Sonuç" where the
  conclusion is "which of the three pieces of information is right?": 1) water tower, tank water 60 cm, taps A 10 cm near, B 10 cm far,
  C 40 cm → 5.000 / 5.000 / 2.000 Pa (Su kulesi); 2) two dam lakes 40 cm deep, probe on the wall: wide lake 10 cm 1.000 Pa, bottom
  4.000 Pa, narrow lake bottom 4.000 Pa (Baraj); 3) two syringes and a hose, 10 N on 2 cm², other piston 2 / 6 / 10 cm² → 50.000 Pa
  everywhere, 10 / 30 / 50 N, rise 6 / 2 / 1,2 cm (Hidrolik sistem; pistons' weight and friction left out, drawn moving 1,6 × true
  scale); 4) a glass teapot, a hose water level and a three-armed vessel, 15 cm in every arm (Bileşik kaplar). Boards per station
  (P = h · d · g, P = F / A, "h = ?"). Approved card texts: Su kulesi "Musluktaki su basıncı, depodaki su yüzeyi ile musluk arasındaki
  yükseklik farkına bağlıdır. Bu yüzden su depoları yükseğe kurulur. Çok yüksek katlara su çıkarmak için ayrıca pompa (hidrofor)
  gerekebilir." Baraj "Su, baraj duvarına da basınç yapar ve bu basınç derine indikçe artar. Bu yüzden baraj duvarları altta daha kalın
  yapılır. Duvara yapılan basınç gölün büyüklüğüne değil suyun derinliğine bağlıdır." Hidrolik sistem "Kapalı bir kaptaki sıvıya
  uygulanan basınç sıvının her yerine aynen iletilir. Büyük pistonun alanı kaç katsa kuvvet o kadar kat büyür, ama büyük piston o kadar
  kat az yol alır. Hidrolik kriko, araç frenleri ve berber koltuğu böyle çalışır." Bileşik kaplar "Altları birbirine bağlı kaplarda durgun
  su, kapların şekli ne olursa olsun her kolda aynı yüksekliğe çıkar. Çaydanlığın emziği, inşaatta kullanılan hortum su terazisi ve
  şehirlerin su şebekesi bu sayede çalışır." Free measuring: all 12 set-ups. Mission key `9-fizik/baraj-ve-su-kulesi`; same saved key and
  shape. Backup tag `backup/before-oyun-11` (local only); merged into `main` (PR #14), deployed, tested on the tablet and approved by the
  teacher ("Çalışıyor").
- Oyun Aşaması 12 (plan, the four card texts and the fixed order approved 29 Dec 2026; sample pictures approved the same day): mission 4
  "Açık Hava Basıncı: Havanın ağırlığı bize basınç yapar mı?" (FİZ.9.3.4 "Açık hava basıncına ilişkin çıkarım yapabilme"; the program asks
  for: air is a fluid like a liquid, a liquid's density is the same everywhere but the air's is not, less air above you up high, Torricelli
  and the atm, high and low pressure make the wind, wind as renewable energy). Four experiments in order: 1) Torricelli (virtual, the note
  says mercury is poisonous and not used at school): upright, 30° tilted and thick tube, 76 cm upright in all (87,8 cm along the tilted
  one); notebook P = 0,76 · 13.600 · 10 = 103.360 Pa, with g = 9,8 about 101.300 Pa = 1 atm (Açık hava basıncı); 2) a model mountain:
  seaside 76,0, 2.000 m 59,6, Ağrı Dağı 5.137 m 39,8 cmHg (Yükseklik); 3) water +100.000 Pa for each 10 m, air −11.500 Pa for 0 → 1.000 m
  and −7.600 Pa for 4.000 → 5.000 m (Havanın yoğunluğu); 4) two rooms and a paddle wheel: 1.020 / 1.000 hPa A → B, equal no flow, the
  other way B → A (Rüzgâr). Heights and air values come from the International Standard Atmosphere (15 °C at sea level; the notebook
  says so); never invent others. Approved card texts: Açık hava basıncı "Hava da bir akışkandır ve ağırlığı vardır; üstümüzdeki hava her
  yöne basınç yapar. Torricelli bunu cıva dolu bir tüple ölçtü: deniz seviyesinde açık hava basıncı 76 cm yüksekliğindeki cıva sütununu
  dengeler. Bu basınca 1 atmosfer (1 atm) denir, yaklaşık 101.300 Pa'dır." Yükseklik "Yükseğe çıktıkça üstümüzdeki hava sütunu kısalır
  ve açık hava basıncı azalır. Deniz seviyesinde 76 cmHg olan basınç 2.000 m'de yaklaşık 60 cmHg, Ağrı Dağı'nın zirvesinde yaklaşık
  40 cmHg'dir." Havanın yoğunluğu "Sıvının yoğunluğu her yerde aynıdır; bu yüzden sıvı basıncı derinlikle düzgün artar. Havanın
  yoğunluğu ise yerden yükseldikçe azalır; bu yüzden açık hava basıncı yükseklikle düzgün azalmaz, yere yakın yerlerde daha hızlı
  azalır." Rüzgâr "Açık hava basıncı sıcaklığa ve havanın yoğunluğuna göre yerden yere değişir; buna atmosfer basıncı denir. Hava,
  yüksek basınç bölgesinden alçak basınç bölgesine doğru akar ve rüzgâr oluşur. Rüzgâr, yenilenebilir bir enerji kaynağıdır." The
  summary names pipet, vantuz and blocked ears in a plane. Free measuring: 15 set-ups (the mountain also at 1.000 and 3.000 m). Mission
  key `9-fizik/acik-hava-basinci`; same saved key and shape.
  Backup tag `backup/before-oyun-12` (local only); merged into `main` (PR #15), deployed.
- Oyun Aşaması 13 (plan and the four card texts approved 30 Dec 2026; teacher's choice A: EVERY experiment starts with "Tasarla";
  sample pictures approved the same day): mission 5 "Kaldırma Kuvveti: Sıvının cisimleri yukarı itmesi neye bağlıdır?" (FİZ.9.3.5
  "Kaldırma kuvvetini etkileyen değişkenleri belirlemeye yönelik deney yapabilme"; the program asks the student to design the experiment,
  measure and analyse the variables). Fixed order. A 100 cm³ block (5 × 5 × 4 cm) hangs from a dynamometer; Fk = G − G' (board),
  g = 10 N/kg. Tasarla: three plans, the fair one changes only the asked variable, the others "Burada iki şey birden değişiyor: … Fark
  hangisinden geldi, bilemezsin." 1) aluminium (2,7 N) in water ¼ / ½ / whole: 2,45 / 2,2 / 1,7 N, Fk 0,25 / 0,5 / 1 N (Kaldırma kuvveti);
  2) whole in alcohol / water / salty water: 0,8 / 1 / 1,2 N (Sıvının yoğunluğu); 3) the same volume of aluminium 2,7, iron 7,9, copper
  8,9 N: 1 N each (Cismin ağırlığı; against "heavier things get more"); 4) whole, top 2 / 10 / 18 cm deep: 1 N each (Derinlik). Approved
  card texts: Kaldırma kuvveti "Sıvılar, içlerine batan cisimlere yukarı doğru bir kuvvet uygular; buna kaldırma kuvveti denir.
  Dinamometreyle bulunur: cismin havadaki ağırlığından sıvı içindeki ağırlığı çıkarılır. Cisim sıvıya ne kadar çok batarsa kaldırma
  kuvveti o kadar büyük olur." Sıvının yoğunluğu "Aynı cisim, yoğunluğu büyük olan sıvıda daha büyük kaldırma kuvveti görür. Bu yüzden
  tuzlu deniz suyunda yüzmek tatlı suda yüzmekten daha kolaydır." Cismin ağırlığı "Hacimleri aynı olan alüminyum, demir ve bakır bloklar
  suya tamamen battığında aynı kaldırma kuvvetini görür. Kaldırma kuvveti cismin ağırlığına ya da yapıldığı maddeye değil, sıvıya batan
  hacmine bağlıdır." Derinlik "Tamamen batmış bir cisim daha derine indirildiğinde kaldırma kuvveti değişmez. Kaldırma kuvveti, cismin
  sıvıya batan hacmine ve sıvının yoğunluğuna bağlıdır." The summary names ships, submarines and floating plastic waste (the program's
  examples). Free measuring: 13 set-ups. Mission key `9-fizik/kaldirma-kuvveti`; same saved key and shape. Next: mission 6 "Arşimet
  ilkesi" (FİZ.9.3.6: the displaced liquid's weight, Fk = V · d · g, the golden crown story), plan first.
  Backup tag `backup/before-oyun-13` (local only); merged into `main` (PR #16), deployed.
- Oyun Aşaması 14 (plan and the four card texts approved 31 Dec 2026; teacher's choice A: the prediction is called "Hipotez kur", so
  every experiment goes "Hipotez kur → Ölç → Sonuç", no "Tasarla"; sample pictures approved the same day): mission 6 "Arşimet İlkesi:
  Kaldırma kuvveti nereden gelir?" (FİZ.9.3.6 "Kaldırma kuvveti ile sıvılardaki basınca neden olan kuvvet arasındaki ilişkiye yönelik
  çıkarım yapabilme"). Fixed order, g = 10 N/kg, the dynamometer of mission 5. 1) Taşan su: aluminium 100 cm³ in a full overflow can
  ¼ / ½ / whole: Fk 0,25 / 0,5 / 1 N = the overflow's weight (25 / 50 / 100 cm³); 2) Formülü bul: 100 cm³ water 1 N, 200 cm³ water 2 N,
  200 cm³ salty water 2,4 N, the notebook works V · d · g out (board "Fk = ? · ? · g"); 3) Basınç farkı: the block (faces 25 cm², 4 cm
  high) whole, top 2 / 8 / 14 cm deep (planned 2 / 10 / 18, changed so the arrows fit above the beaker floor; teacher told): top 0,5 / 2 /
  3,5 N, bottom 1,5 / 3 / 4,5 N, difference 1 N each; 4) Altın taç: gold bar, crown, silver bar all 9,65 N in air; overflow 50 / 60 /
  92 cm³, Fk 0,5 / 0,6 / 0,92 N, density 19,3 / 16,1 / 10,5 g/cm³ (notebook note: Vitruvius wrote the story about 200 years later).
  Approved card texts: Arşimet ilkesi "Sıvıya batan bir cisim, batan hacmi kadar sıvıyı yerinden çıkarır. Cisme etki eden kaldırma
  kuvveti, yerinden çıkan bu sıvının ağırlığına eşittir. Buna Arşimet ilkesi denir." Kaldırma kuvvetinin formülü "Kaldırma kuvveti
  Fk = V · d · g ile hesaplanır: V cismin sıvıya batan hacmi, d sıvının yoğunluğu, g yer çekimi ivmesidir. Batan hacim iki katına
  çıkarsa kaldırma kuvveti de iki katına çıkar." Basınç farkı "Sıvı basıncı derinlikle artar. Bu yüzden sıvı, batmış bir cismin alt
  yüzünü üst yüzünden daha büyük bir kuvvetle iter. Bu iki kuvvetin farkı kaldırma kuvvetidir; cisim daha derine inse de fark
  değişmez." Altın taç "Anlatılana göre Arşimet, Kral Hiero'nun tacının saf altın olup olmadığını suyla anladı. Taç, aynı ağırlıktaki
  saf altından daha çok su taşırdı; yani hacmi daha büyüktü. Demek ki tacın içine altından daha az yoğun bir metal, gümüş karışmıştı."
  The summary names ships and submarines made in Türkiye. Free measuring: 10 set-ups. Mission key `9-fizik/arsimet-ilkesi`; same saved
  key and shape. Next: "Akışkanların hızı ve basınç" (FİZ.9.3.7), plan first.
  Backup tag `backup/before-oyun-14` (local only); merged into `main` (PR #17), deployed.
- Oyun Aşaması 15 (plan and the four card texts approved 1 Jan 2027; teacher's choice A: every experiment goes "Tahmin et → Gözle →
  Açıkla", the program's "tahmin et-gözle-açıkla" technique; sample pictures approved the same day): mission 7 "Bernoulli İlkesi:
  Akışkan hızlanınca basıncı nasıl değişir?" (FİZ.9.3.7), the last outcome of "Akışkanlar": the Physics world is complete. The program
  gives Bernoulli's principle as a concept without its mathematical model, so no Bernoulli formula is shown (board "A ↓ → v ↑",
  "v ↑ → P ↓"; the roof uses F = ΔP · A from mission 6). Fixed order, 200 cm³ of water a second: 1) Bahçe hortumu: nozzle 2 / 1 /
  0,5 cm² → 1 / 2 / 4 m/s, lands 20 / 40 / 80 cm away (nozzle level, 20 cm high); 2) Daralan boru: sections 4 / 2 / 1 cm² → 0,5 / 1 /
  2 m/s, water columns 30 / 26,25 / 11,25 cm, wall pressure 3.000 / 2.625 / 1.125 Pa; 3) İki kâğıt: 0 / 5 / 10 m/s, 60 Pa lower at
  10 m/s, gap 6 / 4 / 2 cm (a simple model; the notebook note says so); 4) Rüzgâr ve çatı: 5 / 10 / 15 m/s, 15 / 60 / 135 Pa lower
  above the 400 cm² roof, 0,6 / 2,4 / 5,4 N up. Cards: Akış sürati, Bernoulli ilkesi, Hızlı hava, Rüzgâr ve çatı (texts in
  `CARDS`, approved). The summary: spray bottle, passing train, sailing boats, racing cars; "Uçakların havalanmasında ve uçmasında
  ise yalnızca Bernoulli ilkesi etkili değildir." Free observing: 10 set-ups (a 20 m/s storm 9,6 N; 15 m/s air, the papers touch).
  Mission key `9-fizik/bernoulli-ilkesi`; same saved key and shape. Backup tag `backup/before-oyun-15` (local only).
- Roadmap (approved 12 Dec 2026): 4–5 first full world 11th grade Biology "Dolaşım" (4 İlk Damla, 5 Dört Oda: Menti enters the heart
  and finds the blood's way through the four chambers and valves; the design document adds 6 Nefes Teslimatı, then 7 Kas Acil Durumu
  (leg muscle capillaries, oxygen for the working muscle) and 8 Tam Tur (a full loop without guide, the map of both circulations),
  each with its own approval), then one world of another game type per grade, then the rest. Biology target: BİY.11.2.6, BİY.11.2.7
  (check the codes against the official list before writing missions).
