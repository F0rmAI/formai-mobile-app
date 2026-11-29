/**
 * Typed route parameters for the mobile navigators.
 *
 * @author Carlos
 * @packageDocumentation
 */

import type { NavigatorScreenParams } from '@react-navigation/native';

/** Top-level authentication and client routes. */
export type RootStackParamList = {
  Welcome: undefined;
  /**
   * `activatedEmail`: prefilled after activation; `sessionNotPersisted`: its automatic sign-in lost the cookie.
   * `passwordUpdated`: set after password reset; `email` optionally prefills the address.
   */
  SignIn:
    | {
        activatedEmail?: string;
        sessionNotPersisted?: boolean;
        passwordUpdated?: boolean;
        email?: string;
      }
    | undefined;
  /** `codeRejected`: the code expired during password entry. */
  ActivationCode: { codeRejected?: boolean } | undefined;
  ActivationPassword: { activationCode: string };
  /** `renewal`: another reset link is needed. */
  ForgotPassword: { email?: string; renewal?: boolean } | undefined;
  PasswordResetSent: { email: string; renewal?: boolean };
  /** `token`: supplied by the password-reset link. */
  ResetPassword: { token?: string } | undefined;
  Main: NavigatorScreenParams<MainTabParamList> | undefined;
  /** Manual selection or correction of a recognition attempt. */
  MachineSelection: { attemptId?: string } | undefined;
  /** Published guide and optional saved-correction notice. */
  MachineGuide: { machineId: string; corrected?: boolean };
  Routine: undefined;
  RoutineDay: { order: number };
  WorkoutSummary: { sessionId: string };
  WorkoutHistory: { from?: string; to?: string } | undefined;
  WorkoutDetail: { sessionId: string };
  Reminders: undefined;
};

/** Main client tabs. */
export type MainTabParamList = {
  Today: undefined;
  Scan: undefined;
  Progress: undefined;
  Profile: undefined;
};
