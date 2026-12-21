import type { InterviewPlan, TurnAction, TurnControllerResponse } from '../types';

export const MAX_FOLLOW_UPS_PER_STAGE = 2;
export const MAX_REVERSE_QUESTIONS = 5;
export const MAX_INTERVIEW_TURNS = 16;

export interface InterviewState {
  currentStageIndex: number;
  followUpCount: number;
  turnCount: number;
  isEnded: boolean;
}

export function createInitialInterviewState(): InterviewState {
  return {
    currentStageIndex: 0,
    followUpCount: 0,
    turnCount: 0,
    isEnded: false,
  };
}

export function isReverseQuestionStage(plan: InterviewPlan, stageIndex: number): boolean {
  const stage = plan.stages[stageIndex];
  if (!stage) return false;
  const idLower = stage.id.toLowerCase();
  return (
    idLower.includes('reverse') ||
    idLower.includes('gyaku') ||
    stage.title.includes('逆質問')
  );
}

/**
 * Checks whether hard constraints should be injected into the prompt BEFORE calling the LLM.
 */
export function getTurnConstraints(state: InterviewState, plan: InterviewPlan) {
  const nextTurnCount = state.turnCount + 1;
  const lastStageIdx = Math.max(0, plan.stages.length - 1);
  const inReverseStage = isReverseQuestionStage(plan, state.currentStageIndex);
  const maxFollowUps = inReverseStage ? MAX_REVERSE_QUESTIONS : MAX_FOLLOW_UPS_PER_STAGE;

  const forceEnd = nextTurnCount >= MAX_INTERVIEW_TURNS || state.currentStageIndex >= lastStageIdx;
  const forceNextStage = !forceEnd && state.followUpCount >= maxFollowUps;

  return {
    nextTurnCount,
    forceNextStage,
    forceEnd,
    inReverseStage,
  };
}

/**
 * Hard-coded State Machine guardrails applied AFTER receiving the LLM's TurnControllerResponse.
 * Prevents infinite follow-up loops while allowing multiple candidate questions during reverse_question.
 */
export function applyStateMachineTransition(
  state: InterviewState,
  llmResponse: TurnControllerResponse,
  plan: InterviewPlan
): { nextState: InterviewState; effectiveAction: TurnAction } {
  const lastStageIdx = Math.max(0, plan.stages.length - 1);
  const nextTurnCount = state.turnCount + 1;
  const inReverseStage = isReverseQuestionStage(plan, state.currentStageIndex);
  const maxFollowUps = inReverseStage ? MAX_REVERSE_QUESTIONS : MAX_FOLLOW_UPS_PER_STAGE;

  // Hard cap: max turns reached or LLM explicitly ends interview
  if (llmResponse.action === 'end_interview' || nextTurnCount >= MAX_INTERVIEW_TURNS) {
    return {
      effectiveAction: 'end_interview',
      nextState: {
        currentStageIndex: lastStageIdx,
        followUpCount: 0,
        turnCount: nextTurnCount,
        isEnded: true,
      },
    };
  }

  // Hard cap: max follow-ups per stage reached -> force move to next stage
  if (llmResponse.action === 'follow_up') {
    if (state.followUpCount >= maxFollowUps) {
      const forcedNextIdx = Math.min(state.currentStageIndex + 1, lastStageIdx);
      const reachedEnd = forcedNextIdx >= lastStageIdx && state.currentStageIndex >= lastStageIdx;
      return {
        effectiveAction: reachedEnd ? 'end_interview' : 'next_stage',
        nextState: {
          currentStageIndex: forcedNextIdx,
          followUpCount: 0,
          turnCount: nextTurnCount,
          isEnded: reachedEnd,
        },
      };
    }

    return {
      effectiveAction: 'follow_up',
      nextState: {
        currentStageIndex: state.currentStageIndex,
        followUpCount: state.followUpCount + 1,
        turnCount: nextTurnCount,
        isEnded: false,
      },
    };
  }

  // action === 'next_stage'
  const clampedNext = Math.max(
    state.currentStageIndex + 1,
    Math.min(llmResponse.next_stage_index, lastStageIdx)
  );

  // If we were already on the closing stage, end the interview
  if (state.currentStageIndex >= lastStageIdx) {
    return {
      effectiveAction: 'end_interview',
      nextState: {
        currentStageIndex: lastStageIdx,
        followUpCount: 0,
        turnCount: nextTurnCount,
        isEnded: true,
      },
    };
  }

  return {
    effectiveAction: 'next_stage',
    nextState: {
      currentStageIndex: clampedNext,
      followUpCount: 0,
      turnCount: nextTurnCount,
      isEnded: false,
    },
  };
}
