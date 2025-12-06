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


