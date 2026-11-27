# Pagecast: a podcast, set as a moving magazine

A Pagecast turns an episode into a visual piece you can watch with the audio or read in silence. It is an edit, not a transcript: six to ten moments from an hour.

## Inputs

- A transcript with timestamps (any format: SRT, VTT, or lines like `[12:34] Speaker: text`). If there are no timestamps, ask for them or build a scroll-only Pagecast.
- Optional: the audio file (mp3 or m4a). With it, the deck runs in audio mode and the audio is the clock.
- Speaker names and roles, spelled as the guests spell them.

## Method

1. **Find the spine.** Write the one question the episode is really answering, in a sentence. Everything you keep must answer or complicate it.
2. **Pick 6 to 10 moments.** A moment is a line worth hearing again, a number, a story, or a turn in the argument. Note each one's start and end timestamps.
3. **Choose a beat type per moment.**
   - the line itself → `quoteScene` (verbatim, lit word by word with `at` and `said`)
   - a figure the guest gives → `statScene`, with the guest as the source ("as said on the episode")
   - an idea that needs a paragraph → `editorialScene` (your summary in plain words, clearly not a quote)
   - a chapter change → `titleScene` on paper, a kicker with the chapter number
4. **Order.** Usually episode order. Open with the episode card and the spine as a question; close with the line that best answers it.
5. **Cue.** Set each beat's `at` to its timestamp in seconds. Holds fill the gaps automatically. For quotes, `said` is the seconds the line takes to say, so words light as they are spoken.
6. **Rhythm check.** Alternate quote, read, number. No more than two quotes in a row.

```js
import track from './audio/episode.mp3';   // build.mjs inlines it as a data URL
startDeck({
  title: 'Episode 12 · The ramp',
  theme, transition: 'ink',
  audio: { src: track },
  scenes: [
    titleScene({ id: 'ep', kicker: 'Pagecast · Episode 12', tone: 'paper', lines: ['Why does it take\nso long to ramp?'] }),
    quoteScene({ id: 'q1', quote: '...verbatim...', who: 'Guest', role: 'Title, Company', at: 754.2, said: 4.1 }),
    editorialScene({ id: 'ch1', kicker: 'Chapter one', headline: '...', body: ['...'], beats: [{ dur: 1.6, hold: 10, at: 802 }] }),
  ],
});
```

## Three ways to ship it

| Mode | How | Use |
|---|---|---|
| audio | `deck.audio` set; a Play button starts the track and the timeline follows it | the main experience |
| scroll | `?mode=scroll` | reading in silence; website embed |
| video | `record.mjs --audio episode.mp3 --from 754 --to 790` (the track is offset to match `--from`) | social clips of one moment |

Large audio inflates the file (about 1 MB per minute at 128 kbps). For a full episode, ship the deck with `audio: { src: 'episode.mp3' }` next to it instead of inlining, or clip to the moments.

## Rules

- Quotes are verbatim. Cut with an ellipsis; never reword, never merge two quotes.
- Your own summaries never sit in quote marks or the serif quote style.
- Get the guest's permission before publishing their words and voice beyond the original episode, and credit the show.
- Do not use music you do not own. The synthesised sounds are royalty free; the episode audio belongs to the show.
