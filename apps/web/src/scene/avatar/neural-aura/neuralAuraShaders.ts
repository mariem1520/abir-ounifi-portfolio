/**
 * Dedicated high-precision GPU GLSL shaders for Prototype P4 — NEURAL AURA.
 * NOTE: Deliberately omits fragment `precision mediump float;` so vertex & fragment
 * shaders share Three.js default `highp` uniform precision with zero WebGL validation warnings.
 *
 * Milestone C4 Speech Articulation:
 * Uses 4 isolated CC0 ARKit/Oculus viseme displacement fields (`aMorphOpen`, `aMorphRound`,
 * `aMorphSpread`, `aMorphClose`) driven by real TTS WordBoundary visemes + live Web Audio FFT.
 * At rest (`uSpeak == 0`), every vertex remains at 100% identical P4 rest geometry.
 */

/* 1. Variable-Density Dissolving Profile Wireframe (Cyan/Sapphire + subtle Cortex Amber/Violet) */
export const P4_SURFACE_EDGE_VERT = /* glsl */ `
  attribute float aSalience;
  attribute float aDissolve;
  attribute float aCortex;
  attribute float aMouth;
  attribute float aSeed;
  attribute vec3 aMorphOpen;
  attribute vec3 aMorphRound;
  attribute vec3 aMorphSpread;
  attribute vec3 aMorphClose;

  uniform float uTime;
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uError;
  uniform float uVisualEnergy;
  uniform float uVisemeOpen;
  uniform float uVisemeRound;
  uniform float uVisemeSpread;
  uniform float uVisemeClose;
  uniform float uBlink;

  varying float vSalience;
  varying float vDissolve;
  varying float vCortex;
  varying float vMouth;
  varying float vEyeContour;
  varying float vNoseContour;
  varying float vViewFacing;
  varying float vPulse;
  varying float vRim;
  varying float vY;
  varying float vZ;

  void main() {
    vec3 p = position;

    // Subtle existing-topology landmark masks (zero added geometry, zero density increase)
    float dEyeL = length((position.xy - vec2(-0.2745, -0.0164)) / vec2(0.155, 0.088));
    float dEyeR = length((position.xy - vec2( 0.2720, -0.0168)) / vec2(0.155, 0.088));
    float eyeDist = min(dEyeL, dEyeR);
    float eyeFront = smoothstep(0.56, 0.67, position.z);
    vEyeContour = smoothstep(1.0, 0.36, eyeDist) * eyeFront;
    vNoseContour =
      smoothstep(0.14, 0.02, abs(position.x)) *
      smoothstep(-0.43, -0.34, position.y) *
      smoothstep(0.05, -0.08, position.y) *
      smoothstep(0.73, 0.87, position.z);

    // Gentle natural eyelid blink dip strictly on existing upper-eyelid vertices
    float eyeUpper = smoothstep(0.95, 0.30, eyeDist) * smoothstep(-0.022, 0.055, position.y) * eyeFront;
    p.y -= eyeUpper * uBlink * 0.036;

    // Gentle weightless breathing
    float breathe = sin(uTime * 1.1 + p.y * 1.9) * 0.0055;
    p += normalize(vec3(p.x, p.y * 0.45, p.z + 0.001)) * breathe;

    // Posterior gentle shimmer loosening subtly as geometry dissolves toward negative space
    float rearDrift = aDissolve * (1.0 - uListen * 0.72) * 0.022;
    p.z -= sin(uTime * 0.9 + aSeed * 12.566) * rearDrift;
    p.y += cos(uTime * 0.7 + aSeed * 9.42) * rearDrift * 0.55;

    // LISTENING: neural geometry tightens smoothly inward, responding subtly to real mic amplitude
    float listenTighten = uListen * (0.022 + uVisualEnergy * 0.018 + 0.008 * sin(uTime * 3.0 - length(p) * 3.0));
    p *= (1.0 - listenTighten);

    // THINKING: fine geometric reorganization pulse sweeping through upper cortex
    float reorg = smoothstep(0.58, 1.0, sin(p.y * 5.2 - uTime * 4.2 + aSeed * 6.2831));
    p += normalize(vec3(p.x, p.y * 0.35, p.z + 0.001)) * reorg * uThink * 0.018 * (0.4 + aCortex * 0.6);

    // SPEAKING: proportional CC0 anatomical lip & coordinated lower-jaw articulation
    // Dampens excessive upward upper-lip lift and zeroes cleanly during ERROR/IDLE
    float speakGate = uSpeak * (1.0 - uError);
    vec3 speechMorph =
      aMorphOpen * uVisemeOpen +
      aMorphRound * uVisemeRound +
      aMorphSpread * uVisemeSpread +
      aMorphClose * uVisemeClose;
    if (speechMorph.y > 0.0) {
      speechMorph.y *= 0.54;
    }
    p += speechMorph * speakGate;
    float vocalResonance = sin(length(p.xy - vec2(0.0, -0.56)) * 8.5 - uTime * (4.2 + uVisualEnergy * 3.4));
    p += normalize(vec3(p.x, p.y * 0.42, p.z + 0.01)) * vocalResonance * speakGate * uVisualEnergy * 0.0046 * (0.35 + aMouth * 0.65);

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    vec3 viewDir = normalize(-mvPos.xyz + vec3(0.0, 0.0, 0.0001));
    vec3 approxN = normalize(normalMatrix * normalize(vec3(p.x, p.y * 0.52, p.z + 0.10)));
    vViewFacing = dot(viewDir, approxN);
    vRim = pow(max(1.0 - abs(vViewFacing), 0.0001), 1.5);

    // Traveling optical impulses racing continuously along neural topology
    float waveUp = smoothstep(0.66, 1.0, sin(p.y * 5.0 - uTime * (1.7 + uThink * 3.8 + uSpeak * uVisualEnergy * 1.4) + p.z * 2.8));
    float waveVocal = smoothstep(0.58, 1.0, sin(length(p.xy - vec2(0.0, -0.56)) * 7.2 - uTime * (3.2 + uVisualEnergy * 4.4)));
    vPulse = max(waveUp * (0.30 + uThink * 0.95), waveVocal * (0.18 + uSpeak * (0.42 + uVisualEnergy * 0.88) + uListen * 0.50));

    vSalience = aSalience;
    vDissolve = aDissolve;
    vCortex = aCortex;
    vMouth = aMouth;
    vY = p.y;
    vZ = p.z;

    gl_Position = projectionMatrix * mvPos;
  }
`;

export const P4_SURFACE_EDGE_FRAG = /* glsl */ `
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uError;
  uniform float uVisualEnergy;
  uniform float uOpacityScale;
  uniform float uBlink;
  uniform float uFrontBlend;

  varying float vSalience;
  varying float vDissolve;
  varying float vCortex;
  varying float vMouth;
  varying float vEyeContour;
  varying float vNoseContour;
  varying float vViewFacing;
  varying float vPulse;
  varying float vRim;
  varying float vY;
  varying float vZ;

  void main() {
    vec3 colDeepSapph = vec3(0.03, 0.16, 0.62);
    vec3 colSapphire  = vec3(0.05, 0.34, 0.88);
    vec3 colCyan      = vec3(0.02, 0.87, 1.00);
    vec3 colIceWhite  = vec3(0.84, 0.98, 1.00);
    vec3 colViolet    = vec3(0.44, 0.24, 0.92);
    vec3 colAmber     = vec3(1.00, 0.72, 0.24);
    vec3 colRose      = vec3(0.95, 0.42, 0.70);
    vec3 colCoral     = vec3(0.98, 0.44, 0.46);

    float front = smoothstep(-0.78, 0.78, vZ);
    vec3 col = mix(colDeepSapph, colSapphire, smoothstep(-0.85, 0.15, vZ));
    col = mix(col, colCyan, front * 0.84 + vSalience * 0.30);
    col = mix(col, colViolet, (1.0 - front) * 0.46 + vDissolve * 0.24 + uThink * 0.18);

    // Restrained warm golden-amber shimmer localized inside cognitive cortex firing impulses
    float amberSignal = vCortex * smoothstep(0.35, 1.0, vPulse) * (0.34 + uThink * 0.74) * (1.0 - uListen * 0.70);
    col = mix(col, colAmber, clamp(amberSignal, 0.0, 0.72));

    // Whisper of luminous rose-cyan warmth around sculpted vocal lines modulated by actual audio energy
    float vocalGlow = vMouth * uSpeak * (1.0 - uError) * (0.18 + uVisualEnergy * 0.60);
    col = mix(col, colRose, clamp(vocalGlow * 0.48, 0.0, 0.38));

    // Subtle clarity boost strictly on existing eye orbits & nasal bridge/tip (zero added density!)
    float eyeClarity = vEyeContour * (1.0 - uBlink * 0.42);
    float featureHighlight = clamp(eyeClarity * 0.22 + vNoseContour * 0.16, 0.0, 0.30);

    // Crystalline white-cyan edge highlight carving the delicate feminine facial silhouette
    float profileEdge = smoothstep(0.38, 0.94, vRim) * front;
    col = mix(
      col,
      colIceWhite,
      clamp(profileEdge * 0.72 + vPulse * 0.30 + vocalGlow * 0.26 + featureHighlight, 0.0, 0.88)
    );

    // Restrained warm coral signal in ERROR state
    col = mix(col, colCoral, uError * 0.88);

    float bottomFade = smoothstep(-1.86, -1.26, vY);
    float rearFade = 1.0 - smoothstep(0.42, 1.0, vDissolve) * (0.64 - uListen * 0.22);

    // Continuous single-agent density parity: as P4 turns toward front-facing, gently fade
    // rear-skull back-facing edges so they never stack dense additive clutter behind the face.
    // At side-profile idle (uFrontBlend == 0), rearStackFade is strictly 1.0 (100% original P4!).
    float isRearSkull = 1.0 - smoothstep(-0.18, 0.24, vZ);
    float backFacingDim = mix(0.24, 1.0, smoothstep(-0.35, 0.35, vViewFacing));
    float rearStackFade = mix(1.0, backFacingDim, uFrontBlend * isRearSkull * 0.86);

    float alpha = (
      0.09 +
      front * 0.23 +
      vSalience * 0.14 +
      profileEdge * 0.36 +
      vPulse * 0.20 +
      eyeClarity * 0.12 +
      vNoseContour * 0.09
    );
    // Keep overall head luminance steady from IDLE through SPEAKING (no sudden brightness jump!)
    alpha *= (1.0 + uListen * 0.12 + uThink * 0.14 + uSpeak * 0.04);
    alpha *= bottomFade * rearFade * rearStackFade * uOpacityScale;

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.84));
  }
`;

/* 1B. Delicate Neural Lip Contour Filigree (pure existing lines, softly visible at rest & articulated in speech!) */
export const P4_LIP_CONTOUR_VERT = /* glsl */ `
  attribute vec3 aMorphOpen;
  attribute vec3 aMorphRound;
  attribute vec3 aMorphSpread;
  attribute vec3 aMorphClose;

  uniform float uTime;
  uniform float uListen;
  uniform float uSpeak;
  uniform float uError;
  uniform float uVisualEnergy;
  uniform float uVisemeOpen;
  uniform float uVisemeRound;
  uniform float uVisemeSpread;
  uniform float uVisemeClose;

  varying float vArticulation;
  varying float vX;

  void main() {
    vec3 p = position;
    float breathe = sin(uTime * 1.1 + p.y * 1.9) * 0.0055;
    p += normalize(vec3(p.x, p.y * 0.45, p.z + 0.001)) * breathe;
    p *= (1.0 - uListen * (0.022 + uVisualEnergy * 0.018));

    float speakGate = uSpeak * (1.0 - uError);
    vec3 speechMorph =
      aMorphOpen * uVisemeOpen +
      aMorphRound * uVisemeRound +
      aMorphSpread * uVisemeSpread +
      aMorphClose * uVisemeClose;
    if (speechMorph.y > 0.0) {
      speechMorph.y *= 0.54;
    }
    p += speechMorph * speakGate;
    // Micro-offset forward (0.004) so delicate lip neural lines read crisply without z-fighting
    p.z += 0.004;

    vArticulation = clamp(uVisemeOpen + uVisemeRound + uVisemeSpread + uVisemeClose * 0.5, 0.0, 1.2);
    vX = abs(p.x);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

export const P4_LIP_CONTOUR_FRAG = /* glsl */ `
  uniform float uSpeak;
  uniform float uError;
  uniform float uVisualEnergy;
  uniform float uHighBand;

  varying float vArticulation;
  varying float vX;

  void main() {
    vec3 colCyan  = vec3(0.18, 0.92, 1.00);
    vec3 colIce   = vec3(0.88, 0.99, 1.00);
    vec3 colRose  = vec3(0.98, 0.56, 0.78);
    vec3 colCoral = vec3(0.98, 0.44, 0.46);

    float speakGate = uSpeak * (1.0 - uError);
    float centerFocus = smoothstep(0.26, 0.02, vX);
    vec3 col = mix(colCyan, colIce, clamp(0.28 + uVisualEnergy * 0.36 + uHighBand * 0.18, 0.0, 0.78));
    col = mix(col, colRose, centerFocus * speakGate * (0.16 + uVisualEnergy * 0.26));
    col = mix(col, colCoral, uError * 0.88);

    // Subtle, clearly legible existing lip contour at rest; balanced glow during articulation (no closed-lip bloom)
    float restAlpha = 0.12 * (0.72 + centerFocus * 0.28);
    float speakAlpha = speakGate * (0.06 + uVisualEnergy * 0.12 + vArticulation * 0.16) * (0.65 + centerFocus * 0.35);
    gl_FragColor = vec4(col, clamp(restAlpha + speakAlpha, 0.0, 0.38));
  }
`;

/* 2. Dual-Tone Internal Synaptic Chords & Spatial Connection Rays (Cyan/Sapphire vs. Amber-Gold) */
export const P4_CHORD_VERT = /* glsl */ `
  attribute float aPhase;
  attribute float aAlong;

  uniform float uTime;
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uVisualEnergy;
  uniform float uIsAmber;

  varying float vAlong;
  varying float vPulse;
  varying float vY;

  void main() {
    vec3 p = position;
    p *= (1.0 - uListen * (0.042 + uVisualEnergy * 0.022));

    float speed = mix(2.0, 3.0, uIsAmber) + uThink * 4.6 + uSpeak * (1.8 + uVisualEnergy * 2.6);
    float wave = sin(aAlong * 10.2 - uTime * speed + aPhase * 18.85);
    vPulse = pow(max(smoothstep(0.42, 1.0, wave), 0.0001), 1.6);
    vAlong = aAlong;
    vY = p.y;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

export const P4_CHORD_FRAG = /* glsl */ `
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uError;
  uniform float uVisualEnergy;
  uniform float uIsAmber;
  uniform float uOpacityScale;
  uniform float uFrontBlend;

  varying float vAlong;
  varying float vPulse;
  varying float vY;

  void main() {
    vec3 colCyan   = vec3(0.06, 0.85, 1.00);
    vec3 colBlue   = vec3(0.12, 0.40, 0.96);
    vec3 colAmber  = vec3(1.00, 0.68, 0.20);
    vec3 colGoldHi = vec3(1.00, 0.96, 0.82);
    vec3 colCoral  = vec3(0.98, 0.44, 0.46);

    vec3 baseCyan = mix(colBlue, colCyan, 0.42 + vPulse * 0.58);
    vec3 baseAmber = mix(colAmber, colGoldHi, vPulse * 0.88);
    float amberMix = uIsAmber * (1.0 - uListen * 0.60);
    vec3 col = mix(baseCyan, baseAmber, amberMix);
    col = mix(col, colCoral, uError * 0.90);

    float edgeFade = sin(vAlong * 3.14159);
    float bottomFade = smoothstep(-1.82, -1.22, vY);
    float stateBoost = mix(
      1.0 + uListen * 0.22 + uSpeak * (0.04 + uVisualEnergy * 0.14),
      0.82 + uThink * 0.72 + uSpeak * (0.06 + uVisualEnergy * 0.14),
      uIsAmber
    );
    // Keep internal synaptic chords delicate when facing forward so facial contours stay crisp
    float frontCalm = mix(1.0, 0.62, uFrontBlend);
    float alpha = (0.11 + vPulse * 0.65) * (0.30 + edgeFade * 0.70) * bottomFade * uOpacityScale * stateBoost * frontCalm;

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.84));
  }
`;

/* 3. Dissolving & Reforming Cosmic Surface Cloud (deforming in GPU lockstep with speech visemes!) */
export const P4_CLOUD_VERT = /* glsl */ `
  attribute vec3 aDrift;
  attribute float aDissolve;
  attribute float aCortex;
  attribute float aRole;
  attribute float aMouth;
  attribute float aSeed;
  attribute vec3 aMorphOpen;
  attribute vec3 aMorphRound;
  attribute vec3 aMorphSpread;
  attribute vec3 aMorphClose;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uError;
  uniform float uVisualEnergy;
  uniform float uVisemeOpen;
  uniform float uVisemeRound;
  uniform float uVisemeSpread;
  uniform float uVisemeClose;

  varying float vRole;
  varying float vSpark;
  varying float vCortex;
  varying float vDissolveFade;
  varying float vY;

  void main() {
    vec3 p = position;

    float cycleSpeed = 0.22 + uThink * 0.24 + uSpeak * (0.12 + uVisualEnergy * 0.22);
    float phase = fract(aSeed + uTime * cycleSpeed);
    float travel = pow(max(phase, 0.0001), 1.35) * aDissolve * (1.0 - uListen * 0.76);
    float reach = 0.72 + aSeed * 0.85;

    vec3 curl = vec3(
      sin(uTime * 0.85 + aSeed * 21.0 + p.y * 2.5),
      cos(uTime * 0.72 + aSeed * 17.0 + p.x * 2.2),
      sin(uTime * 0.64 + aSeed * 13.0)
    ) * (0.045 + travel * 0.14);

    p += aDrift * (travel * reach) + curl * (0.35 + aDissolve * 0.65);
    p *= (1.0 - uListen * (0.042 + uVisualEnergy * 0.025));

    // SPEAKING: particles around lips, chin & jaw follow exact proportional CC0 viseme trajectories
    float speakGate = uSpeak * (1.0 - uError);
    vec3 speechMorph =
      aMorphOpen * uVisemeOpen +
      aMorphRound * uVisemeRound +
      aMorphSpread * uVisemeSpread +
      aMorphClose * uVisemeClose;
    if (speechMorph.y > 0.0) {
      speechMorph.y *= 0.54;
    }
    p += speechMorph * speakGate;

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float arcAlpha = 1.0 - smoothstep(0.68, 1.0, phase) * aDissolve * (1.0 - uListen * 0.7);
    float reformIn = mix(1.0, smoothstep(0.0, 0.12, phase), aDissolve);
    vDissolveFade = arcAlpha * reformIn;

    float tw = 0.52 + 0.48 * sin(uTime * (1.5 + aSeed * 2.4) + aSeed * 24.0);
    float thinkWave = smoothstep(0.62, 1.0, sin(p.y * 4.8 - uTime * (2.2 + uThink * 4.6) + aSeed * 5.0));
    float speakSpark = aMouth * uSpeak * uVisualEnergy * 0.85;
    vSpark = tw * 0.62 + thinkWave * (0.38 + uThink * 0.95) + speakSpark;

    float isHub = smoothstep(0.84, 0.99, aRole) * 1.45;
    float baseSize = (0.09 + isHub * 0.22 + aCortex * (0.06 + uThink * 0.12)) * (0.82 + vSpark * 0.42);
    gl_PointSize = baseSize * uPixelRatio * (122.0 / max(-mvPos.z, 1.2));

    vRole = aRole;
    vCortex = aCortex;
    vY = p.y;
  }
`;

export const P4_CLOUD_FRAG = /* glsl */ `
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uError;

  varying float vRole;
  varying float vSpark;
  varying float vCortex;
  varying float vDissolveFade;
  varying float vY;

  void main() {
    vec2 d = gl_PointCoord - vec2(0.5);
    float r = length(d);
    if (r > 0.5) discard;

    float core = smoothstep(0.16, 0.0, r);
    float halo = exp(-r * r * 17.0) * 0.72;
    float star = (exp(-abs(d.x) * 26.0) * exp(-abs(d.y) * 7.5) + exp(-abs(d.y) * 26.0) * exp(-abs(d.x) * 7.5));
    float shape = core * 1.1 + halo + star * 0.36 * smoothstep(0.76, 0.98, vRole);

    vec3 colCyan   = vec3(0.08, 0.90, 1.00);
    vec3 colBlue   = vec3(0.24, 0.56, 1.00);
    vec3 colViolet = vec3(0.62, 0.40, 1.00);
    vec3 colRose   = vec3(0.96, 0.44, 0.74);
    vec3 colAmber  = vec3(1.00, 0.72, 0.24);
    vec3 colWhite  = vec3(0.96, 0.99, 1.00);
    vec3 colCoral  = vec3(0.99, 0.46, 0.48);

    vec3 col = mix(colBlue, colCyan, smoothstep(0.15, 0.65, vRole));
    if (vRole > 0.72 && vRole <= 0.86) {
      col = mix(colViolet, colRose, smoothstep(0.76, 0.86, vRole) * (0.45 + uSpeak * 0.5));
    } else if (vRole > 0.86) {
      col = mix(colAmber, colCyan, uListen * 0.55);
    }
    col = mix(col, colAmber, vCortex * uThink * 0.48);
    col = mix(col, colWhite, core * 0.82);
    col = mix(col, colCoral, uError * 0.90);

    float bottomFade = smoothstep(-1.86, -1.25, vY);
    float alpha = shape * (0.34 + vSpark * 0.46) * vDissolveFade * bottomFade;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
  }
`;

/* 4. Sweeping Flowing Neural Filaments Synchronized to Real Speech & Mic Audio Energy */
export const P4_STREAM_VERT = /* glsl */ `
  attribute float aAlong;
  attribute float aStrand;
  attribute float aIsAmber;

  uniform float uTime;
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uVisualEnergy;

  varying float vAlong;
  varying float vStrand;
  varying float vIsAmber;
  varying float vPulse;

  void main() {
    vec3 p = position;

    // Restrained, silky organic flow along posterior filaments (never whipping or crossing face!)
    float tail = pow(max(aAlong, 0.0001), 1.65);
    float speed = 0.86 + uThink * 0.65 + uSpeak * (0.34 + uVisualEnergy * 0.55);
    float ampBoost = 0.072 + uSpeak * (0.016 + uVisualEnergy * 0.036);
    float swayY =
      (sin(uTime * speed - aAlong * 4.8 + aStrand * 6.2831) * 0.74 +
       sin(uTime * (speed * 1.55) - aAlong * 8.6 + aStrand * 13.4) * 0.26) *
      ampBoost *
      tail;
    float swayZ =
      (cos(uTime * (speed * 0.72) - aAlong * 4.2 + aStrand * 8.4) * 0.76 +
       cos(uTime * (speed * 1.25) - aAlong * 7.6 + aStrand * 4.9) * 0.24) *
      (0.055 + uSpeak * uVisualEnergy * 0.022) *
      tail;

    // Keep filaments strictly posterior behind occiput/neck (never drifting forward over face)
    p.z = min(p.z + uListen * (0.16 + uVisualEnergy * 0.10) * tail, -0.18);
    p.y += swayY;
    p.x += swayZ * 0.58;

    float photonFreq = 11.0 + aIsAmber * 2.8;
    float photonSpeed = 2.0 + uThink * 2.6 + uSpeak * (1.1 + uVisualEnergy * 1.8);
    vPulse = pow(max(smoothstep(0.48, 1.0, sin(aAlong * photonFreq - uTime * photonSpeed + aStrand * 16.0)), 0.0001), 1.5);

    vAlong = aAlong;
    vStrand = aStrand;
    vIsAmber = aIsAmber;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

export const P4_STREAM_FRAG = /* glsl */ `
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uError;
  uniform float uVisualEnergy;
  uniform float uFrontBlend;

  varying float vAlong;
  varying float vStrand;
  varying float vIsAmber;
  varying float vPulse;

  void main() {
    vec3 colCyan   = vec3(0.05, 0.88, 1.00);
    vec3 colBlue   = vec3(0.14, 0.44, 0.96);
    vec3 colViolet = vec3(0.54, 0.32, 0.96);
    vec3 colRose   = vec3(0.94, 0.40, 0.70);
    vec3 colAmber  = vec3(1.00, 0.70, 0.22);
    vec3 colGold   = vec3(1.00, 0.92, 0.70);
    vec3 colCoral  = vec3(0.98, 0.44, 0.46);

    vec3 coolStream = mix(colCyan, colBlue, vAlong * 0.6);
    coolStream = mix(coolStream, colViolet, smoothstep(0.32, 0.95, vAlong) * (0.45 + uThink * 0.30));
    coolStream = mix(coolStream, colRose, smoothstep(0.72, 1.0, fract(vStrand * 4.3)) * (0.24 + uSpeak * (0.18 + uVisualEnergy * 0.28)));

    vec3 warmStream = mix(colAmber, colGold, vPulse * 0.65);
    float amberMix = vIsAmber * (1.0 - uListen * 0.55);
    vec3 col = mix(coolStream, warmStream, amberMix);
    col += vec3(0.24, 0.38, 0.46) * vPulse * (1.0 - amberMix) * (0.42 + uSpeak * uVisualEnergy * 0.22);
    col = mix(col, colCoral, uError * 0.90);

    float fadeIn = smoothstep(0.0, 0.10, vAlong);
    float fadeOut = 1.0 - smoothstep(0.38, 1.0, vAlong);
    float frontCalm = mix(1.0, 0.72, uFrontBlend * 0.60);
    float alpha = fadeIn * fadeOut * (0.24 + vPulse * 0.52) * (1.0 + uThink * 0.18 + uSpeak * (0.05 + uVisualEnergy * 0.16)) * frontCalm;

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.84));
  }
`;

/* 5. Cinematic Soft Depth-of-Field Bokeh Orbs (Cyan & Restrained Warm Amber) */
export const P4_BOKEH_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aIsAmber;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;

  varying float vIsAmber;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    float driftT = uTime * 0.22 + aPhase;
    p.x += sin(driftT) * 0.10;
    p.y += cos(driftT * 0.85) * 0.09;
    p.xy *= (1.0 - uListen * 0.10);

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float shimmer = 0.55 + 0.45 * sin(uTime * (0.65 + fract(aPhase) * 0.9) + aPhase * 6.2831);
    float depthAtten = smoothstep(0.6, 5.8, -mvPos.z);
    vAlpha = shimmer * (0.24 + uThink * 0.12 + uSpeak * 0.10) * depthAtten;
    vIsAmber = aIsAmber;

    gl_PointSize = aSize * uPixelRatio * (145.0 / max(-mvPos.z, 1.6));
  }
`;

export const P4_BOKEH_FRAG = /* glsl */ `
  uniform float uListen;
  uniform float uError;

  varying float vIsAmber;
  varying float vAlpha;

  void main() {
    vec2 d = gl_PointCoord - vec2(0.5);
    float r = length(d);
    if (r > 0.5) discard;

    float innerSoft = smoothstep(0.48, 0.10, r) * 0.46;
    float rimLens = exp(-pow((r - 0.32) / 0.11, 2.0)) * 0.24;
    float coreGlow = exp(-r * r * 14.0) * 0.46;
    float softDisc = innerSoft + rimLens + coreGlow;

    vec3 colCyan  = vec3(0.08, 0.78, 1.00);
    vec3 colAmber = vec3(1.00, 0.66, 0.22);
    vec3 colCoral = vec3(0.98, 0.44, 0.46);

    vec3 col = mix(colCyan, colAmber, vIsAmber * (1.0 - uListen * 0.55));
    col = mix(col, colCoral, uError * 0.88);

    gl_FragColor = vec4(col, softDisc * vAlpha);
  }
`;

/* 6. Whisper-Subtle Dark Hollow Fresnel Veil (tracks lower jaw speech morphs cleanly!) */
export const P4_HOLLOW_VEIL_VERT = /* glsl */ `
  attribute vec3 aMorphOpen;
  attribute vec3 aMorphRound;
  attribute vec3 aMorphSpread;
  attribute vec3 aMorphClose;

  uniform float uSpeak;
  uniform float uError;
  uniform float uVisemeOpen;
  uniform float uVisemeRound;
  uniform float uVisemeSpread;
  uniform float uVisemeClose;

  varying vec3 vNormal;
  varying vec3 vView;
  varying float vY;
  varying float vZ;

  void main() {
    vec3 p = position;
    float speakGate = uSpeak * (1.0 - uError);
    vec3 speechMorph =
      aMorphOpen * uVisemeOpen +
      aMorphRound * uVisemeRound +
      aMorphSpread * uVisemeSpread +
      aMorphClose * uVisemeClose;
    if (speechMorph.y > 0.0) {
      speechMorph.y *= 0.54;
    }
    p += speechMorph * speakGate;

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mvPos.xyz);
    vY = p.y;
    vZ = p.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const P4_HOLLOW_VEIL_FRAG = /* glsl */ `
  uniform float uThink;
  uniform float uError;
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vY;
  varying float vZ;

  void main() {
    float fresnel = pow(max(1.0 - abs(dot(vNormal, vView)), 0.0001), 3.4);
    float front = smoothstep(-0.35, 0.72, vZ);
    vec3 rimCyan = vec3(0.04, 0.68, 0.98);
    vec3 rimCoral = vec3(0.92, 0.38, 0.44);
    vec3 darkVoid = vec3(0.004, 0.010, 0.028);

    vec3 rim = mix(rimCyan, rimCoral, uError * 0.88);
    vec3 col = mix(darkVoid, rim, fresnel * (0.78 + uThink * 0.22));

    float bottomFade = smoothstep(-1.86, -1.32, vY);
    float alpha = (0.04 + fresnel * 0.16 * (0.45 + front * 0.55)) * bottomFade;
    gl_FragColor = vec4(col, alpha);
  }
`;
