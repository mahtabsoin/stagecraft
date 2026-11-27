# The eval loop

A deck is not done when it builds. It is done when it passes the script and survives your own critique of the contact sheet. Run the loop at least twice.

## The loop

```
build ──► eval.mjs ──► read report.md ──► look at contact.png and squint.png ──► write eval/critique.md
  ▲                                                                                      │
  └──────────────────────────── fix the worst three things ◄──────────────────────────────┘
```

1. `npm run build`
2. `npm run eval` (or `node <skill>/scripts/eval.mjs dist/index.html`). Add `--quick` while iterating; it skips transition mid-frames.
3. Fix every **error**. Errors exit 1 and block delivery.
4. Open `eval/contact.png` and `eval/squint.png` with your image-reading tool. Actually look.
5. Write `eval/critique.md` against the rubric below: for each failing item, the frame, what is wrong, the fix.
6. Fix the three worst things (errors first, then the rubric items that hurt the story most). Rebuild. Repeat.
7. Stop when the script passes with no warnings you cannot justify and a fresh look at the sheet finds nothing in the top three worth fixing. Say what you left and why.

## What the script measures

| Check | Threshold | Why |
|---|---|---|
| console errors, shader compile | none | a broken scene is a black frame in front of a room |
| blank frames | luma variance near zero | the canvas failed or a scene drew nothing |
| font size | error under 18 px, warn under 24 px (design px) | back-row readability; projected decks lose detail |
| contrast | 4.5:1, or 3:1 for text 40 px and up | WCAG AA, measured against the actual pixels under each text box (10th percentile), not the theme colours |
| words per beat | warn over 30; reading beats (hold 8 s or more) 170 | one idea per beat; people read or listen, not both |
| safe area | 56 px from each edge | projectors and video crops eat the edges |
| off-stage and overlap | none | text clipped, or two blocks colliding |
| empty beat | a beat that changes nothing visible | a click that does nothing loses the room |
| draw calls, triangles | 150, 2.5 M | stays smooth on a laptop without a discrete GPU |
| beat timing | dur 0.4 to 4.5 s, hold 2 s or more | under 0.4 s reads as a glitch; over 4.5 s the audience waits |
| transitions | 2.2 s or less, at most 4 kinds | punctuation, not a show |
| copy | banned words, em and en dashes | the tells of generated copy (see copy.md) |
| sound | peak under -1 dBFS; average -34 to -14 dBFS; no silence over 3 s | the score is rendered offline and measured: no clipping, under the story, no dead air |

Score = 100 minus 15 per error minus 4 per warning. The score is a guide; zero errors is the gate.

Outputs in `eval/`: `report.md` (read first), `report.json`, `contact.png` (every settled beat, labelled scene/beat), `squint.png` (blurred and greyscale), `frames/*.png` (beats, mid-beat moments and transition mid-frames).

## The look: visual rubric

The script cannot judge taste. You can. Check each against the sheets:

1. **Squint test.** In `squint.png`, each frame has one obvious first thing to look at. If two blobs compete, demote one.
2. **One idea.** Say each frame's point in a sentence. If you need "and", split the beat.
3. **The arc shows.** Read the contact sheet left to right as a comic strip. Does it tell the story without the speaker? Is there a rise and a turn?
4. **Rhythm.** Dark and light, dense and empty, alternate. Three same-looking frames in a row is a slump.
5. **Type.** Display type is big and tight; body is calm. No more than two sizes per frame plus a small label. Line breaks fall on phrases, never leaving one word alone.
6. **Colour.** The accent appears only where attention should go. One accent per frame.
7. **Motion budget.** The heavy scenes (world, swarm) appear at the moments that earn them, not back to back.
8. **Transition mid-frames.** Each looks intentional, not like a glitch. No edge streaks, no half-drawn text.
9. **Generic tells.** None of the ban list in taste.md: purple gradients, glass cards, three equal cards, centred everything, stock icons.
10. **Truth.** Every number has a source on screen or in the notes. Every quote is verbatim and attributed.

## critique.md format

```
# Critique, round 2
Script: PASS, 100, 0 errors, 1 warning (justified: reading beat at 34 words)
1. [swarm/2] The word form is too thin at the edges; reads as noise. Raise point size 20%.
2. [stat/1] Label and source compete in squint. Drop source to stone, 18 px.
3. [shift] Three dark frames in a row (open, shift, noise). Make shift paper.
Left alone: ink transition shows a faint edge at 50% on night scenes. Not visible at speed.
```

## Video check

After `record.mjs`, scrub the MP4 at 25%, 50% and 75% of each transition. Recording runs at a fixed frame rate, so anything that depended on wall time (it should not) shows up here as a jump.
