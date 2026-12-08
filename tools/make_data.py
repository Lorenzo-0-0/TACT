#!/usr/bin/env python3
"""Data of the three simulation figures the page draws itself, and the frames of the example hold.

  python3 tools/make_data.py <checkout of the paper> <main repository of the experiments>

Reads what the paper's own figure scripts read (plots/fig_lur_rss.py, fig_rise_rss.py, fig_grasp_rss.py) and writes
scripts/data.js, one object `window.TACT_DATA`:

  lur    Load Cycle, two-finger holds, seeds 0 to 2: time, hidden load, required grip force, and the median with the
         quartiles of the grip force of three methods and of the force coordinate. Every second sample of the 48 Hz
         record, so 24 per second.            <- plots/data/f5s_lur_timeline_v3.csv
  rise   Steady Load, five seeds: change in grip force when the 6 N load arrives, 10th, 25th, 50th, 75th and 90th
         percentile per method, and the median as the paper prints it.   <- plots/data/a2_load_response_all_v3.csv
  hold   One Steady Load hold under two methods, 48 Hz: normal force of the thumb, index and middle pads, the hidden
         load, the four frame steps and the rotation of the box at them.
                                               <- V_visual/render/filmstrip_nominal/caches/*.npz of the main repository
It also converts the eight frames of that hold (figures/frames_sharpa/F4a_*.png of the paper) to assets/img/hold_*.webp.

The values the paper prints are asserted here, so the page cannot drift from it unnoticed. Needs numpy and cwebp.
"""
import csv
import json
import os
import subprocess
import sys
from decimal import Decimal, ROUND_HALF_UP

import numpy as np

PAPER, REPO = (os.path.expanduser(a) for a in sys.argv[1:3])
SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(PAPER, 'plots', 'data')


def rows(name):
    with open(os.path.join(DATA, name), newline='') as f:
        return list(csv.DictReader(f))


def r2(a, nd=2):
    return [round(float(v), nd) for v in a]


# ------------------------------------------------------------------------------------------------ Load Cycle timeline
d = rows('f5s_lur_timeline_v3.csv')
meta = json.load(open(os.path.join(DATA, 'f5s_lur_timeline_v3.json')))
assert 'seeds 0-2' in meta['eval_set'], meta['eval_set']
KEEP = slice(0, None, 2)                                   # 48 Hz -> 24 Hz


def col(name):
    return np.array([float(r[name]) for r in d])


t, load = col('time_s'), col('load_N')
assert abs(t[0] + 1.0) < 1e-6 and abs((t[1] - t[0]) - 1 / 48) < 1e-5 and len(t) == 576
top = load.max()
on = t[1:][(load[:-1] <= 0) & (load[1:] > 0)]
off = t[1:][(load[:-1] >= top - 1e-6) & (load[1:] < top - 1e-6)]
events = sorted([(round(float(x), 2), 'Load on') for x in on] + [(round(float(x), 2), 'Load off') for x in off])
assert [e[1] for e in events] == ['Load on', 'Load off', 'Load on', 'Load off'], events


def band(stem):
    return {'m': r2(col(stem + '_med' + ('_N' if stem.startswith('grip') else ''))[KEEP]),
            'lo': r2(col(stem + '_q25' + ('_N' if stem.startswith('grip') else ''))[KEEP]),
            'hi': r2(col(stem + '_q75' + ('_N' if stem.startswith('grip') else ''))[KEEP])}


lur = {
    't0': -1.0, 'hz': 24, 'n': len(t[KEEP]), 'load_N': float(top), 'events': events,
    'episodes': meta['n_episodes']['pinch']['ours_s_exec'],
    'load': r2(load[KEEP]), 'need': r2(col('grip_reference_pinch_N')[KEEP]),
    'ours': band('grip_pinch_ours'), 'steer': band('grip_pinch_cond_nav'), 'firm': band('grip_pinch_fixed_s_plus2'),
    's': band('command_pinch_ours_s_exec'),
}
assert lur['n'] == 288 and lur['episodes'] == 392, (lur['n'], lur['episodes'])

# ------------------------------------------------------------------------------- change in grip force, Steady Load
ORDER = [('std', 'basic'), ('tac', 'tactile_fm'), ('cond', 'concat'), ('fix', 'frozen'), ('ours', 'ours_nv3')]
PRINTED = {'std': '+0.6', 'tac': '+1.0', 'cond': '−0.2', 'fix': '+0.7', 'ours': '+4.8'}     # Fig. 5 of the paper
a2 = {r['arm']: r for r in rows('a2_load_response_all_v3.csv') if r['lane'] == 'Nominal'}
rise = []
for key, arm in ORDER:
    r = a2[arm]
    assert r['seeds'] == '5', r
    med = f"{Decimal(r['grip_change_median_N']).quantize(Decimal('0.1'), rounding=ROUND_HALF_UP):+}".replace('-', '−')
    assert med == PRINTED[key], (key, med)
    rise.append({'key': key, 'label': med, 'med': float(r['grip_change_median_N']),
                 'p10': float(r['grip_change_p10_N']), 'p25': float(r['grip_change_p25_N']),
                 'p75': float(r['grip_change_p75_N']), 'p90': float(r['grip_change_p90_N']),
                 'n': int(r['episodes_with_defined_grip_change'])})

# --------------------------------------------------------------------------------------------- the example hold
CACHES = os.path.join(REPO, 'reports/plan5v4/round11_20261009/V_visual/render/filmstrip_nominal/caches')
STEPS, RATE, CONTACT_N = [64, 160, 212, 256], 48, 0.2
PADS = ['thumb', 'index', 'middle', 'ring', 'little']
ROT_PRINTED = {'cond_nav': [0, 8, 13, 21], 'ours_nv3': [0, 9, 8, 7]}                         # Fig. 6(a) of the paper
hold = {'hz': RATE, 'steps': STEPS, 'contact_N': CONTACT_N, 'scale_N': 20}
for key, arm in (('steer', 'cond_nav'), ('tact', 'ours_nv3')):
    c = np.load(os.path.join(CACHES, f'nominal_{arm}_s0_p1x1.npz'), allow_pickle=True)
    F = c['F_pad'].astype(float)
    assert F.shape == (504, 5) and not (F[:, 3:] >= CONTACT_N).any()                         # ring and little never touch
    q = c['obj_quat'].astype(float)
    q /= np.linalg.norm(q, axis=1, keepdims=True)
    rot = [int(round(float(np.degrees(2 * np.arccos(np.clip(abs(q[s] @ q[STEPS[0]]), 0.0, 1.0)))))) for s in STEPS]
    assert rot == ROT_PRINTED[arm], (arm, rot)
    L = np.linalg.norm(c['load_N'].astype(float), axis=1)
    if 'load' in hold:
        assert np.allclose(hold['_load'], L, atol=1e-3)                                      # one load schedule, both methods
    hold['_load'] = L
    hold['load'] = r2(L)
    hold['n'] = F.shape[0]
    hold[key] = {'rot': rot, 'pads': {p: r2(F[:, PADS.index(p)], 1) for p in ('thumb', 'index', 'middle')}}
del hold['_load']
assert not any(v >= CONTACT_N for v in hold['tact']['pads']['middle'])                       # ours never adds the middle finger
assert max(hold['load']) == 6.0

out = os.path.join(SITE, 'scripts', 'data.js')
with open(out, 'w') as f:
    f.write('/* TACT project page — data of the simulation figures. Written by tools/make_data.py from the data files of\n'
            '   the paper (Load Cycle timeline, change in grip force on Steady Load) and from the two 48 Hz records of\n'
            '   the example hold. Do not edit by hand. */\n')
    f.write('window.TACT_DATA = ' + json.dumps({'lur': lur, 'rise': rise, 'hold': hold}, separators=(',', ':'), ensure_ascii=False) + ';\n')
print('wrote', out, os.path.getsize(out), 'bytes')

# ------------------------------------------------------------------------------------------------ frames of the hold
for key, arm in (('steer', 'cond_nav'), ('tact', 'ours_nv3')):
    for k, s in enumerate(STEPS, 1):
        src = os.path.join(PAPER, 'figures', 'frames_sharpa', f'F4a_nominal_{arm}_s0_p1x1_s{s}.png')
        dst = os.path.join(SITE, 'assets', 'img', f'hold_{key}_{k}.webp')
        subprocess.run(['cwebp', '-quiet', '-q', '92', '-m', '6', '-sharp_yuv', src, '-o', dst], check=True)
        print('wrote', dst, os.path.getsize(dst), 'bytes')
