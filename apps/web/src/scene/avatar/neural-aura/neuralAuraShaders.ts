/**
 * Dedicated high-precision GPU GLSL shaders for Prototype P4 — NEURAL AURA.
 * Includes organic 5-viseme anatomical neural line articulation (rotational TMJ jaw arc,
 * upper/lower lip separation & bilabial closure, rounded OO protrusion, wide EE spread,
 * and fricative rim shimmer) while preserving 100% abstract pure-line digital identity.
 *
 * NOTE: Deliberately omits fragment `precision mediump float;` so vertex & fragment
 * shaders share Three.js default `highp` uniform precision with zero WebGL warnings.
 */

const GLSL_ARTICULATION_FN = /* glsl */ `
  vec3 applyNeuralArticulation(
    vec3 p,
    float lipUpper,
    float lipLower,
    float jawW,
    float cornerW,
    float vOpen,
    float vRound,
    float vWide,
    float vClosed,
    float vFric
  ) {
    // 1. Suppress jaw opening momentarily during bilabial closures (M / B / P)
    float effOpen = vOpen * (1.0 - vClosed * 0.88);

    // 2. Subtle anatomical rotational jaw arc around the TMJ hinge (0.0, -0.18, 0.04)
    // Preserves the delicate feminine 3/4 chin & lower jawline contour without flat box-drop!
    float jawAngle = (effOpen * 0.088 + vRound * 0.028 + vWide * 0.022) * jawW;
    if (jawAngle > 0.0001) {
      vec3 pivot = vec3(0.0, -0.18, 0.04);
      vec3 rel = p - pivot;
      float cA = cos(jawAngle);
      float sA = sin(jawAngle);
      // Rotate down (+y -> -y) and subtly back (+z -> -z) in sagittal YZ plane
      float newY = rel.y * cA - rel.z * sA;
      float newZ = rel.y * sA + rel.z * cA;
      p.y = pivot.y + newY;
      p.z = pivot.z + newZ;
    }

    // 3. Delicate upper & lower neural lip contour separation vs. bilabial seam convergence
    p.y += lipUpper * (effOpen * 0.015 + vWide * 0.007 - vClosed * 0.013);
    p.y -= lipLower * (effOpen * 0.024 - vClosed * 0.017 + vFric * 0.005);

    // 4. Rounded vowel (OO / OH / U) gentle inward corner contraction + subtle forward curvature
    float roundContract = cornerW * vRound * 0.16;
    p.x *= (1.0 - roundContract);
    p.z += (lipUpper + lipLower) * vRound * 0.024;
    p.z -= (lipLower * (effOpen * 0.008 + vFric * 0.013));

    // 5. Wide spread vowel (EE / AE / I) graceful bilateral corner spread & light cheek lift
    float sideSign = p.x >= 0.0 ? 1.0 : -1.0;
    p.x += sideSign * cornerW * vWide * 0.024;
    p.y += cornerW * vWide * 0.010;

    return p;
  }
`;

/* 1. Variable-Density Dissolving Profile Wireframe with Organic 5-Viseme Articulation */
export const P4_SURFACE_EDGE_VERT = /* glsl */ `
  attribute float aSalience;
  attribute float aDissolve;
  attribute float aCortex;
  attribute float aLipUpper;
  attribute float aLipLower;
  attribute float aJaw;
  attribute float aCorner;
  attribute float aSeed;

  uniform float uTime;
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uError;
  uniform float uVisualEnergy;
  uniform float uSpeechHigh;
  uniform float uVisemeOpen;
  uniform float uVisemeRound;
  uniform float uVisemeWide;
  uniform float uVisemeClosed;
  uniform float uVisemeFric;

  varying float vSalience;
  varying float vDissolve;
  varying float vCortex;
  varying float vLip;
  varying float vPulse;
  varying float vRim;
  varying float vY;
  varying float vZ;

  ${GLSL_ARTICULATION_FN}

  void main() {
    vec3 p = position;

    // Gentle weightless breathing
    float breathe = sin(uTime * 1.1 + p.y * 1.9) * 0.005;
    p += normalize(vec3(p.x, p.y * 0.45, p.z + 0.001)) * breathe;

    // Posterior gentle shimmer loosening subtly as geometry dissolves toward negative space
    float rearDrift = aDissolve * (1.0 - uListen * 0.72) * 0.022;
    p.z -= sin(uTime * 0.9 + aSeed * 12.566) * rearDrift;
    p.y += cos(uTime * 0.7 + aSeed * 9.42) * rearDrift * 0.55;

    // LISTENING: neural geometry tightens smoothly inward, reacting subtly to live mic energy
    p *= (1.0 - uListen * (0.022 + uVisualEnergy * 0.016) * (0.5 + 0.5 * sin(uTime * 3.0 - length(p) * 3.0)));

    // THINKING: fine geometric reorganization pulse sweeping through upper cortex
    float reorg = smoothstep(0.58, 1.0, sin(p.y * 5.2 - uTime * 4.2 + aSeed * 6.2831));
    p += normalize(vec3(p.x, p.y * 0.35, p.z + 0.001)) * reorg * uThink * 0.018 * (0.4 + aCortex * 0.6);

    // SPEAKING: real-time organic 5-viseme articulation across neural lip & lower jawline contours
    p = applyNeuralArticulation(
      p,
      aLipUpper,
      aLipLower,
      aJaw,
      aCorner,
      uVisemeOpen * uSpeak,
      uVisemeRound * uSpeak,
      uVisemeWide * uSpeak,
      uVisemeClosed * uSpeak,
      uVisemeFric * uSpeak
    );

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    vec3 viewDir = normalize(-mvPos.xyz);
    vec3 approxN = normalize(normalMatrix * normalize(vec3(p.x, p.y * 0.52, p.z + 0.10)));
    vRim = pow(1.0 - abs(dot(viewDir, approxN)), 1.5);

    // Traveling optical impulses racing continuously along neural topology
    float waveUp = smoothstep(0.66, 1.0, sin(p.y * 5.0 - uTime * (1.7 + uThink * 3.8) + p.z * 2.8));
    float waveRadial = smoothstep(
      0.72,
      1.0,
      sin(length(p.xy - vec2(0.0, -0.58)) * 7.2 - uTime * (2.4 + uSpeak * 4.8))
    );
    float speakPulse = waveRadial * uSpeak * (0.35 + uVisualEnergy * 0.95);
    vPulse = max(waveUp * (0.30 + uThink * 0.95), max(speakPulse, waveRadial * uListen * (0.45 + uVisualEnergy * 0.5)));

    vSalience = aSalience;
    vDissolve = aDissolve;
    vCortex = aCortex;
    vLip = clamp(aLipUpper + aLipLower, 0.0, 1.0);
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
  uniform float uSpeechHigh;
  uniform float uOpacityScale;

  varying float vSalience;
  varying float vDissolve;
  varying float vCortex;
  varying float vLip;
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
    vec3 colRose      = vec3(0.95, 0.42, 0.72);
    vec3 colCoral     = vec3(0.98, 0.44, 0.46);

    float front = smoothstep(-0.78, 0.78, vZ);
    vec3 col = mix(colDeepSapph, colSapphire, smoothstep(-0.85, 0.15, vZ));
    col = mix(col, colCyan, front * 0.84 + vSalience * 0.30);
    col = mix(col, colViolet, (1.0 - front) * 0.46 + vDissolve * 0.24 + uThink * 0.18);

    // Restrained warm golden-amber shimmer inside cognitive cortex & fricative vocal accents
    float amberSignal =
      vCortex * smoothstep(0.35, 1.0, vPulse) * (0.34 + uThink * 0.74) * (1.0 - uListen * 0.70) +
      vLip * uSpeak * uSpeechHigh * 0.38;
    col = mix(col, colAmber, clamp(amberSignal, 0.0, 0.72));

    // Whisper of luminous rose-cyan warmth along the sculpted neural lip contour when speaking
    float roseSignal = vLip * (0.14 + uSpeak * (0.28 + uVisualEnergy * 0.44));
    col = mix(col, colRose, clamp(roseSignal, 0.0, 0.50));

    // Crystalline ice-cyan profile highlight
    float profileEdge = smoothstep(0.38, 0.94, vRim) * front;
    col = mix(col, colIceWhite, clamp(profileEdge * 0.72 + vPulse * 0.34, 0.0, 0.86));

    // Restrained warm coral signal in ERROR state
    col = mix(col, colCoral, uError * 0.88);

    float bottomFade = smoothstep(-1.86, -1.26, vY);
    float rearFade = 1.0 - smoothstep(0.42, 1.0, vDissolve) * (0.64 - uListen * 0.26);
    float alpha = (0.09 + front * 0.23 + vSalience * 0.15 + profileEdge * 0.38 + vPulse * 0.24);
    alpha *= (1.0 + uListen * 0.20 + uThink * 0.22 + uSpeak * (0.12 + uVisualEnergy * 0.22));
    alpha *= bottomFade * rearFade * uOpacityScale;

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.86));
  }
`;

/* 1B. Delicate Luminous Neural Lip-Contour Rim Accent (pure existing neural lines, zero skin/teeth!) */
export const P4_LIP_RIM_FRAG = /* glsl */ `
  uniform float uSpeak;
  uniform float uError;
  uniform float uVisualEnergy;
  uniform float uSpeechHigh;

  varying float vLip;
  varying float vPulse;

  void main() {
    vec3 colCyan  = vec3(0.38, 0.94, 1.00);
    vec3 colRose  = vec3(0.96, 0.46, 0.76);
    vec3 colAmber = vec3(1.00, 0.78, 0.34);
    vec3 colCoral = vec3(0.98, 0.44, 0.46);

    vec3 col = mix(colCyan, colRose, uSpeak * (0.25 + uVisualEnergy * 0.42));
    col = mix(col, colAmber, uSpeak * uSpeechHigh * 0.48);
    col = mix(col, colCoral, uError * 0.90);

    // Subtle delicate outline in IDLE; breathes crisply with live voice energy during SPEAKING
    float alpha = vLip * (0.16 + uSpeak * (0.22 + uVisualEnergy * 0.48) + vPulse * 0.14);
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.78));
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
    p *= (1.0 - uListen * (0.04 + uVisualEnergy * 0.03));

    float speed = mix(2.0, 3.0, uIsAmber) + uThink * 4.6 + uSpeak * (1.8 + uVisualEnergy * 2.8);
    float wave = sin(aAlong * 10.2 - uTime * speed + aPhase * 18.85);
    vPulse = pow(smoothstep(0.42, 1.0, wave), 1.6);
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
      1.0 + uListen * 0.35 + uSpeak * (0.14 + uVisualEnergy * 0.35),
      0.82 + uThink * 0.92 + uSpeak * (0.16 + uVisualEnergy * 0.38),
      uIsAmber
    );
    float alpha = (0.11 + vPulse * 0.70) * (0.30 + edgeFade * 0.70) * bottomFade * uOpacityScale * stateBoost;

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.90));
  }
`;

/* 3. Dissolving & Reforming Cosmic Surface Cloud (articulated in GPU lockstep with neural lips & jaw) */
export const P4_CLOUD_VERT = /* glsl */ `
  attribute vec3 aDrift;
  attribute float aDissolve;
  attribute float aCortex;
  attribute float aRole;
  attribute float aLipUpper;
  attribute float aLipLower;
  attribute float aJaw;
  attribute float aCorner;
  attribute float aSeed;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uVisualEnergy;
  uniform float uVisemeOpen;
  uniform float uVisemeRound;
  uniform float uVisemeWide;
  uniform float uVisemeClosed;
  uniform float uVisemeFric;

  varying float vRole;
  varying float vSpark;
  varying float vCortex;
  varying float vDissolveFade;
  varying float vY;

  ${GLSL_ARTICULATION_FN}

  void main() {
    vec3 p = position;

    // Articulation applied in GPU lockstep before posterior dissolve drift
    p = applyNeuralArticulation(
      p,
      aLipUpper,
      aLipLower,
      aJaw,
      aCorner,
      uVisemeOpen * uSpeak,
      uVisemeRound * uSpeak,
      uVisemeWide * uSpeak,
      uVisemeClosed * uSpeak,
      uVisemeFric * uSpeak
    );

    float cycleSpeed = 0.22 + uThink * 0.24 + uSpeak * (0.10 + uVisualEnergy * 0.16);
    float phase = fract(aSeed + uTime * cycleSpeed);
    float travel = pow(phase, 1.35) * aDissolve * (1.0 - uListen * 0.76);
    float reach = 0.72 + aSeed * 0.85;

    vec3 curl = vec3(
      sin(uTime * 0.85 + aSeed * 21.0 + p.y * 2.5),
      cos(uTime * 0.72 + aSeed * 17.0 + p.x * 2.2),
      sin(uTime * 0.64 + aSeed * 13.0)
    ) * (0.045 + travel * 0.14);

    p += aDrift * (travel * reach) + curl * (0.35 + aDissolve * 0.65);
    p *= (1.0 - uListen * (0.045 + uVisualEnergy * 0.03));

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float arcAlpha = 1.0 - smoothstep(0.68, 1.0, phase) * aDissolve * (1.0 - uListen * 0.7);
    float reformIn = mix(1.0, smoothstep(0.0, 0.12, phase), aDissolve);
    vDissolveFade = arcAlpha * reformIn;

    float tw = 0.52 + 0.48 * sin(uTime * (1.5 + aSeed * 2.4) + aSeed * 24.0);
    float thinkWave = smoothstep(0.62, 1.0, sin(p.y * 4.8 - uTime * (2.2 + uThink * 4.6) + aSeed * 5.0));
    vSpark = tw * 0.62 + thinkWave * (0.38 + uThink * 0.95 + uSpeak * (0.35 + uVisualEnergy * 0.75));

    float isHub = smoothstep(0.84, 0.99, aRole) * 1.45;
    float baseSize = (0.09 + isHub * 0.22 + aCortex * (0.06 + uThink * 0.12)) * (0.82 + vSpark * 0.44);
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

/* 4. Sweeping Flowing Neural Filaments Synchronized to Real Voice Energy */
export const P4_STREAM_VERT = /* glsl */ `
  attribute float aAlong;
  attribute float aStrand;
  attribute float aIsAmber;

  uniform float uTime;
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uVisualEnergy;
  uniform float uSpeechHigh;

  varying float vAlong;
  varying float vStrand;
  varying float vIsAmber;
  varying float vPulse;

  void main() {
    vec3 p = position;

    float tail = pow(aAlong, 1.65);
    float speed = 0.95 + uThink * 1.35 + uSpeak * (0.95 + uVisualEnergy * 1.45);
    float swayAmp = 0.11 + uSpeak * (0.03 + uVisualEnergy * 0.095);
    float swayY =
      (sin(uTime * speed - aAlong * 5.2 + aStrand * 6.2831) * 0.72 +
       sin(uTime * (speed * 1.65) - aAlong * 9.5 + aStrand * 13.4) * 0.28) *
      swayAmp *
      tail;
    float swayZ =
      (cos(uTime * (speed * 0.76) - aAlong * 4.4 + aStrand * 8.4) * 0.75 +
       cos(uTime * (speed * 1.35) - aAlong * 8.1 + aStrand * 4.9) * 0.25) *
      (0.095 + uSpeak * uSpeechHigh * 0.04) *
      tail;

    p.z += uListen * (0.36 + uVisualEnergy * 0.16) * tail;
    p.y += swayY;
    p.x += swayZ * 0.68;

    float photonFreq = 11.5 + aIsAmber * 3.2;
    float photonSpeed = 2.3 + uThink * 3.8 + uSpeak * (1.8 + uVisualEnergy * 3.2);
    vPulse = pow(smoothstep(0.46, 1.0, sin(aAlong * photonFreq - uTime * photonSpeed + aStrand * 16.0)), 1.5);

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
    coolStream = mix(coolStream, colViolet, smoothstep(0.32, 0.95, vAlong) * (0.45 + uThink * 0.35));
    coolStream = mix(coolStream, colRose, smoothstep(0.72, 1.0, fract(vStrand * 4.3)) * (0.28 + uSpeak * 0.45));

    vec3 warmStream = mix(colAmber, colGold, vPulse * 0.65);
    float amberMix = vIsAmber * (1.0 - uListen * 0.55);
    vec3 col = mix(coolStream, warmStream, amberMix);
    col += vec3(0.28, 0.44, 0.52) * vPulse * (1.0 - amberMix) * 0.55;
    col = mix(col, colCoral, uError * 0.90);

    float fadeIn = smoothstep(0.0, 0.10, vAlong);
    float fadeOut = 1.0 - smoothstep(0.38, 1.0, vAlong);
    float alpha = fadeIn * fadeOut * (0.22 + vPulse * 0.54) * (1.0 + uThink * 0.25 + uSpeak * (0.10 + uVisualEnergy * 0.35));

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.88));
  }
`;

/* 5. Cinematic Soft Depth-of-Field Bokeh Orbs */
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

/* 6. Whisper-Subtle Dark Hollow Fresnel Veil (articulated in GPU lockstep so veil never clips lips!) */
export const P4_HOLLOW_VEIL_VERT = /* glsl */ `
  attribute float aLipUpper;
  attribute float aLipLower;
  attribute float aJaw;
  attribute float aCorner;

  uniform float uSpeak;
  uniform float uVisemeOpen;
  uniform float uVisemeRound;
  uniform float uVisemeWide;
  uniform float uVisemeClosed;
  uniform float uVisemeFric;

  varying vec3 vNormal;
  varying vec3 vView;
  varying float vY;
  varying float vZ;

  ${GLSL_ARTICULATION_FN}

  void main() {
    vec3 p = applyNeuralArticulation(
      position,
      aLipUpper,
      aLipLower,
      aJaw,
      aCorner,
      uVisemeOpen * uSpeak,
      uVisemeRound * uSpeak,
      uVisemeWide * uSpeak,
      uVisemeClosed * uSpeak,
      uVisemeFric * uSpeak
    );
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
    float fresnel = pow(1.0 - abs(dot(vNormal, vView)), 3.4);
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
