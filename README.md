# Hindi Flappy Bird: Akshara Quest

**हिन्दी फ़्लैपी बर्ड — अक्षर क्वेस्ट**

A showcase arcade flyer built on the original [not0aag/FlapBird](https://github.com/not0aag/FlapBird) Hindi learning toy. The bird still spells Hindi words in the air, but the letters are now real **aksharas** (Devanagari grapheme clusters), the obstacles are real pipe gates, and the whole flight is a juicy 60 fps language game.

Fly through a gate, choose the next akshara of the current word, hear it, and keep going. Finish the word to see the picture, hear the recording when one exists, and launch into the next spelling.

![Menu](docs/screenshots/menu.png)

![Letter-gate gameplay](docs/screenshots/gameplay.png)

![Word Dex](docs/screenshots/word-dex.png)

## Why this rewrite

The original game split Hindi with `String.split("")`, so बिल्ली became `ब · ि · ल · ् · ल · ी` and players collected a bare halant. `fruits.json` also listed Sanskrit forms such as सेवफलम् while the repo already held Hindi fruit recordings like `aam.m4a` and `seb.m4a`. This version fixes both, drops the Express server, and turns the collection toy into a full Flappy Bird.

## Features

- **Akshara-correct spelling.** बिल्ली → बि · ल्ली, द्राक्षा → द्रा · क्षा, प्याज → प्या · ज.
- **Letter gates.** Classic pipes return. Each gap holds the next correct akshara plus look-alike distractors (ब/व, प/फ, ट/त, matra variants).
- **Learning and Arcade modes.** Learning never ends a run on a wrong letter and bounces off the ceiling. Arcade costs lives. Pipes and the ground still crash you.
- **Endless word runs** with celebration cards, coins, combos up to ×8, close-call bonuses, and rising speed.
- **Power-ups:** shield, slow-mo, magnet, hint, double coins.
- **Indian parallax biomes** — sunrise ghats, monsoon jungle, Himalayan peaks, Rajasthan dunes, night diyas, Holi — with day/night grading and weather.
- **Juice:** squash-and-stretch flaps, trails, particles, screen shake, hit-stop, floating score text.
- **Audio:** original letter and word recordings, synthesized SFX, tanpura-like drone and tabla-like pulse, music ducking under voice.
- **Learning loop:** Word Dex, spaced-repetition review, 52-letter akshara chart, mastery stats.
- **Progression:** unlockable skins, daily seeded challenge, local leaderboards, achievements.
- **Desktop and touch controls**, pause, reduced motion, high contrast, color-blind cues, installable offline PWA.
- **114 words** across 9 categories. Whole-word audio is used only when a matching recording exists; otherwise the game plays per-akshara clips or shows transliteration. Missing audio is marked, never invented.

## Controls

| Action | Input                                     |
| ------ | ----------------------------------------- |
| Flap   | Space, Arrow Up, W, click, or tap         |
| Pause  | P or Esc (also pauses when the tab hides) |
| Menus  | Mouse, touch, or keyboard focus           |

## How learning works

1. A word appears in the HUD as empty akshara slots.
2. Each gate asks for the **next** akshara. Fly through the matching orb.
3. A correct collect plays the letter recording (consonant + matra + signs, using the original clips).
4. Completing the word shows Devanagari, transliteration, English, picture if available, and whole-word audio if recorded.
5. Word Dex and Review reuse a simplified SM-2 scheduler so weak words return sooner.

Akshara convention used everywhere, including tests:

- Combining marks stay on the base: `बिल्ली` → `बि` `ल्ली`
- Virama conjuncts stay together: `द्राक्षा` → `द्रा` `क्षा`
- A trailing consonant + virama is its own cluster: `आम्रम्` → `आ` `म्र` `म्`

## Run, build, test

```bash
npm ci
npm run dev
```

Then open the local Vite URL (default `http://localhost:5173`).

```bash
npm run build     # typecheck + production bundle in dist/
npm run preview   # serve the production build
npm test          # Vitest: aksharas, collisions, scoring, RNG, SRS, saves, vocabulary
npm run lint      # ESLint + Prettier
```

The production build is static. Host `dist/` on GitHub Pages or any static file server. No Express process is required.

## Project layout

```
src/lang/        akshara segmenter, audio resolver, vocabulary, distractors
src/game/        physics, gates, scoring, power-ups, engine
src/render/      biomes, parallax, weather, HUD
src/audio/       Web Audio SFX, adaptive music, voice queue
src/learning/    spaced repetition
src/progress/    versioned localStorage save
src/ui/          menus, Dex, chart, settings
public/          original artwork, audio, fonts, vocabulary.json
tests/           unit and data-validation tests
```

## Asset credits

Original game, bird sprite, letter cards, word pictures, and pronunciation recordings by **[@not0aag](https://github.com/not0aag)**.

- 52 Devanagari letter images and matching letter audio
- Matra and halant clips
- Whole-word recordings for the original animal, color, vegetable, and fruit picture set
- Hindi fruit-name recordings (`aam`, `seb`, `kela`, `anaar`, …)

Noto Sans, Noto Sans Devanagari, and Noto Serif Devanagari are self-hosted under the SIL Open Font License.

New scenery, pipes, particles, skin tints, and sound effects are original procedural canvas / Web Audio work. No extra Flappy Bird assets were added.

ड़ and ढ़ appear on the chart with artwork only; the repo has no dedicated recordings for those nukta letters, so the game does not substitute another clip.

## License

ISC, matching the original project.
