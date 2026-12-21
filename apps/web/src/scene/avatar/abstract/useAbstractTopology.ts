import { useEffect, useState } from 'react';

export interface AbstractTopologyData {
  meta: {
    source: string;
    eyeLeft: [number, number, number];
    eyeRight: [number, number, number];
  };
  p1: {
    positions: number[];
    edges: number[];
    chords: number[];
    triangles: number[];
    salience: number[];
    mouthWeight: number[];
  };
  p2: {
    positions: number[];
    edges: number[];
    salience: number[];
    mouthWeight: number[];
  };
  p3: {
    streamlines: number[][];
    meridians: number[][];
    cloud: number[];
    cloudSalience: number[];
    cloudMouth: number[];
  };
}

const TOPOLOGY_URL = '/models/abir-abstract-topology-cc0.json';

let cachedTopology: AbstractTopologyData | null = null;
let inflightPromise: Promise<AbstractTopologyData> | null = null;

export function preloadAbstractTopology(): Promise<AbstractTopologyData> {
  if (cachedTopology) return Promise.resolve(cachedTopology);
  if (!inflightPromise) {
    inflightPromise = fetch(TOPOLOGY_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to fetch abstract topology (${res.status})`);
        return res.json() as Promise<AbstractTopologyData>;
      })
      .then((data) => {
        cachedTopology = data;
        return data;
      })
      .catch((err) => {
        inflightPromise = null;
        throw err;
      });
  }
  return inflightPromise;
}

/**
 * Loads and caches the pure CC0 geometric topology dataset shared across all 3
 * Feminine Abstract Digital Intelligence prototypes (P1, P2, P3).
 */
export function useAbstractTopology(): AbstractTopologyData | null {
  const [data, setData] = useState<AbstractTopologyData | null>(cachedTopology);

  useEffect(() => {
    if (cachedTopology) {
      setData(cachedTopology);
      return;
    }
    let active = true;
    preloadAbstractTopology()
      .then((loaded) => {
        if (active) setData(loaded);
      })
      .catch((err) => {
        console.error('[AbstractTopology]', err);
      });
    return () => {
      active = false;
    };
  }, []);

  return data;
}
