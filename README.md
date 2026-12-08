# TACT project page

Project page of **TACT: Tactile Adaptive Control by Tuning Generative Noise for Dexterous Hands**,
served at https://jingliangli.com/TACT/.

A static site: plain HTML, CSS and JavaScript, with no build step. Fonts (Geist, Inter, Instrument Serif,
JetBrains Mono), KaTeX and Lenis load from public CDNs.

```
index.html            the page
styles/tokens.css     colours, type, spacing, shadows
styles/site.css       layout and components
scripts/main.js       hero player, videos, slider, chart, lightbox, BibTeX copy
assets/video          real-robot clips (H.264, no audio)
assets/poster         first frames of the clips
assets/fig            figures of the paper
assets/img            icons, logos, social card, frames of the force-coordinate slider
tools/serve.py        local preview server
tools/make_videos.sh  how the clips were cut, sped up and colour-matched
```

## Preview

```bash
python3 tools/serve.py
```

Then open http://127.0.0.1:8127/. The script answers byte-range requests, which the videos need for seeking and
looping. Python's own `http.server` does not. Add `?static=1` to the address to switch the entrance animations
and the hero playback off.

## Hero

The first screen is one stage of real-robot footage with the title set on it. Its two clips play one after the
other. Each clip states where the robot stands in its own frame (`--cx` on `.stage__clip`), and the stylesheet
places the footage so that the robot lands on the same spot of the stage (`--px`) at every window size. Where the
stage is wider than the footage, a blurred copy of the clip's first frame (`*_ext.jpg`) carries the backdrop to the
left edge. Phones load the `_s` files. Three layouts follow the window: title and authors on the footage (wide and
tall), title on the footage with the authors below (medium), and the footage alone with the text below (narrow).

## Paper link

`scripts/main.js` starts with `const PAPER_URL = ''`. Set it to the arXiv abstract page and every "Paper" button
becomes a live link. The BibTeX entry in `index.html` then takes the arXiv identifier.

## Videos

The clips are time-compressed at a constant rate per segment, and the rate is printed on each clip. Nothing is cut
out of the motion. `tools/make_videos.sh` holds the exact cuts, speeds, crops and the colour match between takes.

## Numbers

Every number on the page is taken from the paper. The chart data sits at the top of the chart block in
`scripts/main.js`.
