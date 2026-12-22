import { useEffect, useState } from 'react';

export interface NeuralAuraGeometryData {
  meta: {
    source: string;
    eyeLeft: [number, number, number];
    eyeRight: [number, number, number];
  };
  surface: {
    positions: number[];
    edges: number[];
    triangles: number[];
    salience: number[];
    dissolve: number[];
    cortex: number[];
    mouthWeight: number[];
  };
  cyanChords: number[];
  amberChords: number[];
  cloud: {
    positions: number[];
    drift: number[];
    dissolve: number[];
    cortex: number[];
    role: number[];
    mouthWeight: number[];
  };
}

export interface NeuralAuraSpeechMorphData {
  meta: {
    source: string;
    surfaceVertexCount: number;
    cloudPointCount: number;
    shapes: string[];
  };
  surfaceSparse: {
    open: number[];
    round: number[];
    spread: number[];
    closed: number[];
  };
  cloudSparse: {
    open: number[];
    round: number[];
    spread: number[];
    closed: number[];
  };
  lipEdges: number[];
}

export interface FacialRigSpline {
  points: [number, number, number][];
  jaw?: [number, number, number][];
  aa?: [number, number, number][];
  oo?: [number, number, number][];
  ee?: [number, number, number][];
  fv?: [number, number, number][];
  mbp?: [number, number, number][];
  blink?: [number, number, number][];
  brow?: [number, number, number][];
}

export interface LineArtContourSpline extends FacialRigSpline {
  level: number;
  region: 'forehead' | 'cheek' | 'jaw';
}

export interface LineArtEyeSpec {
  center: [number, number, number];
  irisZ: number;
  irisRadius: number;
  pupilRadius: number;
}

export interface NeuralAuraLineArtData {
  meta: {
    name: string;
    source: string;
    license: string;
    contourCount: number;
    eyes: {
      left: LineArtEyeSpec;
      right: LineArtEyeSpec;
    };
  };
  contours: LineArtContourSpline[];
  hero: {
    leftUpperLid: FacialRigSpline;
    leftLowerLid: FacialRigSpline;
    leftCrease: FacialRigSpline;
    leftBrowMain: FacialRigSpline;
    leftBrowTop: FacialRigSpline;
    leftBrowLow: FacialRigSpline;
    rightUpperLid: FacialRigSpline;
    rightLowerLid: FacialRigSpline;
    rightCrease: FacialRigSpline;
    rightBrowMain: FacialRigSpline;
    rightBrowTop: FacialRigSpline;
    rightBrowLow: FacialRigSpline;
    noseTip: FacialRigSpline;
    leftNoseWall: FacialRigSpline;
    rightNoseWall: FacialRigSpline;
    leftNostril: FacialRigSpline;
    rightNostril: FacialRigSpline;
    upperLipOuter: FacialRigSpline;
    upperLipMid: FacialRigSpline;
    upperLipInner: FacialRigSpline;
    lowerLipInner: FacialRigSpline;
    lowerLipMid: FacialRigSpline;
    lowerLipOuter: FacialRigSpline;
    faceRim: FacialRigSpline;
    innerRim: FacialRigSpline;
  };
  leftLashes: FacialRigSpline[];
  rightLashes: FacialRigSpline[];
  crownStrands: { points: [number, number, number][]; weight: number }[];
  neckCurves: { points: [number, number, number][]; weight: number }[];
  filaments: { points: [number, number, number][]; seed: number; pulse: boolean }[];
  nodes: { p: [number, number, number]; r: number; seed: number; warm?: boolean }[];
}

const P4_DATA_URL = '/models/abir-p4-neural-aura-cc0.json';
const P4_MORPH_URL = '/models/abir-p4-speech-morphs-cc0.json';
const P4_LINEART_URL = '/models/abir-p4-lineart-c8-cc0.json';

let cachedP4Data: NeuralAuraGeometryData | null = null;
let inflightP4: Promise<NeuralAuraGeometryData> | null = null;

let cachedMorphData: NeuralAuraSpeechMorphData | null = null;
let inflightMorph: Promise<NeuralAuraSpeechMorphData> | null = null;

let cachedLineArtData: NeuralAuraLineArtData | null = null;
let inflightLineArt: Promise<NeuralAuraLineArtData> | null = null;

async function fetchJsonWithRetry<T>(url: string, label: string, attempts = 3): Promise<T> {
  let lastErr: unknown = null;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, { cache: 'default' });
      if (!res.ok) throw new Error(`Failed to fetch ${label} (${res.status})`);
      return (await res.json()) as T;
    } catch (err) {
      lastErr = err;
      if (i < attempts - 1) {
        await new Promise((r) => setTimeout(r, 250 * (i + 1)));
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(`Failed to load ${label}`);
}

export function preloadNeuralAuraData(): Promise<NeuralAuraGeometryData> {
  if (cachedP4Data) return Promise.resolve(cachedP4Data);
  if (!inflightP4) {
    inflightP4 = fetchJsonWithRetry<NeuralAuraGeometryData>(P4_DATA_URL, 'P4 Neural Aura topology')
      .then((json) => {
        cachedP4Data = json;
        return json;
      })
      .catch((err) => {
        inflightP4 = null;
        throw err;
      });
  }
  return inflightP4;
}

export function preloadNeuralAuraSpeechMorphs(): Promise<NeuralAuraSpeechMorphData> {
  if (cachedMorphData) return Promise.resolve(cachedMorphData);
  if (!inflightMorph) {
    inflightMorph = fetchJsonWithRetry<NeuralAuraSpeechMorphData>(P4_MORPH_URL, 'P4 speech morphs')
      .then((json) => {
        cachedMorphData = json;
        return json;
      })
      .catch((err) => {
        inflightMorph = null;
        throw err;
      });
  }
  return inflightMorph;
}

export function preloadNeuralAuraLineArt(): Promise<NeuralAuraLineArtData> {
  if (cachedLineArtData) return Promise.resolve(cachedLineArtData);
  if (!inflightLineArt) {
    inflightLineArt = fetchJsonWithRetry<NeuralAuraLineArtData>(P4_LINEART_URL, 'P4 pure line-art C8 geometry')
      .then((json) => {
        cachedLineArtData = json;
        return json;
      })
      .catch((err) => {
        inflightLineArt = null;
        throw err;
      });
  }
  return inflightLineArt;
}

/**
 * Loader for Milestone C8 Pure Holographic Line-Art Neural Aura (`abir-p4-lineart-c8-cc0.json`).
 * Shared identically by both Three.js WebGL 2 GPU glow ribbons and HD Canvas 2D fallback.
 */
export function useNeuralAuraLineArt(): NeuralAuraLineArtData | null {
  const [lineArt, setLineArt] = useState<NeuralAuraLineArtData | null>(cachedLineArtData);

  useEffect(() => {
    if (cachedLineArtData) {
      setLineArt(cachedLineArtData);
      return;
    }
    let mounted = true;
    preloadNeuralAuraLineArt()
      .then((loaded) => {
        if (mounted) setLineArt(loaded);
      })
      .catch((err) => {
        console.error('[NeuralAuraLineArt]', err);
      });
    return () => {
      mounted = false;
    };
  }, []);

  return lineArt;
}

/**
 * Isolated loader & cache exclusively for Prototype P4 — NEURAL AURA.
 * Keeps P4 data lifecycle completely decoupled from P1/P2/P3 (`useAbstractTopology`).
 */
export function useNeuralAuraData(): NeuralAuraGeometryData | null {
  const [data, setData] = useState<NeuralAuraGeometryData | null>(cachedP4Data);

  useEffect(() => {
    if (cachedP4Data) {
      setData(cachedP4Data);
      return;
    }
    let mounted = true;
    preloadNeuralAuraData()
      .then((loaded) => {
        if (mounted) setData(loaded);
      })
      .catch((err) => {
        console.error('[NeuralAuraData]', err);
      });
    return () => {
      mounted = false;
    };
  }, []);

  return data;
}

/**
 * Isolated loader for P4's additive CC0 speech viseme morph targets (`abir-p4-speech-morphs-cc0.json`).
 * Reversible and non-blocking: P4 renders identically at rest even before morphs arrive.
 */
export function useNeuralAuraSpeechMorphs(): NeuralAuraSpeechMorphData | null {
  const [morphs, setMorphs] = useState<NeuralAuraSpeechMorphData | null>(cachedMorphData);

  useEffect(() => {
    if (cachedMorphData) {
      setMorphs(cachedMorphData);
      return;
    }
    let mounted = true;
    preloadNeuralAuraSpeechMorphs()
      .then((loaded) => {
        if (mounted) setMorphs(loaded);
      })
      .catch((err) => {
        console.warn('[NeuralAuraSpeechMorphs]', err);
      });
    return () => {
      mounted = false;
    };
  }, []);

  return morphs;
}
