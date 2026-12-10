# TACT project page

Project page of **TACT: Tactile Adaptive Control by Tuning Generative Noise for Dexterous Hands**,
served at https://jingliangli.com/TACT/.

A static site: plain HTML, CSS and JavaScript, with no build step. The fonts are served from `assets/fonts`
(Marcellus for the wordmark and headings, ET Book for text and numerals, Instrument Sans for controls). KaTeX and
Lenis load from a public CDN.

```
index.html            the page
styles/tokens.css     colours, type, spacing, shadows
styles/site.css       layout and components
scripts/main.js       videos, slider, charts, lightbox, BibTeX copy
scripts/data.js       records behind the simulation figures, written by tools/make_data.py
assets/video          real-robot clips (H.264, no audio)
assets/poster         first frames of the clips
assets/fig            figures of the paper
assets/paper          the paper as submitted to arXiv (TACT.pdf)
assets/img            icons, logos, social card, frames of the force-coordinate slider and of the example hold
assets/fonts          Marcellus and Instrument Sans (SIL Open Font License), ET Book (MIT, licence file beside it)
tools/serve.py        local preview server
tools/make_videos.sh  how the clips were cut, sped up and colour-matched
tools/make_data.py    how scripts/data.js and the frames of the example hold are made from the paper's data
```

## Preview

```bash
python3 tools/serve.py
```

Then open http://127.0.0.1:8127/. The script answers byte-range requests, which the videos need for seeking and
looping. Python's own `http.server` does not. Add `?static=1` to the address to switch the entrance animations,
the video playback and the animated figures off.

## First screen

A white title page: logos, wordmark, title, authors with their marks (`.mk--eq` equal contribution, `.mk--corr`
corresponding author, one colour each in `styles/tokens.css`), then a mosaic of
real-robot clips. The large tile plays alone. The three Blind Cup takes start and restart together (`data-step`).
A click on a clip pauses it. A clip that has ended fades out for a moment and starts again. Phones load the `_s`
file of a clip where one exists (`data-src-s`).

## Sizes

Lengths in the stylesheets are in rem. One rem is 16px up to a 1440px window and grows to 22px on very wide ones
(`html { font-size }` at the top of `styles/site.css`), so the page keeps its proportions on a large monitor.
Hairlines and the breakpoints stay in px.

## Paper link

The paper is arXiv:2612.14276. The "Paper" buttons in `index.html` open its PDF on arXiv,
https://arxiv.org/pdf/2612.14276 (abstract page: https://arxiv.org/abs/2612.14276), and the BibTeX entry carries the identifier. `assets/paper/TACT.pdf` is the
paper as submitted to arXiv on 2026-12-09 (13 pages) and stays for links that already point to it.

## Videos

The clips are time-compressed at a constant rate per segment, and the rate is printed on each clip. A clip ends when
its task is done: the pouring clip when the emptied cup has swung back, a Blind Cup clip when the hand has let go
of the cup on the plate and lifted a little. The way back to the rest pose is left out, and the last frame is held
before the clip starts again. `tools/make_videos.sh` holds the exact cuts, speeds, crops and the colour match
between takes.

## Simulation figures

Under the success rates, the Simulation section has three parts, each under a rule. They show Figs. 4 to 6 and
Table 1 of the paper.

- Load adaptation. The Load Cycle record is swept in real time: the part the playhead has passed is drawn in full
  over a faint drawing of the whole record, and the legend carries the values at the playhead. The pointer or the
  arrow keys take the playhead over, and the round button pauses it. A box plot beside the text gives the change in
  grip force when the load arrives.
- Grasp preservation. One hold of Force-cond. FM + steering and one of TACT, as four frames each with the rotation
  of the box and the normal force of three fingertip pads over time. The frames follow one another until a visitor
  picks one. Bars give the share of holds with a changed grasp.
- Ablation. The table of the paper.

The figures are drawn in SVG by `scripts/main.js`. With `?static=1`, or when the visitor asks for reduced motion,
they show the whole record and the last frame.

## Numbers

Every number on the page is taken from the paper. The data of the bar charts sits at the top of the chart block in
`scripts/main.js`. The records behind the sweep, the box plot and the example hold are in `scripts/data.js`:

```bash
python3 tools/make_data.py <checkout of the paper> <repository of the experiments>
```

The script reads the paper's plot data, stops if a value differs from the one printed in the paper, and writes
`scripts/data.js` and the eight frames `assets/img/hold_*.webp` (it needs numpy and `cwebp`).
