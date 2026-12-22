"""
Converts real millisecond `WordBoundary` timing events emitted by `edge-tts` into a
time-aligned, stress-weighted presenter viseme timeline for P4 Neural Aura speech animation.

Viseme codes:
  - `AA`: Wide open vowels (a, ah, ai, ar, aw) -> natural jaw opening + open lip contour
  - `EH`: Slightly open mid-vowels (short e, uh, er, unstressed syllables) -> subtle mid aperture
  - `OO`: Rounded vowels (o, u, oo, ou, ow, w) -> softly rounded & projected lip contour
  - `EE`: Spread vowels (ee, ea, ie, i, y) -> gently widened contour + subtle upper-teeth hint
  - `FV`: Labiodental / sibilant narrow aperture (f, v, s, z, sh, ch, th) -> narrow crisp aperture
  - `MBP`: Closed bilabials (m, b, p) -> clean closed-lip seal
  - `REST`: Inter-clause / punctuation / end-of-speech relaxed closure

Each event carries `{ "t": start_ms, "d": duration_ms, "v": code, "s": stress_0_to_1 }` so
function words articulate lightly while stressed content words open naturally.
"""

import re

UNSTRESSED_WORDS = frozenset({
    "a", "an", "the", "of", "in", "to", "for", "with", "on", "at", "by", "from",
    "and", "or", "but", "as", "is", "are", "was", "were", "be", "been", "her",
    "she", "it", "its", "that", "this", "into", "about", "via", "per",
})


def _word_to_viseme_sequence(word: str) -> list[str]:
    cleaned = re.sub(r"[^a-z]", "", word.lower())
    if not cleaned:
        return []

    seq: list[str] = []
    i = 0
    n = len(cleaned)

    while i < n:
        pair = cleaned[i : i + 2]
        ch = cleaned[i]

        # Multi-letter vowel & consonant digraphs
        if pair in ("oo", "ou", "ow", "oi", "oy", "qu"):
            vis = "OO"
            i += 2
        elif pair in ("ee", "ea", "ie", "ei", "ey"):
            vis = "EE"
            i += 2
        elif pair in ("aa", "ah", "ar", "au", "aw", "ai", "ay"):
            vis = "AA"
            i += 2
        elif pair in ("er", "ir", "ur", "en", "el"):
            vis = "EH"
            i += 2
        elif pair in ("ph", "sh", "ch", "th"):
            vis = "FV"
            i += 2
        elif ch in ("m", "b", "p"):
            vis = "MBP"
            i += 1
        elif ch in ("f", "v", "s", "z", "x"):
            vis = "FV"
            i += 1
        elif ch in ("o", "u", "w"):
            vis = "OO"
            i += 1
        elif ch in ("i", "y"):
            vis = "EE"
            i += 1
        elif ch == "e":
            # Skip silent trailing 'e' on longer words
            if i == n - 1 and n > 2 and seq:
                i += 1
                continue
            vis = "EH"
            i += 1
        elif ch == "a":
            vis = "AA"
            i += 1
        else:
            # Neutral consonants (t, d, n, l, r, k, g, c, h, j) bridge naturally between vowels
            i += 1
            continue

        if not seq or seq[-1] != vis:
            seq.append(vis)

    if not seq:
        seq.append("EH")

    # Keep rapid clusters natural & readable (at most 5 distinct shapes per single word)
    return seq[:5]


def build_viseme_timeline(word_boundaries: list[tuple[int, int, str]]) -> list[dict]:
    """
    Takes verified `(start_ms, duration_ms, text)` tuples directly from TTS `WordBoundary`
    events and allocates proportional, stress-weighted viseme durations inside each spoken
    word's exact millisecond span, inserting explicit `REST` closures on natural speech pauses.
    """
    timeline: list[dict] = []
    prev_end = 0

    for start_ms, dur_ms, text in word_boundaries:
        start_ms = max(0, int(start_ms))
        dur_ms = max(40, int(dur_ms))

        # Explicit relaxed closure whenever TTS pauses naturally between clauses/sentences
        if start_ms - prev_end >= 65 and timeline:
            timeline.append({"t": prev_end, "d": start_ms - prev_end, "v": "REST", "s": 0.0})

        cleaned = re.sub(r"[^a-z]", "", text.lower())
        visemes = _word_to_viseme_sequence(text)
        if not visemes:
            prev_end = max(prev_end, start_ms + dur_ms)
            continue

        # Natural speech stress: function words & short particles stay subtle, content words open more clearly
        if cleaned in UNSTRESSED_WORDS:
            base_stress = 0.56
        elif len(cleaned) <= 3:
            base_stress = 0.72
        elif dur_ms >= 360:
            base_stress = 0.98
        else:
            base_stress = 0.86

        # Weight open/rounded vowels slightly longer than brief bilabials/fricatives
        weights = [0.58 if v in ("MBP", "FV") else (0.95 if v == "EH" else 1.28) for v in visemes]
        total_w = sum(weights) or 1.0

        cursor = float(start_ms)
        for idx, (vis, w) in enumerate(zip(visemes, weights)):
            if idx == len(visemes) - 1:
                seg_dur = max(28, int(round((start_ms + dur_ms) - cursor)))
            else:
                seg_dur = max(28, int(round(dur_ms * (w / total_w))))
            # Subtle tapering on final unstressed syllable of longer words
            seg_stress = round(base_stress * (0.88 if idx == len(visemes) - 1 and len(visemes) > 2 else 1.0), 2)
            timeline.append({"t": int(round(cursor)), "d": seg_dur, "v": vis, "s": seg_stress})
            cursor += seg_dur

        prev_end = start_ms + dur_ms

    if prev_end > 0:
        timeline.append({"t": prev_end, "d": 150, "v": "REST", "s": 0.0})

    return timeline
