# Taste

Taste here means a set of choices made on purpose, held consistently, and checked. These rules come from presentation design (Duarte, Reynolds, Apple keynotes), editorial design, film titles (Saul Bass), motion design (the Disney principles as adapted for interfaces), and recent work on why AI-generated design looks generic. Each rule says why, so you can tell when to break it.

## 1. The story comes first. Design is how it gets across
- Write the story, the beats and the speaker notes before you open a scene file. Every serious presentation designer gives the same advice: plan on paper, build slides last.
- If the message is weak, no design saves it. If a beat has no idea, delete the beat.
- Motion has to mean something. A move that does not show a change, a cause or a relationship is decoration, and decoration taxes attention.

## 2. One idea per beat
- Say each beat's idea in five words. If you cannot, the beat is doing two jobs. Split it.
- People cannot read and listen at once. Presented beats carry one line, at most two short lines plus a label. Put everything else in the notes.
- Reveal in sequence. Never show the whole argument at once. Progressive disclosure is the core of every good keynote and every good scrollytelling piece.

## 3. Type does most of the work
- **Big and confident.** Headlines 96 to 160 px on a 1920 x 1080 stage, tight leading (1.0 to 1.05) and slightly negative tracking. The headline is the picture.
- **Two families at most,** plus a mono for labels: a display face for headlines, a serif for quotes and editorial, a mono for small caps labels, sources and numbers.
- **A clear ladder.** Kicker (small, mono, tracked out), headline (huge), standfirst or line (a third of the headline size), source (smallest, never under 18 px).
- **Left-aligned by default.** Centre only short, single statements. Centre everything and you get the generic template look.
- **Never under 18 px.** Sentences want 24 px or more. Projectors and video compression eat small type.

## 4. Colour is a decision, not a palette
- Ink and paper do most of the work: a near-black and a warm off-white. Never pure black, never pure white.
- One accent, used like a highlighter: the one word, the one bar, the one line that matters on this beat. If two things are accented, neither is.
- Alternate light and dark scenes across the deck. Rhythm is part of the story. Five dark frames in a row is a flat stretch.
- Check contrast: 4.5:1 for small text, 3:1 for large. Bright accents on cream usually fail at small sizes, so the theme has an `accentInk` for that.

## 5. Composition
- Leave space. White space is what makes the one thing on screen look important.
- Use a grid and a margin (the stage has a 56 px safe area, which video players and projectors crop).
- Asymmetry beats symmetry: headline on a left third, picture on the right, a big empty field that lets it breathe.
- Put text where the picture is calm. A headline over a bright sun or a busy texture fails, and the eval loop will tell you.

## 6. Motion with intent
The full numbers are in `motion.md`. The principles:
- **Easing always.** Real things speed up and slow down. Linear motion is only for ambient drift.
- **Timing carries meaning.** Fast for small things, slower for big things. Most reveals land within 0.6 to 1.4 seconds.
- **Stagger and follow through.** Lines arrive one after another; the last one settles. Choreography reads as intent.
- **Then stop.** In a presented deck, motion happens on the click and the frame goes still while the speaker talks. Ambient motion stays slow and quiet.
- **Respect reduced motion.** The engine swaps transitions for short fades and slows ambient drift when the viewer asks for it.

## 7. Transitions are punctuation
- Pick one signature transition for the deck (the engine default is `ink`) and use at most two or three others, each for a reason: `zoom` to go into a world, `iris` to open from the thing you just pointed at, `slats` to turn a page into editorial.
- Keep them under 2.2 seconds. The audience is waiting.
- A transition should say what kind of change is happening: a new chapter, a deeper look, a contrast. If you cannot say which, use the signature one.

## 8. Make the picture carry the idea
- Prefer a world to a diagram, and a diagram to a bullet list. The landscape scene says "the ground is shifting" better than the sentence does.
- Show the real thing: the real product, real numbers with sources, real quotes with names. Specific beats generic every time.
- Interaction is the strongest proof. A divider the audience drags, a number that counts up as you say it, a cursor that does the thing.
- Look for one image metaphor per scene and push it. Saul Bass built whole title sequences from one shape. A deck can be built from one idea that keeps transforming.

## 9. Polish is the last 20 percent, and it shows
- Film finish: a little grain and a soft vignette make digital frames feel physical. Keep both subtle (grain around 0.03, vignette around 0.2).
- Texture on flat colour (paper fibre, a slow field) so nothing looks like a default fill.
- Speaker notes for every beat. The deck is half the performance.
- A page number and a thin progress bar. Small, quiet, consistent.

## 10. Avoid the generic tells
Models drift toward the average of their training data. These are the fingerprints of that average. Do not ship them unless you can say why:
- purple-to-blue or pink-to-purple gradients, gradient text on headings
- glass cards, glowing blobs, aurora backgrounds as a substitute for an idea
- three equal feature cards in a row; card inside card
- everything centred; a hero headline with a floating dashboard
- Inter or Roboto everywhere, or one headline word swapped into an italic serif "for taste"
- emoji as icons; pills on every piece of metadata
- invented numbers, invented testimonials, placeholder names
- stock phrases: revolutionary, seamless, unlock, leverage, game-changing, elevate, empower, delve

## 11. What the reference deck got right
The deck that started this skill (a talk built as one WebGL file) is worth studying. What made it work:
- one statement per beat, set huge, with speaker notes on every beat
- whole worlds generated from noise (land, sea, clouds, people) rather than pictures of worlds
- a transition for every kind of change, each with a physical metaphor (paper folding, water washing, paper tearing), every one finished to the edge pixels
- interaction at the turning point: a divider between two possible futures that the audience could drag
- an ending that put the question back to the room
- a quiet HUD, a progress bar, grain, and type that never competed with the picture

## Sources
- Nancy Duarte, *Resonate* (2010) and *slide:ology* (2008): the sparkline, one idea per slide, plan on paper.
- Garr Reynolds, *Presentation Zen*: restraint and white space.
- Andy Raskin, "The Greatest Sales Deck I've Ever Seen" (2016): the strategic narrative.
- Saul Bass and Art of the Title: kinetic typography, one graphic idea per sequence.
- Frank Thomas and Ollie Johnston, *The Illusion of Life* (1981), and Issara Willenskomer, "UX in Motion": easing, timing, follow through.
- The Pudding's process notes on visual essays: start with a question, choose stories that are better shown than told.
- Anthropic, "Improving frontend design through Skills", and the community anti-slop lists: distributional convergence and its tells.
