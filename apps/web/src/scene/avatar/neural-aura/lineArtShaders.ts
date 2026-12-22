/**
 * Milestone C8 — Pure Holographic Line-Art Neural Aura GPU Shaders (WebGL 2).
 *
 * Renders 100% pure luminous line-art curves via screen-space anti-aliased multi-band
 * glow ribbons (bypassing ANGLE/WebGL's 1px GL_LINES cap with zero UnrealBloomPass overhead):
 * - ZERO polygon wireframe triangles
 * - ZERO solid skin surfaces
 * - ZERO solid eyeballs or opaque sclera
 * - ZERO solid lips, teeth, or filled mouth cavities
 *
 * Notice: Deliberately omits fragment `precision mediump float;` so vertex & fragment
 * shaders share Three.js default `highp` uniform precision with zero GLSL warnings.
 */

export const LINEART_RIBBON_VERT = /* glsl */ `
  attribute vec3 aPrev;
  attribute vec3 aNext;
  attribute float aSide;
  attribute float aAlong;
  attribute float aHalfWidth;
  attribute float aOpacity;
  attribute float aCoreRatio;
  attribute float aMidBoost;
  attribute float aHaloBoost;
  attribute float aMinEnd;
  attribute float aPulseSpeed;
  attribute float aPulseSeed;
  attribute float aRole;

  uniform vec2 uResolution;
  uniform float uPixelRatio;

  varying float vSide;
  varying float vAlong;
  varying float vOpacity;
  varying float vCoreRatio;
  varying float vMidBoost;
  varying float vHaloBoost;
  varying float vMinEnd;
  varying float vPulseSpeed;
  varying float vPulseSeed;
  varying float vRole;

  void main() {
    vec4 clipC = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    vec4 clipP = projectionMatrix * modelViewMatrix * vec4(aPrev, 1.0);
    vec4 clipN = projectionMatrix * modelViewMatrix * vec4(aNext, 1.0);

    vec2 halfRes = max(uResolution * 0.5, vec2(1.0));
    vec2 pxC = (clipC.xy / max(clipC.w, 0.0001)) * halfRes;
    vec2 pxP = (clipP.xy / max(clipP.w, 0.0001)) * halfRes;
    vec2 pxN = (clipN.xy / max(clipN.w, 0.0001)) * halfRes;

    vec2 d1 = pxC - pxP;
    vec2 d2 = pxN - pxC;
    float l1 = length(d1);
    float l2 = length(d2);

    vec2 dir;
    if (l1 < 0.001 && l2 < 0.001) {
      dir = vec2(1.0, 0.0);
    } else if (l1 < 0.001) {
      dir = d2 / l2;
    } else if (l2 < 0.001) {
      dir = d1 / l1;
    } else {
      vec2 t1 = d1 / l1;
      vec2 t2 = d2 / l2;
      vec2 avg = t1 + t2;
      dir = length(avg) > 0.001 ? normalize(avg) : t2;
    }

    vec2 perp = vec2(-dir.y, dir.x);
    vec2 offsetNdc = (perp * aSide * aHalfWidth * uPixelRatio) / halfRes;
    clipC.xy += offsetNdc * clipC.w;

    gl_Position = clipC;

    vSide = aSide;
    vAlong = aAlong;
    vOpacity = aOpacity;
    vCoreRatio = aCoreRatio;
    vMidBoost = aMidBoost;
    vHaloBoost = aHaloBoost;
    vMinEnd = aMinEnd;
    vPulseSpeed = aPulseSpeed;
    vPulseSeed = aPulseSeed;
    vRole = aRole;
  }
`;

export const LINEART_RIBBON_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uError;
  uniform float uEnergy;

  varying float vSide;
  varying float vAlong;
  varying float vOpacity;
  varying float vCoreRatio;
  varying float vMidBoost;
  varying float vHaloBoost;
  varying float vMinEnd;
  varying float vPulseSpeed;
  varying float vPulseSeed;
  varying float vRole;

  void main() {
    float d = abs(vSide);
    if (d > 1.0) discard;

    // Smooth three-band optical silk falloff: crisp centerline core + electric cyan bloom + sapphire halo
    float core = exp(-pow(d / max(vCoreRatio, 0.06), 2.1));
    float mid  = exp(-pow(d / 0.44, 2.0)) * vMidBoost;
    float halo = exp(-pow(d / 0.84, 2.0)) * vHaloBoost;

    // Silky endpoint tapering (fades gracefully at start/end points — zero abrupt wire ends!)
    float bell = pow(max(sin(vAlong * 3.14159265), 0.0), 0.56);
    float taper = mix(vMinEnd, 1.0, bell);

    // Subtle light impulse traveling smoothly along selected contours & neural filaments
    float pulse = 0.0;
    if (vPulseSpeed > 0.01) {
      float speed = vPulseSpeed * (1.0 + uThink * 1.15 + uSpeak * uEnergy * 0.72);
      float phase = fract(uTime * speed + vPulseSeed);
      float dist = abs(vAlong - phase);
      pulse = exp(-pow(dist / 0.085, 2.0)) * (0.44 + uThink * 0.46 + uSpeak * uEnergy * 0.36);
    }

    // Role accents: 0 = topographic contour, 1 = hero silhouette/nose/brow/eye, 2 = lips, 3 = neural filament
    float isLip = step(1.5, vRole) * step(vRole, 2.5);
    float isFilament = step(2.5, vRole);

    vec3 cHalo = vec3(0.04, 0.44, 0.98);
    vec3 cMid  = vec3(0.11, 0.80, 1.00);
    vec3 cCore = vec3(0.76, 0.98, 1.00);

    // Subtle deeper cobalt for fine topographic contours so hero features stand out cleanly
    float isContour = step(vRole, 0.5);
    cCore = mix(cCore, vec3(0.28, 0.78, 1.00), isContour * 0.55);
    cCore = mix(cCore, vec3(0.32, 0.82, 1.00), isFilament * 0.45);

    // State color modulation (restrained, refined, never neon-garish)
    cHalo = mix(cHalo, vec3(0.40, 0.28, 0.96), uThink * 0.46);
    cMid  = mix(cMid,  vec3(0.54, 0.46, 1.00), uThink * 0.28);
    cCore = mix(cCore, vec3(0.84, 0.99, 1.00), uListen * 0.14);

    // Restrained warm rose-coral signal in ERROR state
    cHalo = mix(cHalo, vec3(0.84, 0.26, 0.36), uError * 0.86);
    cMid  = mix(cMid,  vec3(0.96, 0.44, 0.52), uError * 0.86);
    cCore = mix(cCore, vec3(1.00, 0.80, 0.85), uError * 0.84);

    // Gentle real-audio vocal luminosity on lips & trailing filaments during SPEAKING
    float stateGain =
      1.0
      + isLip * uSpeak * uEnergy * 0.16
      + isFilament * (uSpeak * uEnergy * 0.36 + uThink * 0.22 + uListen * 0.14);

    vec3 col =
      cHalo * halo +
      cMid * mid +
      cCore * (core + pulse * 0.78 * exp(-pow(d / 0.32, 2.0)));

    float outAlpha = clamp(vOpacity * taper * stateGain, 0.0, 1.0);
    if (outAlpha * (core + mid + halo + pulse) < 0.004) discard;

    // Under AdditiveBlending: srcRGB * srcAlpha adds cleanly into obsidian space
    gl_FragColor = vec4(col, outAlpha);
  }
`;

/**
 * Pure Line-Art Hollow Iris & Pupil Shader (WebGL 2):
 * - ZERO solid eyeball! ZERO opaque sclera fill!
 * - Renders ONLY delicate hollow concentric luminous iris & pupil curves + tiny pinpoint spark,
 *   clipped smoothly by live upper-eyelid blink closure (`uBlink`).
 */
export const LINEART_IRIS_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const LINEART_IRIS_FRAG = /* glsl */ `
  uniform float uBlink;
  uniform float uListen;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uError;
  uniform vec2 uGaze;

  varying vec2 vUv;

  void main() {
    if (uBlink > 0.86) discard;
    vec2 p = (vUv - 0.5) * 2.0; // -1..+1 over eye aperture plane
    float rOuter = length(p);
    if (rOuter > 1.0) discard;

    // Pure transparent almond clip matching live curved eyelids (NO sclera fill!)
    float halfOpen = mix(0.46, 0.015, clamp(uBlink, 0.0, 1.0));
    float upperCurve = (1.0 - p.x * p.x * 0.78) * halfOpen + 0.02;
    float lowerCurve = -(1.0 - p.x * p.x * 0.80) * 0.47 - 0.01;
    if (p.y > upperCurve || p.y < lowerCurve) discard;

    float lidFeather =
      smoothstep(0.0, 0.08, upperCurve - p.y) *
      smoothstep(0.0, 0.08, p.y - lowerCurve);
    float eyeFade = max(0.0, 1.0 - uBlink * 1.25) * lidFeather;

    // Gentle forward gaze shift (iris sits slightly high so upper lid naturally kisses its top rim)
    vec2 ip = p - vec2(uGaze.x * 6.8, uGaze.y * 6.8 + 0.075);
    float r = length(ip);

    // Pure line-art hollow concentric rings ONLY (zero filled iris or dark pupil disk!)
    float irisR = 0.55;
    float innerR = 0.37;
    float pupilR = 0.20;

    float outerHalo = exp(-pow((r - irisR) / 0.065, 2.0)) * 0.22;
    float outerLine = exp(-pow((r - irisR) / 0.022, 2.0)) * 0.66;
    float innerLine = exp(-pow((r - innerR) / 0.018, 2.0)) * 0.32;
    float pupilLine = exp(-pow((r - pupilR) / 0.020, 2.0)) * 0.54;
    float spark = exp(-pow(length(ip - vec2(-0.15, 0.12)) / 0.045, 2.0)) * 0.78;

    vec3 cCyan = vec3(0.45, 0.94, 1.00);
    vec3 cHalo = vec3(0.10, 0.72, 1.00);
    vec3 cCore = vec3(0.84, 0.99, 1.00);

    cCyan = mix(cCyan, vec3(0.62, 0.56, 1.00), uThink * 0.30);
    cCyan = mix(cCyan, vec3(0.98, 0.54, 0.62), uError * 0.84);
    cHalo = mix(cHalo, vec3(0.86, 0.34, 0.44), uError * 0.84);
    cCore = mix(cCore, vec3(1.00, 0.84, 0.88), uError * 0.82);

    vec3 col =
      cHalo * outerHalo +
      cCyan * (outerLine + innerLine) +
      cCore * (pupilLine + spark * (0.9 + uListen * 0.15 + uSpeak * 0.08));

    float energy = outerHalo + outerLine + innerLine + pupilLine + spark;
    if (energy * eyeFade < 0.005) discard;

    gl_FragColor = vec4(col, clamp(eyeFade, 0.0, 1.0));
  }
`;

/** Sparse jewel-like synaptic star-nodes accenting selected outer neural filaments */
export const LINEART_NODE_VERT = /* glsl */ `
  attribute float aSize;
  attribute float aSeed;
  attribute float aWarm;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uThink;
  uniform float uSpeak;
  uniform float uEnergy;

  varying float vTwinkle;
  varying float vWarm;

  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float tw = 0.52 + 0.48 * sin(uTime * (1.2 + aSeed * 1.4) + aSeed * 18.85);
    vTwinkle = tw * (0.72 + uThink * 0.24 + uSpeak * uEnergy * 0.22);
    vWarm = aWarm;

    gl_PointSize = aSize * uPixelRatio * (115.0 / max(-mvPos.z, 1.4)) * (0.9 + tw * 0.16);
  }
`;

export const LINEART_NODE_FRAG = /* glsl */ `
  uniform float uError;
  uniform float uListen;

  varying float vTwinkle;
  varying float vWarm;

  void main() {
    vec2 d = gl_PointCoord - vec2(0.5);
    float r = length(d);
    if (r > 0.5) discard;

    float core = exp(-r * r * 48.0);
    float halo = exp(-r * r * 10.5) * 0.36;
    float shape = core + halo;

    vec3 cCyan = vec3(0.46, 0.94, 1.00);
    vec3 cWarm = vec3(1.00, 0.78, 0.36);
    vec3 cCoral = vec3(0.98, 0.48, 0.54);

    vec3 col = mix(cCyan, cWarm, vWarm * (1.0 - uListen * 0.65) * 0.62);
    col = mix(col, vec3(0.95, 1.00, 1.00), core * 0.68);
    col = mix(col, cCoral, uError * 0.88);

    gl_FragColor = vec4(col, clamp(shape * vTwinkle, 0.0, 0.92));
  }
`;
