"""
Word-boundary to 5-channel neural articulation viseme mapper.

HONEST PROVENANCE NOTE:
`edge-tts` emits exact millisecond `WordBoundary` timestamps (`start_ms`, `duration_ms`, `word`),
not native IPA sub-phoneme timestamps. This module deterministically maps each word's
grapheme clusters across its exact millisecond acoustic span into 5 organic articulation channels:
  - `open`:      open vowels (AA, AH, AW, AI) -> rotational jaw drop & lower-lip opening
  - `round`:     rounded vowels/glides (OO, OH, OU, U, W) -> corner contraction + lip rounding
  - `wide`:      spread/front vowels (EE, EA, E, I, Y) -> subtle horizontal corner widening
  - `closed`:    bilabial closures (M, B, P) -> crisp upper/lower lip convergence at seam
  - `fricative`: sibilants & labiodentals (F, V, S, SH, CH, Z, TH, T) -> narrow crisp aperture

At runtime, the frontend blends this word-aligned viseme timeline with live Web Audio API
RMS amplitude & 3-band spectral FFT so pauses settle cleanly and stressed syllables breathe naturally.
"""

import re
from dataclasses import dataclass


@dataclass(frozen=True)
class WordTiming:
    start_ms: float
    duration_ms: float
    text: str


# (open, round, wide, closed, fricative)
VISEME_SHAPES: dict[str, tuple[float, float, float, float, float]] = {
    "REST": (0.00, 0.00, 0.00, 0.00, 0.00),
    "CLOSED": (0.04, 0.08, 0.00, 0.92, 0.12),
    "ROUND": (0.42, 0.88, 0.00, 0.04, 0.06),
    "OPEN": (0.86, 0.12, 0.24, 0.00, 0.05),
    "WIDE": (0.34, 0.00, 0.82, 0.00, 0.18),
    "FRIC": (0.16, 0.06, 0.26, 0.26, 0.84),
    "MID": (0.48, 0.18, 0.22, 0.04, 0.16),
}

# Ordered multi-character grapheme clusters checked first before single letters
DIGRAPH_MAP: list[tuple[str, str]] = [
    ("oo", "ROUND"),
    ("ou", "ROUND"),
    ("ow", "ROUND"),
    ("oh", "ROUND"),
    ("qu", "ROUND"),
    ("ee", "WIDE"),
    ("ea", "WIDE"),
    ("ie", "WIDE"),
    ("ey", "WIDE"),
    ("ai", "OPEN"),
    ("au", "OPEN"),
    ("aw", "OPEN"),
    ("ah", "OPEN"),
    ("ar", "OPEN"),
    ("sh", "FRIC"),
    ("ch", "FRIC"),
    ("th", "FRIC"),
    ("ph", "FRIC"),
    ("wh", "ROUND"),
]

CHAR_MAP: dict[str, str] = {
    "m": "CLOSED",
    "b": "CLOSED",
    "p": "CLOSED",
    "o": "ROUND",
    "u": "ROUND",
    "w": "ROUND",
    "a": "OPEN",
    "e": "WIDE",
    "i": "WIDE",
    "y": "WIDE",
    "f": "FRIC",
    "v": "FRIC",
    "s": "FRIC",
    "z": "FRIC",
    "c": "FRIC",
    "x": "FRIC",
    "t": "FRIC",
    "d": "FRIC",
    "n": "MID",
    "l": "MID",
    "r": "ROUND",
    "k": "MID",
    "g": "MID",
    "h": "OPEN",
    "j": "FRIC",
}


def word_to_viseme_sequence(word: str) -> list[str]:
    clean = re.sub(r"[^a-z]", "", word.lower())
    if not clean:
        return []
    seq: list[str] = []
    i = 0
    n = len(clean)
    while i < n:
        matched = None
        if i + 2 <= n:
            pair = clean[i : i + 2]
            for dg, v_name in DIGRAPH_MAP:
                if pair == dg:
                    matched = v_name
                    i += 2
                    break
        if matched is None:
            ch = clean[i]
            # Silent trailing 'e' on multi-letter words
            if ch == "e" and i == n - 1 and n > 2:
                i += 1
                continue
            matched = CHAR_MAP.get(ch, "MID")
            i += 1
        # Avoid redundant back-to-back duplicates inside a word
        if not seq or seq[-1] != matched:
            seq.append(matched)
    # Keep at most 6 salient articulatory targets per word to avoid jitter
    if len(seq) > 6:
        step = len(seq) / 6.0
        seq = [seq[int(k * step)] for k in range(6)]
    return seq or ["MID"]


def _pack_keyframe(t_ms: float, shape_name: str, scale: float = 1.0) -> dict:
    op, rd, wd, cl, fr = VISEME_SHAPES[shape_name]
    return {
        "t": round(max(0.0, t_ms), 1),
        "o": round(op * scale, 3),
        "r": round(rd * scale, 3),
        "w": round(wd * scale, 3),
        "c": round(cl * scale, 3),
        "f": round(fr * scale, 3),
    }


def build_viseme_timeline(words: list[WordTiming]) -> list[dict]:
    """Converts ordered WordBoundary timings into a smooth co-articulated keyframe timeline."""
    if not words:
        return []

    keyframes: list[dict] = [_pack_keyframe(0.0, "REST")]
    prev_end = 0.0

    for idx, w in enumerate(words):
        start = max(0.0, w.start_ms)
        dur = max(45.0, w.duration_ms)
        end = start + dur

        # Insert a calm rest keyframe during audible pauses between words (>95ms gap)
        if start - prev_end > 95.0:
            keyframes.append(_pack_keyframe(prev_end + 45.0, "REST"))
            keyframes.append(_pack_keyframe(max(prev_end + 50.0, start - 32.0), "REST"))

        seq = word_to_viseme_sequence(w.text)
        m = len(seq)
        for k, shape in enumerate(seq):
            frac = (k + 0.35) / m
            t_kf = start + dur * frac
            # Gently emphasize stressed initial/mid syllables without exaggerating
            emphasis = 1.0 if shape in ("OPEN", "ROUND", "CLOSED") else 0.92
            keyframes.append(_pack_keyframe(t_kf, shape, emphasis))

        # Soft release toward neutral after final word or before punctuation gap
        if idx == len(words) - 1:
            keyframes.append(_pack_keyframe(end + 65.0, "REST"))
        prev_end = end

    return keyframes
