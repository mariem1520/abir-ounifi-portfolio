"""
Converts real millisecond `WordBoundary` timing events emitted by `edge-tts` into a
compact, time-aligned viseme sequence for organic P4 Neural Aura speech articulation.

Viseme codes:
  - `AA`: Open vowels (a, ah, ai, ar) -> lower jaw + open lip contour
  - `OO`: Rounded vowels (o, u, oo, ou, ow, w) -> narrowed & projected rounded contour
  - `EE`: Spread vowels (e, i, ee, ea, y) -> gently widened feminine lip contour
  - `MBP`: Closed bilabials (m, b, p) -> clean closed-lip seal
  - `FV`: Labiodental / sibilant narrow aperture (f, v, s, z, sh, ch, th)
  - `REST`: Inter-word / clause silence return
"""

import re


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
        elif pair in ("ph",):
            vis = "FV"
            i += 2
        elif pair in ("sh", "ch", "th"):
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
        elif ch in ("e", "i", "y"):
            # Skip silent trailing 'e' on longer words
            if ch == "e" and i == n - 1 and n > 2 and seq:
                i += 1
                continue
            vis = "EE"
            i += 1
        elif ch == "a":
            vis = "AA"
            i += 1
        else:
            # Neutral alveolar/velar consonants (t, d, n, l, r, k, g, c, h, j) lightly bridge adjacent vowels
            i += 1
            continue

        if not seq or seq[-1] != vis:
            seq.append(vis)

    if not seq:
        seq.append("AA")

    # Keep rapid clusters natural & readable (at most 5 distinct shapes per single word)
    return seq[:5]


def build_viseme_timeline(word_boundaries: list[tuple[int, int, str]]) -> list[dict]:
    """
    Takes verified `(start_ms, duration_ms, text)` tuples directly from TTS `WordBoundary`
    events and allocates proportional viseme durations inside each spoken word's exact time span.
    """
    timeline: list[dict] = []
    prev_end = 0

    for start_ms, dur_ms, text in word_boundaries:
        start_ms = max(0, int(start_ms))
        dur_ms = max(40, int(dur_ms))

        # Explicit rest gap whenever TTS pauses naturally between clauses/sentences
        if start_ms - prev_end >= 85 and timeline:
            timeline.append({"t": prev_end, "d": start_ms - prev_end, "v": "REST"})

        visemes = _word_to_viseme_sequence(text)
        if not visemes:
            prev_end = max(prev_end, start_ms + dur_ms)
            continue

        # Weight vowels longer than brief bilabial/fricative consonants for organic speech cadence
        weights = [0.62 if v in ("MBP", "FV") else 1.25 for v in visemes]
        total_w = sum(weights) or 1.0

        cursor = float(start_ms)
        for idx, (vis, w) in enumerate(zip(visemes, weights)):
            if idx == len(visemes) - 1:
                seg_dur = max(25, int(round((start_ms + dur_ms) - cursor)))
            else:
                seg_dur = max(25, int(round(dur_ms * (w / total_w))))
            timeline.append({"t": int(round(cursor)), "d": seg_dur, "v": vis})
            cursor += seg_dur

        prev_end = start_ms + dur_ms

    if prev_end > 0:
        timeline.append({"t": prev_end, "d": 120, "v": "REST"})

    return timeline
