# Use cases, and what they have in common

Stagecraft started from three concrete jobs. Working through them showed they are one product with three ways of driving it.

## The three starting jobs

### 1. A pitch you present live (Master Ed)
- **Who watches:** a buyer, an investor or a room. They watch once, with the founder talking over it.
- **What has to happen:** the room has to feel the shift in the world before it hears the product. Raskin's structure fits: name the shift, show winners and losers, tease the promised land, bring the product in as the way there, then prove it.
- **What the format adds:** a demo moment that a slide cannot fake. A product screen that comes alive, a before and after the viewer can drag, a number that counts up while you say it.
- **Constraints:** the speaker controls pace. Every beat waits for a click. Speaker notes sit with each beat. It has to run on a borrowed laptop with no internet, so everything is in one file.
- **Failure mode:** spectacle that pulls attention from the speaker. The rule: motion happens when the speaker clicks, then the frame goes still while they talk.

### 2. A showcase that plays itself (portfolio, mahtabsoin.com)
- **Who watches:** a stranger with ten seconds of patience, often on a phone, nobody talking.
- **What has to happen:** it hooks in the first frame, tells the story without a narrator, and ends with something to do (a link, a contact).
- **What the format adds:** it shows craft directly. The page is the proof.
- **Constraints:** autoplay or scroll drives it. Text has to carry the whole story, so beats get a little more copy than a presented deck. It must degrade well: reduced-motion setting, no WebGL, small screens.
- **Failure mode:** a five-minute film nobody finishes. Keep it under 90 seconds, or let scroll put the reader in charge.

### 3. A podcast turned into a visual piece (Pagecast)
- **Who watches:** someone who would never listen to 60 minutes of audio but will spend three minutes with the best of it.
- **What has to happen:** find the spine of the episode (the one question it answers), pick the few moments that carry it, and stage each one: a pull quote, a number, a world.
- **What the format adds:** the audio can drive the timeline. Quotes land as the guest says them, and words light up in sync.
- **Constraints:** quotes must be verbatim and attributed. The audio is the clock, so beats are cued to timestamps rather than clicks. It needs a silent reading mode too (scroll), because most people browse with the sound off.
- **Failure mode:** a transcript with effects. Pagecast is an edit, not a transcription: 6 to 10 moments from an hour.

## What they share
All three are a **linear story told in beats**, rendered live. Each beat is one idea, revealed by motion, then held. They differ only in **what drives time**:

| Driver | Who controls time | Used for |
|---|---|---|
| Present | the speaker's clicks | pitches, talks, workshops |
| Auto | a clock (each beat's duration plus hold) | website showcase, kiosk, video export |
| Scroll | the reader's scroll position | website embeds, Pagecast reading mode |
| Audio | an audio track's playback time | Pagecast, narrated explainers |

So the engine has one timeline model and four drivers. A deck written once can be presented live on Monday, embedded on a website on Tuesday, and exported as a video for LinkedIn on Wednesday. That last point matters: a deck that only opens in a browser can still become an MP4, because the renderer is deterministic. Frame N always looks the same, so it can be captured frame by frame.

## Other uses this covers
- **Conference talk or keynote.** Duarte's sparkline (alternating what is and what could be) as the beat structure.
- **Product launch or feature reveal.** The UI-comes-alive recipe plus a hero world.
- **Case study.** Before, the work, after. The split recipe shows the difference.
- **Data story.** One number per beat, charts that build, an explorable scene at the end.
- **Investor update or year in review.** Numbers that count, a timeline you can scrub.
- **Sales leave-behind.** Auto mode, emailed as a link or one file.
- **Workshop or lecture.** Present mode with notes, plus an interactive beat for the room to try.
- **Onboarding or explainer.** How something works, staged as a process.

## What it is not for
- **Documents people read closely or edit together.** Use a doc.
- **Dense reference material.** A table or a doc does it better.
- **Decks other people must edit without code.** Use Slides or Keynote. Stagecraft is code, and its editor is an agent.
- **Anything that must look identical in print.** Exporting stills is possible, but print is not the point.

## Decisions this led to
1. **One file, no network.** Everything is inlined at build time: fonts, three.js, audio synthesis. Works offline and as a Claude artifact.
2. **Scenes are functions of time.** No hidden state that builds up frame to frame. This makes going backwards instant, makes evals reproducible, and makes video export possible.
3. **Text is HTML, laid over the canvas.** It stays crisp, selectable and readable by screen readers, and the eval loop can measure it directly (size, overflow, contrast, word count).
4. **Taste is enforced twice.** Rules in the skill steer the first draft. The eval loop catches what slips through, with numbers where taste can be measured and a structured visual critique where it cannot.
