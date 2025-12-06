import { ServiceError } from '../errors';
import { validateId, validateStageUpdate } from '../validator';
import { Position } from '../../domain/models/Position';
import { Application } from '../../domain/models/Application';
import { Candidate } from '../../domain/models/Candidate';
import { InterviewStep } from '../../domain/models/InterviewStep';

const logDebug = (msg: string, meta?: unknown) => {
  const suffix = meta ? ` ${JSON.stringify(meta)}` : '';
  console.log(`[applicationService] ${msg}${suffix}`);
};

const guardValidation = (fn: () => void, code: string) => {
  try {
    fn();
  } catch (error: any) {
    throw new ServiceError(400, code, error?.message || 'Validación inválida');
  }
};

export const getCandidatesByPosition = async (positionId: number) => {
  logDebug('getCandidatesByPosition:start', { positionId });
  guardValidation(() => validateId('positionId', positionId), 'INVALID_POSITION_ID');

  const position = await Position.findBasic(positionId);
  if (!position) {
    logDebug('getCandidatesByPosition:position_not_found', { positionId });
    throw new ServiceError(404, 'POSITION_NOT_FOUND', 'La posición no existe');
  }

  const applications = await Application.findByPositionWithCandidate(positionId);
  logDebug('getCandidatesByPosition:applications_found', { count: applications.length });

  return applications.map((application) => {
    const scores = (application.interviews || [])
      .map((interview) => interview.score)
      .filter((score) => score !== null && score !== undefined) as number[];

    const averageScore = scores.length > 0 ? scores.reduce((acc, score) => acc + score, 0) / scores.length : null;

    return {
      applicationId: application.id,
      candidateId: application.candidateId,
      fullName: `${application.candidate.firstName} ${application.candidate.lastName}`,
      currentInterviewStepId: application.currentInterviewStep,
      currentInterviewStepName: application.interviewStep?.name,
      averageScore,
    };
  });
};

interface UpdateStageInput {
  candidateId: number;
  applicationId?: number;
  positionId?: number;
  interviewStepId: number;
}

export const updateCandidateInterviewStage = async (input: UpdateStageInput) => {
  logDebug('updateCandidateInterviewStage:start', input);
  guardValidation(() => validateStageUpdate(input), 'INVALID_STAGE_PAYLOAD');

  const { candidateId, applicationId, positionId, interviewStepId } = input;

  const candidate = await Candidate.findOne(candidateId);
  if (!candidate) {
    logDebug('updateCandidateInterviewStage:candidate_not_found', { candidateId });
    throw new ServiceError(404, 'CANDIDATE_NOT_FOUND', 'El candidato no existe');
  }

  const application = await Application.findActiveForCandidate({ candidateId, applicationId, positionId });
  if (!application) {
    logDebug('updateCandidateInterviewStage:application_not_found', { candidateId, applicationId, positionId });
    throw new ServiceError(404, 'APPLICATION_NOT_FOUND', 'No se encontró una postulación activa para el candidato');
  }
  logDebug('updateCandidateInterviewStage:application_found', {
    applicationId: application.id,
    positionId: application.positionId,
    interviewFlowId: application.position.interviewFlowId,
  });

  const interviewStep = await InterviewStep.findBasic(interviewStepId);
  if (!interviewStep) {
    logDebug('updateCandidateInterviewStage:step_not_found', { interviewStepId });
    throw new ServiceError(404, 'INTERVIEW_STEP_NOT_FOUND', 'La etapa de entrevista no existe');
  }

  if (application.position.interviewFlowId !== interviewStep.interviewFlowId) {
    logDebug('updateCandidateInterviewStage:flow_mismatch', {
      applicationFlow: application.position.interviewFlowId,
      stepFlow: interviewStep.interviewFlowId,
    });
    throw new ServiceError(
      400,
      'INTERVIEW_STEP_MISMATCH',
      'La etapa no pertenece al flujo de entrevistas de la posición'
    );
  }

  const updatedApplication = await Application.updateCurrentInterviewStep(application.id, interviewStepId);
  logDebug('updateCandidateInterviewStage:updated', {
    applicationId: updatedApplication.id,
    currentInterviewStepId: updatedApplication.currentInterviewStep,
  });

  return {
    id: updatedApplication.id,
    candidateId: updatedApplication.candidateId,
    positionId: updatedApplication.positionId,
    currentInterviewStepId: updatedApplication.currentInterviewStep,
  };
};

