/**
 * Published machine catalog and recognition resources.
 *
 * @author G0nz4loQu3dena
 * @packageDocumentation
 */

/** Machine available for client selection. */
export interface RecognizableMachine {
  /** Catalog identifier. */ machineId: string;
  /** Published name. */ name: string;
  /** Muscle group label. */ muscleGroup: string;
  /** Catalog recognition stability. */ stability: 'STABLE' | 'UNSTABLE';
}

/** Ranked recognition candidate. */
export interface RecognitionCandidate {
  /** Catalog identifier. */ machineId: string;
  /** Published name. */ machineName: string;
  /** Model probability, from zero to one. */ confidence: number;
}

/** Recognition outcome returned by the API. */
export interface RecognitionAttempt {
  /** Attempt identifier used for feedback. */ id: string;
  /** Model or selection outcome. */ result:
    | 'RECOGNIZED'
    | 'UNCERTAIN'
    | 'FAILED'
    | 'MANUALLY_SELECTED';
  /** Best machine, when available. */ machineId?: string | null;
  /** Best machine name, when available. */ machineName?: string | null;
  /** Best probability, when available. */ confidence?: number | null;
  /** Whether the model needs client feedback. */ uncertain: boolean;
  /** Ranked alternatives. */ candidates: RecognitionCandidate[];
  /** Server timestamp. */ attemptedAt: string;
}

/** Reviewed guide for a published machine. */
export interface UsageGuide {
  /** Catalog identifier. */ machineId: string;
  /** Playable animation URL. */ animationUrl: string;
  /** Animation duration in seconds. */ animationSeconds: number;
  /** Reviewed instructions in order. */ keySteps: {
    /** Instruction copy. */ text: string;
    /** Whether a trainer must supervise this step. */ requiresSupervision: boolean;
  }[];
  /** Reviewed common mistakes. */ commonMistakes: string[];
  /** Whether an administrator reviewed the published instructions. */ reviewed: boolean;
  /** Review timestamp, null until review. */ reviewedAt: string | null;
}

/** Client display model enriched with labels from the published catalog. */
export interface MachineGuide extends UsageGuide {
  /** Machine name resolved from RecognizableMachineResource, never from the guide DTO. */ machineName: string;
  /** Muscle group resolved from RecognizableMachineResource. */ muscleGroup: string;
}

/** Temporary JPEG selected on the device, never stored in application state beyond the scan. */
export interface MachinePhoto {
  /** Native file URI. */ uri: string;
  /** Multipart filename. */ name: string;
  /** JPEG content type. */ type: 'image/jpeg';
}
