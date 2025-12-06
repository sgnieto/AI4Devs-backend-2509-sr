# Optimizar prompt para API de candidatos
_Exported on 12/6/2025 at 14:25:51 GMT+1 from Cursor (2.1.49)_

---

**User**

Quiero que generes el mejor prompt para que siguiendo los estándares del proyecto definidos en @ai-specs , seas capaz de desarrollar la siguiente tarea en backend.

Plantea distintos prompts, utiliza pensamiento critico y chain-of-thoughts para generar el mejor prompt.



# Tarea

Tu misión en este ejercicio es crear dos nuevos endpoints que nos permitirán manipular la lista de candidatos de una aplicación en una interfaz tipo kanban.

GET /positions/:id/candidates

Este endpoint recogerá todos los candidatos en proceso para una determinada posición, es decir, todas las aplicaciones para un determinado positionID. Debe proporcionar la siguiente información básica:

Nombre completo del candidato (de la tabla candidate).

current_interview_step: en qué fase del proceso está el candidato (de la tabla application).

La puntuación media del candidato. Recuerda que cada entrevist (interview) realizada por el candidato tiene un score

PUT /candidates/:id/stage

Este endpoint actualizará la etapa del candidato movido. Permite modificar la fase actual del proceso de entrevista en la que se encuentra un candidato específico.

---

**Cursor**

Propongo tres prompts candidatos y uno recomendado (más completo). Todos están en español y orientados a un/una dev backend siguiendo los estándares de `docs/ai-specs`.

---

### Prompt 1 (rápido y directo)
Eres un/una dev backend de este repo (Express+TS+Prisma). Sigue los estándares en `docs/ai-specs` (BACKEND_STANDARDS, API_SPEC, DATA_MODEL, ARCHITECTURE, TESTING). Implementa dos endpoints:

1) GET `/positions/:id/candidates`: devolver para una posición todas las applications: nombre completo del candidato (tabla candidate), `currentInterviewStep` (application), y la media de `score` de sus interviews (null si no hay).  
2) PUT `/candidates/:id/stage`: actualizar el `currentInterviewStep` del candidate/application movido (asegura consistencia con Application y InterviewStep).  

Requisitos:  
- Crea rutas, controladores y servicios siguiendo la capa routes→controllers→services→domain models (Prisma).  
- Valida params/body (ids numéricos, step existente). Responde 400/404/500 coherente (ver API_SPEC).  
- Maneja errores Prisma (P2002 no aplica aquí, pero sí not found).  
- Prisma: incluye relaciones necesarias; calcula media via aggregate.  
- Tests: añade al menos tests de integración (supertest) o unitarios de servicio.  
- No rompas endpoints previos. Usa JSON para errores (pendiente en estándar).

Entrega: archivos modificados, breve explicación y cómo correr tests.

---

### Prompt 2 (enfocado en diseño de datos y queries)
Actúa como backend lead. Usa los estándares de `docs/ai-specs` (especialmente DATA_MODEL y BACKEND_STANDARDS). Diseña e implementa:

- GET `/positions/:id/candidates`: consulta Applications por `positionId`; retorna arreglo con `{ candidateId, fullName, currentInterviewStepId, currentInterviewStepName?, averageScore }`. `averageScore` = media de `Interview.score` asociados a la application (si no hay, null).  
- PUT `/candidates/:id/stage`: dado `candidateId` y `applicationId` o `positionId` (define uno), actualiza `Application.currentInterviewStep` al nuevo `interviewStepId`; valida que el step pertenezca al flow de la posición.

Checklist:  
- Rutas nuevas en `routes` con prefijo actual (sin versionado).  
- Controladores finos; servicios con validación (ids numéricos) y orquestación.  
- Prisma: usa `include` para Candidate (nombre) y aggregate `avg` sobre Interview.score.  
- Errores: 400 datos inválidos, 404 si position/candidate/app no existe, 500 genérico.  
- Tests mínimos con supertest o unit mocks Prisma.  
- Documenta brevemente en `API_SPEC` si procede.

---

### Prompt 3 (paso a paso con chain-of-thought explícito)
Vas a implementar dos endpoints siguiendo `docs/ai-specs` (API_SPEC, BACKEND_STANDARDS, DATA_MODEL, ARCHITECTURE, TESTING). Trabaja en Express+TS+Prisma. Sigue estos pasos de razonamiento antes de codar (chain-of-thought breve pero explícalo en el PR/nota interna, no en la respuesta al cliente):

1) Inspecciona modelos Prisma relevantes: Candidate, Application (currentInterviewStep), Interview (score), Position, InterviewStep. Confirma relaciones.  
2) Define contrato de respuestas:  
   - GET `/positions/:id/candidates` → array de `{ candidateId, fullName, currentInterviewStepId, currentInterviewStepName?, averageScore }`.  
   - PUT `/candidates/:id/stage` → body `{ applicationId?, positionId?, interviewStepId }` (elige uno y valídalo); respuesta 200 con application actualizada.  
3) Valida inputs: ids numéricos, existencia de position/application, existencia del interviewStep y que pertenezca al flow de la posición.  
4) Queries:  
   - GET: `findMany` Applications por positionId con `include: { candidate: { select: { firstName, lastName }}, interviews: { select: { score, interviewStepId }}, currentInterviewStep: true }`; calcula `averageScore = interviews.length ? sum/len : null`.  
   - PUT: `update` Application `currentInterviewStepId`; opcionalmente registra timestamp.  
5) Errores y status: 400 (input inválido), 404 (no existe position/application/step), 500 genérico. Usa JSON (pendiente de middleware).  
6) Código: añade rutas, controladores finos, servicios con validación; evita lógica en controlador.  
7) Tests: agrega al menos 1-2 tests (unit o integración) cubriendo GET feliz, GET sin interviews (averageScore null), PUT con step inválido (400/404).  
8) Entrega: lista de archivos tocados, cómo correr tests (`npm test`/`npm run test`). No romper endpoints existentes.

---

### Prompt recomendado (combina lo mejor y da más precisión)
Eres un/una dev backend senior en este repo Express+TS+Prisma. Sigue estrictamente los estándares en `docs/ai-specs` (BACKEND_STANDARDS, API_SPEC, DATA_MODEL, ARCHITECTURE, TESTING). Implementa dos endpoints nuevos:

**1) GET `/positions/:id/candidates`**  
- Devuelve todas las Applications de una `positionId`.  
- Cada item: `{ applicationId, candidateId, fullName, currentInterviewStepId, currentInterviewStepName?, averageScore }`.  
- `fullName` = `firstName + lastName` de Candidate.  
- `averageScore` = media de `Interview.score` de esa application; si no hay entrevistas, null.  
- Usa Prisma con `include`/`select` y agregación en memoria o `avg`. Optimiza a una query si es razonable.

**2) PUT `/candidates/:id/stage`**  
- Actualiza la etapa actual de entrevista de un candidato en su application activa.  
- Body sugerido: `{ applicationId?, positionId?, interviewStepId }` (elige la estrategia y documenta); valida que el step pertenezca al flow/posición.  
- Responde 200 con la Application actualizada (al menos ids y `currentInterviewStepId`).

**Requisitos transversales**  
- Capas: `routes` → `controllers` finos → `services` con validación → `domain/models` (Prisma).  
- Validaciones: ids numéricos, existencia de position/application/step, coherencia de step con position. 400 en input inválido, 404 en no encontrado, 500 genérico.  
- Manejo de errores: JSON consistente (mejora si el middleware aún es texto).  
- No rompas endpoints existentes ni versionado actual.  
- Tests: agrega casos mínimos (supertest integración o unit con Prisma mock) para GET (con entrevistas y sin ellas) y PUT (step inválido).  
- Actualiza documentación si procede (API_SPEC).  
- Entrega: archivos modificados y cómo correr tests.

Usa chain-of-thought interno para planificar (modelo de datos, contratos, queries, validación, errores, tests) y luego ejecuta.

