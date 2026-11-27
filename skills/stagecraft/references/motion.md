# Motion

Numbers to start from. They are tuned for a 1920 x 1080 stage viewed on a laptop or projector.

## Timing
| Thing | Duration | Ease |
|---|---|---|
| Kicker or label fade | 0.5 to 0.8 s | out3 |
| Headline mask reveal (per line, staggered 0.1 to 0.15) | 0.9 to 1.4 s total | out4 |
| Words rising in a sentence (stagger 0.03 to 0.06) | 0.8 to 1.2 s total | out3 |
| Number counting up | 1.4 to 2.0 s | outExpo (fast, then settles) |
| Bar growing | 0.8 to 1.2 s, staggered 0.12 per bar | out4 |
| Camera move between beats | 2.0 to 2.8 s | io3 |
| Shape morph (swarm) | 2.0 to 2.6 s, points staggered | smooth per point |
| Scene transition | 1.0 to 1.6 s, never over 2.2 | inside the shader |
| Exit of the previous line when a new beat starts | 0.4 to 0.5 s | in2 (accelerate out) |
| Hold after a beat settles, auto mode | 3 to 5 s; 8 s or more for reading beats | |

## Rules
- **Ease in to leave, ease out to arrive.** Things entering decelerate (out). Things leaving accelerate (in). Things moving across use in-out.
- **Never linear,** except ambient drift (noise fields, slow camera).
- **One lead, then support.** The headline moves first; labels and sources follow 0.3 to 0.8 s later.
- **Overlap.** Start the next element before the last finishes (stagger), so it reads as one gesture.
- **Ambient motion is slow.** A background should take 20 seconds or more to visibly change. Faster and it competes with the speaker.
- **Small overshoot only for things that land:** a counter hitting its value, a selection box. `outBack` with a light touch.
- **Sound matches motion:** whoosh on transitions, tick on counters, a soft shimmer when something resolves. Quiet. Optional. Never on every beat.

## Choreography inside a beat
A good beat has three moments:
1. **Arrival** (0 to 0.6 s): the picture changes, or the camera moves.
2. **Statement** (0.4 to 1.6 s): the line arrives.
3. **Settle** (after 1.6 s): supporting text and the source fade in; everything goes still.

## In code
Every reveal is `s.k(beat, start, end, ease)`: eased progress from `start` to `end` seconds into that beat. Because it is a pure function of time, going back a beat, scrubbing and video export all just work. Do not keep your own timers or accumulate state between frames.
