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
assets/video          real-robot clips (H.264, no audio)
assets/poster         first frames of the clips
assets/fig            figures of the paper
assets/img            icons, logos, social card, frames of the force-coordinate slider
assets/fonts          Marcellus and Instrument Sans (SIL Open Font License), ET Book (MIT, licence file beside it)
tools/serve.py        local preview server
tools/make_videos.sh  how the clips were cut, sped up and colour-matched
```

## Preview

```bash
python3 tools/serve.py
```

Then open http://127.0.0.1:8127/. The script answers byte-range requests, which the videos need for seeking and
looping. Python's own `http.server` does not. Add `?static=1` to the address to switch the entrance animations
and the video playback off.

## First screen

A white title page: logos, wordmark, title, authors with their marks (`.mk--eq` equal contribution, `.mk--lead`
project lead, `.mk--corr` corresponding author, one colour each in `styles/tokens.css`), then a mosaic of
real-robot clips. The large tile plays alone. The three Blind Cup takes start and restart together (`data-step`).
A click on a clip pauses it. Phones load the `_s` file of a clip where one exists (`data-src-s`).

## Sizes

Lengths in the stylesheets are in rem. One rem is 16px up to a 1440px window and grows to 22px on very wide ones
(`html { font-size }` at the top of `styles/site.css`), so the page keeps its proportions on a large monitor.
Hairlines and the breakpoints stay in px.

## Paper link

`scripts/main.js` starts with `const PAPER_URL = ''`. Set it to the arXiv abstract page and every "Paper" button
becomes a live link. The BibTeX entry in `index.html` then takes the arXiv identifier.

## Videos

The clips are time-compressed at a constant rate per segment, and the rate is printed on each clip. Nothing is cut
out of the motion. `tools/make_videos.sh` holds the exact cuts, speeds, crops and the colour match between takes.

## Numbers

Every number on the page is taken from the paper. The chart data sits at the top of the chart block in
`scripts/main.js`.
