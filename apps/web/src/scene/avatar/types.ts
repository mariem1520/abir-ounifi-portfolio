import type { AssistantState } from '../../store/usePortfolioStore';

/**
 * Standard Apple ARKit 52 / Oculus viseme subset used by realistic digital human GLB rigs
 * (e.g. Avaturn, Character Creator 4, Blender Rigify + ARKit blendshape exports).
 * Both the Milestone 2 temporary procedural representation and future GLB avatars bind to this interface.
 */
export type ARKitBlendshapeName =
  | 'eyeBlinkLeft'
  | 'eyeBlinkRight'
  | 'eyeLookUpLeft'
  | 'eyeLookUpRight'
  | 'eyeLookDownLeft'
  | 'eyeLookDownRight'
  | 'eyeLookInLeft'
  | 'eyeLookOutLeft'
  | 'eyeLookInRight'
  | 'eyeLookOutRight'
  | 'browInnerUp'
  | 'browOuterUpLeft'
  | 'browOuterUpRight'
  | 'mouthSmileLeft'
  | 'mouthSmileRight'
  | 'jawOpen'
  | 'mouthFunnel'
  | 'mouthPucker'
  | 'mouthClose'
  | 'mouthStretchLeft'
  | 'mouthStretchRight';

export type BlendshapeWeights = Partial<Record<ARKitBlendshapeName, number>>;

export interface AvatarTelemetryFrame {
  state: AssistantState;
  audioEnergy: number;
  gazeX: number;
  gazeY: number;
  blinkWeight: number;
  weights: BlendshapeWeights;
}

export interface AvatarAssetConfig {
  /**
   * 'procedural-prototype' uses our temporary high-craft scientific 3D visual assistant.
   * Switching to 'glb-arkit' and providing a valid `modelUrl` loads a realistic ARKit GLB avatar
   * with zero changes to the UI, chat, or state controller.
   */
  mode: 'procedural-prototype' | 'glb-arkit';
  modelUrl: string | null;
  assistantName: string;
  assistantRole: string;
  personalityTraits: readonly string[];
}

export const AVATAR_CONFIG: AvatarAssetConfig = {
  mode: 'procedural-prototype',
  modelUrl: null, // Future drop-in path: '/models/abir-assistant-arkit.glb'
  assistantName: "Abir's AI Assistant",
  assistantRole: 'Biomedical Engineering Portfolio Guide',
  personalityTraits: ['intelligent', 'friendly', 'confident', 'professional'],
};
