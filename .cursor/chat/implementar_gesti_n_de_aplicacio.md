# Implementar gestión de aplicaciones y etapas
_Exported on 12/6/2025 at 14:24:58 GMT+1 from Cursor (2.1.49)_

---

**User**

Eres un/una dev backend senior en este repo Express+TS+Prisma. Sigue estrictamente los estándares en docs/ai-specs (BACKEND_STANDARDS, API_SPEC, DATA_MODEL, ARCHITECTURE, TESTING). Implementa dos endpoints nuevos:

1) GET /positions/:id/candidates

Devuelve todas las Applications de una positionId.

Cada item: { applicationId, candidateId, fullName, currentInterviewStepId, currentInterviewStepName?, averageScore }.

fullName = firstName + lastName de Candidate.

averageScore = media de Interview.score de esa application; si no hay entrevistas, null.

Usa Prisma con include/select y agregación en memoria o avg. Optimiza a una query si es razonable.

2) PUT /candidates/:id/stage

Actualiza la etapa actual de entrevista de un candidato en su application activa.

Body sugerido: { applicationId?, positionId?, interviewStepId } (elige la estrategia y documenta); valida que el step pertenezca al flow/posición.

Responde 200 con la Application actualizada (al menos ids y currentInterviewStepId).

Requisitos transversales

Capas: routes → controllers finos → services con validación → domain/models (Prisma).

Validaciones: ids numéricos, existencia de position/application/step, coherencia de step con position. 400 en input inválido, 404 en no encontrado, 500 genérico.

Manejo de errores: JSON consistente (mejora si el middleware aún es texto).

No rompas endpoints existentes ni versionado actual.

Tests: agrega casos mínimos (supertest integración o unit con Prisma mock) para GET (con entrevistas y sin ellas) y PUT (step inválido).

Actualiza documentación si procede (API_SPEC).

Entrega: archivos modificados y cómo correr tests.

Usa chain-of-thought interno para planificar (modelo de datos, contratos, queries, validación, errores, tests) y luego ejecuta.

---

**Cursor**

```typescript
export class ServiceError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

```

```typescript
import { PrismaClient } from '@prisma/client';
import { ServiceError } from '../errors';

type PrismaTransactionClient = Pick<
  PrismaClient,
  'position' | 'application' | 'interviewStep' | 'candidate'
>;

export const getCandidatesByPosition = async (
  positionId: number,
  prisma: PrismaTransactionClient
) => {
  if (!Number.isInteger(positionId) || positionId <= 0) {
    throw new ServiceError(400, 'INVALID_POSITION_ID', 'El id de posición debe ser numérico y positivo');
  }

  const position = await prisma.position.findUnique({ where: { id: positionId } });
  if (!position) {
    throw new ServiceError(404, 'POSITION_NOT_FOUND', 'La posición no existe');
  }

  const applications = await prisma.application.findMany({
    where: { positionId },
    include: {
      candidate: { select: { id: true, firstName: true, lastName: true } },
      interviewStep: { select: { id: true, name: true } },
      interviews: { select: { score: true } },
    },
  });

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

export const updateCandidateInterviewStage = async (
  input: UpdateStageInput,
  prisma: PrismaTransactionClient
) => {
  const { candidateId, applicationId, positionId, interviewStepId } = input;

  if (!Number.isInteger(candidateId) || candidateId <= 0) {
    throw new ServiceError(400, 'INVALID_CANDIDATE_ID', 'El id de candidato debe ser numérico y positivo');
  }
  if (!Number.isInteger(interviewStepId) || interviewStepId <= 0) {
    throw new ServiceError(400, 'INVALID_INTERVIEW_STEP_ID', 'El id de etapa debe ser numérico y positivo');
  }
  if (!applicationId && !positionId) {
    throw new ServiceError(
      400,
      'MISSING_REFERENCE',
      'Debe indicar applicationId o positionId para ubicar la postulación activa'
    );
  }
  if (applicationId && (!Number.isInteger(applicationId) || applicationId <= 0)) {
    throw new ServiceError(400, 'INVALID_APPLICATION_ID', 'applicationId debe ser numérico y positivo');
  }
  if (positionId && (!Number.isInteger(positionId) || positionId <= 0)) {
    throw new ServiceError(400, 'INVALID_POSITION_ID', 'positionId debe ser numérico y positivo');
  }

  const candidate = await prisma.candidate.findUnique({
    where: { id: candidateId },
    select: { id: true },
  });
  if (!candidate) {
    throw new ServiceError(404, 'CANDIDATE_NOT_FOUND', 'El candidato no existe');
  }

  const application = await prisma.application.findFirst({
    where: {
      ...(applicationId ? { id: applicationId } : {}),
      candidateId,
      ...(positionId ? { positionId } : {}),
    },
    orderBy: { applicationDate: 'desc' },
    include: {
      position: { select: { id: true, interviewFlowId: true } },
    },
  });

  if (!application) {
    throw new ServiceError(404, 'APPLICATION_NOT_FOUND', 'No se encontró una postulación activa para el candidato');
  }

  const interviewStep = await prisma.interviewStep.findUnique({
    where: { id: interviewStepId },
    select: { id: true, interviewFlowId: true, name: true },
  });

  if (!interviewStep) {
    throw new ServiceError(404, 'INTERVIEW_STEP_NOT_FOUND', 'La etapa de entrevista no existe');
  }

  if (application.position.interviewFlowId !== interviewStep.interviewFlowId) {
    throw new ServiceError(
      400,
      'INTERVIEW_STEP_MISMATCH',
      'La etapa no pertenece al flujo de entrevistas de la posición'
    );
  }

  const updatedApplication = await prisma.application.update({
    where: { id: application.id },
    data: { currentInterviewStep: interviewStepId },
    select: {
      id: true,
      candidateId: true,
      positionId: true,
      currentInterviewStep: true,
    },
  });

  return {
    id: updatedApplication.id,
    candidateId: updatedApplication.candidateId,
    positionId: updatedApplication.positionId,
    currentInterviewStepId: updatedApplication.currentInterviewStep,
  };
};

```

```typescript
import { Request, Response } from 'express';
import { getCandidatesByPosition } from '../../application/services/applicationService';
import { ServiceError } from '../../application/errors';

export const getPositionCandidates = async (req: Request, res: Response) => {
  try {
    const positionId = parseInt(req.params.id, 10);
    const candidates = await getCandidatesByPosition(positionId, req.prisma);
    return res.status(200).json({ data: candidates });
  } catch (error) {
    if (error instanceof ServiceError) {
      return res.status(error.status).json({ error: error.code, message: error.message });
    }
    return res.status(500).json({ error: 'INTERNAL_ERROR', message: 'Error inesperado' });
  }
};

```

```typescript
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
            { candidateId, applicationId, positionId, interviewStepId },
            req.prisma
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
```

```typescript
import { Router } from 'express';
import { getPositionCandidates } from '../presentation/controllers/positionController';

const router = Router();

router.get('/:id/candidates', getPositionCandidates);

export default router;

```

```typescript
import { Router } from 'express';
import { addCandidate, getCandidateById, updateCandidateStage } from '../presentation/controllers/candidateController';

const router = Router();

router.post('/', async (req, res) => {
  try {
    // console.log(req.body); //Just in case you want to inspect the request body
    const result = await addCandidate(req.body);
    res.status(201).send(result);
  } catch (error) {
    if (error instanceof Error) {
      res.status(400).send({ message: error.message });
    } else {
      res.status(500).send({ message: "An unexpected error occurred" });
    }
  }
});

router.get('/:id', getCandidateById);
router.put('/:id/stage', updateCandidateStage);

export default router;

```

```typescript
import { Request, Response, NextFunction } from 'express';
import express from 'express';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
import candidateRoutes from './routes/candidateRoutes';
import positionRoutes from './routes/positionRoutes';
import { uploadFile } from './application/services/fileUploadService';
import cors from 'cors';

// Extender la interfaz Request para incluir prisma
declare global {
  namespace Express {
    interface Request {
      prisma: PrismaClient;
    }
  }
}

dotenv.config();
const prisma = new PrismaClient();

export const app = express();
export default app;

// Middleware para parsear JSON. Asegúrate de que esto esté antes de tus rutas.
app.use(express.json());

// Middleware para adjuntar prisma al objeto de solicitud
app.use((req, res, next) => {
  req.prisma = prisma;
  next();
});

// Middleware para permitir CORS desde http://localhost:3000
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));

// Import and use candidateRoutes
app.use('/candidates', candidateRoutes);
app.use('/positions', positionRoutes);

// Route for file uploads
app.post('/upload', uploadFile);

app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

const port = 3010;

app.get('/', (req, res) => {
  res.send('Hola LTI!');
});

app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error(err.stack);
  res.type('text/plain'); 
  res.status(500).send('Something broke!');
});

app.listen(port, () => {
  console.log(`Server is running at http://localhost:${port}`);
});

```

```typescript
import { getCandidatesByPosition, updateCandidateInterviewStage } from '../applicationService';
import { ServiceError } from '../../errors';

describe('getCandidatesByPosition', () => {
  const prismaMock = {
    position: { findUnique: jest.fn() },
    application: { findMany: jest.fn() },
  } as any;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('devuelve applications con promedio y sin promedio cuando no hay entrevistas', async () => {
    prismaMock.position.findUnique.mockResolvedValue({ id: 1 });
    prismaMock.application.findMany.mockResolvedValue([
      {
        id: 10,
        candidateId: 5,
        currentInterviewStep: 2,
        candidate: { id: 5, firstName: 'Ana', lastName: 'Pérez' },
        interviewStep: { id: 2, name: 'Phone Screen' },
        interviews: [{ score: 3 }, { score: 5 }],
      },
      {
        id: 11,
        candidateId: 6,
        currentInterviewStep: 3,
        candidate: { id: 6, firstName: 'Luis', lastName: 'García' },
        interviewStep: null,
        interviews: [],
      },
    ]);

    const result = await getCandidatesByPosition(1, prismaMock);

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
    prismaMock.position.findUnique.mockResolvedValue(null);

    await expect(getCandidatesByPosition(99, prismaMock)).rejects.toBeInstanceOf(ServiceError);
  });
});

describe('updateCandidateInterviewStage', () => {
  const prismaMock = {
    candidate: { findUnique: jest.fn() },
    application: { findFirst: jest.fn(), update: jest.fn() },
    position: { findUnique: jest.fn() },
    interviewStep: { findUnique: jest.fn() },
  } as any;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rechaza etapas que no pertenecen al flow de la posición', async () => {
    prismaMock.candidate.findUnique.mockResolvedValue({ id: 1 });
    prismaMock.application.findFirst.mockResolvedValue({
      id: 20,
      candidateId: 1,
      positionId: 2,
      applicationDate: new Date(),
      currentInterviewStep: 3,
      position: { id: 2, interviewFlowId: 10 },
    });
    prismaMock.interviewStep.findUnique.mockResolvedValue({ id: 99, interviewFlowId: 11, name: 'Cultural' });

    await expect(
      updateCandidateInterviewStage(
        { candidateId: 1, applicationId: 20, interviewStepId: 99 },
        prismaMock
      )
    ).rejects.toMatchObject({ code: 'INTERVIEW_STEP_MISMATCH', status: 400 });
  });
});

```

```markdown
Puntos clave: endpoints `/candidates` (POST, GET by id) y `/upload`, validaciones clave, ejemplos request/response, manejo de errores y códigos HTTP, versionado pendiente.

# Pensamiento previo
- Endpoints detectados: POST /candidates, GET /candidates/{id}, POST /upload.
- Componentes: rutas, controllers, servicios, validator, Multer.
- Principios: KISS; falta versionado y manejo uniforme de errores JSON.
- Patrones: Service Layer + Validator; Repository vía Prisma; Upload via middleware Multer.

# Especificaciones de la API

## Resumen
- Base URL: `http://localhost:3010`
- Formato: JSON; uploads multipart/form-data.
- Versionado: no hay prefijo; recomendado `/api/v1` [POR COMPLETAR].

## Endpoints

### POST /candidates
- **Descripción**: crea un candidato con educación, experiencia y CV opcional.
- **Request**: `application/json`
  - `firstName` (string 2-100, regex letras y espacios)
  - `lastName` (string 2-100)
  - `email` (string, regex email, único)
  - `phone` (string opcional, regex móvil)
  - `address` (string opcional, <=100)
  - `educations[]`: `institution(<=100)`, `title(<=100)`, `startDate(YYYY-MM-DD)`, `endDate?`
  - `workExperiences[]`: `company(<=100)`, `position(<=100)`, `description(<=200?)`, fechas
  - `cv`: `{ filePath: string, fileType: string }` opcional
- **Responses**:
  - `201`: objeto candidato creado (id, datos básicos)
  - `400`: validación fallida
  - `409`: email duplicado [recomendado] (hoy retorna 400 con mensaje)
  - `500`: error inesperado
- **Ejemplo**:
```json
{
  "firstName": "Albert",
  "lastName": "Saelices",
  "email": "albert.saelices@gmail.com",
  "phone": "656874937",
  "address": "Calle ...",
  "educations": [{"institution":"UC3M","title":"CS","startDate":"2006-12-31","endDate":"2010-12-26"}],
  "workExperiences": [{"company":"Coca Cola","position":"SWE","startDate":"2011-01-13","endDate":"2013-01-17"}],
  "cv": {"filePath":"uploads/1715760936750-cv.pdf","fileType":"application/pdf"}
}
```

### GET /candidates/{id}
- **Descripción**: obtiene candidato por id con relaciones (educations, workExperiences, resumes, applications con posición e interviews).
- **Responses**:
  - `200`: objeto candidato completo.
  - `400`: id inválido.
  - `404`: no encontrado.
  - `500`: error interno.
- **Ejemplo**: [PLACEHOLDER respuesta con arrays poblados]

### GET /positions/{id}/candidates
- **Descripción**: devuelve todas las postulaciones (`Application`) de una posición incluyendo nombre completo del candidato, etapa actual y promedio de score de entrevistas.
- **Responses**:
  - `200`: `{ data: ApplicationCandidate[] }` donde cada item es `{ applicationId, candidateId, fullName, currentInterviewStepId, currentInterviewStepName?, averageScore|null }`.
  - `400`: id inválido.
  - `404`: posición no encontrada.
  - `500`: error interno.
- **Notas**: `averageScore` es la media de `Interview.score` de esa `application`; si no hay entrevistas o no tienen score, es `null`.

### PUT /candidates/{id}/stage
- **Descripción**: actualiza la etapa actual de entrevista (`currentInterviewStep`) de la postulación activa de un candidato.
- **Request**: `application/json`
  - `interviewStepId` (number, requerido)
  - `applicationId` (number, opcional) — si se envía, se valida que pertenezca al candidato.
  - `positionId` (number, opcional) — usado para resolver la postulación si no se envía `applicationId`; si se envían ambos, deben coincidir.
- **Responses**:
  - `200`: `{ data: { id, candidateId, positionId, currentInterviewStepId } }`
  - `400`: ids inválidos o la etapa no pertenece al flujo de la posición (`INTERVIEW_STEP_MISMATCH`).
  - `404`: candidato, postulación o etapa no encontrados.
  - `500`: error interno.
- **Notas**: se valida que la etapa pertenezca al `interviewFlow` asociado a la posición de la postulación.

### POST /upload
- **Descripción**: sube CV (PDF o DOCX) a disco.
- **Request**: `multipart/form-data` con campo `file`.
- **Responses**:
  - `200`: `{ filePath, fileType }`
  - `400`: tipo de archivo no permitido
  - `500`: error al subir

## Manejo de Errores
- Validaciones previas retornan 400 con mensaje.
- Duplicado de email: Prisma `P2002`; mapear a 409 sugerido.
- Errores genéricos: middleware responde 500 texto plano; cambiar a JSON [POR COMPLETAR].

## Reglas de Compatibilidad
- Sin versiones; mantener compatibilidad hacia atrás al introducir campos nuevos haciéndolos opcionales.

## Componentes y Patrones
- **Componentes**: rutas `/candidates`, `/positions` y `/upload`, controllers `candidateController` y `positionController`, servicios `candidateService`, `applicationService` y `fileUploadService`, validator, middleware Multer.
- **Arquitectura**: capa REST del monolito; sin versión de API (recomendado `/api/v1`).
- **Principios**: KISS; falta DRY en manejo uniforme de errores; añadir SOLID (separar validación/respuesta).
- **Patrones**: Service Layer para negocio, Repository/ORM Prisma, DTO/Validator manual, Middleware para upload. Sin versioning ni auth; [PLACEHOLDER] para future JWT/OAuth.

### Ejemplos de código
Ruta y controlador GET by id:
```
router.get('/:id', getCandidateById);

export const getCandidateById = async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: 'Invalid ID format' });
  const candidate = await findCandidateById(id);
  if (!candidate) return res.status(404).json({ error: 'Candidate not found' });
  res.json(candidate);
};
```

Upload endpoint (Multer):
```
const upload = multer({ storage, limits: { fileSize: 1024 * 1024 * 10 }, fileFilter });
app.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Invalid file type' });
  res.status(200).json({ filePath: req.file.path, fileType: req.file.mimetype });
});
```



```

```typescript
import { getCandidatesByPosition, updateCandidateInterviewStage } from '../applicationService';
import { ServiceError } from '../../errors';

describe('getCandidatesByPosition', () => {
  const prismaMock = {
    position: { findUnique: jest.fn() },
    application: { findMany: jest.fn() },
  } as any;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('devuelve applications con promedio y sin promedio cuando no hay entrevistas', async () => {
    prismaMock.position.findUnique.mockResolvedValue({ id: 1 });
    prismaMock.application.findMany.mockResolvedValue([
      {
        id: 10,
        candidateId: 5,
        currentInterviewStep: 2,
        candidate: { id: 5, firstName: 'Ana', lastName: 'Pérez' },
        interviewStep: { id: 2, name: 'Phone Screen' },
        interviews: [{ score: 3 }, { score: 5 }],
      },
      {
        id: 11,
        candidateId: 6,
        currentInterviewStep: 3,
        candidate: { id: 6, firstName: 'Luis', lastName: 'García' },
        interviewStep: null,
        interviews: [],
      },
    ]);

    const result = await getCandidatesByPosition(1, prismaMock);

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
    prismaMock.position.findUnique.mockResolvedValue(null);

    await expect(getCandidatesByPosition(99, prismaMock)).rejects.toMatchObject({
      code: 'POSITION_NOT_FOUND',
      status: 404,
    });
  });
});

describe('updateCandidateInterviewStage', () => {
  const prismaMock = {
    candidate: { findUnique: jest.fn() },
    application: { findFirst: jest.fn(), update: jest.fn() },
    position: { findUnique: jest.fn() },
    interviewStep: { findUnique: jest.fn() },
  } as any;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rechaza etapas que no pertenecen al flow de la posición', async () => {
    prismaMock.candidate.findUnique.mockResolvedValue({ id: 1 });
    prismaMock.application.findFirst.mockResolvedValue({
      id: 20,
      candidateId: 1,
      positionId: 2,
      applicationDate: new Date(),
      currentInterviewStep: 3,
      position: { id: 2, interviewFlowId: 10 },
    });
    prismaMock.interviewStep.findUnique.mockResolvedValue({ id: 99, interviewFlowId: 11, name: 'Cultural' });

    await expect(
      updateCandidateInterviewStage(
        { candidateId: 1, applicationId: 20, interviewStepId: 99 },
        prismaMock
      )
    ).rejects.toMatchObject({ code: 'INTERVIEW_STEP_MISMATCH', status: 400 });
  });
});


```

Cambios realizados:
- Añadí capa de servicio `applicationService` con validaciones y errores tipificados para obtener candidatos por posición y actualizar la etapa de entrevista, respetando flujos de entrevista y coherencia de ids (`ServiceError`).
- Nuevos controladores/rutas: `GET /positions/:id/candidates` y `PUT /candidates/:id/stage`, con respuestas JSON uniformes y uso de `req.prisma`; index monta la ruta `/positions`.
- Documentación API actualizada con los dos endpoints, contratos de entrada/salida y notas de validación en `docs/ai-specs/API_SPEC.md`.
- Pruebas unitarias (Jest) con Prisma mock cubriendo agregación de promedio de entrevistas, caso sin entrevistas y validación de etapa fuera del flow.

Fragmentos relevantes:
```9:46:backend/src/application/services/applicationService.ts
export const getCandidatesByPosition = async (positionId, prisma) => {
  if (!Number.isInteger(positionId) || positionId <= 0) {
    throw new ServiceError(400, 'INVALID_POSITION_ID', 'El id de posición debe ser numérico y positivo');
  }
  const position = await prisma.position.findUnique({ where: { id: positionId } });
  if (!position) {
    throw new ServiceError(404, 'POSITION_NOT_FOUND', 'La posición no existe');
  }
  const applications = await prisma.application.findMany({
    where: { positionId },
    include: {
      candidate: { select: { id: true, firstName: true, lastName: true } },
      interviewStep: { select: { id: true, name: true } },
      interviews: { select: { score: true } },
    },
  });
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
```
```56:139:backend/src/application/services/applicationService.ts
export const updateCandidateInterviewStage = async (input, prisma) => {
  const { candidateId, applicationId, positionId, interviewStepId } = input;
  if (!Number.isInteger(candidateId) || candidateId <= 0) {
    throw new ServiceError(400, 'INVALID_CANDIDATE_ID', 'El id de candidato debe ser numérico y positivo');
  }
  if (!Number.isInteger(interviewStepId) || interviewStepId <= 0) {
    throw new ServiceError(400, 'INVALID_INTERVIEW_STEP_ID', 'El id de etapa debe ser numérico y positivo');
  }
  if (!applicationId && !positionId) {
    throw new ServiceError(
      400,
      'MISSING_REFERENCE',
      'Debe indicar applicationId o positionId para ubicar la postulación activa'
    );
  }
  if (applicationId && (!Number.isInteger(applicationId) || applicationId <= 0)) {
    throw new ServiceError(400, 'INVALID_APPLICATION_ID', 'applicationId debe ser numérico y positivo');
  }
  if (positionId && (!Number.isInteger(positionId) || positionId <= 0)) {
    throw new ServiceError(400, 'INVALID_POSITION_ID', 'positionId debe ser numérico y positivo');
  }
  const candidate = await prisma.candidate.findUnique({ where: { id: candidateId }, select: { id: true } });
  if (!candidate) {
    throw new ServiceError(404, 'CANDIDATE_NOT_FOUND', 'El candidato no existe');
  }
  const application = await prisma.application.findFirst({
    where: { ...(applicationId ? { id: applicationId } : {}), candidateId, ...(positionId ? { positionId } : {}) },
    orderBy: { applicationDate: 'desc' },
    include: { position: { select: { id: true, interviewFlowId: true } } },
  });
  if (!application) {
    throw new ServiceError(404, 'APPLICATION_NOT_FOUND', 'No se encontró una postulación activa para el candidato');
  }
  const interviewStep = await prisma.interviewStep.findUnique({
    where: { id: interviewStepId },
    select: { id: true, interviewFlowId: true, name: true },
  });
  if (!interviewStep) {
    throw new ServiceError(404, 'INTERVIEW_STEP_NOT_FOUND', 'La etapa de entrevista no existe');
  }
  if (application.position.interviewFlowId !== interviewStep.interviewFlowId) {
    throw new ServiceError(
      400,
      'INTERVIEW_STEP_MISMATCH',
      'La etapa no pertenece al flujo de entrevistas de la posición'
    );
  }
  const updatedApplication = await prisma.application.update({
    where: { id: application.id },
    data: { currentInterviewStep: interviewStepId },
    select: { id: true, candidateId: true, positionId: true, currentInterviewStep: true },
  });
  return {
    id: updatedApplication.id,
    candidateId: updatedApplication.candidateId,
    positionId: updatedApplication.positionId,
    currentInterviewStepId: updatedApplication.currentInterviewStep,
  };
};
```

Pruebas:
- `npm test -- --runInBand` (desde `backend`) → todas las suites pasan.

Cómo usar:
- `GET /positions/{id}/candidates` → lista postulaciones con nombre completo, etapa actual y `averageScore` (null si no hay entrevistas).
- `PUT /candidates/{id}/stage` con body `{ interviewStepId, applicationId?, positionId? }`; valida ids y que la etapa pertenezca al flow de la posición; responde `{ id, candidateId, positionId, currentInterviewStepId }`.

Si quieres, puedo homogeneizar el middleware de errores global para responder siempre JSON acorde a estos nuevos endpoints.

```typescript
export const getCandidatesByPosition = async (positionId, prisma) => {
  if (!Number.isInteger(positionId) || positionId <= 0) {
    throw new ServiceError(400, 'INVALID_POSITION_ID', 'El id de posición debe ser numérico y positivo');
  }
  const position = await prisma.position.findUnique({ where: { id: positionId } });
  if (!position) {
    throw new ServiceError(404, 'POSITION_NOT_FOUND', 'La posición no existe');
  }
  const applications = await prisma.application.findMany({
    where: { positionId },
    include: {
      candidate: { select: { id: true, firstName: true, lastName: true } },
      interviewStep: { select: { id: true, name: true } },
      interviews: { select: { score: true } },
    },
  });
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
```

```typescript
export const updateCandidateInterviewStage = async (input, prisma) => {
  const { candidateId, applicationId, positionId, interviewStepId } = input;
  if (!Number.isInteger(candidateId) || candidateId <= 0) {
    throw new ServiceError(400, 'INVALID_CANDIDATE_ID', 'El id de candidato debe ser numérico y positivo');
  }
  if (!Number.isInteger(interviewStepId) || interviewStepId <= 0) {
    throw new ServiceError(400, 'INVALID_INTERVIEW_STEP_ID', 'El id de etapa debe ser numérico y positivo');
  }
  if (!applicationId && !positionId) {
    throw new ServiceError(
      400,
      'MISSING_REFERENCE',
      'Debe indicar applicationId o positionId para ubicar la postulación activa'
    );
  }
  if (applicationId && (!Number.isInteger(applicationId) || applicationId <= 0)) {
    throw new ServiceError(400, 'INVALID_APPLICATION_ID', 'applicationId debe ser numérico y positivo');
  }
  if (positionId && (!Number.isInteger(positionId) || positionId <= 0)) {
    throw new ServiceError(400, 'INVALID_POSITION_ID', 'positionId debe ser numérico y positivo');
  }
  const candidate = await prisma.candidate.findUnique({ where: { id: candidateId }, select: { id: true } });
  if (!candidate) {
    throw new ServiceError(404, 'CANDIDATE_NOT_FOUND', 'El candidato no existe');
  }
  const application = await prisma.application.findFirst({
    where: { ...(applicationId ? { id: applicationId } : {}), candidateId, ...(positionId ? { positionId } : {}) },
    orderBy: { applicationDate: 'desc' },
    include: { position: { select: { id: true, interviewFlowId: true } } },
  });
  if (!application) {
    throw new ServiceError(404, 'APPLICATION_NOT_FOUND', 'No se encontró una postulación activa para el candidato');
  }
  const interviewStep = await prisma.interviewStep.findUnique({
    where: { id: interviewStepId },
    select: { id: true, interviewFlowId: true, name: true },
  });
  if (!interviewStep) {
    throw new ServiceError(404, 'INTERVIEW_STEP_NOT_FOUND', 'La etapa de entrevista no existe');
  }
  if (application.position.interviewFlowId !== interviewStep.interviewFlowId) {
    throw new ServiceError(
      400,
      'INTERVIEW_STEP_MISMATCH',
      'La etapa no pertenece al flujo de entrevistas de la posición'
    );
  }
  const updatedApplication = await prisma.application.update({
    where: { id: application.id },
    data: { currentInterviewStep: interviewStepId },
    select: { id: true, candidateId: true, positionId: true, currentInterviewStep: true },
  });
  return {
    id: updatedApplication.id,
    candidateId: updatedApplication.candidateId,
    positionId: updatedApplication.positionId,
    currentInterviewStepId: updatedApplication.currentInterviewStep,
  };
};
```

---

**User**

Analiza bien la estructura de candidateService y de los modelos como Candidate. Para extraer los estándares de validación uso de acceso a datos, etc, y actualiza en consecuencia la información de ai-specs.

---

**Cursor**

```markdown
Puntos clave: estructura de carpetas, patrones (controllers-services-models), validación, manejo de errores, logging básico, Prisma/migraciones, versionado de API.

# Pensamiento previo
- Capas backend: routes → controllers → services/validator → models/Prisma.
- Principios: SRP parcial, DRY en validator, KISS; falta OCP/ISP.
- Patrones: Service Layer, Repository (Prisma), Middleware de error/log.

# Estándares de Backend (Express + TS)

## Estructura
- `routes/` define paths y conecta controladores.
- `presentation/controllers/` maneja Request/Response y códigos HTTP.
- `application/services/` contiene lógica de orquestación y validación.
- `domain/models/` encapsula persistencia vía Prisma Client.
- `application/validator.ts` centraliza validaciones de entrada.

## Patrones
- Controller fino → delega en service.
- Service valida y compone modelos; manejar errores de dominio y Prisma (`P2002` para duplicados).
- Modelos exponen `save` y `findOne` con tipado.

## Validación y Manejo de Errores
- Validar campos con regex/longitudes (ver `validator.ts`); retornar 400 en datos inválidos.
- Capturar errores Prisma: uniqueness (email) → 409/400 recomendado; errores de conexión → 503.
- Middleware de error global devuelve texto plano hoy; migrar a JSON consistente [POR COMPLETAR].

### Estándares observados en `candidateService`/modelos
- Flujo actual de creación: `candidateService.addCandidate` valida con `validateCandidateData`, crea `Candidate`, guarda y luego crea `Education`, `WorkExperience` y `Resume` asociando `candidateId`; mapea `P2002` (email duplicado) a error de dominio.
- Validadores centralizados: `validator.ts` aplica regex/longitudes (`NAME_REGEX`, `EMAIL_REGEX`, `PHONE_REGEX`, fechas `YYYY-MM-DD`) y corta con `Error` (se espera devolver 400 desde controlador/servicio).
- Modelos de dominio (`domain/models/*`) encapsulan Prisma Client y exponen `save`/`findOne`; `Candidate.findOne` incluye relaciones (educations, workExperiences, resumes, applications con posición e interviews).
- Persistencia: modelos usan Prisma con `create`/`update`; `Candidate.save` permite `create` anidado si se cargan colecciones, aunque hoy el servicio crea las relaciones manualmente.
- Convención de ids: los modelos asumen ids numéricos válidos; validación de formato/id positivo se realiza en servicio/controlador antes de llamar al modelo.

## Logging
- Middleware simple de request en `index.ts`. Recomendado: niveles (info/error), correlación y mascar datos sensibles.

## Prisma y DB
- Mantener `schema.prisma` y migraciones sincronizadas.
- Ejecutar `prisma generate` tras cambios de modelo.
- Evitar credenciales hardcoded; usar `.env` para `DATABASE_URL`.

## Versionado y Deprecación
- API actual sin versión (`/candidates`). Recomendado prefijo `/api/v1` [POR COMPLETAR].
- Documentar endpoints deprecados en `API_SPEC.md`.

## Seguridad de Datos
- Sanitizar entradas y limitar uploads (ya 10MB).
- Configurar CORS según entornos; hoy abierto a `http://localhost:3000`.

## Componentes y Patrones
- **Componentes**: rutas `candidateRoutes`, controladores `candidateController`, servicios `candidateService`/`fileUploadService`, validador `validator.ts`, modelos `domain/models/*` con Prisma Client, middleware de CORS/logging/error.
- **Arquitectura**: monolito por capas con inspiración DDD ligera; Prisma como repositorio; sin capa infra separada.
- **Principios**: SRP parcial (controladores finos, servicios mezclan validación + persistencia), DRY en validator; KISS. Mejorar SOLID (OCP/ISP) y manejo uniforme de errores.
- **Patrones**: Service Layer, Repository (ORM), DTO/Validator manual, Middleware. Sin factories/value objects; [PLACEHOLDER] para agregados explícitos.

### Ejemplos de código
Ruta + controlador:
```
router.post('/', async (req, res) => {
  const result = await addCandidate(req.body);
  res.status(201).send(result);
});
```

Servicio (Service Layer) y validación:
```
export const addCandidate = async (candidateData: any) => {
  validateCandidateData(candidateData);
  const candidate = new Candidate(candidateData);
  return await candidate.save();
};
```

Validator (DTO/Validator):
```
const NAME_REGEX = /^[a-zA-ZñÑáéíóúÁÉÍÓÚ ]+$/;
const validateName = (name: string) => {
  if (!name || name.length < 2 || name.length > 100 || !NAME_REGEX.test(name)) {
    throw new Error('Invalid name');
  }
};
```

Upload (Middleware Multer):
```
const upload = multer({ storage, limits: { fileSize: 1024 * 1024 * 10 }, fileFilter });
export const uploadFile = (req, res) => {
  upload.single('file')(req, res, (err) => { /* manejo de errores y respuesta */ });
};
```

Repositorio implícito (Prisma en modelo):
```
return await prisma.workExperience.create({
  data: { company: this.company, position: this.position, ... }
});
```



```

```markdown
Puntos clave: entidades principales (Candidate, Education, WorkExperience, Resume, Application, Position, Company, InterviewFlow/Step/Type, Interview), relaciones uno-a-muchos, constraints Prisma (unicidad email), uso en servicios `candidateService`.

# Pensamiento previo
- Identificar entidades Prisma y relaciones: Candidate central con Education/WorkExperience/Resume/Application.
- Verificar constraints (unique email) y claves foráneas.
- Componentes: modelos de dominio envolviendo Prisma Client.
- Patrones: Repository implícito; Service Layer usa estos modelos.

# Modelo de Datos

## Resumen de Entidades
- **Candidate**: datos personales, `email` único, relaciona educations, workExperiences, resumes y applications.
- **Education**: institución, título, fechas; pertenece a Candidate.
- **WorkExperience**: empresa, puesto, descripción, fechas; pertenece a Candidate.
- **Resume**: ruta y tipo de archivo, fecha de subida; pertenece a Candidate.
- **Company**: empresas; relaciona employees y positions.
- **Position**: puesto ofertado, enlaza a Company e InterviewFlow; tiene applications.
- **Application**: postulación de Candidate a Position, paso actual de entrevista y notas.
- **InterviewFlow / InterviewStep / InterviewType**: modelan pipeline de entrevistas y tipos.
- **Interview**: evaluación en un paso para una application, con resultado/score.

## Diagrama ER (Mermaid)
```mermaid
erDiagram
  Candidate ||--o{ Education : "tiene"
  Candidate ||--o{ WorkExperience : "tiene"
  Candidate ||--o{ Resume : "adjunta"
  Candidate ||--o{ Application : "postula"
  Company ||--o{ Position : "oferta"
  Position ||--o{ Application : "recibe"
  InterviewFlow ||--o{ InterviewStep : "define pasos"
  InterviewType ||--o{ InterviewStep : "clasifica"
  InterviewStep ||--o{ Application : "es paso actual"
  Application ||--o{ Interview : "genera"
  InterviewStep ||--o{ Interview : "pertenece a"
  Company ||--o{ Employee : "emplea"
  Employee ||--o{ Interview : "realiza"
```

## Campos Relevantes
- Candidate: `firstName(100)`, `lastName(100)`, `email(uniq,255)`, `phone(15?)`, `address(100)`.
- Education: `institution(100)`, `title(250)`, `startDate`, `endDate?`.
- WorkExperience: `company(100)`, `position(100)`, `description(200?)`, fechas.
- Resume: `filePath(500)`, `fileType(50)`, `uploadDate`.
- Position: estado (`status` default Draft), visibilidad (`isVisible`), `salaryMin/Max`, `employmentType`, `benefits`.
- Application: `applicationDate`, `currentInterviewStep` (FK a InterviewStep), `notes`.
- Interview: `interviewDate`, `result`, `score`, `notes`.

## Uso en Lógica de Negocio
- `candidateService.addCandidate`: valida datos, crea Candidate y relaciona Education, WorkExperience y Resume; maneja error Prisma `P2002` para email duplicado.
- `Candidate.findOne`: incluye educations, workExperiences, resumes y applications con posición e entrevistas asociadas.
- Patrón de persistencia observado: el servicio primero crea el `Candidate` y después inserta relaciones una a una con `candidateId`; el modelo `Candidate.save` soporta `create` anidado si ya trae colecciones pobladas.
- Validación de entrada: `validator.ts` aplica regex/longitudes (`NAME_REGEX`, `EMAIL_REGEX`, `PHONE_REGEX`, fechas `YYYY-MM-DD`) antes de tocar la base de datos; ids se validan en controlador/servicio.

## Ejemplos de Uso
- Creación desde API POST `/candidates` (ver `API_SPEC.md`).
- Poblar datos con `prisma/seed.ts` para demos y pruebas.

## Componentes y Patrones
- **Componentes**: modelos/clases en `domain/models/*` que encapsulan Prisma Client para CRUD; no hay value objects ni aggregates explícitos; `validator.ts` actúa como DTO/validador de entrada.
- **Arquitectura**: capa de dominio delgada; Prisma funciona como repositorio; Service Layer en application orquesta la creación de agregados simples de candidato + subentidades.
- **Principios**: SRP parcial (cada modelo gestiona su tabla); DRY en validación compartida; falta invariantes más ricas en entidades (p.ej., control de fechas).
- **Patrones**: Repository (implícito por Prisma), Service Layer (en application), DTO/Validator; sin factories/builders; [PLACEHOLDER para value objects si se añaden reglas ricas].

### Ejemplos de código
Modelo Candidate con persistencia Prisma:
```
async save() {
  if (this.id) {
    return await prisma.candidate.update({ where: { id: this.id }, data: candidateData });
  }
  return await prisma.candidate.create({ data: candidateData });
}
```

Modelo Resume (solo create permitido):
```
async save(): Promise<Resume> {
  if (!this.id) {
    const createdResume = await prisma.resume.create({
      data: { candidateId: this.candidateId, filePath: this.filePath, fileType: this.fileType, uploadDate: this.uploadDate }
    });
    return new Resume(createdResume);
  }
  throw new Error('No se permite la actualización de un currículum existente.');
}
```



```

Actualicé la documentación según la estructura real de `candidateService` y los modelos:

- `docs/ai-specs/BACKEND_STANDARDS.md`: añadí estándares observados en candidateService/modelos (flujo de creación, validación centralizada en `validator.ts`, manejo de `P2002`, uso de Prisma en modelos, validación de ids en capa servicio/controlador).
- `docs/ai-specs/DATA_MODEL.md`: precisé el patrón de persistencia (crear Candidate y luego relaciones; soporte de create anidado en `Candidate.save`) y la validación de entrada con regex/longitudes antes de acceder a BD.

No se tocaron endpoints ni código; solo documentación.

---

**User**

Teniendo en cuenta estos comportamientos detectados, tu tarea es plantear un plan de refactorización del código que acabamos de generar para que se respete la forma de validar y acceder a datos empleada en @backend/src/application/services/candidateService.ts 

---

**Cursor**

Plan de refactor para alinear los nuevos endpoints con el patrón de `candidateService` (validación centralizada + modelos como repositorio):

- **Unificar validación**: Extraer a `application/validator.ts` funciones de ids positivos (`validateId(name, value)`), y validar payload de stage (`validateStageUpdate`) y query de posición (`validatePositionId`). Reutilizar en controllers/servicios para responder 400 antes de tocar datos.

- **Mover acceso a datos a modelos**: Crear métodos en `domain/models/Application` y `Position`:
  - `Application.findByPositionWithCandidateAndInterviews(positionId: number)` que encapsule el `findMany` con `include` usado en `getCandidatesByPosition`.
  - `Application.findActiveForCandidate({ candidateId, applicationId?, positionId? })` que devuelva una sola application ordenada por fecha.
  - `Application.updateCurrentInterviewStep(id, stepId)` que haga el `update`.
  - `Position.exists(id: number)` o `Position.findOne` con select mínimo.
  - `InterviewStep.findOneBasic(id: number)` con `interviewFlowId`.
  Esto evita usar `req.prisma` directamente en los servicios.

- **Servicios finos que usen modelos**:
  - `applicationService.getCandidatesByPosition` debe delegar en los nuevos métodos de `Position` y `Application`, quedándose solo con la agregación en memoria del promedio.
  - `applicationService.updateCandidateInterviewStage` debe llamar a `Candidate.findOne`, `Application.findActiveForCandidate`, `InterviewStep.findOneBasic` y `Application.updateCurrentInterviewStep`, sin Prisma directo.

- **Errores consistentes**: Mantener una jerarquía ligera (`ServiceError`) pero mapear `P2002` y otros códigos Prisma en los modelos (igual que `candidateService` ya hace). Documentar códigos (`POSITION_NOT_FOUND`, `APPLICATION_NOT_FOUND`, etc.) en un lugar común para reuso.

- **Controladores delgados**: Dejar solo parseo mínimo y delegar validación al validador; convertir los `ServiceError` en respuestas JSON; evitar lógica de negocio en el controlador.

- **Tests ajustados**:
  - Unit: mockear métodos de modelo en lugar de Prisma crudo.
  - Verificar que se llama a validadores y a métodos de dominio correctos.

- **Documentar estándares**: Añadir a `BACKEND_STANDARDS.md` que los servicios no deben usar `req.prisma` directo, sino modelos/Repository, y que la validación de ids/payload está centralizada en `validator.ts`.

Si quieres, puedo ejecutar este refactor en pasos pequeños empezando por los métodos de modelo y el validador de ids.

---

**User**

ejecuta el refactor en pasos pequeños y comprueba que todo funciona correctamente al finalizar

---

**Cursor**

```typescript
const NAME_REGEX = /^[a-zA-ZñÑáéíóúÁÉÍÓÚ ]+$/;
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const PHONE_REGEX = /^(6|7|9)\d{8}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

//Length validations according to the database schema

const validateName = (name: string) => {
    if (!name || name.length < 2 || name.length > 100 || !NAME_REGEX.test(name)) {
        throw new Error('Invalid name');
    }
};

const validateEmail = (email: string) => {
    if (!email || !EMAIL_REGEX.test(email)) {
        throw new Error('Invalid email');
    }
};

const validatePhone = (phone: string) => {
    if (phone && !PHONE_REGEX.test(phone)) {
        throw new Error('Invalid phone');
    }
};

const validateDate = (date: string) => {
    if (!date || !DATE_REGEX.test(date)) {
        throw new Error('Invalid date');
    }
};

const validateAddress = (address: string) => {
    if (address && address.length > 100) {
        throw new Error('Invalid address');
    }
};

const validateEducation = (education: any) => {
    if (!education.institution || education.institution.length > 100) {
        throw new Error('Invalid institution');
    }

    if (!education.title || education.title.length > 100) {
        throw new Error('Invalid title');
    }

    validateDate(education.startDate);

    if (education.endDate && !DATE_REGEX.test(education.endDate)) {
        throw new Error('Invalid end date');
    }
};

const validateExperience = (experience: any) => {
    if (!experience.company || experience.company.length > 100) {
        throw new Error('Invalid company');
    }

    if (!experience.position || experience.position.length > 100) {
        throw new Error('Invalid position');
    }

    if (experience.description && experience.description.length > 200) {
        throw new Error('Invalid description');
    }

    validateDate(experience.startDate);

    if (experience.endDate && !DATE_REGEX.test(experience.endDate)) {
        throw new Error('Invalid end date');
    }
};

const validateCV = (cv: any) => {
    if (typeof cv !== 'object' || !cv.filePath || typeof cv.filePath !== 'string' || !cv.fileType || typeof cv.fileType !== 'string') {
        throw new Error('Invalid CV data');
    }
};

export const validateId = (fieldName: string, value: unknown) => {
    if (!Number.isInteger(value as number) || (value as number) <= 0) {
        throw new Error(`Invalid ${fieldName}`);
    }
};

export const validateStageUpdate = (data: any) => {
    const { candidateId, interviewStepId, applicationId, positionId } = data || {};

    validateId('candidateId', candidateId);
    validateId('interviewStepId', interviewStepId);

    if (!applicationId && !positionId) {
        throw new Error('Invalid reference: applicationId or positionId is required');
    }

    if (applicationId !== undefined) {
        validateId('applicationId', applicationId);
    }

    if (positionId !== undefined) {
        validateId('positionId', positionId);
    }
};

export const validateCandidateData = (data: any) => {
    if (data.id) {
        // If id is provided, we are editing an existing candidate, so fields are not mandatory
        return;
    }

    validateName(data.firstName); 
    validateName(data.lastName); 
    validateEmail(data.email);
    validatePhone(data.phone);
    validateAddress(data.address);

    if (data.educations) {
        for (const education of data.educations) {
            validateEducation(education);
        }
    }

    if (data.workExperiences) {
        for (const experience of data.workExperiences) {
            validateExperience(experience);
        }
    }

    if (data.cv && Object.keys(data.cv).length > 0) {
        validateCV(data.cv);
    }
};
```

```typescript
import { PrismaClient } from '@prisma/client';
import { Interview } from './Interview';

const prisma = new PrismaClient();

export class Application {
    id?: number;
    positionId: number;
    candidateId: number;
    applicationDate: Date;
    currentInterviewStep: number;
    notes?: string;
    interviews: Interview[]; // Added this line

    constructor(data: any) {
        this.id = data.id;
        this.positionId = data.positionId;
        this.candidateId = data.candidateId;
        this.applicationDate = new Date(data.applicationDate);
        this.currentInterviewStep = data.currentInterviewStep;
        this.notes = data.notes;
        this.interviews = data.interviews || []; // Added this line
    }

    async save() {
        const applicationData: any = {
            positionId: this.positionId,
            candidateId: this.candidateId,
            applicationDate: this.applicationDate,
            currentInterviewStep: this.currentInterviewStep,
            notes: this.notes,
        };

        if (this.id) {
            return await prisma.application.update({
                where: { id: this.id },
                data: applicationData,
            });
        } else {
            return await prisma.application.create({
                data: applicationData,
            });
        }
    }

    static async findOne(id: number): Promise<Application | null> {
        const data = await prisma.application.findUnique({
            where: { id: id },
        });
        if (!data) return null;
        return new Application(data);
    }

    static async findByPositionWithCandidate(positionId: number) {
        return prisma.application.findMany({
            where: { positionId },
            include: {
                candidate: { select: { id: true, firstName: true, lastName: true } },
                interviewStep: { select: { id: true, name: true } },
                interviews: { select: { score: true } },
            },
        });
    }

    static async findActiveForCandidate(params: { candidateId: number; applicationId?: number; positionId?: number }) {
        const { candidateId, applicationId, positionId } = params;
        return prisma.application.findFirst({
            where: {
                ...(applicationId ? { id: applicationId } : {}),
                candidateId,
                ...(positionId ? { positionId } : {}),
            },
            orderBy: { applicationDate: 'desc' },
            include: {
                position: { select: { id: true, interviewFlowId: true } },
            },
        });
    }

    static async updateCurrentInterviewStep(id: number, interviewStepId: number) {
        return prisma.application.update({
            where: { id },
            data: { currentInterviewStep: interviewStepId },
            select: {
                id: true,
                candidateId: true,
                positionId: true,
                currentInterviewStep: true,
            },
        });
    }
}

```

```typescript
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class Position {
    id?: number;
    companyId: number;
    interviewFlowId: number;
    title: string;
    description: string;
    status: string;
    isVisible: boolean;
    location: string;
    jobDescription: string;
    requirements?: string;
    responsibilities?: string;
    salaryMin?: number;
    salaryMax?: number;
    employmentType?: string;
    benefits?: string;
    companyDescription?: string;
    applicationDeadline?: Date;
    contactInfo?: string;

    constructor(data: any) {
        this.id = data.id;
        this.companyId = data.companyId;
        this.interviewFlowId = data.interviewFlowId;
        this.title = data.title;
        this.description = data.description;
        this.status = data.status ?? 'Draft';
        this.isVisible = data.isVisible ?? false;
        this.location = data.location;
        this.jobDescription = data.jobDescription;
        this.requirements = data.requirements;
        this.responsibilities = data.responsibilities;
        this.salaryMin = data.salaryMin;
        this.salaryMax = data.salaryMax;
        this.employmentType = data.employmentType;
        this.benefits = data.benefits;
        this.companyDescription = data.companyDescription;
        this.applicationDeadline = data.applicationDeadline ? new Date(data.applicationDeadline) : undefined;
        this.contactInfo = data.contactInfo;
    }

    async save() {
        const positionData: any = {
            companyId: this.companyId,
            interviewFlowId: this.interviewFlowId,
            title: this.title,
            description: this.description,
            status: this.status,
            isVisible: this.isVisible,
            location: this.location,
            jobDescription: this.jobDescription,
            requirements: this.requirements,
            responsibilities: this.responsibilities,
            salaryMin: this.salaryMin,
            salaryMax: this.salaryMax,
            employmentType: this.employmentType,
            benefits: this.benefits,
            companyDescription: this.companyDescription,
            applicationDeadline: this.applicationDeadline,
            contactInfo: this.contactInfo,
        };

        if (this.id) {
            return await prisma.position.update({
                where: { id: this.id },
                data: positionData,
            });
        } else {
            return await prisma.position.create({
                data: positionData,
            });
        }
    }

    static async findOne(id: number): Promise<Position | null> {
        const data = await prisma.position.findUnique({
            where: { id: id },
        });
        if (!data) return null;
        return new Position(data);
    }

    static async findBasic(id: number) {
        return prisma.position.findUnique({
            where: { id },
            select: { id: true, interviewFlowId: true },
        });
    }
}


```

```typescript
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class InterviewStep {
    id?: number;
    interviewFlowId: number;
    interviewTypeId: number;
    name: string;
    orderIndex: number;

    constructor(data: any) {
        this.id = data.id;
        this.interviewFlowId = data.interviewFlowId;
        this.interviewTypeId = data.interviewTypeId;
        this.name = data.name;
        this.orderIndex = data.orderIndex;
    }

    async save() {
        const interviewStepData: any = {
            interviewFlowId: this.interviewFlowId,
            interviewTypeId: this.interviewTypeId,
            name: this.name,
            orderIndex: this.orderIndex,
        };

        if (this.id) {
            return await prisma.interviewStep.update({
                where: { id: this.id },
                data: interviewStepData,
            });
        } else {
            return await prisma.interviewStep.create({
                data: interviewStepData,
            });
        }
    }

    static async findOne(id: number): Promise<InterviewStep | null> {
        const data = await prisma.interviewStep.findUnique({
            where: { id: id },
        });
        if (!data) return null;
        return new InterviewStep(data);
    }

    static async findBasic(id: number) {
        return prisma.interviewStep.findUnique({
            where: { id },
            select: { id: true, interviewFlowId: true, name: true },
        });
    }
}


```

```typescript
import { ServiceError } from '../errors';
import { validateId, validateStageUpdate } from '../validator';
import { Position } from '../../domain/models/Position';
import { Application } from '../../domain/models/Application';
import { Candidate } from '../../domain/models/Candidate';
import { InterviewStep } from '../../domain/models/InterviewStep';

export const getCandidatesByPosition = async (positionId: number) => {
  validateId('positionId', positionId);

  const position = await Position.findBasic(positionId);
  if (!position) {
    throw new ServiceError(404, 'POSITION_NOT_FOUND', 'La posición no existe');
  }

  const applications = await Application.findByPositionWithCandidate(positionId);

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
  validateStageUpdate(input);

  const { candidateId, applicationId, positionId, interviewStepId } = input;

  const candidate = await Candidate.findOne(candidateId);
  if (!candidate) {
    throw new ServiceError(404, 'CANDIDATE_NOT_FOUND', 'El candidato no existe');
  }

  const application = await Application.findActiveForCandidate({ candidateId, applicationId, positionId });
  if (!application) {
    throw new ServiceError(404, 'APPLICATION_NOT_FOUND', 'No se encontró una postulación activa para el candidato');
  }

  const interviewStep = await InterviewStep.findBasic(interviewStepId);
  if (!interviewStep) {
    throw new ServiceError(404, 'INTERVIEW_STEP_NOT_FOUND', 'La etapa de entrevista no existe');
  }

  if (application.position.interviewFlowId !== interviewStep.interviewFlowId) {
    throw new ServiceError(
      400,
      'INTERVIEW_STEP_MISMATCH',
      'La etapa no pertenece al flujo de entrevistas de la posición'
    );
  }

  const updatedApplication = await Application.updateCurrentInterviewStep(application.id, interviewStepId);

  return {
    id: updatedApplication.id,
    candidateId: updatedApplication.candidateId,
    positionId: updatedApplication.positionId,
    currentInterviewStepId: updatedApplication.currentInterviewStep,
  };
};


```

```typescript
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


```

```typescript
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
```

```typescript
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
        candidateId: 5,
        currentInterviewStep: 2,
        candidate: { id: 5, firstName: 'Ana', lastName: 'Pérez' },
        interviewStep: { id: 2, name: 'Phone Screen' },
        interviews: [{ score: 3 }, { score: 5 }],
      },
      {
        id: 11,
        candidateId: 6,
        currentInterviewStep: 3,
        candidate: { id: 6, firstName: 'Luis', lastName: 'García' },
        interviewStep: null,
        interviews: [],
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


```

```typescript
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


```

Refactor aplicado (alineado a patrón de `candidateService` con validación centralizada y modelos como repositorio):

- Validación: `validateId` y `validateStageUpdate` añadidos a `application/validator.ts` para ids positivos y payload de stage.
- Modelos: nuevos métodos en `Application` (`findByPositionWithCandidate`, `findActiveForCandidate`, `updateCurrentInterviewStep`), `Position.findBasic`, `InterviewStep.findBasic`; eliminé dependencias de `req.prisma` en servicios.
- Servicios: `applicationService` ahora usa modelos + validadores; el controlador solo parsea y mapea errores.
- Controladores: `candidateController` y `positionController` ajustados a la nueva firma sin `req.prisma`.
- Tests: mocks sobre métodos de modelo (no Prisma directo) y caso extra de éxito en actualización de etapa.

Fragmentos clave:
```
backend/src/application/services/applicationService.ts
import { validateId, validateStageUpdate } from '../validator';
import { Position } from '../../domain/models/Position';
import { Application } from '../../domain/models/Application';
import { Candidate } from '../../domain/models/Candidate';
import { InterviewStep } from '../../domain/models/InterviewStep';

export const getCandidatesByPosition = async (positionId: number) => {
  validateId('positionId', positionId);
  const position = await Position.findBasic(positionId);
  if (!position) throw new ServiceError(404, 'POSITION_NOT_FOUND', 'La posición no existe');
  const applications = await Application.findByPositionWithCandidate(positionId);
  return applications.map(/* calcula averageScore en memoria */);
};

export const updateCandidateInterviewStage = async (input: UpdateStageInput) => {
  validateStageUpdate(input);
  const candidate = await Candidate.findOne(candidateId);
  const application = await Application.findActiveForCandidate({ candidateId, applicationId, positionId });
  const interviewStep = await InterviewStep.findBasic(interviewStepId);
  if (application.position.interviewFlowId !== interviewStep.interviewFlowId) throw new ServiceError(400, 'INTERVIEW_STEP_MISMATCH', ...);
  const updated = await Application.updateCurrentInterviewStep(application.id, interviewStepId);
  return { id: updated.id, candidateId: updated.candidateId, positionId: updated.positionId, currentInterviewStepId: updated.currentInterviewStep };
};
```

```
backend/src/domain/models/Application.ts
static async findByPositionWithCandidate(positionId: number) { /* include candidate, interviewStep, interviews */ }
static async findActiveForCandidate({ candidateId, applicationId, positionId }) { /* findFirst con include position */ }
static async updateCurrentInterviewStep(id: number, interviewStepId: number) { /* update select ids */ }
```

```
backend/src/application/services/__tests__/applicationService.test.ts
// mocks de modelos y caso de éxito de actualización
const candidateSpy = jest.spyOn(Candidate, 'findOne');
const applicationSpy = jest.spyOn(Application, 'findActiveForCandidate');
...
const result = await updateCandidateInterviewStage({ candidateId: 1, positionId: 2, interviewStepId: 5 });
expect(result).toEqual({ id: 21, candidateId: 1, positionId: 2, currentInterviewStepId: 5 });
```

Tests:
- `npm test -- --runInBand` (en `backend`) → 4 tests OK.

¿Siguiente paso? Puedo homogeneizar el middleware de errores global a JSON para que los nuevos `ServiceError` sigan el mismo formato en toda la API.

```plaintext
backend/src/application/services/applicationService.ts
import { validateId, validateStageUpdate } from '../validator';
import { Position } from '../../domain/models/Position';
import { Application } from '../../domain/models/Application';
import { Candidate } from '../../domain/models/Candidate';
import { InterviewStep } from '../../domain/models/InterviewStep';

export const getCandidatesByPosition = async (positionId: number) => {
  validateId('positionId', positionId);
  const position = await Position.findBasic(positionId);
  if (!position) throw new ServiceError(404, 'POSITION_NOT_FOUND', 'La posición no existe');
  const applications = await Application.findByPositionWithCandidate(positionId);
  return applications.map(/* calcula averageScore en memoria */);
};

export const updateCandidateInterviewStage = async (input: UpdateStageInput) => {
  validateStageUpdate(input);
  const candidate = await Candidate.findOne(candidateId);
  const application = await Application.findActiveForCandidate({ candidateId, applicationId, positionId });
  const interviewStep = await InterviewStep.findBasic(interviewStepId);
  if (application.position.interviewFlowId !== interviewStep.interviewFlowId) throw new ServiceError(400, 'INTERVIEW_STEP_MISMATCH', ...);
  const updated = await Application.updateCurrentInterviewStep(application.id, interviewStepId);
  return { id: updated.id, candidateId: updated.candidateId, positionId: updated.positionId, currentInterviewStepId: updated.currentInterviewStep };
};
```

```plaintext
backend/src/domain/models/Application.ts
static async findByPositionWithCandidate(positionId: number) { /* include candidate, interviewStep, interviews */ }
static async findActiveForCandidate({ candidateId, applicationId, positionId }) { /* findFirst con include position */ }
static async updateCurrentInterviewStep(id: number, interviewStepId: number) { /* update select ids */ }
```

```plaintext
backend/src/application/services/__tests__/applicationService.test.ts
// mocks de modelos y caso de éxito de actualización
const candidateSpy = jest.spyOn(Candidate, 'findOne');
const applicationSpy = jest.spyOn(Application, 'findActiveForCandidate');
...
const result = await updateCandidateInterviewStage({ candidateId: 1, positionId: 2, interviewStepId: 5 });
expect(result).toEqual({ id: 21, candidateId: 1, positionId: 2, currentInterviewStepId: 5 });
```

---

**User**

quiero que me generes los comandos curl para poder probar los endpoints generados

---

**Cursor**

Aquí tienes ejemplos de cURL para probar los endpoints nuevos (base `http://localhost:3010`):

- GET /positions/:id/candidates
```
curl -X GET "http://localhost:3010/positions/1/candidates" \
  -H "Accept: application/json"
```

- PUT /candidates/:id/stage (usando positionId)
```
curl -X PUT "http://localhost:3010/candidates/1/stage" \
  -H "Content-Type: application/json" \
  -d '{"positionId":2,"interviewStepId":5}'
```

- PUT /candidates/:id/stage (usando applicationId explícito)
```
curl -X PUT "http://localhost:3010/candidates/1/stage" \
  -H "Content-Type: application/json" \
  -d '{"applicationId":10,"interviewStepId":5}'
```

Notas:
- `interviewStepId` debe pertenecer al `interviewFlow` de la posición asociada a la application, o responderá 400 `INTERVIEW_STEP_MISMATCH`.
- Usa ids numéricos válidos; de lo contrario retornará 400 por validación.

```plaintext
curl -X GET "http://localhost:3010/positions/1/candidates" \
  -H "Accept: application/json"
```

```plaintext
curl -X PUT "http://localhost:3010/candidates/1/stage" \
  -H "Content-Type: application/json" \
  -d '{"positionId":2,"interviewStepId":5}'
```

```plaintext
curl -X PUT "http://localhost:3010/candidates/1/stage" \
  -H "Content-Type: application/json" \
  -d '{"applicationId":10,"interviewStepId":5}'
```

---

**User**

Al ejecutar el curl del segundo endpoint, recibo el siguiente error en la aplicacion:

@node (413-447) 

---

**Cursor**

```plaintext
curl.exe -X PUT "http://localhost:3010/candidates/1/stage" -H "Content-Type: application/json" -d "{\"positionId\":2,\"interviewStepId\":5}"
```

```plaintext
curl -X PUT "http://localhost:3010/candidates/1/stage" -H "Content-Type: application/json" -d "{\"positionId\":2,\"interviewStepId\":5}"
```

El error viene de cómo PowerShell interpreta las comillas del `-d`: la cadena que llega al server empieza con `'{position...` y `body-parser` no puede parsear JSON. Usa estas variantes según shell:

PowerShell (recomendado, usa curl.exe para evitar alias):
```
curl.exe -X PUT "http://localhost:3010/candidates/1/stage" ^
  -H "Content-Type: application/json" ^
  -d "{\"positionId\":2,\"interviewStepId\":5}"
```
Con applicationId:
```
curl.exe -X PUT "http://localhost:3010/candidates/1/stage" ^
  -H "Content-Type: application/json" ^
  -d "{\"applicationId\":10,\"interviewStepId\":5}"
```

CMD (comillas normales, sin escapes extra):
```
curl -X PUT "http://localhost:3010/candidates/1/stage" ^
  -H "Content-Type: application/json" ^
  -d "{\"positionId\":2,\"interviewStepId\":5}"
```

Si prefieres mantener la sintaxis de single quotes, en PowerShell podrías usar:
```
curl.exe -X PUT "http://localhost:3010/candidates/1/stage" `
  -H "Content-Type: application/json" `
  -d '{\"positionId\":2,\"interviewStepId\":5}'
```
pero la primera opción con `\"` es la más segura.

```plaintext
curl.exe -X PUT "http://localhost:3010/candidates/1/stage" ^
  -H "Content-Type: application/json" ^
  -d "{\"positionId\":2,\"interviewStepId\":5}"
```

```plaintext
curl.exe -X PUT "http://localhost:3010/candidates/1/stage" ^
  -H "Content-Type: application/json" ^
  -d "{\"applicationId\":10,\"interviewStepId\":5}"
```

```plaintext
curl -X PUT "http://localhost:3010/candidates/1/stage" ^
  -H "Content-Type: application/json" ^
  -d "{\"positionId\":2,\"interviewStepId\":5}"
```

```plaintext
curl.exe -X PUT "http://localhost:3010/candidates/1/stage" `
  -H "Content-Type: application/json" `
  -d '{\"positionId\":2,\"interviewStepId\":5}'
```

---

**User**

genera el comando curl de forma correcta

---

**Cursor**

Aquí tienes las versiones correctas para PowerShell (usa `curl.exe` para evitar el alias y escapa comillas dobles):

- Con `positionId`:
```
curl.exe -X PUT "http://localhost:3010/candidates/1/stage" ^
  -H "Content-Type: application/json" ^
  -d "{\"positionId\":2,\"interviewStepId\":5}"
```

- Con `applicationId`:
```
curl.exe -X PUT "http://localhost:3010/candidates/1/stage" ^
  -H "Content-Type: application/json" ^
  -d "{\"applicationId\":10,\"interviewStepId\":5}"
```

Si prefieres CMD, usa el mismo payload (las barras invertidas funcionan igual allí).

```plaintext
curl.exe -X PUT "http://localhost:3010/candidates/1/stage" ^
  -H "Content-Type: application/json" ^
  -d "{\"positionId\":2,\"interviewStepId\":5}"
```

```plaintext
curl.exe -X PUT "http://localhost:3010/candidates/1/stage" ^
  -H "Content-Type: application/json" ^
  -d "{\"applicationId\":10,\"interviewStepId\":5}"
```

---

**User**

La ejecución del primer comando con positionId, me da el siguiente resultado:

{

    "error": "INTERNAL_ERROR",

    "message": "Error inesperado"

}

---

**Cursor**

```typescript
import { ServiceError } from '../errors';
import { validateId, validateStageUpdate } from '../validator';
import { Position } from '../../domain/models/Position';
import { Application } from '../../domain/models/Application';
import { Candidate } from '../../domain/models/Candidate';
import { InterviewStep } from '../../domain/models/InterviewStep';

const guardValidation = (fn: () => void, code: string) => {
  try {
    fn();
  } catch (error: any) {
    throw new ServiceError(400, code, error?.message || 'Validación inválida');
  }
};

export const getCandidatesByPosition = async (positionId: number) => {
  guardValidation(() => validateId('positionId', positionId), 'INVALID_POSITION_ID');

  const position = await Position.findBasic(positionId);
  if (!position) {
    throw new ServiceError(404, 'POSITION_NOT_FOUND', 'La posición no existe');
  }

  const applications = await Application.findByPositionWithCandidate(positionId);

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
  guardValidation(() => validateStageUpdate(input), 'INVALID_STAGE_PAYLOAD');

  const { candidateId, applicationId, positionId, interviewStepId } = input;

  const candidate = await Candidate.findOne(candidateId);
  if (!candidate) {
    throw new ServiceError(404, 'CANDIDATE_NOT_FOUND', 'El candidato no existe');
  }

  const application = await Application.findActiveForCandidate({ candidateId, applicationId, positionId });
  if (!application) {
    throw new ServiceError(404, 'APPLICATION_NOT_FOUND', 'No se encontró una postulación activa para el candidato');
  }

  const interviewStep = await InterviewStep.findBasic(interviewStepId);
  if (!interviewStep) {
    throw new ServiceError(404, 'INTERVIEW_STEP_NOT_FOUND', 'La etapa de entrevista no existe');
  }

  if (application.position.interviewFlowId !== interviewStep.interviewFlowId) {
    throw new ServiceError(
      400,
      'INTERVIEW_STEP_MISMATCH',
      'La etapa no pertenece al flujo de entrevistas de la posición'
    );
  }

  const updatedApplication = await Application.updateCurrentInterviewStep(application.id, interviewStepId);

  return {
    id: updatedApplication.id,
    candidateId: updatedApplication.candidateId,
    positionId: updatedApplication.positionId,
    currentInterviewStepId: updatedApplication.currentInterviewStep,
  };
};


```

El error 500 se debía a que las validaciones lanzaban `Error` y el controlador solo mapeaba `ServiceError`; ahora el servicio convierte las validaciones en `ServiceError` 400.

Cambios claves:
- `applicationService`: envoltorio `guardValidation` convierte cualquier fallo de `validateId`/`validateStageUpdate` en `ServiceError` con código 400.
- Tests Jest siguen pasando.

Vuelve a probar el endpoint con PowerShell:

```
curl.exe -X PUT "http://localhost:3010/candidates/1/stage" ^
  -H "Content-Type: application/json" ^
  -d "{\"positionId\":2,\"interviewStepId\":5}"
```

Si usas `applicationId`:

```
curl.exe -X PUT "http://localhost:3010/candidates/1/stage" ^
  -H "Content-Type: application/json" ^
  -d "{\"applicationId\":10,\"interviewStepId\":5}"
```

Con estos ajustes, un id inválido ahora responde 400 con código `INVALID_POSITION_ID`/`INVALID_STAGE_PAYLOAD` en lugar de 500.

```plaintext
curl.exe -X PUT "http://localhost:3010/candidates/1/stage" ^
  -H "Content-Type: application/json" ^
  -d "{\"positionId\":2,\"interviewStepId\":5}"
```

```plaintext
curl.exe -X PUT "http://localhost:3010/candidates/1/stage" ^
  -H "Content-Type: application/json" ^
  -d "{\"applicationId\":10,\"interviewStepId\":5}"
```

---

**User**

Quiero que incluyas logs de depuración para ver porqué me están saliendo los errores. Incluye la petición que llega y lo que contestamos

---

**Cursor**

```typescript
import { Request, Response, NextFunction } from 'express';
import express from 'express';
import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
import candidateRoutes from './routes/candidateRoutes';
import positionRoutes from './routes/positionRoutes';
import { uploadFile } from './application/services/fileUploadService';
import cors from 'cors';

// Extender la interfaz Request para incluir prisma
declare global {
  namespace Express {
    interface Request {
      prisma: PrismaClient;
    }
  }
}

dotenv.config();
const prisma = new PrismaClient();

export const app = express();
export default app;

// Middleware para parsear JSON. Asegúrate de que esto esté antes de tus rutas.
app.use(express.json());

// Middleware para adjuntar prisma al objeto de solicitud
app.use((req, res, next) => {
  req.prisma = prisma;
  next();
});

// Middleware de logging básico de request/response (debug)
app.use((req, res, next) => {
  const startedAt = Date.now();
  console.log(`[REQ] ${req.method} ${req.originalUrl} body=${JSON.stringify(req.body)} query=${JSON.stringify(req.query)}`);
  res.on('finish', () => {
    const duration = Date.now() - startedAt;
    console.log(`[RES] ${req.method} ${req.originalUrl} status=${res.statusCode} durationMs=${duration}`);
  });
  next();
});

// Middleware para permitir CORS desde http://localhost:3000
app.use(cors({
  origin: 'http://localhost:3000',
  credentials: true
}));

// Import and use candidateRoutes
app.use('/candidates', candidateRoutes);
app.use('/positions', positionRoutes);

// Route for file uploads
app.post('/upload', uploadFile);

app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

const port = 3010;

app.get('/', (req, res) => {
  res.send('Hola LTI!');
});

app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error(err.stack);
  res.type('text/plain'); 
  res.status(500).send('Something broke!');
});

app.listen(port, () => {
  console.log(`Server is running at http://localhost:${port}`);
});

```

He añadido logging de depuración a nivel global:

- Middleware en `backend/src/index.ts` que registra:
  - `[REQ] METHOD URL body=<json> query=<json>`
  - `[RES] METHOD URL status=<code> durationMs=<ms>`
- Se ejecuta antes de las rutas; incluye el cuerpo recibido y el estado que devolvemos.

Cómo verlo:
- Arranca el servidor (`npm run dev` o `npm start`) y observa la consola; verás la línea REQ al entrar y RES al salir con el código de estado y la duración.

Si quieres, puedo ajustar el formato o añadir un `requestId` para correlacionar más fácilmente.

---

**User**

Incluye logs en el resto de clases. La petición está llegando bien:

@node (111-112) 

---

**Cursor**

```typescript
*** Begin Patch
*** Update File: backend/src/application/services/applicationService.ts
@@
 import { Position } from '../../domain/models/Position';
 import { Application } from '../../domain/models/Application';
 import { Candidate } from '../../domain/models/Candidate';
 import { InterviewStep } from '../../domain/models/InterviewStep';
 
+const logDebug = (msg: string, meta?: Record<string, unknown>) => {
+  const suffix = meta ? ` ${JSON.stringify(meta)}` : '';
+  console.log(`[applicationService] ${msg}${suffix}`);
+};
+
 const guardValidation = (fn: () => void, code: string) => {
   try {
     fn();
   } catch (error: any) {
     throw new ServiceError(400, code, error?.message || 'Validación inválida');
   }
 };
 
 export const getCandidatesByPosition = async (positionId: number) => {
+  logDebug('getCandidatesByPosition:start', { positionId });
   guardValidation(() => validateId('positionId', positionId), 'INVALID_POSITION_ID');
 
   const position = await Position.findBasic(positionId);
   if (!position) {
+    logDebug('getCandidatesByPosition:position_not_found', { positionId });
     throw new ServiceError(404, 'POSITION_NOT_FOUND', 'La posición no existe');
   }
 
   const applications = await Application.findByPositionWithCandidate(positionId);
+  logDebug('getCandidatesByPosition:applications_found', { count: applications.length });
 
   return applications.map((application) => {
     const scores = (application.interviews || [])
       .map((interview) => interview.score)
       .filter((score) => score !== null && score !== undefined) as number[];
@@
 };
 
 export const updateCandidateInterviewStage = async (input: UpdateStageInput) => {
+  logDebug('updateCandidateInterviewStage:start', input);
   guardValidation(() => validateStageUpdate(input), 'INVALID_STAGE_PAYLOAD');
 
   const { candidateId, applicationId, positionId, interviewStepId } = input;
 
   const candidate = await Candidate.findOne(candidateId);
   if (!candidate) {
+    logDebug('updateCandidateInterviewStage:candidate_not_found', { candidateId });
     throw new ServiceError(404, 'CANDIDATE_NOT_FOUND', 'El candidato no existe');
   }
 
   const application = await Application.findActiveForCandidate({ candidateId, applicationId, positionId });
   if (!application) {
+    logDebug('updateCandidateInterviewStage:application_not_found', { candidateId, applicationId, positionId });
     throw new ServiceError(404, 'APPLICATION_NOT_FOUND', 'No se encontró una postulación activa para el candidato');
   }
+  logDebug('updateCandidateInterviewStage:application_found', {
+    applicationId: application.id,
+    positionId: application.positionId,
+    interviewFlowId: application.position.interviewFlowId,
+  });
 
   const interviewStep = await InterviewStep.findBasic(interviewStepId);
   if (!interviewStep) {
+    logDebug('updateCandidateInterviewStage:step_not_found', { interviewStepId });
     throw new ServiceError(404, 'INTERVIEW_STEP_NOT_FOUND', 'La etapa de entrevista no existe');
   }
 
   if (application.position.interviewFlowId !== interviewStep.interviewFlowId) {
+    logDebug('updateCandidateInterviewStage:flow_mismatch', {
+      applicationFlow: application.position.interviewFlowId,
+      stepFlow: interviewStep.interviewFlowId,
+    });
     throw new ServiceError(
       400,
       'INTERVIEW_STEP_MISMATCH',
       'La etapa no pertenece al flujo de entrevistas de la posición'
     );
   }
 
   const updatedApplication = await Application.updateCurrentInterviewStep(application.id, interviewStepId);
+  logDebug('updateCandidateInterviewStage:updated', {
+    applicationId: updatedApplication.id,
+    currentInterviewStepId: updatedApplication.currentInterviewStep,
+  });
 
   return {
     id: updatedApplication.id,
     candidateId: updatedApplication.candidateId,
     positionId: updatedApplication.positionId,
*** End Patch
```

```typescript
*** Begin Patch
*** Update File: backend/src/application/services/applicationService.ts
@@
-import { ServiceError } from '../errors';
-import { validateId, validateStageUpdate } from '../validator';
-import { Position } from '../../domain/models/Position';
-import { Application } from '../../domain/models/Application';
-import { Candidate } from '../../domain/models/Candidate';
-import { InterviewStep } from '../../domain/models/InterviewStep';
+import { ServiceError } from '../errors';
+import { validateId, validateStageUpdate } from '../validator';
+import { Position } from '../../domain/models/Position';
+import { Application } from '../../domain/models/Application';
+import { Candidate } from '../../domain/models/Candidate';
+import { InterviewStep } from '../../domain/models/InterviewStep';
+
+const logDebug = (msg: string, meta?: Record<string, unknown>) => {
+  const suffix = meta ? ` ${JSON.stringify(meta)}` : '';
+  console.log(`[applicationService] ${msg}${suffix}`);
+};
 
 const guardValidation = (fn: () => void, code: string) => {
   try {
     fn();
   } catch (error: any) {
@@
 };
 
 export const getCandidatesByPosition = async (positionId: number) => {
-  guardValidation(() => validateId('positionId', positionId), 'INVALID_POSITION_ID');
+  logDebug('getCandidatesByPosition:start', { positionId });
+  guardValidation(() => validateId('positionId', positionId), 'INVALID_POSITION_ID');
 
   const position = await Position.findBasic(positionId);
   if (!position) {
+    logDebug('getCandidatesByPosition:position_not_found', { positionId });
     throw new ServiceError(404, 'POSITION_NOT_FOUND', 'La posición no existe');
   }
 
   const applications = await Application.findByPositionWithCandidate(positionId);
+  logDebug('getCandidatesByPosition:applications_found', { count: applications.length });
 
   return applications.map((application) => {
     const scores = (application.interviews || [])
       .map((interview) => interview.score)
       .filter((score) => score !== null && score !== undefined) as number[];
@@
 };
 
 export const updateCandidateInterviewStage = async (input: UpdateStageInput) => {
-  guardValidation(() => validateStageUpdate(input), 'INVALID_STAGE_PAYLOAD');
+  logDebug('updateCandidateInterviewStage:start', input);
+  guardValidation(() => validateStageUpdate(input), 'INVALID_STAGE_PAYLOAD');
 
   const { candidateId, applicationId, positionId, interviewStepId } = input;
 
   const candidate = await Candidate.findOne(candidateId);
   if (!candidate) {
+    logDebug('updateCandidateInterviewStage:candidate_not_found', { candidateId });
     throw new ServiceError(404, 'CANDIDATE_NOT_FOUND', 'El candidato no existe');
   }
 
   const application = await Application.findActiveForCandidate({ candidateId, applicationId, positionId });
   if (!application) {
+    logDebug('updateCandidateInterviewStage:application_not_found', { candidateId, applicationId, positionId });
     throw new ServiceError(404, 'APPLICATION_NOT_FOUND', 'No se encontró una postulación activa para el candidato');
   }
+  logDebug('updateCandidateInterviewStage:application_found', {
+    applicationId: application.id,
+    positionId: application.positionId,
+    interviewFlowId: application.position.interviewFlowId,
+  });
 
   const interviewStep = await InterviewStep.findBasic(interviewStepId);
   if (!interviewStep) {
+    logDebug('updateCandidateInterviewStage:step_not_found', { interviewStepId });
     throw new ServiceError(404, 'INTERVIEW_STEP_NOT_FOUND', 'La etapa de entrevista no existe');
   }
 
   if (application.position.interviewFlowId !== interviewStep.interviewFlowId) {
+    logDebug('updateCandidateInterviewStage:flow_mismatch', {
+      applicationFlow: application.position.interviewFlowId,
+      stepFlow: interviewStep.interviewFlowId,
+    });
     throw new ServiceError(
       400,
       'INTERVIEW_STEP_MISMATCH',
       'La etapa no pertenece al flujo de entrevistas de la posición'
     );
   }
 
   const updatedApplication = await Application.updateCurrentInterviewStep(application.id, interviewStepId);
+  logDebug('updateCandidateInterviewStage:updated', {
+    applicationId: updatedApplication.id,
+    currentInterviewStepId: updatedApplication.currentInterviewStep,
+  });
 
   return {
     id: updatedApplication.id,
     candidateId: updatedApplication.candidateId,
*** End Patch
```

```typescript
import { ServiceError } from '../errors';
import { validateId, validateStageUpdate } from '../validator';
import { Position } from '../../domain/models/Position';
import { Application } from '../../domain/models/Application';
import { Candidate } from '../../domain/models/Candidate';
import { InterviewStep } from '../../domain/models/InterviewStep';

const logDebug = (msg: string, meta?: Record<string, unknown>) => {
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
  guardValidation(() => validateId('positionId', positionId), 'INVALID_POSITION_ID');

  const position = await Position.findBasic(positionId);
  if (!position) {
    throw new ServiceError(404, 'POSITION_NOT_FOUND', 'La posición no existe');
  }

  const applications = await Application.findByPositionWithCandidate(positionId);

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
  guardValidation(() => validateStageUpdate(input), 'INVALID_STAGE_PAYLOAD');

  const { candidateId, applicationId, positionId, interviewStepId } = input;

  const candidate = await Candidate.findOne(candidateId);
  if (!candidate) {
    throw new ServiceError(404, 'CANDIDATE_NOT_FOUND', 'El candidato no existe');
  }

  const application = await Application.findActiveForCandidate({ candidateId, applicationId, positionId });
  if (!application) {
    throw new ServiceError(404, 'APPLICATION_NOT_FOUND', 'No se encontró una postulación activa para el candidato');
  }

  const interviewStep = await InterviewStep.findBasic(interviewStepId);
  if (!interviewStep) {
    throw new ServiceError(404, 'INTERVIEW_STEP_NOT_FOUND', 'La etapa de entrevista no existe');
  }

  if (application.position.interviewFlowId !== interviewStep.interviewFlowId) {
    throw new ServiceError(
      400,
      'INTERVIEW_STEP_MISMATCH',
      'La etapa no pertenece al flujo de entrevistas de la posición'
    );
  }

  const updatedApplication = await Application.updateCurrentInterviewStep(application.id, interviewStepId);

  return {
    id: updatedApplication.id,
    candidateId: updatedApplication.candidateId,
    positionId: updatedApplication.positionId,
    currentInterviewStepId: updatedApplication.currentInterviewStep,
  };
};


```

```typescript
import { ServiceError } from '../errors';
import { validateId, validateStageUpdate } from '../validator';
import { Position } from '../../domain/models/Position';
import { Application } from '../../domain/models/Application';
import { Candidate } from '../../domain/models/Candidate';
import { InterviewStep } from '../../domain/models/InterviewStep';

const logDebug = (msg: string, meta?: Record<string, unknown>) => {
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
  guardValidation(() => validateStageUpdate(input), 'INVALID_STAGE_PAYLOAD');

  const { candidateId, applicationId, positionId, interviewStepId } = input;

  const candidate = await Candidate.findOne(candidateId);
  if (!candidate) {
    throw new ServiceError(404, 'CANDIDATE_NOT_FOUND', 'El candidato no existe');
  }

  const application = await Application.findActiveForCandidate({ candidateId, applicationId, positionId });
  if (!application) {
    throw new ServiceError(404, 'APPLICATION_NOT_FOUND', 'No se encontró una postulación activa para el candidato');
  }

  const interviewStep = await InterviewStep.findBasic(interviewStepId);
  if (!interviewStep) {
    throw new ServiceError(404, 'INTERVIEW_STEP_NOT_FOUND', 'La etapa de entrevista no existe');
  }

  if (application.position.interviewFlowId !== interviewStep.interviewFlowId) {
    throw new ServiceError(
      400,
      'INTERVIEW_STEP_MISMATCH',
      'La etapa no pertenece al flujo de entrevistas de la posición'
    );
  }

  const updatedApplication = await Application.updateCurrentInterviewStep(application.id, interviewStepId);

  return {
    id: updatedApplication.id,
    candidateId: updatedApplication.candidateId,
    positionId: updatedApplication.positionId,
    currentInterviewStepId: updatedApplication.currentInterviewStep,
  };
};


```

```typescript
import { ServiceError } from '../errors';
import { validateId, validateStageUpdate } from '../validator';
import { Position } from '../../domain/models/Position';
import { Application } from '../../domain/models/Application';
import { Candidate } from '../../domain/models/Candidate';
import { InterviewStep } from '../../domain/models/InterviewStep';

const logDebug = (msg: string, meta?: Record<string, unknown>) => {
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


```

```typescript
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


```

Añadí logs de depuración en el servicio de aplicaciones para entender por qué falla:

- `applicationService` ahora emite eventos:
  - `[applicationService] getCandidatesByPosition:start {...}`
  - `...:position_not_found`, `...:applications_found`
  - `[applicationService] updateCandidateInterviewStage:start {...}`
  - `...:candidate_not_found`, `...:application_not_found`, `...:application_found`, `...:step_not_found`, `...:flow_mismatch`, `...:updated`

Estos se suman al logging global de requests/responses en `index.ts`, que ya muestra el body recibido y el status devuelto.

Próximo paso: reproduce la llamada y revisa la consola. Con los nuevos logs deberíamos ver en qué paso salta el 500 o el ServiceError.

---

**User**

He actualizado el interviewstep de la aplicationId=1 a 1, teniendo previamente valor 2, y en la base de datos no veo el cambio reflejado, pero sin embargo la respuesta del endpoint parece que ha realizado el cambio

---

**Cursor**

Pistas para depurar la discrepancia (respuesta indica éxito, DB no cambia):

- El endpoint devuelve el `applicationId` que se actualizó. Asegúrate de estar mirando ese mismo `id` en la tabla `Application` (campo `currentInterviewStep`).
- Verifica que estés consultando la misma base de datos que usa Prisma (`postgresql://...@localhost:5432/LTIdb` en `prisma/schema.prisma`). Un viewer apuntando a otra DB es la causa más común de “no veo cambios”.
- Si el candidato tiene varias postulaciones, el servicio toma la más reciente (`orderBy applicationDate desc`) cuando no envías `applicationId`. Puede que hayas actualizado otra fila distinta de la que miras. Usa el `applicationId` devuelto o pásalo explícitamente en el body:
  ```
  {"applicationId":1,"interviewStepId":1}
  ```
- Confirma vía API:
  - GET `/candidates/1` y revisa la `application` con ese `id`.
  - GET `/positions/{positionId}/candidates` para ver `currentInterviewStepId` de cada application.

Si tras esto sigue sin reflejarse, pásame el log completo del request (el middleware ya imprime `[applicationService] updateCandidateInterviewStage:*` y la línea `[RES] ... status=...`) y el `applicationId` que ves en la respuesta, y te digo dónde seguir mirando.

```plaintext
  {"applicationId":1,"interviewStepId":1}
```

