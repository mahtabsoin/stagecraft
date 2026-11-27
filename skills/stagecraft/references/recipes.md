# Scene recipes and transitions

Recipes are factories in `template/src/scenes/`. Each returns a scene definition. Pick by the job the beat does, not by what looks impressive. Most decks use four or five recipes. Each file's header comment has a usage example.

## Recipes

| Recipe | Job | Key params | Notes |
|---|---|---|---|
| `titleScene` | opener, chapter card, last word | `lines[]` (one per beat), `kicker`, `sub`, `tone: night\|paper`, `size`, `align` | Two lines of display type, max. The field behind breathes, it does not perform |
| `splitScene` | the shift: old way vs new way | `left`, `right`, `lines[]`, `at[]` (divider position per beat) | Audience can drag the divider. Rigid grid on the left, living field on the right |
| `worldScene` | place, scale, the promised land | `style: dusk\|contour\|night`, `lines[]`, `captions[]`, `cams[]` `{height, pitch, speed}`, `seed`, `water` (river height, or false) | The heaviest scene. Keep text on the left third, away from the sun |
| `swarmScene` | chaos becomes order | `forms[]`: `cloud\|sphere\|grid\|ring\|{text}`, `lines[]`, `count` | One form per beat. A word as the final form is the payoff. Max one swarm per deck |
| `statScene` | one number that changes the room | `value`, `from`, `prefix`, `suffix`, `decimals`, `label`, `after`, `source` | Real, sourced numbers only. No source, no stat |
| `chartScene` | a trend or comparison | `data [[label, v]]`, `highlight`, `unit`, `decimals`, `headline`, `source` | Five bars or fewer. The one that matters in accent; the rest in stone |
| `quoteScene` | a voice; the heart of a podcast piece | `quote`, `who`, `role`, `chapter`, `at`, `said`, `tone` | Verbatim. Lit word by word at about 0.28 s per word, or `said` seconds |
| `editorialScene` | something to read | `kicker`, `headline`, `dek`, `body[]`, `pull`, `pullWho`, `folio` | Drop cap, 32 px body, long hold. The reading beat gets 8 s or more |
| `productScene` | the demo moment | `screen` (image) or `html`, `lines[]`, `cursor[]` `{x, y, click, box}`, `tone` | Real product screens. Cursor coordinates are in a 1440x900 window |

Every recipe also sets a default music cue (beds, pad level, brightness) that suits it; pass `score: { ... }` to change it (references/music.md).

All recipes accept `id`, `title`, `notes` (string or one per beat), `beats` (to override timing), `transition`, `transitionOrigin`, `transitionDur`, and any other scene field.

### Matching recipes to arcs

- **Pitch:** title (stakes) → split (shift) → stat or chart (pain) → world (promised land) → product (magic gifts) → stat or quote (proof) → title (ask).
- **Showcase:** title → swarm or world (wow, early) → product → editorial (how) → title (contact).
- **Podcast:** title (episode) → quote, editorial, stat, alternating → quote (the line that answers the spine) → title.
- **Case study / data story:** title → chart → stat → editorial → quote (customer) → title.

## Transitions

| Name | Feel | Use it for |
|---|---|---|
| `ink` | ink bleeding across paper, organic edge | default signature move; chapter to chapter |
| `fade` | quiet | between beats of the same thought; the reduced-motion fallback |
| `dissolve` | grainy pixel scatter | memory, time passing |
| `zoom` | push through into the next world | going deeper, "inside" the thing |
| `iris` | a circle opens from a point | focus on one thing; set `transitionOrigin` on what matters |
| `slats` | cells flip like a departures board | a change of register (for example into a reading spread) |
| `push` | the next scene slides in | sequence, step two of three |

Rules: one signature transition set as `deck.transition`; at most four kinds in a deck (the eval warns past that); 1.0 to 1.6 s; a transition marks a change of idea, so beats inside a scene never get one.

## Writing a custom scene

When no recipe fits, copy the closest one and change it. The pattern:

```js
import { paper } from './_bg.js';
export function myScene({ id, lines = [], notes = [], ...rest }) {
  return {
    id, ...rest,
    beats: lines.map((_, i) => ({ dur: 1.4, hold: 4, notes: notes[i] || '' })),
    create(ctx) {
      const bg = paper(ctx, { grid: 1 });
      const field = ctx.background(`${ctx.glsl.noise}
        uniform float uT; out vec4 o;
        void main(){ float n = fbm(vUv*3. + uT*.05); o = vec4(vec3(.94,.92,.89) - n*.06, 1.); }`, { uT: { value: 0 } });
      const heads = lines.map((l) => ctx.text(l, { x: 120, y: 540, size: 120, valign: 'middle', color: ctx.theme.ink }));
      return {
        update(s) {
          field.u.uT.value = s.t;
          heads.forEach((h, i) => { h.show(s.k(i, 0, 1.0), { style: 'mask' }); if (i < heads.length - 1) h.hide(s.k(i + 1, 0, 0.4)); });
        },
        render(target) { field.render(target); },
      };
    },
  };
}
```

Rules: derive everything from `s` (no `+=` animation state); build meshes and materials in `create`, never per frame; dispose nothing mid-deck; text through `ctx.text`, never drawn into the canvas.

## Performance budget

- Under 150 draw calls and 2.5 M triangles per frame (the eval measures both).
- Many similar things: one `Points` or `InstancedMesh`, not many meshes.
- Shaders: fbm with 5 octaves or fewer in full-screen passes; heavy fields can render at `scale: 0.5`.
- Test on a laptop without a discrete GPU before a live talk. Pass `?mode=auto` and watch for stutter.
