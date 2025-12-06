import { getCandidatesByPosition, updateCandidateInterviewStage } from '../applicationService';
import { Position } from '../../../domain/models/Position';
import { Application } from '../../../domain/models/Application';
import { Candidate } from '../../../domain/models/Candidate';
import { InterviewStep } from '../../../domain/models/InterviewStep';
import { ServiceError } from '../../errors';

describe('getCandidatesByPosition', () => {
  const positionSpy = jest.spyOn(Position, 'findBasic');
  const findByPositionSpy = jest.spyOn(Application, 'findByPositionWithCandidate');

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('devuelve applications con promedio y sin promedio cuando no hay entrevistas', async () => {
    positionSpy.mockResolvedValue({ id: 1, interviewFlowId: 1 } as any);
    findByPositionSpy.mockResolvedValue([
      {
        id: 10,
        positionId: 1,
        candidateId: 5,
        applicationDate: new Date(),
        currentInterviewStep: 2,
        notes: null,
        candidate: { id: 5, firstName: 'Ana', lastName: 'Pérez' },
        interviewStep: { id: 2, name: 'Phone Screen' },
        interviews: [{ score: 3 }, { score: 5 }],
      },
      {
        id: 11,
        positionId: 1,
        candidateId: 6,
        applicationDate: new Date(),
        currentInterviewStep: 3,
        candidate: { id: 6, firstName: 'Luis', lastName: 'García' },
        interviewStep: null as any,
        interviews: [],
        notes: null,
      },
    ]);

    const result = await getCandidatesByPosition(1);

    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({
      applicationId: 10,
      candidateId: 5,
      fullName: 'Ana Pérez',
      currentInterviewStepId: 2,
      currentInterviewStepName: 'Phone Screen',
      averageScore: 4,
    });
    expect(result[1]).toMatchObject({
      applicationId: 11,
      candidateId: 6,
      fullName: 'Luis García',
      currentInterviewStepId: 3,
      currentInterviewStepName: undefined,
      averageScore: null,
    });
  });

  it('lanza error cuando la posición no existe', async () => {
    positionSpy.mockResolvedValue(null);

    await expect(getCandidatesByPosition(99)).rejects.toMatchObject({
      code: 'POSITION_NOT_FOUND',
      status: 404,
    });
  });
});

describe('updateCandidateInterviewStage', () => {
  const candidateSpy = jest.spyOn(Candidate, 'findOne');
  const applicationSpy = jest.spyOn(Application, 'findActiveForCandidate');
  const interviewStepSpy = jest.spyOn(InterviewStep, 'findBasic');
  const updateApplicationSpy = jest.spyOn(Application, 'updateCurrentInterviewStep');

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rechaza etapas que no pertenecen al flow de la posición', async () => {
    candidateSpy.mockResolvedValue({ id: 1 } as any);
    applicationSpy.mockResolvedValue({
      id: 20,
      candidateId: 1,
      positionId: 2,
      applicationDate: new Date(),
      currentInterviewStep: 3,
      notes: null,
      position: { id: 2, interviewFlowId: 10 },
    });
    interviewStepSpy.mockResolvedValue({ id: 99, interviewFlowId: 11, name: 'Cultural' } as any);

    await expect(
      updateCandidateInterviewStage({ candidateId: 1, applicationId: 20, interviewStepId: 99 })
    ).rejects.toMatchObject({ code: 'INTERVIEW_STEP_MISMATCH', status: 400 });
  });

  it('actualiza cuando la etapa es válida', async () => {
    candidateSpy.mockResolvedValue({ id: 1 } as any);
    applicationSpy.mockResolvedValue({
      id: 21,
      candidateId: 1,
      positionId: 2,
      position: { id: 2, interviewFlowId: 10 },
    } as any);
    interviewStepSpy.mockResolvedValue({ id: 5, interviewFlowId: 10, name: 'Tech' } as any);
    updateApplicationSpy.mockResolvedValue({
      id: 21,
      candidateId: 1,
      positionId: 2,
      currentInterviewStep: 5,
    } as any);

    const result = await updateCandidateInterviewStage({ candidateId: 1, positionId: 2, interviewStepId: 5 });

    expect(updateApplicationSpy).toHaveBeenCalledWith(21, 5);
    expect(result).toEqual({
      id: 21,
      candidateId: 1,
      positionId: 2,
      currentInterviewStepId: 5,
    });
  });
});

