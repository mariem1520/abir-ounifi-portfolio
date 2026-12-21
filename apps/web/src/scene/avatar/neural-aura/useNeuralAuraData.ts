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

const P4_DATA_URL = '/models/abir-p4-neural-aura-cc0.json';
const P4_MORPH_URL = '/models/abir-p4-speech-morphs-cc0.json';

let cachedP4Data: NeuralAuraGeometryData | null = null;
let inflightP4: Promise<NeuralAuraGeometryData> | null = null;

let cachedMorphData: NeuralAuraSpeechMorphData | null = null;
let inflightMorph: Promise<NeuralAuraSpeechMorphData> | null = null;

export function preloadNeuralAuraData(): Promise<NeuralAuraGeometryData> {
  if (cachedP4Data) return Promise.resolve(cachedP4Data);
  if (!inflightP4) {
    inflightP4 = fetch(P4_DATA_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to fetch P4 Neural Aura topology (${res.status})`);
        return res.json() as Promise<NeuralAuraGeometryData>;
      })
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
    inflightMorph = fetch(P4_MORPH_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to fetch P4 speech morphs (${res.status})`);
        return res.json() as Promise<NeuralAuraSpeechMorphData>;
      })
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
