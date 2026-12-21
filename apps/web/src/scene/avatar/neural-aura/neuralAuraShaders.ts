/**
 * Dedicated high-precision GPU GLSL shaders for Prototype P4 — NEURAL AURA.
 * NOTE: Deliberately omits fragment `precision mediump float;` so vertex & fragment
 * shaders share Three.js default `highp` uniform precision with zero WebGL validation warnings.
 */

/* 1. Variable-Density Dissolving Profile Wireframe (Cyan/Sapphire + subtle Cortex Amber/Violet) */
export const P4_SURFACE_EDGE_VERT = /* glsl */ `
  attribute float aSalience;
  attribute float aDissolve;
  attribute float aCortex;
  attribute float aMouth;
  attribute float aSeed;

  uniform float uTime;
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uError;
  uniform float uVisualEnergy;

  varying float vSalience;
  varying float vDissolve;
  varying float vCortex;
  varying float vMouth;
  varying float vPulse;
  varying float vRim;
  varying float vY;
  varying float vZ;

  void main() {
    vec3 p = position;

    // Gentle weightless breathing
    float breathe = sin(uTime * 1.1 + p.y * 1.9) * 0.0055;
    p += normalize(vec3(p.x, p.y * 0.45, p.z + 0.001)) * breathe;

    // Posterior gentle shimmer loosening subtly as geometry dissolves toward negative space
    float rearDrift = aDissolve * (1.0 - uListen * 0.72) * 0.022;
    p.z -= sin(uTime * 0.9 + aSeed * 12.566) * rearDrift;
    p.y += cos(uTime * 0.7 + aSeed * 9.42) * rearDrift * 0.55;

    // LISTENING: neural geometry tightens smoothly inward with calm attentive poise
    p *= (1.0 - uListen * 0.024 * (0.5 + 0.5 * sin(uTime * 3.0 - length(p) * 3.0)));

    // THINKING: fine geometric reorganization pulse sweeping through upper cortex
    float reorg = smoothstep(0.58, 1.0, sin(p.y * 5.2 - uTime * 4.2 + aSeed * 6.2831));
    p += normalize(vec3(p.x, p.y * 0.35, p.z + 0.001)) * reorg * uThink * 0.018 * (0.4 + aCortex * 0.6);

    // SPEAKING: delicate simulated/live vocal wave contour modulation along sculpted lips
    float vocalOsc = sin(uTime * 11.4 + p.x * 7.5) * 0.55 + cos(uTime * 15.6 - p.y * 8.0) * 0.45;
    p.y -= aMouth * uSpeak * (0.036 + uVisualEnergy * 0.045) * max(0.0, 0.5 + 0.5 * vocalOsc);
    p.z += aMouth * uSpeak * (0.016 + uVisualEnergy * 0.022) * vocalOsc;

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    vec3 viewDir = normalize(-mvPos.xyz);
    vec3 approxN = normalize(normalMatrix * normalize(vec3(p.x, p.y * 0.52, p.z + 0.10)));
    vRim = pow(1.0 - abs(dot(viewDir, approxN)), 1.5);

    // Traveling optical impulses racing continuously along neural topology
    float waveUp = smoothstep(0.66, 1.0, sin(p.y * 5.0 - uTime * (1.7 + uThink * 3.8) + p.z * 2.8));
    float waveRadial = smoothstep(0.74, 1.0, sin(length(p.xy - vec2(0.0, 0.22)) * 6.5 - uTime * (2.2 + uSpeak * 4.2)));
    vPulse = max(waveUp * (0.30 + uThink * 0.95), waveRadial * (0.22 + uSpeak * 0.85 + uListen * 0.58));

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
  uniform float uOpacityScale;

  varying float vSalience;
  varying float vDissolve;
  varying float vCortex;
  varying float vMouth;
  varying float vPulse;
  varying float vRim;
  varying float vY;
  varying float vZ;

  void main() {
    // Dominant palette: deep midnight sapphire -> luminous electric cyan -> crystalline ice-white profile rim
    vec3 colDeepSapph = vec3(0.03, 0.16, 0.62);
    vec3 colSapphire  = vec3(0.05, 0.34, 0.88);
    vec3 colCyan      = vec3(0.02, 0.87, 1.00);
    vec3 colIceWhite  = vec3(0.84, 0.98, 1.00);
    // Restrained secondary accents: deep violet depth, crisp amber-gold cortex spark, soft rose vocal glow
    vec3 colViolet    = vec3(0.44, 0.24, 0.92);
    vec3 colAmber     = vec3(1.00, 0.72, 0.24);
    vec3 colRose      = vec3(0.95, 0.40, 0.70);
    vec3 colCoral     = vec3(0.98, 0.44, 0.46);

    // Stronger volumetric 3D depth falloff: deep recessed sapphire back -> luminous cyan sculptural front
    float front = smoothstep(-0.78, 0.78, vZ);
    vec3 col = mix(colDeepSapph, colSapphire, smoothstep(-0.85, 0.15, vZ));
    col = mix(col, colCyan, front * 0.84 + vSalience * 0.30);
    col = mix(col, colViolet, (1.0 - front) * 0.46 + vDissolve * 0.24 + uThink * 0.18);

    // Restrained warm golden-amber shimmer localized inside cognitive cortex firing impulses
    float amberSignal = vCortex * smoothstep(0.35, 1.0, vPulse) * (0.34 + uThink * 0.74) * (1.0 - uListen * 0.70);
    col = mix(col, colAmber, clamp(amberSignal, 0.0, 0.72));

    // Whisper of rose-pink vocal warmth around sculpted lips during speaking
    float roseSignal = vMouth * (0.16 + uSpeak * 0.56);
    col = mix(col, colRose, clamp(roseSignal, 0.0, 0.46));

    // Crystalline white-cyan edge highlight carving the delicate feminine facial silhouette
    float profileEdge = smoothstep(0.38, 0.94, vRim) * front;
    col = mix(col, colIceWhite, clamp(profileEdge * 0.72 + vPulse * 0.34, 0.0, 0.86));

    // Restrained warm coral signal in ERROR state
    col = mix(col, colCoral, uError * 0.88);

    // Lower collarbone & far posterior dissolve organically into obsidian negative space
    float bottomFade = smoothstep(-1.86, -1.26, vY);
    float rearFade = 1.0 - smoothstep(0.42, 1.0, vDissolve) * (0.64 - uListen * 0.26);
    float alpha = (0.09 + front * 0.23 + vSalience * 0.15 + profileEdge * 0.38 + vPulse * 0.24);
    alpha *= (1.0 + uListen * 0.20 + uThink * 0.22 + uSpeak * 0.24);
    alpha *= bottomFade * rearFade * uOpacityScale;

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.86));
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
  uniform float uIsAmber;

  varying float vAlong;
  varying float vPulse;
  varying float vY;

  void main() {
    vec3 p = position;
    // Gentle inward focus during LISTENING
    p *= (1.0 - uListen * 0.045);

    // High-speed localized synaptic action-potential pulse firing along each chord!
    float speed = mix(2.0, 3.0, uIsAmber) + uThink * 4.6 + uSpeak * 2.8;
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
    // In LISTENING, amber softly cools toward attentive electric cyan; in THINKING amber ignites brightly!
    float amberMix = uIsAmber * (1.0 - uListen * 0.60);
    vec3 col = mix(baseCyan, baseAmber, amberMix);
    col = mix(col, colCoral, uError * 0.90);

    float edgeFade = sin(vAlong * 3.14159);
    float bottomFade = smoothstep(-1.82, -1.22, vY);
    float stateBoost = mix(1.0 + uListen * 0.35 + uSpeak * 0.25, 0.82 + uThink * 0.92 + uSpeak * 0.28, uIsAmber);
    float alpha = (0.11 + vPulse * 0.70) * (0.30 + edgeFade * 0.70) * bottomFade * uOpacityScale * stateBoost;

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.90));
  }
`;

/* 3. Dissolving & Reforming Cosmic Surface Cloud (Cyan / Sapphire / Violet / Warm Amber Sparks) */
export const P4_CLOUD_VERT = /* glsl */ `
  attribute vec3 aDrift;
  attribute float aDissolve;
  attribute float aCortex;
  attribute float aRole;
  attribute float aMouth;
  attribute float aSeed;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uVisualEnergy;

  varying float vRole;
  varying float vSpark;
  varying float vCortex;
  varying float vDissolveFade;
  varying float vY;

  void main() {
    vec3 p = position;

    // Continuous organic dissolve -> drift -> fade -> reform cycle along posterior/outer space!
    float cycleSpeed = 0.22 + uThink * 0.24 + uSpeak * 0.16;
    float phase = fract(aSeed + uTime * cycleSpeed);
    // Smooth arc peaking mid-drift and reforming cleanly back into the entity silhouette
    float travel = pow(phase, 1.35) * aDissolve * (1.0 - uListen * 0.76);
    float reach = 0.72 + aSeed * 0.85;

    // Gentle fluid curl perpendicular to drift
    vec3 curl = vec3(
      sin(uTime * 0.85 + aSeed * 21.0 + p.y * 2.5),
      cos(uTime * 0.72 + aSeed * 17.0 + p.x * 2.2),
      sin(uTime * 0.64 + aSeed * 13.0)
    ) * (0.045 + travel * 0.14);

    p += aDrift * (travel * reach) + curl * (0.35 + aDissolve * 0.65);

    // LISTENING: particles draw tightly inward toward silhouette core
    p *= (1.0 - uListen * 0.045);

    // SPEAKING: subtle vocal shimmer
    p.z += aMouth * uSpeak * (0.032 + uVisualEnergy * 0.04) * sin(uTime * 11.5 + p.x * 8.5);

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPos;

    // Smooth fade out at end of posterior dissolve arc & crisp fade back in on reform
    float arcAlpha = 1.0 - smoothstep(0.68, 1.0, phase) * aDissolve * (1.0 - uListen * 0.7);
    float reformIn = mix(1.0, smoothstep(0.0, 0.12, phase), aDissolve);
    vDissolveFade = arcAlpha * reformIn;

    // Progressive synaptic activation sparkle
    float tw = 0.52 + 0.48 * sin(uTime * (1.5 + aSeed * 2.4) + aSeed * 24.0);
    float thinkWave = smoothstep(0.62, 1.0, sin(p.y * 4.8 - uTime * (2.2 + uThink * 4.6) + aSeed * 5.0));
    vSpark = tw * 0.62 + thinkWave * (0.38 + uThink * 0.95 + uSpeak * 0.70);

    // Restrained variable sizes: tiny jewel pinpricks on profile + occasional radiant amber/cyan hubs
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

    // Crisp 4-point starlight glint + clean soft halo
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

    // 72% cyan/sapphire, 14% restrained violet/rose, 14% warm amber synaptic sparks!
    vec3 col = mix(colBlue, colCyan, smoothstep(0.15, 0.65, vRole));
    if (vRole > 0.72 && vRole <= 0.86) {
      col = mix(colViolet, colRose, smoothstep(0.76, 0.86, vRole) * (0.45 + uSpeak * 0.5));
    } else if (vRole > 0.86) {
      col = mix(colAmber, colCyan, uListen * 0.55);
    }
    // Thinking boosts golden-amber brilliance inside the frontal cognitive cortex
    col = mix(col, colAmber, vCortex * uThink * 0.48);
    col = mix(col, colWhite, core * 0.82);
    col = mix(col, colCoral, uError * 0.90);

    float bottomFade = smoothstep(-1.86, -1.25, vY);
    float alpha = shape * (0.34 + vSpark * 0.46) * vDissolveFade * bottomFade;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.96));
  }
`;

/* 4. Sweeping Flowing Neural Filaments Extending Into Surrounding Negative Space */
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

    float tail = pow(aAlong, 1.65);
    float speed = 0.95 + uThink * 1.35 + uSpeak * (1.45 + uVisualEnergy * 0.9);
    // Dual-harmonic organic fluid ribbon sway (graceful silk-like cosmic drift, never rigid!)
    float swayY =
      (sin(uTime * speed - aAlong * 5.2 + aStrand * 6.2831) * 0.72 +
       sin(uTime * (speed * 1.65) - aAlong * 9.5 + aStrand * 13.4) * 0.28) *
      (0.12 + uSpeak * 0.075) *
      tail;
    float swayZ =
      (cos(uTime * (speed * 0.76) - aAlong * 4.4 + aStrand * 8.4) * 0.75 +
       cos(uTime * (speed * 1.35) - aAlong * 8.1 + aStrand * 4.9) * 0.25) *
      0.095 *
      tail;

    // LISTENING: streams gently draw closer toward the feminine silhouette
    p.z += uListen * 0.42 * tail;
    p.y += swayY;
    p.x += swayZ * 0.68;

    // Crisp traveling photon beads gliding smoothly out from occiput & neck into deep space
    float photonFreq = 11.5 + aIsAmber * 3.2;
    float photonSpeed = 2.3 + uThink * 3.8 + uSpeak * 3.4;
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
    float alpha = fadeIn * fadeOut * (0.22 + vPulse * 0.54) * (1.0 + uThink * 0.25 + uSpeak * 0.20);

    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.88));
  }
`;

/* 5. Cinematic Soft Depth-of-Field Bokeh Orbs (Cyan & Restrained Warm Amber — Ref Image 1) */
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
    // Gently pull closer in LISTENING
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

    // Authentic soft cinematic optical bokeh disc with gentle luminous lens halo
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

/* 6. Whisper-Subtle Dark Hollow Fresnel Veil (zero solid skin/bust appearance) */
export const P4_HOLLOW_VEIL_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  varying float vY;
  varying float vZ;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mvPos.xyz);
    vY = position.y;
    vZ = position.z;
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
    // Purely recedes rear lines & kisses the crisp profile silhouette — never solid!
    float alpha = (0.04 + fresnel * 0.16 * (0.45 + front * 0.55)) * bottomFade;
    gl_FragColor = vec4(col, alpha);
  }
`;
