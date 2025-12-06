import { Request, Response } from 'express';
import { getCandidatesByPosition } from '../../application/services/applicationService';
import { ServiceError } from '../../application/errors';

export const getPositionCandidates = async (req: Request, res: Response) => {
  try {
    const positionId = parseInt(req.params.id, 10);
    const candidates = await getCandidatesByPosition(positionId);
    return res.status(200).json({ data: candidates });
  } catch (error) {
    if (error instanceof ServiceError) {
      return res.status(error.status).json({ error: error.code, message: error.message });
    }
    return res.status(500).json({ error: 'INTERNAL_ERROR', message: 'Error inesperado' });
  }
};

