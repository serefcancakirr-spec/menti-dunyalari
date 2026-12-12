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

## How we work (always)
- Work in numbered stages called "Oyun Aşaması N". Before a stage: explain the plan and wait for approval.
- Before editing: make a backup tag (`backup/before-oyun-N`).
- After a stage: typecheck, build, run all tests (`bash tests/run-tests.sh`), give screenshots, the address and tablet testing steps.
- Never start the next stage without the teacher's approval.
- No live AI, paid APIs, API keys, accounts, servers or databases unless the teacher approves.
- Saving progress in the browser needs the teacher's approval first (planned for Oyun Aşaması 4, a new key `menti-dunyalari:progress:v1`).
  Until then nothing is saved (the tests check localStorage stays empty).
- No files or fonts from other sites (privacy): system fonts only; free CC0 assets only after the teacher approves them.
- Never invent statistics. Curriculum links use real MEB outcome codes (checked by tests when missions arrive).

## The game
- Vite 7 + React 19 + TypeScript + Three.js (React Three Fiber 9, @react-three/postprocessing). pnpm.
- Run locally: `pnpm install`, `pnpm run dev` (or `pnpm run build` + `PORT=4190 pnpm run serve`). Typecheck: `pnpm run typecheck`.
- Tests: `bash tests/run-tests.sh` (typecheck, build, logic tests in `tests/model` with node:test, browser tests in
  `tests/browser` with Playwright and software WebGL). Expected after Oyun Aşaması 2: logic 34/34, oyun1-test 48/48, oyun2-test 34/34,
  pages-test 6/6. The test machine draws only 1–6 frames a second (no graphics card): never judge smoothness from it.
- Website: `.github/workflows/deploy-pages.yml` publishes `dist` on every push to `main`:
  https://serefcancakirr-spec.github.io/menti-dunyalari/ (BASE_PATH from actions/configure-pages; 404.html = index.html).
  Needs a public repository and Settings → Pages → Source "GitHub Actions" (teacher chose the github.io address, no custom domain).

## Code map
- `src/game/*` pure logic, tested, no 3D drawing: `flow.ts` (heartbeat 75 bpm, flow speed, boost), `vessel.ts` (closed winding tube,
  radius 3.2, frames with "up" near the sky so the camera never rolls), `quality.ts` (low/medium/high, automatic step down below 28 fps,
  step up from medium at 50+ fps since Oyun Aşaması 2), `fps.ts` (smoothness meter), `joystick.ts`, `avoid.ts` (cells make way for the capsule
  and keep the camera's view clear), `looks.ts` (visual samples A/B/C, Menti 1/2, blinking), `runtime.ts` (shared per-frame values, not React state).
- `src/scene/*` 3D: `GameCanvas.tsx` (loaded only after "Başla"), `Vessel.tsx` (wall picture drawn by `wall-texture.ts`),
  `BloodCells.tsx` (biconcave red cells, white cells near the wall, plasma specks; only cells near the capsule exist),
  `menti-parts.tsx` (3D Menti head with the painted white blaze and cheek patches, blinking eyes, dark-blue outlines, arms),
  `MentiCapsule.tsx` (Menti 1 in a glass capsule, hands on a control handle), `MentiDiver.tsx` (Menti 2 in a diving suit: glass helmet,
  backpack thrusters, flippers), `Player.tsx` (movement, intro camera swing, chase camera, lights from the look).
- `src/ui/*` title screen, `SamplePicker.tsx` (look and Menti buttons on the title screen and in the pause window), HUD (smoothness meter,
  quality buttons, sound, pause), stick and boost button. `src/audio/heartbeat.ts` Web Audio
  heartbeat and flow rumble, created only after the first tap.

## Where we are
- Oyun Aşaması 1 (technical trial: vessel, Menti capsule, touch controls, smoothness meter): built and tested,
  backup tag `backup/before-oyun-1` (local only); merged into `main` (PR #1), deployed, tested on the tablet (Orta and Yüksek both smooth,
  sound works) and approved by the teacher. Automatic quality did not step up on the tablet, so Oyun Aşaması 2 lowered the step-up limit to 50.
- Oyun Aşaması 2 (visual samples; plan approved): looks A "Derin kırmızı", B "Sinematik" (darker, glowing capillaries, film grain),
  C "Canlı doku" (brighter, wet wall); Menti 1 (capsule, improved) and Menti 2 (diver). Chosen on the title screen or in the pause window,
  or by address `?gorunum=a|b|c&menti=1|2`; nothing saved. Built and tested, backup tag `backup/before-oyun-2` (local only), PR #2 opened at the teacher's request ("Aç").
  Next: the teacher tries the samples on the tablet and chooses one look and one Menti; in Oyun Aşaması 3 the choice becomes the only look
  and the picker is removed.
- Roadmap: 2 visual samples (2–3 looks + 3D Menti samples), 3 missions İlk Damla and Dört Oda, 4 remaining missions + Menti Arşivi + XP +
  saving (separate approval), 5 student play test, 6 second world (suggested: Physics – bridges). Biology target: BİY.11.2.6, BİY.11.2.7.
