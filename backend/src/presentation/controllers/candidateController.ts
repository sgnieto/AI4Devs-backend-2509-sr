import { Request, Response } from 'express';
import { addCandidate, findCandidateById } from '../../application/services/candidateService';
import { updateCandidateInterviewStage } from '../../application/services/applicationService';
import { ServiceError } from '../../application/errors';

export const addCandidateController = async (req: Request, res: Response) => {
    try {
        const candidateData = req.body;
        const candidate = await addCandidate(candidateData);
        res.status(201).json({ message: 'Candidate added successfully', data: candidate });
    } catch (error: unknown) {
        if (error instanceof Error) {
            res.status(400).json({ message: 'Error adding candidate', error: error.message });
        } else {
            res.status(400).json({ message: 'Error adding candidate', error: 'Unknown error' });
        }
    }
};

export const getCandidateById = async (req: Request, res: Response) => {
    try {
        const id = parseInt(req.params.id);
        if (isNaN(id)) {
            return res.status(400).json({ error: 'Invalid ID format' });
        }
        const candidate = await findCandidateById(id);
        if (!candidate) {
            return res.status(404).json({ error: 'Candidate not found' });
        }
        res.json(candidate);
    } catch (error) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

export const updateCandidateStage = async (req: Request, res: Response) => {
    try {
        const candidateId = parseInt(req.params.id, 10);
        const { applicationId, positionId, interviewStepId } = req.body;

        const updated = await updateCandidateInterviewStage(
            { candidateId, applicationId, positionId, interviewStepId }
        );
        return res.status(200).json({ data: updated });
    } catch (error) {
        if (error instanceof ServiceError) {
            return res.status(error.status).json({ error: error.code, message: error.message });
        }
        return res.status(500).json({ error: 'INTERNAL_ERROR', message: 'Error inesperado' });
    }
};

export { addCandidate };