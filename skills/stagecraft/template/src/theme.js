// The deck's look in one place. Change this first; scenes read from it.
// Rules: one display face, one text face, one accent. Ink and paper do most of the work.

export const theme = {
  name: 'studio',
  // Colours are display colours (sRGB hex). Keep the accent for the one thing per beat that matters.
  paper: '#efebe3', // warm off-white, never pure white
  ink: '#121315', // near-black, never pure black
  night: '#0b0f17', // the dark worlds
  mist: '#9aa3ad', // secondary text on dark
  stone: '#4f5358', // secondary text on light
  accent: '#ff5a1f', // signal orange: use it like a highlighter, rarely
  accentInk: '#9a2e06', // the accent darkened for small text on paper (orange on cream fails contrast)
  accent2: '#2f6bff', // a cool counterpoint, for selection and data
  frame: '#050507', // colour around the 16:9 stage
  // Type. Display carries headlines; serif carries quotes and editorial; mono carries labels and numbers.
  fonts: {
    display: "'Schibsted Grotesk', 'Helvetica Neue', sans-serif",
    serif: "'Newsreader', Georgia, serif",
    text: "'Schibsted Grotesk', 'Helvetica Neue', sans-serif",
    mono: "'JetBrains Mono', ui-monospace, monospace",
  },
  displayWeight: 800,
  displayTracking: '-0.035em',
  // Film finish, applied once at the end.
  finish: { grain: 0.035, vignette: 0.22 },
  hud: { color: 'rgba(255,255,255,.55)' },
};

export const hex = (h) => {
  const n = parseInt(h.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
