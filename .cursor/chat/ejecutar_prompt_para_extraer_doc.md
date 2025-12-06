# Ejecutar prompt para extraer doc técnica
_Exported on 12/6/2025 at 14:27:03 GMT+1 from Cursor (2.1.49)_

---

**User**

Ejecuta @.cursor/prompts/extraer-doc-tecnica.md 

---

**Cursor**

```markdown
Puntos clave: arquitectura full-stack React+Express, ORM Prisma con PostgreSQL, rutas principales `/candidates` y `/upload`, validaciones en backend, formularios y subida de CV en frontend, tooling (Jest, ESLint/Prettier), docker-compose para base de datos.

# Visión General del Proyecto

- **Stack**: React 18 (CRA), Express + TypeScript, Prisma ORM sobre PostgreSQL, multer para subida de ficheros, CORS habilitado desde `http://localhost:3000`.
- **Módulos principales**:
  - Backend (`backend/src`): enrutado Express (`candidateRoutes`), controladores, servicios de aplicación, modelos de dominio con acceso Prisma, validador y servicio de subida de ficheros.
  - Frontend (`frontend/src`): formulario de alta de candidatos, dashboard básico y componente de subida de CV.
  - Infraestructura: `docker-compose.yml` para Postgres; esquema Prisma en `backend/prisma/schema.prisma`; API documentada en `backend/api-spec.yaml`.
- **Puntos destacables**:
  - Validación de datos antes de persistir candidatos (`validator.ts`).
  - Persistencia relacional completa de Candidate → Education/WorkExperience/Resume/Application.
  - Upload de CV a disco (`/upload`) con filtros MIME (PDF, DOCX).
  - Semillas de datos (`prisma/seed.ts`) para poblar compañía, puestos, flujos de entrevistas y candidatos de ejemplo.
- **Limitaciones actuales**: sin autenticación/autorización, observabilidad mínima, pipelines CI/CD no definidos, frontend base de CRA sin routing conectado.

## Estructura del Repositorio

- `backend/`: API Express TS, Prisma, scripts `dev/build/test`.
- `frontend/`: CRA con React, Bootstrap y servicios fetch/axios para API.
- `docker-compose.yml`: servicio Postgres configurable por variables de entorno.
- `docs/ai-specs/`: documentación técnica generada.

## Dependencias y Herramientas Clave

- Backend: `express`, `@prisma/client`, `multer`, `cors`, `dotenv`; desarrollo con `ts-node-dev`, `jest`, `eslint`, `prettier`.
- Frontend: `react`, `react-bootstrap`, `react-router-dom`, `react-datepicker`, `axios`.
- DB: PostgreSQL; migraciones Prisma.

## Flujo Alto Nivel

1) Frontend envía POST `/upload` (PDF/DOCX) → devuelve `filePath` y `fileType`.
2) Frontend envía POST `/candidates` con datos y CV → backend valida, crea candidato y relaciones.
3) GET `/candidates/:id` devuelve candidato con educaciones, experiencias, CVs y aplicaciones.


```

```markdown
Puntos clave: prerrequisitos (Node, npm, Docker/Postgres), variables de entorno, instalación y scripts, flujo local dev (frontend+backend), migraciones y seed Prisma, convenciones Git y contribución.

# Guía de Desarrollo

## Prerrequisitos
- Node.js >= 18, npm.
- Docker (para Postgres) o Postgres local.
- Variables de entorno (backend):
  - `DATABASE_URL` o `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_PORT` (según `docker-compose.yml`).
  - Opcional: `PORT` (por defecto 3010), ruta `UPLOAD_DIR` [POR COMPLETAR] si se parametriza.

## Setup Local
1. Clonar repo.
2. Backend:
   ```sh
   cd backend
   npm install
   npm run prisma:generate
   npm run prisma:migrate   # crea/actualiza esquema
   npm run prisma:seed      # datos de ejemplo
   npm run dev              # arranca en 3010
   ```
3. Frontend:
   ```sh
   cd frontend
   npm install
   npm start                # arranca en 3000
   ```
4. DB vía Docker:
   ```sh
   DB_USER=postgres DB_PASSWORD=password DB_NAME=mydatabase DB_PORT=5432 docker-compose up -d
   ```

## Scripts y Herramientas
- Backend: `npm run dev` (watch), `npm run build`, `npm start`, `npm test`, comandos Prisma (`init/generate/migrate/seed`).
- Frontend: `npm start`, `npm run build`, `npm test`.
- Linters: ESLint + Prettier en backend; CRA ESLint en frontend.

## Flujo de Trabajo Git (sugerido)
- Branches: `main` protegido; feature branches `feat/*`, `fix/*`, `chore/*`.
- Commits: convención `type(scope): mensaje` (ej. `feat(candidates): validar teléfono`).
- PRs: incluir descripción, pasos de prueba, checklist de lint/tests/migraciones aplicadas.

## Contribución
- Abrir issue describiendo cambio/bug.
- PR checklist sugerido:
  - [ ] Lint ok
  - [ ] Tests relevantes ejecutados/añadidos
  - [ ] Migraciones Prisma aplicadas/documentadas
  - [ ] Docs/README actualizados si procede
  - [ ] Endpoints nuevos añadidos a `API_SPEC.md`

## Entornos
- Dev: localhost 3000/3010, DB local/Docker.
- Staging/Prod: [POR COMPLETAR] (no definidos en repo).


```

```markdown
Puntos clave: entidades principales (Candidate, Education, WorkExperience, Resume, Application, Position, Company, InterviewFlow/Step/Type, Interview), relaciones uno-a-muchos, constraints Prisma (unicidad email), uso en servicios `candidateService`.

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

## Ejemplos de Uso
- Creación desde API POST `/candidates` (ver `API_SPEC.md`).
- Poblar datos con `prisma/seed.ts` para demos y pruebas.


```

```markdown
Puntos clave: arquitectura monolítica simple (frontend React + backend Express), capas backend (routes→controllers→services→model/Prisma), almacenamiento Postgres vía Prisma, subida de ficheros a disco, CORS local, sin auth, diagramas C4 niveles 1-3 y secuencia de alta de candidato.

# Documento de Arquitectura

## Visión General
- Arquitectura de 2 capas cliente-servidor.
- Frontend CRA consume API REST `localhost:3010`.
- Backend Express TS orquesta rutas, validaciones, acceso a datos mediante Prisma.
- Persistencia en PostgreSQL; ficheros subidos al filesystem (`../uploads/`).

## C4 Nivel 1 - Contexto
```mermaid
flowchart LR
  User([Reclutador]) --> Frontend[React App (SPA)]
  Frontend --> API[Express API 3010]
  API --> DB[(PostgreSQL)]
  API --> FS[(Almacenamiento de archivos)]
```

## C4 Nivel 2 - Contenedores
```mermaid
flowchart LR
  subgraph Web
    React[React CRA\nBrowser]
  end
  subgraph Server
    Express[Express + TS]
    Prisma[Prisma Client]
    Multer[Multer Upload]
  end
  DB[(PostgreSQL)]
  FS[(Carpeta uploads)]

  React -->|"HTTP JSON"| Express
  Express --> Prisma
  Express --> Multer
  Prisma --> DB
  Multer --> FS
```

## C4 Nivel 3 - Componentes Backend
```mermaid
flowchart TD
  Routes[/candidateRoutes.ts/] --> Controllers[/candidateController.ts/]
  Controllers --> Services[/candidateService.ts/]
  Controllers --> Upload[/fileUploadService.ts/]
  Services --> Validator[/validator.ts/]
  Services --> DomainModels[/domain models + Prisma/]
  DomainModels --> PrismaClient[(Prisma Client)]
  Upload --> Multer[(Multer)]
  PrismaClient --> Postgres[(PostgreSQL)]
```

## Flujo Principal: Alta de Candidato (sequence)
```mermaid
sequenceDiagram
  participant FE as React SPA
  participant API as Express
  participant Service as candidateService
  participant Prisma as Prisma Client
  FE->>API: POST /upload (multipart)
  API->>API: multer valida MIME y guarda archivo
  API-->>FE: filePath, fileType
  FE->>API: POST /candidates (JSON)
  API->>Service: addCandidate(data)
  Service->>Service: validateCandidateData
  Service->>Prisma: create candidate + relaciones
  Prisma-->>Service: candidato creado
  Service-->>API: resultado
  API-->>FE: 201 Created
```

## Decisiones y Trade-offs
- **ORM Prisma**: productividad y tipado; requiere migraciones sincronizadas.
- **Multer a FS**: sencillo pero no escalable para múltiples instancias; considerar S3/Blob en futuro.
- **Sin autenticación**: facilita demo; riesgo de exposición en producción.
- **Validación manual**: regex en `validator.ts`; podría migrarse a Zod/Joi para consistencia.

## Riesgos y Limitaciones
- Sin control de concurrencia en uploads ni limpieza de ficheros.
- Conexión DB configurada en claro en `schema.prisma`; mover a `.env`.
- Falta de observabilidad, tracing y rate-limiting.


```

```markdown
Puntos clave: estructura recomendada docs, estándar de comentarios y OpenAPI, mantenimiento y responsables, uso de placeholders cuando falte info.

# Estándares de Documentación

## Estructura Recomendada
- `docs/ai-specs/OVERVIEW.md`: visión general.
- `docs/ai-specs/ARCHITECTURE.md`: C4 y flujos.
- `docs/ai-specs/DATA_MODEL.md`: ER y entidades.
- `docs/ai-specs/API_SPEC.md`: contratos REST.
- `docs/ai-specs/DEVELOPMENT_GUIDE.md`: setup y contribución.
- Resto de estándares (backend, frontend, seguridad, testing, observabilidad, devops).

## Convenciones de Comentarios en Código
- Backend TS: usar comentarios breves antes de bloques no triviales; preferir JSDoc para funciones públicas.
- Frontend React: comentarios sólo cuando la intención no sea obvia.

## Herramientas de Documentación Detectadas
- OpenAPI 3.0 en `backend/api-spec.yaml`.
- README bilingüe con pasos de ejecución.

## Mantenimiento
- Actualizar `API_SPEC.md` y `api-spec.yaml` al añadir/modificar endpoints.
- Documentar nuevas migraciones Prisma en `DATA_MODEL.md`.
- Añadir sección de cambios en `ARCHITECTURE.md` cuando se agreguen componentes relevantes.
- Marcar con `[POR COMPLETAR]` o `[PLACEHOLDER]` cuando falte información; reemplazar en cuanto se disponga.


```

```markdown
Puntos clave: principios de calidad, formato de commits, criterios de merge, linters y estilo compartido.

# Estándares Generales de Desarrollo

## Principios
- Simplicidad y legibilidad primero.
- Validar entradas en límites (API y cliente).
- Evitar duplicación; reutilizar servicios/validadores.
- Manejo explícito de errores y mensajes claros.

## Linters y Formato
- Backend: ESLint + Prettier (`npm run lint` [PLACEHOLDER script]) — integrar en CI.
- Frontend: ESLint de CRA; mantener reglas por defecto.

## Commits y Branches
- Formato recomendado: `type(scope): mensaje` (`feat`, `fix`, `chore`, `docs`, `refactor`, `test`).
- Referenciar issue/ticket si aplica.

## Calidad antes de Merge
- Lint y tests verdes.
- Migraciones aplicadas y descritas.
- Evidencia manual de endpoints afectados (curl/postman) o tests automáticos.
- Documentación actualizada.

## Dependencias
- Revisar vulnerabilidades (`npm audit`) y actualizar de forma controlada.
- Bloquear versiones mayores en producción hasta validar compatibilidad.


```

```markdown
Puntos clave: estructura de carpetas, patrones (controllers-services-models), validación, manejo de errores, logging básico, Prisma/migraciones, versionado de API.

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


```

```markdown
Puntos clave: CRA con React, componentes funcionales, manejo de formularios y fechas, consumo de API fetch/axios, estilos Bootstrap, futuros estándares de accesibilidad y routing.

# Estándares de Frontend (React)

## Stack y Organización
- CRA con TypeScript/JS mixto.
- Componentes actuales: `AddCandidateForm`, `FileUploader`, `RecruiterDashboard`.
- Servicios API en `src/services/candidateService.js`.

## Prácticas Recomendadas
- Usar componentes funcionales con hooks; manejar estado local con `useState`.
- Formatear fechas a `YYYY-MM-DD` antes de enviar (ya implementado).
- Centralizar llamadas HTTP en servicios (preferir axios/fetch consistente).
- Manejar errores mostrando mensajes claros al usuario.
- Reutilizar componentes de formulario; extraer validaciones de UI [POR COMPLETAR].

## Estilos y UX
- Bootstrap/React-Bootstrap para layout y controles.
- Asegurar etiquetado accesible (`aria-*`) en inputs y botones.
- Validar tipos de archivo en cliente para `/upload` antes de enviar.

## Routing
- `react-router-dom` está instalado; definir rutas (ej. `/add-candidate`, `/dashboard`) [POR COMPLETAR].

## Tests
- Testing Library disponible vía CRA; añadir pruebas de formularios y servicios HTTP [POR COMPLETAR].


```

```markdown
Puntos clave: endpoints `/candidates` (POST, GET by id) y `/upload`, validaciones clave, ejemplos request/response, manejo de errores y códigos HTTP, versionado pendiente.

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


```

```markdown
Puntos clave: no hay autenticación ni autorización, CORS abierto a localhost, gestión de secretos pendiente, validación de entrada existente, riesgos de uploads en disco, recomendaciones de hardening.

# Seguridad y Cumplimiento

## Estado Actual
- **Autenticación/Autorización**: no implementada; API expuesta localmente.
- **CORS**: permitido solo desde `http://localhost:3000` (mejora: parametrizar por entorno).
- **Gestión de secretos**: credenciales DB hardcodeadas en `schema.prisma`; mover a `.env`.
- **Validación de entrada**: regex y longitudes en `validator.ts` para candidatos.
- **Uploads**: acepta PDF/DOCX hasta 10MB, guardado en FS relativo `../uploads/`.

## Riesgos
- Exposición de DB URL en repositorio.
- Sin control de autenticación → cualquier cliente puede crear/leer candidatos.
- Almacenamiento de ficheros en disco sin antivirus ni cleanup.
- Logs sin sanitizar podrían incluir PII.

## Recomendaciones
- Implementar autenticación (JWT/OAuth2) y roles (recruiter/admin).
- Mover secrets a `.env` + gestor de secretos en despliegues.
- Validar tamaño y tipo en frontend y backend; añadir escaneo antivirus [PLACEHOLDER herramienta].
- Asegurar HTTPS en entornos productivos.
- Añadir cabeceras de seguridad (`helmet`) y rate limiting (`express-rate-limit`).
- Cifrar datos sensibles en reposo según cumplimiento requerido [POR COMPLETAR].
- Revisar retención y anonimización de PII para GDPR [POR COMPLETAR].

## Diagramas (si aplica)
```mermaid
%% [PLACEHOLDER]: sequence de login con JWT cuando se implemente
```


```

```markdown
Puntos clave: no tests implementados aunque Jest está configurado backend/CRA; necesidad de pruebas unitarias de servicios/validadores, integración de API y E2E; cobertura objetivo sugerida.

# Estrategia y Metodología de Testing

## Estado Actual
- Backend: Jest y ts-jest instalados, sin tests visibles en `backend/src`.
- Frontend: CRA incluye Testing Library, sin tests añadidos.
- Seed y API manualmente verificables (`/candidates`, `/upload`).

## Recomendación por Niveles
- **Unitarias**: validator (`validateCandidateData`), servicios (`candidateService.addCandidate` con mocks Prisma), modelos (manejo de errores Prisma).
- **Integración API**: endpoints `/candidates` y `/upload` usando supertest + sqlite in-memory o test DB.
- **E2E**: flujos FE->BE (llenar formulario, subir CV) con Playwright/Cypress [POR COMPLETAR].

## Cobertura Objetivo
- Mínimo 70% backend servicios/validadores.
- Casos críticos: duplicado de email, fechas inválidas, MIME inválido en upload.

## Ejemplos Representativos
- Test unitario (backend): [PLACEHOLDER ejemplo Jest para validar email].
- Test integración: [PLACEHOLDER supertest POST /candidates con payload válido].
- Test frontend: [PLACEHOLDER React Testing Library para `AddCandidateForm`].

## Datos de Prueba
- Usar `prisma/seed.ts` para base conocida en entornos locales.
- Limpiar base entre tests (transactions o test DB).


```

```markdown
Puntos clave: logging básico solo en consola, sin métricas ni tracing, recomendaciones para niveles y correlación, health checks pendientes.

# Observabilidad, Logging y Monitorización

## Estado Actual
- Middleware log de requests en `index.ts` (timestamp, método, path).
- No hay niveles de log, correlación de peticiones ni almacenamiento centralizado.
- Sin métricas, tracing o alertas.
- Sin health-check explícito (solo `GET /` devuelve texto).

## Recomendaciones
- Logging estructurado (JSON) con niveles `info/warn/error`.
- Incluir `requestId` (uuid) por petición; propagar a logs.
- Añadir endpoint `/health` con estado de DB (ping Prisma).
- Métricas: latencia por endpoint, tasa de errores, throughput; usar Prometheus + grafana [POR COMPLETAR].
- Tracing distribuido (OpenTelemetry) si se añaden más servicios.
- Alertas básicas sobre 5xx y disponibilidad.


```

```markdown
Puntos clave: infra actual mínima (Express + Postgres vía docker-compose), entornos por definir, pipelines CI/CD ausentes, diagramas de despliegue, entornos y pipeline con placeholders.

# Infraestructura, Despliegue y DevOps

## Infraestructura Actual
- Servicio backend Node/Express (3010).
- Base de datos PostgreSQL (docker-compose, puerto configurable).
- Almacenamiento de ficheros local (`../uploads`).
- Frontend CRA sirviéndose en dev desde `npm start` (3000).

## Despliegue
- Local: `docker-compose up -d` para DB; backend y frontend se ejecutan con npm.
- No hay definición de contenedores para frontend/backend; sin orquestador.

## Diagrama de Arquitectura de Despliegue
```mermaid
flowchart LR
  User --> FE[React App (3000)]
  FE --> BE[Express API (3010)]
  BE --> DB[(PostgreSQL - Docker)]
  BE --> FS[(Carpeta uploads local)]
```

## Diagrama de Entornos
```mermaid
graph LR
  Dev[Dev: localhost 3000/3010 + Postgres docker] -->|CI/CD| Staging[Staging: [POR COMPLETAR]]
  Staging -->|CI/CD| Prod[Prod: [POR COMPLETAR]]
  CI[CI/CD Pipeline] --> Dev
  CI --> Staging
  CI --> Prod
```

## Pipeline CI/CD (propuesto)
```mermaid
flowchart LR
  A[Push/PR] --> B[CI: npm test backend]
  B --> C[CI: npm test frontend]
  C --> D[Lint backend/frontend]
  D --> E[Build backend/tsc]
  E --> F[Build frontend]
  F --> G[Package artifacts/docker images]
  G --> H[Deploy Staging - migrations Prisma]
  H --> I[Smoke tests]
  I --> J[Deploy Prod - gated]
```

## Configuración por Entorno
- Variables para DB (`DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_PORT`, `DATABASE_URL`).
- Orígenes CORS y URLs API/FE por entorno [POR COMPLETAR].
- Ruta de uploads y almacenamiento alternativo (S3/Blob) [POR COMPLETAR].

## Rendimiento y Escalabilidad
- Riesgo: uploads en disco local → considerar almacenamiento externo y balanceo.
- DB única; escalar verticalmente o usar replicas según carga.
- Añadir caché para lecturas frecuentes de candidatos [POR COMPLETAR].


```

```markdown
Puntos clave: notas de migración, roadmap técnico, FAQ con placeholders.

# Documentos Adicionales

## Roadmap Técnico
- Autenticación y roles para reclutadores.
- Almacenamiento de CV en S3/Blob y firma temporal.
- Panel de candidatos con listado y filtros en frontend.
- Observabilidad (logs estructurados + métricas).
- Tests E2E con Playwright/Cypress.

## Notas de Migración/Upgrade
- Cambios en schema Prisma deben acompañarse de migración (`prisma migrate`) y actualización de docs.
- Si se mueve storage de ficheros a objeto, actualizar `fileUploadService` y `API_SPEC`.

## FAQ Técnico
- **¿Cómo regenerar el cliente Prisma?** `npm run prisma:generate`.
- **¿Cómo resetear base local?** `prisma migrate reset` [usar con precaución].
- **¿Cómo cambiar origen CORS?** Ajustar `cors` en `src/index.ts`.
- **¿Cómo aumentar límite de tamaño de fichero?** Actualizar `limits.fileSize` en `fileUploadService.ts`.

## Placeholders Pendientes
- [PLACEHOLDER] Decisión de proveedor cloud y pipeline real.
- [PLACEHOLDER] Política de retención de datos y backups.


```

```markdown
Puntos clave: plantilla de endpoint con placeholders para completar.

# Ejemplo de Documento de API (Plantilla)

- **Endpoint**: [PLACEHOLDER ruta]
- **Método**: [PLACEHOLDER GET/POST...]
- **Descripción**: [PLACEHOLDER descripción breve]
- **Request**:
  - Headers: `[PLACEHOLDER]`
  - Body: `[PLACEHOLDER JSON schema]`
- **Response 200**:
  - Ejemplo:
```json
[PLACEHOLDER payload de respuesta]
```
- **Errores**:
  - 400: `[PLACEHOLDER motivo]`
  - 401: `[PLACEHOLDER auth requerida]`
  - 500: `[PLACEHOLDER error interno]`


```

```markdown
Puntos clave: plantilla de plan de pruebas con placeholders.

# Ejemplo de Plan de Pruebas (Plantilla)

## Alcance
- [PLACEHOLDER módulos/endpoints a cubrir]

## Casos Críticos
- [PLACEHOLDER] Validación de campos obligatorios.
- [PLACEHOLDER] Manejo de error de duplicados.
- [PLACEHOLDER] Subida de fichero inválido.

## Matriz de Casos
- Caso: `[PLACEHOLDER]`
  - Pasos: `[PLACEHOLDER]`
  - Datos: `[PLACEHOLDER]`
  - Resultado esperado: `[PLACEHOLDER]`

## Datos de Prueba
- [PLACEHOLDER] fixtures/seeds necesarias.

## Criterios de Salida
- [PLACEHOLDER] Cobertura mínima o métricas.


```

Cambios realizados: creé la carpeta `docs/ai-specs` con la documentación técnica completa (overview, guía de desarrollo, modelo de datos con diagrama ER, arquitectura con diagramas C4 y secuencia, estándares de doc/desarrollo/backend/frontend, especificaciones API, seguridad, testing, observabilidad, DevOps con diagramas, extras) y dos plantillas de ejemplo.

JSON solicitado con los archivos y su contenido (cada `\n` representa salto de línea):

```json
[
  {
    "archivo": "docs/ai-specs/OVERVIEW.md",
    "contenido": "Puntos clave: arquitectura full-stack React+Express, ORM Prisma con PostgreSQL, rutas principales `/candidates` y `/upload`, validaciones en backend, formularios y subida de CV en frontend, tooling (Jest, ESLint/Prettier), docker-compose para base de datos.\n\n# Visión General del Proyecto\n\n- **Stack**: React 18 (CRA), Express + TypeScript, Prisma ORM sobre PostgreSQL, multer para subida de ficheros, CORS habilitado desde `http://localhost:3000`.\n- **Módulos principales**:\n  - Backend (`backend/src`): enrutado Express (`candidateRoutes`), controladores, servicios de aplicación, modelos de dominio con acceso Prisma, validador y servicio de subida de ficheros.\n  - Frontend (`frontend/src`): formulario de alta de candidatos, dashboard básico y componente de subida de CV.\n  - Infraestructura: `docker-compose.yml` para Postgres; esquema Prisma en `backend/prisma/schema.prisma`; API documentada en `backend/api-spec.yaml`.\n- **Puntos destacables**:\n  - Validación de datos antes de persistir candidatos (`validator.ts`).\n  - Persistencia relacional completa de Candidate → Education/WorkExperience/Resume/Application.\n  - Upload de CV a disco (`/upload`) con filtros MIME (PDF, DOCX).\n  - Semillas de datos (`prisma/seed.ts`) para poblar compañía, puestos, flujos de entrevistas y candidatos de ejemplo.\n- **Limitaciones actuales**: sin autenticación/autorización, observabilidad mínima, pipelines CI/CD no definidos, frontend base de CRA sin routing conectado.\n\n## Estructura del Repositorio\n\n- `backend/`: API Express TS, Prisma, scripts `dev/build/test`.\n- `frontend/`: CRA con React, Bootstrap y servicios fetch/axios para API.\n- `docker-compose.yml`: servicio Postgres configurable por variables de entorno.\n- `docs/ai-specs/`: documentación técnica generada.\n\n## Dependencias y Herramientas Clave\n\n- Backend: `express`, `@prisma/client`, `multer`, `cors`, `dotenv`; desarrollo con `ts-node-dev`, `jest`, `eslint`, `prettier`.\n- Frontend: `react`, `react-bootstrap`, `react-router-dom`, `react-datepicker`, `axios`.\n- DB: PostgreSQL; migraciones Prisma.\n\n## Flujo Alto Nivel\n\n1) Frontend envía POST `/upload` (PDF/DOCX) → devuelve `filePath` y `fileType`.\n2) Frontend envía POST `/candidates` con datos y CV → backend valida, crea candidato y relaciones.\n3) GET `/candidates/:id` devuelve candidato con educaciones, experiencias, CVs y aplicaciones."
  },
  {
    "archivo": "docs/ai-specs/DEVELOPMENT_GUIDE.md",
    "contenido": "Puntos clave: prerrequisitos (Node, npm, Docker/Postgres), variables de entorno, instalación y scripts, flujo local dev (frontend+backend), migraciones y seed Prisma, convenciones Git y contribución.\n\n# Guía de Desarrollo\n\n## Prerrequisitos\n- Node.js >= 18, npm.\n- Docker (para Postgres) o Postgres local.\n- Variables de entorno (backend):\n  - `DATABASE_URL` o `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_PORT` (según `docker-compose.yml`).\n  - Opcional: `PORT` (por defecto 3010), ruta `UPLOAD_DIR` [POR COMPLETAR] si se parametriza.\n\n## Setup Local\n1. Clonar repo.\n2. Backend:\n   ```sh\n   cd backend\n   npm install\n   npm run prisma:generate\n   npm run prisma:migrate   # crea/actualiza esquema\n   npm run prisma:seed      # datos de ejemplo\n   npm run dev              # arranca en 3010\n   ```\n3. Frontend:\n   ```sh\n   cd frontend\n   npm install\n   npm start                # arranca en 3000\n   ```\n4. DB vía Docker:\n   ```sh\n   DB_USER=postgres DB_PASSWORD=password DB_NAME=mydatabase DB_PORT=5432 docker-compose up -d\n   ```\n\n## Scripts y Herramientas\n- Backend: `npm run dev` (watch), `npm run build`, `npm start`, `npm test`, comandos Prisma (`init/generate/migrate/seed`).\n- Frontend: `npm start`, `npm run build`, `npm test`.\n- Linters: ESLint + Prettier en backend; CRA ESLint en frontend.\n\n## Flujo de Trabajo Git (sugerido)\n- Branches: `main` protegido; feature branches `feat/*`, `fix/*`, `chore/*`.\n- Commits: convención `type(scope): mensaje` (ej. `feat(candidates): validar teléfono`).\n- PRs: incluir descripción, pasos de prueba, checklist de lint/tests/migraciones aplicadas.\n\n## Contribución\n- Abrir issue describiendo cambio/bug.\n- PR checklist sugerido:\n  - [ ] Lint ok\n  - [ ] Tests relevantes ejecutados/añadidos\n  - [ ] Migraciones Prisma aplicadas/documentadas\n  - [ ] Docs/README actualizados si procede\n  - [ ] Endpoints nuevos añadidos a `API_SPEC.md`\n\n## Entornos\n- Dev: localhost 3000/3010, DB local/Docker.\n- Staging/Prod: [POR COMPLETAR] (no definidos en repo)."
  },
  {
    "archivo": "docs/ai-specs/DATA_MODEL.md",
    "contenido": "Puntos clave: entidades principales (Candidate, Education, WorkExperience, Resume, Application, Position, Company, InterviewFlow/Step/Type, Interview), relaciones uno-a-muchos, constraints Prisma (unicidad email), uso en servicios `candidateService`.\n\n# Modelo de Datos\n\n## Resumen de Entidades\n- **Candidate**: datos personales, `email` único, relaciona educations, workExperiences, resumes y applications.\n- **Education**: institución, título, fechas; pertenece a Candidate.\n- **WorkExperience**: empresa, puesto, descripción, fechas; pertenece a Candidate.\n- **Resume**: ruta y tipo de archivo, fecha de subida; pertenece a Candidate.\n- **Company**: empresas; relaciona employees y positions.\n- **Position**: puesto ofertado, enlaza a Company e InterviewFlow; tiene applications.\n- **Application**: postulación de Candidate a Position, paso actual de entrevista y notas.\n- **InterviewFlow / InterviewStep / InterviewType**: modelan pipeline de entrevistas y tipos.\n- **Interview**: evaluación en un paso para una application, con resultado/score.\n\n## Diagrama ER (Mermaid)\n```mermaid\nerDiagram\n  Candidate ||--o{ Education : \"tiene\"\n  Candidate ||--o{ WorkExperience : \"tiene\"\n  Candidate ||--o{ Resume : \"adjunta\"\n  Candidate ||--o{ Application : \"postula\"\n  Company ||--o{ Position : \"oferta\"\n  Position ||--o{ Application : \"recibe\"\n  InterviewFlow ||--o{ InterviewStep : \"define pasos\"\n  InterviewType ||--o{ InterviewStep : \"clasifica\"\n  InterviewStep ||--o{ Application : \"es paso actual\"\n  Application ||--o{ Interview : \"genera\"\n  InterviewStep ||--o{ Interview : \"pertenece a\"\n  Company ||--o{ Employee : \"emplea\"\n  Employee ||--o{ Interview : \"realiza\"\n```\n\n## Campos Relevantes\n- Candidate: `firstName(100)`, `lastName(100)`, `email(uniq,255)`, `phone(15?)`, `address(100)`.\n- Education: `institution(100)`, `title(250)`, `startDate`, `endDate?`.\n- WorkExperience: `company(100)`, `position(100)`, `description(200?)`, fechas.\n- Resume: `filePath(500)`, `fileType(50)`, `uploadDate`.\n- Position: estado (`status` default Draft), visibilidad (`isVisible`), `salaryMin/Max`, `employmentType`, `benefits`.\n- Application: `applicationDate`, `currentInterviewStep` (FK a InterviewStep), `notes`.\n- Interview: `interviewDate`, `result`, `score`, `notes`.\n\n## Uso en Lógica de Negocio\n- `candidateService.addCandidate`: valida datos, crea Candidate y relaciona Education, WorkExperience y Resume; maneja error Prisma `P2002` para email duplicado.\n- `Candidate.findOne`: incluye educations, workExperiences, resumes y applications con posición e entrevistas asociadas.\n\n## Ejemplos de Uso\n- Creación desde API POST `/candidates` (ver `API_SPEC.md`).\n- Poblar datos con `prisma/seed.ts` para demos y pruebas."
  },
  {
    "archivo": "docs/ai-specs/ARCHITECTURE.md",
    "contenido": "Puntos clave: arquitectura monolítica simple (frontend React + backend Express), capas backend (routes→controllers→services→model/Prisma), almacenamiento Postgres vía Prisma, subida de ficheros a disco, CORS local, sin auth, diagramas C4 niveles 1-3 y secuencia de alta de candidato.\n\n# Documento de Arquitectura\n\n## Visión General\n- Arquitectura de 2 capas cliente-servidor.\n- Frontend CRA consume API REST `localhost:3010`.\n- Backend Express TS orquesta rutas, validaciones, acceso a datos mediante Prisma.\n- Persistencia en PostgreSQL; ficheros subidos al filesystem (`../uploads/`).\n\n## C4 Nivel 1 - Contexto\n```mermaid\nflowchart LR\n  User([Reclutador]) --> Frontend[React App (SPA)]\n  Frontend --> API[Express API 3010]\n  API --> DB[(PostgreSQL)]\n  API --> FS[(Almacenamiento de archivos)]\n```\n\n## C4 Nivel 2 - Contenedores\n```mermaid\nflowchart LR\n  subgraph Web\n    React[React CRA\\nBrowser]\n  end\n  subgraph Server\n    Express[Express + TS]\n    Prisma[Prisma Client]\n    Multer[Multer Upload]\n  end\n  DB[(PostgreSQL)]\n  FS[(Carpeta uploads)]\n\n  React -->|\"HTTP JSON\"| Express\n  Express --> Prisma\n  Express --> Multer\n  Prisma --> DB\n  Multer --> FS\n```\n\n## C4 Nivel 3 - Componentes Backend\n```mermaid\nflowchart TD\n  Routes[/candidateRoutes.ts/] --> Controllers[/candidateController.ts/]\n  Controllers --> Services[/candidateService.ts/]\n  Controllers --> Upload[/fileUploadService.ts/]\n  Services --> Validator[/validator.ts/]\n  Services --> DomainModels[/domain models + Prisma/]\n  DomainModels --> PrismaClient[(Prisma Client)]\n  Upload --> Multer[(Multer)]\n  PrismaClient --> Postgres[(PostgreSQL)]\n```\n\n## Flujo Principal: Alta de Candidato (sequence)\n```mermaid\nsequenceDiagram\n  participant FE as React SPA\n  participant API as Express\n  participant Service as candidateService\n  participant Prisma as Prisma Client\n  FE->>API: POST /upload (multipart)\n  API->>API: multer valida MIME y guarda archivo\n  API-->>FE: filePath, fileType\n  FE->>API: POST /candidates (JSON)\n  API->>Service: addCandidate(data)\n  Service->>Service: validateCandidateData\n  Service->>Prisma: create candidate + relaciones\n  Prisma-->>Service: candidato creado\n  Service-->>API: resultado\n  API-->>FE: 201 Created\n```\n\n## Decisiones y Trade-offs\n- **ORM Prisma**: productividad y tipado; requiere migraciones sincronizadas.\n- **Multer a FS**: sencillo pero no escalable para múltiples instancias; considerar S3/Blob en futuro.\n- **Sin autenticación**: facilita demo; riesgo de exposición en producción.\n- **Validación manual**: regex en `validator.ts`; podría migrarse a Zod/Joi para consistencia.\n\n## Riesgos y Limitaciones\n- Sin control de concurrencia en uploads ni limpieza de ficheros.\n- Conexión DB configurada en claro en `schema.prisma`; mover a `.env`.\n- Falta de observabilidad, tracing y rate-limiting."
  },
  {
    "archivo": "docs/ai-specs/DOC_STANDARDS.md",
    "contenido": "Puntos clave: estructura recomendada docs, estándar de comentarios y OpenAPI, mantenimiento y responsables, uso de placeholders cuando falte info.\n\n# Estándares de Documentación\n\n## Estructura Recomendada\n- `docs/ai-specs/OVERVIEW.md`: visión general.\n- `docs/ai-specs/ARCHITECTURE.md`: C4 y flujos.\n- `docs/ai-specs/DATA_MODEL.md`: ER y entidades.\n- `docs/ai-specs/API_SPEC.md`: contratos REST.\n- `docs/ai-specs/DEVELOPMENT_GUIDE.md`: setup y contribución.\n- Resto de estándares (backend, frontend, seguridad, testing, observabilidad, devops).\n\n## Convenciones de Comentarios en Código\n- Backend TS: usar comentarios breves antes de bloques no triviales; preferir JSDoc para funciones públicas.\n- Frontend React: comentarios sólo cuando la intención no sea obvia.\n\n## Herramientas de Documentación Detectadas\n- OpenAPI 3.0 en `backend/api-spec.yaml`.\n- README bilingüe con pasos de ejecución.\n\n## Mantenimiento\n- Actualizar `API_SPEC.md` y `api-spec.yaml` al añadir/modificar endpoints.\n- Documentar nuevas migraciones Prisma en `DATA_MODEL.md`.\n- Añadir sección de cambios en `ARCHITECTURE.md` cuando se agreguen componentes relevantes.\n- Marcar con `[POR COMPLETAR]` o `[PLACEHOLDER]` cuando falte información; reemplazar en cuanto se disponga."
  },
  {
    "archivo": "docs/ai-specs/GENERAL_STANDARDS.md",
    "contenido": "Puntos clave: principios de calidad, formato de commits, criterios de merge, linters y estilo compartido.\n\n# Estándares Generales de Desarrollo\n\n## Principios\n- Simplicidad y legibilidad primero.\n- Validar entradas en límites (API y cliente).\n- Evitar duplicación; reutilizar servicios/validadores.\n- Manejo explícito de errores y mensajes claros.\n\n## Linters y Formato\n- Backend: ESLint + Prettier (`npm run lint` [PLACEHOLDER script]) — integrar en CI.\n- Frontend: ESLint de CRA; mantener reglas por defecto.\n\n## Commits y Branches\n- Formato recomendado: `type(scope): mensaje` (`feat`, `fix`, `chore`, `docs`, `refactor`, `test`).\n- Referenciar issue/ticket si aplica.\n\n## Calidad antes de Merge\n- Lint y tests verdes.\n- Migraciones aplicadas y descritas.\n- Evidencia manual de endpoints afectados (curl/postman) o tests automáticos.\n- Documentación actualizada.\n\n## Dependencias\n- Revisar vulnerabilidades (`npm audit`) y actualizar de forma controlada.\n- Bloquear versiones mayores en producción hasta validar compatibilidad."
  },
  {
    "archivo": "docs/ai-specs/BACKEND_STANDARDS.md",
    "contenido": "Puntos clave: estructura de carpetas, patrones (controllers-services-models), validación, manejo de errores, logging básico, Prisma/migraciones, versionado de API.\n\n# Estándares de Backend (Express + TS)\n\n## Estructura\n- `routes/` define paths y conecta controladores.\n- `presentation/controllers/` maneja Request/Response y códigos HTTP.\n- `application/services/` contiene lógica de orquestación y validación.\n- `domain/models/` encapsula persistencia vía Prisma Client.\n- `application/validator.ts` centraliza validaciones de entrada.\n\n## Patrones\n- Controller fino → delega en service.\n- Service valida y compone modelos; manejar errores de dominio y Prisma (`P2002` para duplicados).\n- Modelos exponen `save` y `findOne` con tipado.\n\n## Validación y Manejo de Errores\n- Validar campos con regex/longitudes (ver `validator.ts`); retornar 400 en datos inválidos.\n- Capturar errores Prisma: uniqueness (email) → 409/400 recomendado; errores de conexión → 503.\n- Middleware de error global devuelve texto plano hoy; migrar a JSON consistente [POR COMPLETAR].\n\n## Logging\n- Middleware simple de request en `index.ts`. Recomendado: niveles (info/error), correlación y mascar datos sensibles.\n\n## Prisma y DB\n- Mantener `schema.prisma` y migraciones sincronizadas.\n- Ejecutar `prisma generate` tras cambios de modelo.\n- Evitar credenciales hardcoded; usar `.env` para `DATABASE_URL`.\n\n## Versionado y Deprecación\n- API actual sin versión (`/candidates`). Recomendado prefijo `/api/v1` [POR COMPLETAR].\n- Documentar endpoints deprecados en `API_SPEC.md`.\n\n## Seguridad de Datos\n- Sanitizar entradas y limitar uploads (ya 10MB).\n- Configurar CORS según entornos; hoy abierto a `http://localhost:3000`."
  },
  {
    "archivo": "docs/ai-specs/FRONTEND_STANDARDS.md",
    "contenido": "Puntos clave: CRA con React, componentes funcionales, manejo de formularios y fechas, consumo de API fetch/axios, estilos Bootstrap, futuros estándares de accesibilidad y routing.\n\n# Estándares de Frontend (React)\n\n## Stack y Organización\n- CRA con TypeScript/JS mixto.\n- Componentes actuales: `AddCandidateForm`, `FileUploader`, `RecruiterDashboard`.\n- Servicios API en `src/services/candidateService.js`.\n\n## Prácticas Recomendadas\n- Usar componentes funcionales con hooks; manejar estado local con `useState`.\n- Formatear fechas a `YYYY-MM-DD` antes de enviar (ya implementado).\n- Centralizar llamadas HTTP en servicios (preferir axios/fetch consistente).\n- Manejar errores mostrando mensajes claros al usuario.\n- Reutilizar componentes de formulario; extraer validaciones de UI [POR COMPLETAR].\n\n## Estilos y UX\n- Bootstrap/React-Bootstrap para layout y controles.\n- Asegurar etiquetado accesible (`aria-*`) en inputs y botones.\n- Validar tipos de archivo en cliente para `/upload` antes de enviar.\n\n## Routing\n- `react-router-dom` está instalado; definir rutas (ej. `/add-candidate`, `/dashboard`) [POR COMPLETAR].\n\n## Tests\n- Testing Library disponible vía CRA; añadir pruebas de formularios y servicios HTTP [POR COMPLETAR]."
  },
  {
    "archivo": "docs/ai-specs/API_SPEC.md",
    "contenido": "Puntos clave: endpoints `/candidates` (POST, GET by id) y `/upload`, validaciones clave, ejemplos request/response, manejo de errores y códigos HTTP, versionado pendiente.\n\n# Especificaciones de la API\n\n## Resumen\n- Base URL: `http://localhost:3010`\n- Formato: JSON; uploads multipart/form-data.\n- Versionado: no hay prefijo; recomendado `/api/v1` [POR COMPLETAR].\n\n## Endpoints\n\n### POST /candidates\n- **Descripción**: crea un candidato con educación, experiencia y CV opcional.\n- **Request**: `application/json`\n  - `firstName` (string 2-100, regex letras y espacios)\n  - `lastName` (string 2-100)\n  - `email` (string, regex email, único)\n  - `phone` (string opcional, regex móvil)\n  - `address` (string opcional, <=100)\n  - `educations[]`: `institution(<=100)`, `title(<=100)`, `startDate(YYYY-MM-DD)`, `endDate?`\n  - `workExperiences[]`: `company(<=100)`, `position(<=100)`, `description(<=200?)`, fechas\n  - `cv`: `{ filePath: string, fileType: string }` opcional\n- **Responses**:\n  - `201`: objeto candidato creado (id, datos básicos)\n  - `400`: validación fallida\n  - `409`: email duplicado [recomendado] (hoy retorna 400 con mensaje)\n  - `500`: error inesperado\n- **Ejemplo**:\n```json\n{\n  \"firstName\": \"Albert\",\n  \"lastName\": \"Saelices\",\n  \"email\": \"albert.saelices@gmail.com\",\n  \"phone\": \"656874937\",\n  \"address\": \"Calle ...\",\n  \"educations\": [{\"institution\":\"UC3M\",\"title\":\"CS\",\"startDate\":\"2006-12-31\",\"endDate\":\"2010-12-26\"}],\n  \"workExperiences\": [{\"company\":\"Coca Cola\",\"position\":\"SWE\",\"startDate\":\"2011-01-13\",\"endDate\":\"2013-01-17\"}],\n  \"cv\": {\"filePath\":\"uploads/1715760936750-cv.pdf\",\"fileType\":\"application/pdf\"}\n}\n```\n\n### GET /candidates/{id}\n- **Descripción**: obtiene candidato por id con relaciones (educations, workExperiences, resumes, applications con posición e interviews).\n- **Responses**:\n  - `200`: objeto candidato completo.\n  - `400`: id inválido.\n  - `404`: no encontrado.\n  - `500`: error interno.\n- **Ejemplo**: [PLACEHOLDER respuesta con arrays poblados]\n\n### POST /upload\n- **Descripción**: sube CV (PDF o DOCX) a disco.\n- **Request**: `multipart/form-data` con campo `file`.\n- **Responses**:\n  - `200`: `{ filePath, fileType }`\n  - `400`: tipo de archivo no permitido\n  - `500`: error al subir\n\n## Manejo de Errores\n- Validaciones previas retornan 400 con mensaje.\n- Duplicado de email: Prisma `P2002`; mapear a 409 sugerido.\n- Errores genéricos: middleware responde 500 texto plano; cambiar a JSON [POR COMPLETAR].\n\n## Reglas de Compatibilidad\n- Sin versiones; mantener compatibilidad hacia atrás al introducir campos nuevos haciéndolos opcionales."
  },
  {
    "archivo": "docs/ai-specs/SECURITY.md",
    "contenido": "Puntos clave: no hay autenticación ni autorización, CORS abierto a localhost, gestión de secretos pendiente, validación de entrada existente, riesgos de uploads en disco, recomendaciones de hardening.\n\n# Seguridad y Cumplimiento\n\n## Estado Actual\n- **Autenticación/Autorización**: no implementada; API expuesta localmente.\n- **CORS**: permitido solo desde `http://localhost:3000` (mejora: parametrizar por entorno).\n- **Gestión de secretos**: credenciales DB hardcodeadas en `schema.prisma`; mover a `.env`.\n- **Validación de entrada**: regex y longitudes en `validator.ts` para candidatos.\n- **Uploads**: acepta PDF/DOCX hasta 10MB, guardado en FS relativo `../uploads/`.\n\n## Riesgos\n- Exposición de DB URL en repositorio.\n- Sin control de autenticación → cualquier cliente puede crear/leer candidatos.\n- Almacenamiento de ficheros en disco sin antivirus ni cleanup.\n- Logs sin sanitizar podrían incluir PII.\n\n## Recomendaciones\n- Implementar autenticación (JWT/OAuth2) y roles (recruiter/admin).\n- Mover secrets a `.env` + gestor de secretos en despliegues.\n- Validar tamaño y tipo en frontend y backend; añadir escaneo antivirus [PLACEHOLDER herramienta].\n- Asegurar HTTPS en entornos productivos.\n- Añadir cabeceras de seguridad (`helmet`) y rate limiting (`express-rate-limit`).\n- Cifrar datos sensibles en reposo según cumplimiento requerido [POR COMPLETAR].\n- Revisar retención y anonimización de PII para GDPR [POR COMPLETAR].\n\n## Diagramas (si aplica)\n```mermaid\n%% [PLACEHOLDER]: sequence de login con JWT cuando se implemente\n```"
  },
  {
    "archivo": "docs/ai-specs/TESTING.md",
    "contenido": "Puntos clave: no tests implementados aunque Jest está configurado backend/CRA; necesidad de pruebas unitarias de servicios/validadores, integración de API y E2E; cobertura objetivo sugerida.\n\n# Estrategia y Metodología de Testing\n\n## Estado Actual\n- Backend: Jest y ts-jest instalados, sin tests visibles en `backend/src`.\n- Frontend: CRA incluye Testing Library, sin tests añadidos.\n- Seed y API manualmente verificables (`/candidates`, `/upload`).\n\n## Recomendación por Niveles\n- **Unitarias**: validator (`validateCandidateData`), servicios (`candidateService.addCandidate` con mocks Prisma), modelos (manejo de errores Prisma).\n- **Integración API**: endpoints `/candidates` y `/upload` usando supertest + sqlite in-memory o test DB.\n- **E2E**: flujos FE->BE (llenar formulario, subir CV) con Playwright/Cypress [POR COMPLETAR].\n\n## Cobertura Objetivo\n- Mínimo 70% backend servicios/validadores.\n- Casos críticos: duplicado de email, fechas inválidas, MIME inválido en upload.\n\n## Ejemplos Representativos\n- Test unitario (backend): [PLACEHOLDER ejemplo Jest para validar email].\n- Test integración: [PLACEHOLDER supertest POST /candidates con payload válido].\n- Test frontend: [PLACEHOLDER React Testing Library para `AddCandidateForm`].\n\n## Datos de Prueba\n- Usar `prisma/seed.ts` para base conocida en entornos locales.\n- Limpiar base entre tests (transactions o test DB)."
  },
  {
    "archivo": "docs/ai-specs/OBSERVABILITY.md",
    "contenido": "Puntos clave: logging básico solo en consola, sin métricas ni tracing, recomendaciones para niveles y correlación, health checks pendientes.\n\n# Observabilidad, Logging y Monitorización\n\n## Estado Actual\n- Middleware log de requests en `index.ts` (timestamp, método, path).\n- No hay niveles de log, correlación de peticiones ni almacenamiento centralizado.\n- Sin métricas, tracing o alertas.\n- Sin health-check explícito (solo `GET /` devuelve texto).\n\n## Recomendaciones\n- Logging estructurado (JSON) con niveles `info/warn/error`.\n- Incluir `requestId` (uuid) por petición; propagar a logs.\n- Añadir endpoint `/health` con estado de DB (ping Prisma).\n- Métricas: latencia por endpoint, tasa de errores, throughput; usar Prometheus + grafana [POR COMPLETAR].\n- Tracing distribuido (OpenTelemetry) si se añaden más servicios.\n- Alertas básicas sobre 5xx y disponibilidad."
  },
  {
    "archivo": "docs/ai-specs/DEVOPS.md",
    "contenido": "Puntos clave: infra actual mínima (Express + Postgres vía docker-compose), entornos por definir, pipelines CI/CD ausentes, diagramas de despliegue, entornos y pipeline con placeholders.\n\n# Infraestructura, Despliegue y DevOps\n\n## Infraestructura Actual\n- Servicio backend Node/Express (3010).\n- Base de datos PostgreSQL (docker-compose, puerto configurable).\n- Almacenamiento de ficheros local (`../uploads`).\n- Frontend CRA sirviéndose en dev desde `npm start` (3000).\n\n## Despliegue\n- Local: `docker-compose up -d` para DB; backend y frontend se ejecutan con npm.\n- No hay definición de contenedores para frontend/backend; sin orquestador.\n\n## Diagrama de Arquitectura de Despliegue\n```mermaid\nflowchart LR\n  User --> FE[React App (3000)]\n  FE --> BE[Express API (3010)]\n  BE --> DB[(PostgreSQL - Docker)]\n  BE --> FS[(Carpeta uploads local)]\n```\n\n## Diagrama de Entornos\n```mermaid\ngraph LR\n  Dev[Dev: localhost 3000/3010 + Postgres docker] -->|CI/CD| Staging[Staging: [POR COMPLETAR]]\n  Staging -->|CI/CD| Prod[Prod: [POR COMPLETAR]]\n  CI[CI/CD Pipeline] --> Dev\n  CI --> Staging\n  CI --> Prod\n```\n\n## Pipeline CI/CD (propuesto)\n```mermaid\nflowchart LR\n  A[Push/PR] --> B[CI: npm test backend]\n  B --> C[CI: npm test frontend]\n  C --> D[Lint backend/frontend]\n  D --> E[Build backend/tsc]\n  E --> F[Build frontend]\n  F --> G[Package artifacts/docker images]\n  G --> H[Deploy Staging - migrations Prisma]\n  H --> I[Smoke tests]\n  I --> J[Deploy Prod - gated]\n```\n\n## Configuración por Entorno\n- Variables para DB (`DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_PORT`, `DATABASE_URL`).\n- Orígenes CORS y URLs API/FE por entorno [POR COMPLETAR].\n- Ruta de uploads y almacenamiento alternativo (S3/Blob) [POR COMPLETAR].\n\n## Rendimiento y Escalabilidad\n- Riesgo: uploads en disco local → considerar almacenamiento externo y balanceo.\n- DB única; escalar verticalmente o usar replicas según carga.\n- Añadir caché para lecturas frecuentes de candidatos [POR COMPLETAR]."
  },
  {
    "archivo": "docs/ai-specs/EXTRA.md",
    "contenido": "Puntos clave: notas de migración, roadmap técnico, FAQ con placeholders.\n\n# Documentos Adicionales\n\n## Roadmap Técnico\n- Autenticación y roles para reclutadores.\n- Almacenamiento de CV en S3/Blob y firma temporal.\n- Panel de candidatos con listado y filtros en frontend.\n- Observabilidad (logs estructurados + métricas).\n- Tests E2E con Playwright/Cypress.\n\n## Notas de Migración/Upgrade\n- Cambios en schema Prisma deben acompañarse de migración (`prisma migrate`) y actualización de docs.\n- Si se mueve storage de ficheros a objeto, actualizar `fileUploadService` y `API_SPEC`.\n\n## FAQ Técnico\n- **¿Cómo regenerar el cliente Prisma?** `npm run prisma:generate`.\n- **¿Cómo resetear base local?** `prisma migrate reset` [usar con precaución].\n- **¿Cómo cambiar origen CORS?** Ajustar `cors` en `src/index.ts`.\n- **¿Cómo aumentar límite de tamaño de fichero?** Actualizar `limits.fileSize` en `fileUploadService.ts`.\n\n## Placeholders Pendientes\n- [PLACEHOLDER] Decisión de proveedor cloud y pipeline real.\n- [PLACEHOLDER] Política de retención de datos y backups."
  },
  {
    "archivo": "docs/ai-specs/EJEMPLO_API_SPEC.md",
    "contenido": "Puntos clave: plantilla de endpoint con placeholders para completar.\n\n# Ejemplo de Documento de API (Plantilla)\n\n- **Endpoint**: [PLACEHOLDER ruta]\n- **Método**: [PLACEHOLDER GET/POST...]\n- **Descripción**: [PLACEHOLDER descripción breve]\n- **Request**:\n  - Headers: `[PLACEHOLDER]`\n  - Body: `[PLACEHOLDER JSON schema]`\n- **Response 200**:\n  - Ejemplo:\n```json\n[PLACEHOLDER payload de respuesta]\n```\n- **Errores**:\n  - 400: `[PLACEHOLDER motivo]`\n  - 401: `[PLACEHOLDER auth requerida]`\n  - 500: `[PLACEHOLDER error interno]`"
  },
  {
    "archivo": "docs/ai-specs/EJEMPLO_TEST_PLAN.md",
    "contenido": "Puntos clave: plantilla de plan de pruebas con placeholders.\n\n# Ejemplo de Plan de Pruebas (Plantilla)\n\n## Alcance\n- [PLACEHOLDER módulos/endpoints a cubrir]\n\n## Casos Críticos\n- [PLACEHOLDER] Validación de campos obligatorios.\n- [PLACEHOLDER] Manejo de error de duplicados.\n- [PLACEHOLDER] Subida de fichero inválido.\n\n## Matriz de Casos\n- Caso: `[PLACEHOLDER]`\n  - Pasos: `[PLACEHOLDER]`\n  - Datos: `[PLACEHOLDER]`\n  - Resultado esperado: `[PLACEHOLDER]`\n\n## Datos de Prueba\n- [PLACEHOLDER] fixtures/seeds necesarias.\n\n## Criterios de Salida\n- [PLACEHOLDER] Cobertura mínima o métricas."
  }
]
```

```json
[
  {
    "archivo": "docs/ai-specs/OVERVIEW.md",
    "contenido": "Puntos clave: arquitectura full-stack React+Express, ORM Prisma con PostgreSQL, rutas principales `/candidates` y `/upload`, validaciones en backend, formularios y subida de CV en frontend, tooling (Jest, ESLint/Prettier), docker-compose para base de datos.\n\n# Visión General del Proyecto\n\n- **Stack**: React 18 (CRA), Express + TypeScript, Prisma ORM sobre PostgreSQL, multer para subida de ficheros, CORS habilitado desde `http://localhost:3000`.\n- **Módulos principales**:\n  - Backend (`backend/src`): enrutado Express (`candidateRoutes`), controladores, servicios de aplicación, modelos de dominio con acceso Prisma, validador y servicio de subida de ficheros.\n  - Frontend (`frontend/src`): formulario de alta de candidatos, dashboard básico y componente de subida de CV.\n  - Infraestructura: `docker-compose.yml` para Postgres; esquema Prisma en `backend/prisma/schema.prisma`; API documentada en `backend/api-spec.yaml`.\n- **Puntos destacables**:\n  - Validación de datos antes de persistir candidatos (`validator.ts`).\n  - Persistencia relacional completa de Candidate → Education/WorkExperience/Resume/Application.\n  - Upload de CV a disco (`/upload`) con filtros MIME (PDF, DOCX).\n  - Semillas de datos (`prisma/seed.ts`) para poblar compañía, puestos, flujos de entrevistas y candidatos de ejemplo.\n- **Limitaciones actuales**: sin autenticación/autorización, observabilidad mínima, pipelines CI/CD no definidos, frontend base de CRA sin routing conectado.\n\n## Estructura del Repositorio\n\n- `backend/`: API Express TS, Prisma, scripts `dev/build/test`.\n- `frontend/`: CRA con React, Bootstrap y servicios fetch/axios para API.\n- `docker-compose.yml`: servicio Postgres configurable por variables de entorno.\n- `docs/ai-specs/`: documentación técnica generada.\n\n## Dependencias y Herramientas Clave\n\n- Backend: `express`, `@prisma/client`, `multer`, `cors`, `dotenv`; desarrollo con `ts-node-dev`, `jest`, `eslint`, `prettier`.\n- Frontend: `react`, `react-bootstrap`, `react-router-dom`, `react-datepicker`, `axios`.\n- DB: PostgreSQL; migraciones Prisma.\n\n## Flujo Alto Nivel\n\n1) Frontend envía POST `/upload` (PDF/DOCX) → devuelve `filePath` y `fileType`.\n2) Frontend envía POST `/candidates` con datos y CV → backend valida, crea candidato y relaciones.\n3) GET `/candidates/:id` devuelve candidato con educaciones, experiencias, CVs y aplicaciones."
  },
  {
    "archivo": "docs/ai-specs/DEVELOPMENT_GUIDE.md",
    "contenido": "Puntos clave: prerrequisitos (Node, npm, Docker/Postgres), variables de entorno, instalación y scripts, flujo local dev (frontend+backend), migraciones y seed Prisma, convenciones Git y contribución.\n\n# Guía de Desarrollo\n\n## Prerrequisitos\n- Node.js >= 18, npm.\n- Docker (para Postgres) o Postgres local.\n- Variables de entorno (backend):\n  - `DATABASE_URL` o `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_PORT` (según `docker-compose.yml`).\n  - Opcional: `PORT` (por defecto 3010), ruta `UPLOAD_DIR` [POR COMPLETAR] si se parametriza.\n\n## Setup Local\n1. Clonar repo.\n2. Backend:\n  \n   cd backend\n   npm install\n   npm run prisma:generate\n   npm run prisma:migrate   # crea/actualiza esquema\n   npm run prisma:seed      # datos de ejemplo\n   npm run dev              # arranca en 3010\n   ```\n3. Frontend:\n\n   cd frontend\n   npm install\n   npm start                # arranca en 3000\n   ```\n4. DB vía Docker:\n\n   DB_USER=postgres DB_PASSWORD=password DB_NAME=mydatabase DB_PORT=5432 docker-compose up -d\n   ```\n\n## Scripts y Herramientas\n- Backend: `npm run dev` (watch), `npm run build`, `npm start`, `npm test`, comandos Prisma (`init/generate/migrate/seed`).\n- Frontend: `npm start`, `npm run build`, `npm test`.\n- Linters: ESLint + Prettier en backend; CRA ESLint en frontend.\n\n## Flujo de Trabajo Git (sugerido)\n- Branches: `main` protegido; feature branches `feat/*`, `fix/*`, `chore/*`.\n- Commits: convención `type(scope): mensaje` (ej. `feat(candidates): validar teléfono`).\n- PRs: incluir descripción, pasos de prueba, checklist de lint/tests/migraciones aplicadas.\n\n## Contribución\n- Abrir issue describiendo cambio/bug.\n- PR checklist sugerido:\n  - [ ] Lint ok\n  - [ ] Tests relevantes ejecutados/añadidos\n  - [ ] Migraciones Prisma aplicadas/documentadas\n  - [ ] Docs/README actualizados si procede\n  - [ ] Endpoints nuevos añadidos a `API_SPEC.md`\n\n## Entornos\n- Dev: localhost 3000/3010, DB local/Docker.\n- Staging/Prod: [POR COMPLETAR] (no definidos en repo)."
  },
  {
    "archivo": "docs/ai-specs/DATA_MODEL.md",
    "contenido": "Puntos clave: entidades principales (Candidate, Education, WorkExperience, Resume, Application, Position, Company, InterviewFlow/Step/Type, Interview), relaciones uno-a-muchos, constraints Prisma (unicidad email), uso en servicios `candidateService`.\n\n# Modelo de Datos\n\n## Resumen de Entidades\n- **Candidate**: datos personales, `email` único, relaciona educations, workExperiences, resumes y applications.\n- **Education**: institución, título, fechas; pertenece a Candidate.\n- **WorkExperience**: empresa, puesto, descripción, fechas; pertenece a Candidate.\n- **Resume**: ruta y tipo de archivo, fecha de subida; pertenece a Candidate.\n- **Company**: empresas; relaciona employees y positions.\n- **Position**: puesto ofertado, enlaza a Company e InterviewFlow; tiene applications.\n- **Application**: postulación de Candidate a Position, paso actual de entrevista y notas.\n- **InterviewFlow / InterviewStep / InterviewType**: modelan pipeline de entrevistas y tipos.\n- **Interview**: evaluación en un paso para una application, con resultado/score.\n\n## Diagrama ER (Mermaid)\nmaid\nerDiagram\n  Candidate ||--o{ Education : \"tiene\"\n  Candidate ||--o{ WorkExperience : \"tiene\"\n  Candidate ||--o{ Resume : \"adjunta\"\n  Candidate ||--o{ Application : \"postula\"\n  Company ||--o{ Position : \"oferta\"\n  Position ||--o{ Application : \"recibe\"\n  InterviewFlow ||--o{ InterviewStep : \"define pasos\"\n  InterviewType ||--o{ InterviewStep : \"clasifica\"\n  InterviewStep ||--o{ Application : \"es paso actual\"\n  Application ||--o{ Interview : \"genera\"\n  InterviewStep ||--o{ Interview : \"pertenece a\"\n  Company ||--o{ Employee : \"emplea\"\n  Employee ||--o{ Interview : \"realiza\"\n```\n\n## Campos Relevantes\n- Candidate: `firstName(100)`, `lastName(100)`, `email(uniq,255)`, `phone(15?)`, `address(100)`.\n- Education: `institution(100)`, `title(250)`, `startDate`, `endDate?`.\n- WorkExperience: `company(100)`, `position(100)`, `description(200?)`, fechas.\n- Resume: `filePath(500)`, `fileType(50)`, `uploadDate`.\n- Position: estado (`status` default Draft), visibilidad (`isVisible`), `salaryMin/Max`, `employmentType`, `benefits`.\n- Application: `applicationDate`, `currentInterviewStep` (FK a InterviewStep), `notes`.\n- Interview: `interviewDate`, `result`, `score`, `notes`.\n\n## Uso en Lógica de Negocio\n- `candidateService.addCandidate`: valida datos, crea Candidate y relaciona Education, WorkExperience y Resume; maneja error Prisma `P2002` para email duplicado.\n- `Candidate.findOne`: incluye educations, workExperiences, resumes y applications con posición e entrevistas asociadas.\n\n## Ejemplos de Uso\n- Creación desde API POST `/candidates` (ver `API_SPEC.md`).\n- Poblar datos con `prisma/seed.ts` para demos y pruebas."
  },
  {
    "archivo": "docs/ai-specs/ARCHITECTURE.md",
    "contenido": "Puntos clave: arquitectura monolítica simple (frontend React + backend Express), capas backend (routes→controllers→services→model/Prisma), almacenamiento Postgres vía Prisma, subida de ficheros a disco, CORS local, sin auth, diagramas C4 niveles 1-3 y secuencia de alta de candidato.\n\n# Documento de Arquitectura\n\n## Visión General\n- Arquitectura de 2 capas cliente-servidor.\n- Frontend CRA consume API REST `localhost:3010`.\n- Backend Express TS orquesta rutas, validaciones, acceso a datos mediante Prisma.\n- Persistencia en PostgreSQL; ficheros subidos al filesystem (`../uploads/`).\n\n## C4 Nivel 1 - Contexto\nmaid\nflowchart LR\n  User([Reclutador]) --> Frontend[React App (SPA)]\n  Frontend --> API[Express API 3010]\n  API --> DB[(PostgreSQL)]\n  API --> FS[(Almacenamiento de archivos)]\n```\n\n## C4 Nivel 2 - Contenedores\n\nflowchart LR\n  subgraph Web\n    React[React CRA\\nBrowser]\n  end\n  subgraph Server\n    Express[Express + TS]\n    Prisma[Prisma Client]\n    Multer[Multer Upload]\n  end\n  DB[(PostgreSQL)]\n  FS[(Carpeta uploads)]\n\n  React -->|\"HTTP JSON\"| Express\n  Express --> Prisma\n  Express --> Multer\n  Prisma --> DB\n  Multer --> FS\n```\n\n## C4 Nivel 3 - Componentes Backend\n\nflowchart TD\n  Routes[/candidateRoutes.ts/] --> Controllers[/candidateController.ts/]\n  Controllers --> Services[/candidateService.ts/]\n  Controllers --> Upload[/fileUploadService.ts/]\n  Services --> Validator[/validator.ts/]\n  Services --> DomainModels[/domain models + Prisma/]\n  DomainModels --> PrismaClient[(Prisma Client)]\n  Upload --> Multer[(Multer)]\n  PrismaClient --> Postgres[(PostgreSQL)]\n```\n\n## Flujo Principal: Alta de Candidato (sequence)\n\nsequenceDiagram\n  participant FE as React SPA\n  participant API as Express\n  participant Service as candidateService\n  participant Prisma as Prisma Client\n  FE->>API: POST /upload (multipart)\n  API->>API: multer valida MIME y guarda archivo\n  API-->>FE: filePath, fileType\n  FE->>API: POST /candidates (JSON)\n  API->>Service: addCandidate(data)\n  Service->>Service: validateCandidateData\n  Service->>Prisma: create candidate + relaciones\n  Prisma-->>Service: candidato creado\n  Service-->>API: resultado\n  API-->>FE: 201 Created\n```\n\n## Decisiones y Trade-offs\n- **ORM Prisma**: productividad y tipado; requiere migraciones sincronizadas.\n- **Multer a FS**: sencillo pero no escalable para múltiples instancias; considerar S3/Blob en futuro.\n- **Sin autenticación**: facilita demo; riesgo de exposición en producción.\n- **Validación manual**: regex en `validator.ts`; podría migrarse a Zod/Joi para consistencia.\n\n## Riesgos y Limitaciones\n- Sin control de concurrencia en uploads ni limpieza de ficheros.\n- Conexión DB configurada en claro en `schema.prisma`; mover a `.env`.\n- Falta de observabilidad, tracing y rate-limiting."
  },
  {
    "archivo": "docs/ai-specs/DOC_STANDARDS.md",
    "contenido": "Puntos clave: estructura recomendada docs, estándar de comentarios y OpenAPI, mantenimiento y responsables, uso de placeholders cuando falte info.\n\n# Estándares de Documentación\n\n## Estructura Recomendada\n- `docs/ai-specs/OVERVIEW.md`: visión general.\n- `docs/ai-specs/ARCHITECTURE.md`: C4 y flujos.\n- `docs/ai-specs/DATA_MODEL.md`: ER y entidades.\n- `docs/ai-specs/API_SPEC.md`: contratos REST.\n- `docs/ai-specs/DEVELOPMENT_GUIDE.md`: setup y contribución.\n- Resto de estándares (backend, frontend, seguridad, testing, observabilidad, devops).\n\n## Convenciones de Comentarios en Código\n- Backend TS: usar comentarios breves antes de bloques no triviales; preferir JSDoc para funciones públicas.\n- Frontend React: comentarios sólo cuando la intención no sea obvia.\n\n## Herramientas de Documentación Detectadas\n- OpenAPI 3.0 en `backend/api-spec.yaml`.\n- README bilingüe con pasos de ejecución.\n\n## Mantenimiento\n- Actualizar `API_SPEC.md` y `api-spec.yaml` al añadir/modificar endpoints.\n- Documentar nuevas migraciones Prisma en `DATA_MODEL.md`.\n- Añadir sección de cambios en `ARCHITECTURE.md` cuando se agreguen componentes relevantes.\n- Marcar con `[POR COMPLETAR]` o `[PLACEHOLDER]` cuando falte información; reemplazar en cuanto se disponga."
  },
  {
    "archivo": "docs/ai-specs/GENERAL_STANDARDS.md",
    "contenido": "Puntos clave: principios de calidad, formato de commits, criterios de merge, linters y estilo compartido.\n\n# Estándares Generales de Desarrollo\n\n## Principios\n- Simplicidad y legibilidad primero.\n- Validar entradas en límites (API y cliente).\n- Evitar duplicación; reutilizar servicios/validadores.\n- Manejo explícito de errores y mensajes claros.\n\n## Linters y Formato\n- Backend: ESLint + Prettier (`npm run lint` [PLACEHOLDER script]) — integrar en CI.\n- Frontend: ESLint de CRA; mantener reglas por defecto.\n\n## Commits y Branches\n- Formato recomendado: `type(scope): mensaje` (`feat`, `fix`, `chore`, `docs`, `refactor`, `test`).\n- Referenciar issue/ticket si aplica.\n\n## Calidad antes de Merge\n- Lint y tests verdes.\n- Migraciones aplicadas y descritas.\n- Evidencia manual de endpoints afectados (curl/postman) o tests automáticos.\n- Documentación actualizada.\n\n## Dependencias\n- Revisar vulnerabilidades (`npm audit`) y actualizar de forma controlada.\n- Bloquear versiones mayores en producción hasta validar compatibilidad."
  },
  {
    "archivo": "docs/ai-specs/BACKEND_STANDARDS.md",
    "contenido": "Puntos clave: estructura de carpetas, patrones (controllers-services-models), validación, manejo de errores, logging básico, Prisma/migraciones, versionado de API.\n\n# Estándares de Backend (Express + TS)\n\n## Estructura\n- `routes/` define paths y conecta controladores.\n- `presentation/controllers/` maneja Request/Response y códigos HTTP.\n- `application/services/` contiene lógica de orquestación y validación.\n- `domain/models/` encapsula persistencia vía Prisma Client.\n- `application/validator.ts` centraliza validaciones de entrada.\n\n## Patrones\n- Controller fino → delega en service.\n- Service valida y compone modelos; manejar errores de dominio y Prisma (`P2002` para duplicados).\n- Modelos exponen `save` y `findOne` con tipado.\n\n## Validación y Manejo de Errores\n- Validar campos con regex/longitudes (ver `validator.ts`); retornar 400 en datos inválidos.\n- Capturar errores Prisma: uniqueness (email) → 409/400 recomendado; errores de conexión → 503.\n- Middleware de error global devuelve texto plano hoy; migrar a JSON consistente [POR COMPLETAR].\n\n## Logging\n- Middleware simple de request en `index.ts`. Recomendado: niveles (info/error), correlación y mascar datos sensibles.\n\n## Prisma y DB\n- Mantener `schema.prisma` y migraciones sincronizadas.\n- Ejecutar `prisma generate` tras cambios de modelo.\n- Evitar credenciales hardcoded; usar `.env` para `DATABASE_URL`.\n\n## Versionado y Deprecación\n- API actual sin versión (`/candidates`). Recomendado prefijo `/api/v1` [POR COMPLETAR].\n- Documentar endpoints deprecados en `API_SPEC.md`.\n\n## Seguridad de Datos\n- Sanitizar entradas y limitar uploads (ya 10MB).\n- Configurar CORS según entornos; hoy abierto a `http://localhost:3000`."
  },
  {
    "archivo": "docs/ai-specs/FRONTEND_STANDARDS.md",
    "contenido": "Puntos clave: CRA con React, componentes funcionales, manejo de formularios y fechas, consumo de API fetch/axios, estilos Bootstrap, futuros estándares de accesibilidad y routing.\n\n# Estándares de Frontend (React)\n\n## Stack y Organización\n- CRA con TypeScript/JS mixto.\n- Componentes actuales: `AddCandidateForm`, `FileUploader`, `RecruiterDashboard`.\n- Servicios API en `src/services/candidateService.js`.\n\n## Prácticas Recomendadas\n- Usar componentes funcionales con hooks; manejar estado local con `useState`.\n- Formatear fechas a `YYYY-MM-DD` antes de enviar (ya implementado).\n- Centralizar llamadas HTTP en servicios (preferir axios/fetch consistente).\n- Manejar errores mostrando mensajes claros al usuario.\n- Reutilizar componentes de formulario; extraer validaciones de UI [POR COMPLETAR].\n\n## Estilos y UX\n- Bootstrap/React-Bootstrap para layout y controles.\n- Asegurar etiquetado accesible (`aria-*`) en inputs y botones.\n- Validar tipos de archivo en cliente para `/upload` antes de enviar.\n\n## Routing\n- `react-router-dom` está instalado; definir rutas (ej. `/add-candidate`, `/dashboard`) [POR COMPLETAR].\n\n## Tests\n- Testing Library disponible vía CRA; añadir pruebas de formularios y servicios HTTP [POR COMPLETAR]."
  },
  {
    "archivo": "docs/ai-specs/API_SPEC.md",
    "contenido": "Puntos clave: endpoints `/candidates` (POST, GET by id) y `/upload`, validaciones clave, ejemplos request/response, manejo de errores y códigos HTTP, versionado pendiente.\n\n# Especificaciones de la API\n\n## Resumen\n- Base URL: `http://localhost:3010`\n- Formato: JSON; uploads multipart/form-data.\n- Versionado: no hay prefijo; recomendado `/api/v1` [POR COMPLETAR].\n\n## Endpoints\n\n### POST /candidates\n- **Descripción**: crea un candidato con educación, experiencia y CV opcional.\n- **Request**: `application/json`\n  - `firstName` (string 2-100, regex letras y espacios)\n  - `lastName` (string 2-100)\n  - `email` (string, regex email, único)\n  - `phone` (string opcional, regex móvil)\n  - `address` (string opcional, <=100)\n  - `educations[]`: `institution(<=100)`, `title(<=100)`, `startDate(YYYY-MM-DD)`, `endDate?`\n  - `workExperiences[]`: `company(<=100)`, `position(<=100)`, `description(<=200?)`, fechas\n  - `cv`: `{ filePath: string, fileType: string }` opcional\n- **Responses**:\n  - `201`: objeto candidato creado (id, datos básicos)\n  - `400`: validación fallida\n  - `409`: email duplicado [recomendado] (hoy retorna 400 con mensaje)\n  - `500`: error inesperado\n- **Ejemplo**:\n\n{\n  \"firstName\": \"Albert\",\n  \"lastName\": \"Saelices\",\n  \"email\": \"albert.saelices@gmail.com\",\n  \"phone\": \"656874937\",\n  \"address\": \"Calle ...\",\n  \"educations\": [{\"institution\":\"UC3M\",\"title\":\"CS\",\"startDate\":\"2006-12-31\",\"endDate\":\"2010-12-26\"}],\n  \"workExperiences\": [{\"company\":\"Coca Cola\",\"position\":\"SWE\",\"startDate\":\"2011-01-13\",\"endDate\":\"2013-01-17\"}],\n  \"cv\": {\"filePath\":\"uploads/1715760936750-cv.pdf\",\"fileType\":\"application/pdf\"}\n}\n```\n\n### GET /candidates/{id}\n- **Descripción**: obtiene candidato por id con relaciones (educations, workExperiences, resumes, applications con posición e interviews).\n- **Responses**:\n  - `200`: objeto candidato completo.\n  - `400`: id inválido.\n  - `404`: no encontrado.\n  - `500`: error interno.\n- **Ejemplo**: [PLACEHOLDER respuesta con arrays poblados]\n\n### POST /upload\n- **Descripción**: sube CV (PDF o DOCX) a disco.\n- **Request**: `multipart/form-data` con campo `file`.\n- **Responses**:\n  - `200`: `{ filePath, fileType }`\n  - `400`: tipo de archivo no permitido\n  - `500`: error al subir\n\n## Manejo de Errores\n- Validaciones previas retornan 400 con mensaje.\n- Duplicado de email: Prisma `P2002`; mapear a 409 sugerido.\n- Errores genéricos: middleware responde 500 texto plano; cambiar a JSON [POR COMPLETAR].\n\n## Reglas de Compatibilidad\n- Sin versiones; mantener compatibilidad hacia atrás al introducir campos nuevos haciéndolos opcionales."
  },
  {
    "archivo": "docs/ai-specs/SECURITY.md",
    "contenido": "Puntos clave: no hay autenticación ni autorización, CORS abierto a localhost, gestión de secretos pendiente, validación de entrada existente, riesgos de uploads en disco, recomendaciones de hardening.\n\n# Seguridad y Cumplimiento\n\n## Estado Actual\n- **Autenticación/Autorización**: no implementada; API expuesta localmente.\n- **CORS**: permitido solo desde `http://localhost:3000` (mejora: parametrizar por entorno).\n- **Gestión de secretos**: credenciales DB hardcodeadas en `schema.prisma`; mover a `.env`.\n- **Validación de entrada**: regex y longitudes en `validator.ts` para candidatos.\n- **Uploads**: acepta PDF/DOCX hasta 10MB, guardado en FS relativo `../uploads/`.\n\n## Riesgos\n- Exposición de DB URL en repositorio.\n- Sin control de autenticación → cualquier cliente puede crear/leer candidatos.\n- Almacenamiento de ficheros en disco sin antivirus ni cleanup.\n- Logs sin sanitizar podrían incluir PII.\n\n## Recomendaciones\n- Implementar autenticación (JWT/OAuth2) y roles (recruiter/admin).\n- Mover secrets a `.env` + gestor de secretos en despliegues.\n- Validar tamaño y tipo en frontend y backend; añadir escaneo antivirus [PLACEHOLDER herramienta].\n- Asegurar HTTPS en entornos productivos.\n- Añadir cabeceras de seguridad (`helmet`) y rate limiting (`express-rate-limit`).\n- Cifrar datos sensibles en reposo según cumplimiento requerido [POR COMPLETAR].\n- Revisar retención y anonimización de PII para GDPR [POR COMPLETAR].\n\n## Diagramas (si aplica)\nmaid\n%% [PLACEHOLDER]: sequence de login con JWT cuando se implemente\n```"
  },
  {
    "archivo": "docs/ai-specs/TESTING.md",
    "contenido": "Puntos clave: no tests implementados aunque Jest está configurado backend/CRA; necesidad de pruebas unitarias de servicios/validadores, integración de API y E2E; cobertura objetivo sugerida.\n\n# Estrategia y Metodología de Testing\n\n## Estado Actual\n- Backend: Jest y ts-jest instalados, sin tests visibles en `backend/src`.\n- Frontend: CRA incluye Testing Library, sin tests añadidos.\n- Seed y API manualmente verificables (`/candidates`, `/upload`).\n\n## Recomendación por Niveles\n- **Unitarias**: validator (`validateCandidateData`), servicios (`candidateService.addCandidate` con mocks Prisma), modelos (manejo de errores Prisma).\n- **Integración API**: endpoints `/candidates` y `/upload` usando supertest + sqlite in-memory o test DB.\n- **E2E**: flujos FE->BE (llenar formulario, subir CV) con Playwright/Cypress [POR COMPLETAR].\n\n## Cobertura Objetivo\n- Mínimo 70% backend servicios/validadores.\n- Casos críticos: duplicado de email, fechas inválidas, MIME inválido en upload.\n\n## Ejemplos Representativos\n- Test unitario (backend): [PLACEHOLDER ejemplo Jest para validar email].\n- Test integración: [PLACEHOLDER supertest POST /candidates con payload válido].\n- Test frontend: [PLACEHOLDER React Testing Library para `AddCandidateForm`].\n\n## Datos de Prueba\n- Usar `prisma/seed.ts` para base conocida en entornos locales.\n- Limpiar base entre tests (transactions o test DB)."
  },
  {
    "archivo": "docs/ai-specs/OBSERVABILITY.md",
    "contenido": "Puntos clave: logging básico solo en consola, sin métricas ni tracing, recomendaciones para niveles y correlación, health checks pendientes.\n\n# Observabilidad, Logging y Monitorización\n\n## Estado Actual\n- Middleware log de requests en `index.ts` (timestamp, método, path).\n- No hay niveles de log, correlación de peticiones ni almacenamiento centralizado.\n- Sin métricas, tracing o alertas.\n- Sin health-check explícito (solo `GET /` devuelve texto).\n\n## Recomendaciones\n- Logging estructurado (JSON) con niveles `info/warn/error`.\n- Incluir `requestId` (uuid) por petición; propagar a logs.\n- Añadir endpoint `/health` con estado de DB (ping Prisma).\n- Métricas: latencia por endpoint, tasa de errores, throughput; usar Prometheus + grafana [POR COMPLETAR].\n- Tracing distribuido (OpenTelemetry) si se añaden más servicios.\n- Alertas básicas sobre 5xx y disponibilidad."
  },
  {
    "archivo": "docs/ai-specs/DEVOPS.md",
    "contenido": "Puntos clave: infra actual mínima (Express + Postgres vía docker-compose), entornos por definir, pipelines CI/CD ausentes, diagramas de despliegue, entornos y pipeline con placeholders.\n\n# Infraestructura, Despliegue y DevOps\n\n## Infraestructura Actual\n- Servicio backend Node/Express (3010).\n- Base de datos PostgreSQL (docker-compose, puerto configurable).\n- Almacenamiento de ficheros local (`../uploads`).\n- Frontend CRA sirviéndose en dev desde `npm start` (3000).\n\n## Despliegue\n- Local: `docker-compose up -d` para DB; backend y frontend se ejecutan con npm.\n- No hay definición de contenedores para frontend/backend; sin orquestador.\n\n## Diagrama de Arquitectura de Despliegue\nmaid\nflowchart LR\n  User --> FE[React App (3000)]\n  FE --> BE[Express API (3010)]\n  BE --> DB[(PostgreSQL - Docker)]\n  BE --> FS[(Carpeta uploads local)]\n```\n\n## Diagrama de Entornos\n\ngraph LR\n  Dev[Dev: localhost 3000/3010 + Postgres docker] -->|CI/CD| Staging[Staging: [POR COMPLETAR]]\n  Staging -->|CI/CD| Prod[Prod: [POR COMPLETAR]]\n  CI[CI/CD Pipeline] --> Dev\n  CI --> Staging\n  CI --> Prod\n```\n\n## Pipeline CI/CD (propuesto)\n\nflowchart LR\n  A[Push/PR] --> B[CI: npm test backend]\n  B --> C[CI: npm test frontend]\n  C --> D[Lint backend/frontend]\n  D --> E[Build backend/tsc]\n  E --> F[Build frontend]\n  F --> G[Package artifacts/docker images]\n  G --> H[Deploy Staging - migrations Prisma]\n  H --> I[Smoke tests]\n  I --> J[Deploy Prod - gated]\n```\n\n## Configuración por Entorno\n- Variables para DB (`DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_PORT`, `DATABASE_URL`).\n- Orígenes CORS y URLs API/FE por entorno [POR COMPLETAR].\n- Ruta de uploads y almacenamiento alternativo (S3/Blob) [POR COMPLETAR].\n\n## Rendimiento y Escalabilidad\n- Riesgo: uploads en disco local → considerar almacenamiento externo y balanceo.\n- DB única; escalar verticalmente o usar replicas según carga.\n- Añadir caché para lecturas frecuentes de candidatos [POR COMPLETAR]."
  },
  {
    "archivo": "docs/ai-specs/EXTRA.md",
    "contenido": "Puntos clave: notas de migración, roadmap técnico, FAQ con placeholders.\n\n# Documentos Adicionales\n\n## Roadmap Técnico\n- Autenticación y roles para reclutadores.\n- Almacenamiento de CV en S3/Blob y firma temporal.\n- Panel de candidatos con listado y filtros en frontend.\n- Observabilidad (logs estructurados + métricas).\n- Tests E2E con Playwright/Cypress.\n\n## Notas de Migración/Upgrade\n- Cambios en schema Prisma deben acompañarse de migración (`prisma migrate`) y actualización de docs.\n- Si se mueve storage de ficheros a objeto, actualizar `fileUploadService` y `API_SPEC`.\n\n## FAQ Técnico\n- **¿Cómo regenerar el cliente Prisma?** `npm run prisma:generate`.\n- **¿Cómo resetear base local?** `prisma migrate reset` [usar con precaución].\n- **¿Cómo cambiar origen CORS?** Ajustar `cors` en `src/index.ts`.\n- **¿Cómo aumentar límite de tamaño de fichero?** Actualizar `limits.fileSize` en `fileUploadService.ts`.\n\n## Placeholders Pendientes\n- [PLACEHOLDER] Decisión de proveedor cloud y pipeline real.\n- [PLACEHOLDER] Política de retención de datos y backups."
  },
  {
    "archivo": "docs/ai-specs/EJEMPLO_API_SPEC.md",
    "contenido": "Puntos clave: plantilla de endpoint con placeholders para completar.\n\n# Ejemplo de Documento de API (Plantilla)\n\n- **Endpoint**: [PLACEHOLDER ruta]\n- **Método**: [PLACEHOLDER GET/POST...]\n- **Descripción**: [PLACEHOLDER descripción breve]\n- **Request**:\n  - Headers: `[PLACEHOLDER]`\n  - Body: `[PLACEHOLDER JSON schema]`\n- **Response 200**:\n  - Ejemplo:\n\n[PLACEHOLDER payload de respuesta]\n```\n- **Errores**:\n  - 400: `[PLACEHOLDER motivo]`\n  - 401: `[PLACEHOLDER auth requerida]`\n  - 500: `[PLACEHOLDER error interno]`"
  },
  {
    "archivo": "docs/ai-specs/EJEMPLO_TEST_PLAN.md",
    "contenido": "Puntos clave: plantilla de plan de pruebas con placeholders.\n\n# Ejemplo de Plan de Pruebas (Plantilla)\n\n## Alcance\n- [PLACEHOLDER módulos/endpoints a cubrir]\n\n## Casos Críticos\n- [PLACEHOLDER] Validación de campos obligatorios.\n- [PLACEHOLDER] Manejo de error de duplicados.\n- [PLACEHOLDER] Subida de fichero inválido.\n\n## Matriz de Casos\n- Caso: `[PLACEHOLDER]`\n  - Pasos: `[PLACEHOLDER]`\n  - Datos: `[PLACEHOLDER]`\n  - Resultado esperado: `[PLACEHOLDER]`\n\n## Datos de Prueba\n- [PLACEHOLDER] fixtures/seeds necesarias.\n\n## Criterios de Salida\n- [PLACEHOLDER] Cobertura mínima o métricas."
  }
]
```

---

**User**

que le falta al prompt para que incluyas los distintos tipos de componentes utilizados (controller, repository, aggregates, services, value objects, o cualquier otro tipo), tipo de arqutectura (DDD u otra) y principios  (SOLID, DRY u otros utilizados), patrones de diseño empleados, con ejemplos de cada uno de ellos. Utiliza pensamiento crítico y chain-of-thougths

---

**Cursor**

Falta explicitar en el prompt que, al documentar, se debe:

- Inventariar y describir los tipos de componentes usados (controllers, servicios, modelos/entidades, repositorios/ORM wrappers, value objects, aggregates, DTOs si aplican) indicando sus responsabilidades y dónde viven (rutas → controladores → servicios → modelos/Prisma).
- Identificar la arquitectura o estilo (p.ej., aproximación DDD por capas simple) y justificarlo con evidencias (capas application/domain/presentation, uso de Prisma como repositorio implícito).
- Enumerar principios aplicados o ausentes (SOLID, DRY, SRP en validator/servicios, KISS; señalar cuándo no se cumplen) con ejemplos concretos de archivos.
- Listar patrones de diseño detectados o no (p.ej., Service Layer, Repository implícito via Prisma Client, DTOs/Validators, Factory/Builder si existieran; si faltan, indicarlo) y referenciarlos con rutas de código.
- Añadir ejemplos mínimos por cada principio/patrón/component (fragmentos o referencias a archivos) o `[PLACEHOLDER ejemplo]` si no hay evidencia.
- Mantener chain-of-thought visible antes de cada sección para justificar la identificación de arquitectura, principios y patrones.

Basta con agregar un bloque en el prompt del estilo:
- “Incluye sección ‘Componentes y patrones’ con: tipos de componentes presentes (controller/service/model/repository/value object/aggregate/DTO), arquitectura aplicada (DDD/capas/etc.) con evidencias, principios (SOLID, DRY, KISS) aplicados o violados con ejemplos, patrones de diseño usados o ausentes con ejemplos y referencias a archivos. Usa chain-of-thought previo para explicar cómo los identificas y marca con [PLACEHOLDER] cuando no haya evidencia.”

---

**User**

Mejora el prompt para que tenga realice el análisis que has indicado e incluya en cada documento los tipos de componentes, patrones y arquitecturas empleados y ejemplos necesarios de cada uno

---

**Cursor**

```markdown
Analiza el codebase completo del proyecto y genera la documentación técnica más exhaustiva posible en archivos markdown. La documentación debe incluir, al menos, los siguientes apartados: guía de desarrollo del proyecto, modelo de datos, documento de arquitectura, estándares generales, estándares de backend y frontend, especificaciones de la API, estándar de documentación, estrategia y metodología de testing, así como cualquier otro documento esencial, y contener solo los diagramas Mermaid estrictamente necesarios que aporten valor real y que facilite la comprensión, y el trabajo tanto para una IA como para un humano.

- Realiza un análisis detallado de la estructura del codebase, sus dependencias, tecnologías principales, patrones de diseño y cualquier archivo de configuración relevante. Resúmelo brevemente en una sección inicial (por ejemplo, en docs/ai-specs/OVERVIEW.md)
- Mantén la persistencia: revisa TODO el codebase y completa cada sección hasta asegurarte de que todas las áreas clave están documentadas siquiera mínimamente, incluso si debes inferir detalles razonables a partir del contexto del código.
- Utiliza chain-of-thought: antes de escribir cada sección, enumera brevemente los puntos clave que incluirás según la estructura y los patrones del codebase.
- Añade ejemplos o fragmentos representativos cuando sea útil para entender el comportamiento, contratos de API, modelos de datos o patrones arquitectónicos. Cuando no dispongas de un ejemplo directo, utiliza [PLACEHOLDER] para indicar dónde se debería insertar el ejemplo y qué tipo de ejemplo sería.
- El formato de salida debe ser una lista de archivos markdown, cada uno con su nombre sugerido y el contenido que debería tener. Estructura tu respuesta en un JSON con el siguiente formato:
  {
  "archivo": "nombre_del_archivo.md",
  "contenido": "contenido_markdown_relevante"
  }

- Incluir para cada documento una sección “Componentes y Patrones” (o integrar en cada apartado) donde:
  - Inventaries y describas los tipos de componentes presentes: controllers, services, models/entidades, repositorios (implícitos o explícitos), value objects, aggregates, DTOs, validators, factories u otros. Indica responsabilidades y rutas de archivo.
  - Indiques el estilo/arquitectura aplicada (p.ej. DDD por capas, monolito en capas, hexagonal si aplica) con evidencias del código (capas application/domain/presentation, uso de Prisma como repositorio, etc.).
  - Enumeres principios aplicados o ausentes (SOLID, SRP, DRY, KISS, YAGNI) y destaques ejemplos concretos donde se cumplen o se violan (referenciando archivo y símbolo). Si no hay evidencia, marca [PLACEHOLDER].
  - Identifiques patrones de diseño usados o no: Service Layer, Repository/ORM wrapper, DTO/Validator, Factory/Builder, Adapter, etc. Si no se detecta alguno, indícalo explícitamente. Siempre aporta ejemplo mínimo o [PLACEHOLDER ejemplo].
  - Usa chain-of-thought visible antes de esta sección para explicar cómo identificaste arquitectura, componentes y patrones.

- Requisitos específicos sobre diagramas Mermaid (versión simplificada)
  - Incluye únicamente diagramas considerados imprescindibles para comprender el sistema.
  - Los diagramas permitidos son:
    - ER Diagram (erDiagram), obligatorio en el documento del modelo de datos.
    - Diagramas C4 (niveles 1, 2 y 3) representados en Mermaid (flowchart o graph siguiendo nomenclatura C4), obligatorios en el documento de arquitectura.
    - Diagramas de infraestructura detallados.
    - Algún diagrama adicional opcional solo si aporta comprensión significativa (p. ej., un sequence diagram para un flujo crítico o un flowchart para un proceso complejo).
  - Evita diagramas redundantes o repetitivos.
  - Todos los diagramas deben ser sintácticamente correctos y estar embebidos en los ficheros Markdown con este formato:

  ```mermaid
  ...diagrama...
  ```

  - Si el codebase no proporciona suficiente información, usa:

  ```mermaid
  %% [PLACEHOLDER]: descripción del diagrama que falta
  ```

- Incluye en la documentación:
  - 1. Guía de desarrollo del proyecto
    - Setup local (prerrequisitos, instalación, variables de entorno).
    - Gestión de dependencias y herramientas (gestores de paquetes, scripts de build, herramientas CLI).
    - Convenciones de ramas y flujo de trabajo Git (branching model, pull requests, code reviews).
    - Flujo de contribución (cómo abrir issues, PRs, checklist de contribución).
  - 2. Modelo de datos
    - Entidades, atributos y relaciones (bases de datos, modelos de dominio, DTOs, etc.).
    - Diagrama de entidades y relaciones. ER Mermaid (erDiagram) del sistema.
    - Ejemplos de uso de los modelos en la lógica de negocio (consultas típicas, agregados, patrones de acceso).
  - 3. Documento de arquitectura
    - Visión general de la arquitectura (monolito, microservicios, capas, módulos).
    - Componentes principales y sus responsabilidades.
    - Flujos principales (por ejemplo: autenticación, flujo de una transacción típica, procesamiento batch).
    - Diagramas imprescindibles (ambos en Mermaid con sintaxis compatible):
      - C4 Nivel 1 (Diagrama de Contexto)
      - C4 Nivel 2 (Diagrama de Contenedores)
      - C4 Nivel 3 (Diagrama de Componentes)
    - Opcional: un único sequenceDiagram para un flujo crítico si mejora la comprensión.
    - Decisiones de diseño relevantes (patrones usados, trade-offs detectados, dependencias clave).
  - 4. Estándares y prácticas de documentación
    - Estructura recomendada de la documentación interna (directorios, tipos de documentos).
    - Convenciones de comentarios en código (formato, tags, anotaciones especiales).
    - Herramientas de documentación detectadas (por ejemplo: Swagger/OpenAPI, JSDoc, Sphinx, etc.).
    - Cómo mantener y actualizar la documentación (procesos, responsabilidades sugeridas).
  - 5. Estándares de desarrollo generales
    - Principios generales de calidad de código, patrones y antipatrón(es) a evitar.
    - Linters
    - Normas de estilo compartidas entre backend, frontend y otros componentes.
    - Convenciones de commits (formato, tags, referencia a issues).
    - Criterios mínimos de calidad antes de merge (tests, revisión, cobertura).
  - 6. Estándares de backend
    - Guías específicas por lenguaje y framework detectado (por ejemplo: Node.js, Java, Python, etc.).
    - Linters
    - Convenciones de estructura de carpetas y módulos backend.
    - Estándares de manejo de errores, logging y validación de datos.
    - Reglas de versionado y deprecación de endpoints o servicios internos.
  - 7. Estándares de frontend
    - Guías específicas por framework (por ejemplo: React, Vue, Angular, etc.).
    - Linters
    - Convenciones de estructura de componentes, hooks, stores, estilos, etc.
    - Estándares de accesibilidad y UX mínimos si se deducen.
    - Prácticas recomendadas para manejo de estado, routing, llamadas a API.
  - 8. Especificaciones de la API
    - Listado de endpoints con método HTTP, ruta, descripción y responsabilidades.
    - Parámetros de entrada, cabeceras relevantes, cuerpo de request y tipos de respuesta.
    - Opcional: un único sequenceDiagram para un endpoint representativo.
    - Ejemplos de request/response (usar [PLACEHOLDER] cuando sea necesario).
    - Manejo de errores: tipos de errores, códigos HTTP, mensajes esperados.
    - Reglas de versionado de la API y políticas de compatibilidad detectadas o inferidas.
  - 9. Seguridad y cumplimiento
    - Mecanismos de autenticación y autorización utilizados (JWT, OAuth2, sesiones, roles, permisos).
    - Gestión de secretos y credenciales (variables de entorno, vaults, ficheros de configuración).
    - Prácticas de hardening observadas o recomendadas (validación de entrada, sanitización, protección CSRF/XSS/SQLi, configuración de headers de seguridad).
    - Manejo de datos sensibles (encriptación en tránsito y en reposo, pseudonimización, logs y PII).
    - Consideraciones de cumplimiento normativo que se puedan inferir (p.ej. RGPD/GDPR, retención de datos) y puntos marcados como [POR COMPLETAR] si no es posible confirmarlo.
    - Opcional: si hay algún flujo complejo, un sequenceDiagram del flujo. Por ejemplo: funcionamiento de vaults o de login.
  - 10. Estrategia y metodología de testing
    - Tipos de tests detectados (unitarios, integración, end-to-end, contract testing, snapshot testing, etc.).
    - Cobertura objetivo u observada (por módulos, paquetes o componentes).
    - Herramientas y frameworks de testing utilizados.
    - Ejemplos representativos de tests (estructura, patrones de verificación).
    - Estrategia sugerida de testing por capas, incluyendo recomendaciones [POR COMPLETAR] cuando no haya información suficiente.
  - 11. Observabilidad, logging y monitorización
    - Estrategia de logging (niveles de log, formato, correlación de peticiones).
    - Métricas de aplicación y de infraestructura si se infieren (latencia, errores, throughput).
    - Integraciones con herramientas de monitorización, tracing o alerting (si se detectan).
    - Buenas prácticas recomendadas para mejorar observabilidad cuando el codebase no las cubra explícitamente.
  - 12. Infraestructura, despliegue y DevOps
    - Descripción de la infraestructura inferida (contenedores, Kubernetes, servidores, servicios gestionados).
    - Pipelines CI/CD (build, tests, despliegue, entornos: dev/staging/prod).
    - Configuración por entorno (variables, flags, feature toggles) y cómo se gestionan.
    - Requisitos de rendimiento y escalabilidad si se infieren (limitaciones, puntos de contención).
    - Diagramas obligatorio-mínimos para este apartado:
      - Diagrama de arquitectura de despliegue:
        - Nivel contenedores/servicios.
        - Formato sugerido: flowchart LR o graph TD estilo C4 nivel 3.
        - Debe mostrar:
          - Servicios principales
          - Bases de datos o colas
          - Gateways / cargas
          - Comunicaciones internas
      - Diagrama de entornos
        - Representación clara de dev/staging/prod.
        - Con conexiones relevantes (CI/CD → entornos).
        - Debe mostrar claramente diferencias entre entornos.
      - Diagrama del pipeline CI/CD (detallado)
        - Jobs, fases, validaciones, artefactos, reglas de despliegue.
        - Representación en flowchart LR o sequenceDiagram.
      - Diagramas opcionales permitidos:
        - Diagrama de red o subredes (VPC, security groups).
        - Diagrama de resiliencia (fallback, colas, circuit breaker).
  - 13. Cualquier documento adicional relevante
    - Guías específicas por subproyecto o componente (por ejemplo: jobs batch, workers, microservicios independientes, librerías internas).
    - Notas de migración o upgrade (bases de datos, cambios de framework, refactors relevantes).
    - FAQ técnico o “hoja de ruta” técnica si se puede inferir a partir de comentarios, issues o código.

- Asegúrate de que, en cada sección de la documentación, el razonamiento y explicación venga antes de exponer ejemplos o conclusiones.
- Mantén el contenido en español claro y técnico, evitando ambigüedades para que tanto humanos como sistemas automáticos puedan interpretar adecuadamente la documentación.
- Extensión orientativa: cada archivo debe cubrir todos los aspectos clave de su cometido, pero puede dejar secciones marcadas como [POR COMPLETAR] o [PLACEHOLDER] si la información en el codebase es insuficiente o debe ser inferida.
- Incluye 2 ejemplos de archivo de documentación en la respuesta mostrando: nombre del archivo (por ejemplo, "API_SPEC.md") y un ejemplo realista del contenido que incluiría empleando placeholders.
- Una vez definidos todos los documentos, genera los ficheros en la carpeta docs/ai-specs

Recordatorio:
Analiza completamente el codebase y genera exhaustivamente toda la documentación necesaria en archivos markdown. Resume tu razonamiento y los puntos clave de cada sección antes de los ejemplos o esquemas y mantén el formato JSON solicitado en la salida.

```

Listo. He actualizado el prompt `.cursor/prompts/extraer-doc-tecnica.md` para que cada documento incluya la sección “Componentes y Patrones” (o integrada), inventariando tipos de componentes, arquitectura/estilo con evidencias, principios (SOLID/DRY/KISS…) aplicados o ausentes con ejemplos, patrones de diseño detectados o no y ejemplos o placeholders, además de exigir chain-of-thought visible para justificar la identificación.

---

**User**

Ejecuta de nuevo el prompt con estos cambios

---

**Cursor**

```markdown
Puntos clave: arquitectura full-stack React+Express, ORM Prisma con PostgreSQL, rutas principales `/candidates` y `/upload`, validaciones en backend, formularios y subida de CV en frontend, tooling (Jest, ESLint/Prettier), docker-compose para base de datos.

# Pensamiento previo
- Identificar capas visibles: frontend CRA, backend Express TS, ORM Prisma a Postgres, uploads con multer.
- Componentes clave: rutas/controladores/servicios/modelos; Prisma actúa como repositorio; validadores en application.
- Principios: DRY parcial (validator central), KISS; faltan SOLID formal y versionado.
- Patrones: Service Layer, Repository implícito (Prisma), DTO/Validator manual; sin auth ni CQRS.

# Visión General del Proyecto

- **Stack**: React 18 (CRA), Express + TypeScript, Prisma ORM sobre PostgreSQL, multer para subida de ficheros, CORS habilitado desde `http://localhost:3000`.
- **Módulos principales**:
  - Backend (`backend/src`): enrutado Express (`candidateRoutes`), controladores, servicios de aplicación, modelos de dominio con acceso Prisma, validador y servicio de subida de ficheros.
  - Frontend (`frontend/src`): formulario de alta de candidatos, dashboard básico y componente de subida de CV.
  - Infraestructura: `docker-compose.yml` para Postgres; esquema Prisma en `backend/prisma/schema.prisma`; API documentada en `backend/api-spec.yaml`.
- **Puntos destacables**:
  - Validación de datos antes de persistir candidatos (`validator.ts`).
  - Persistencia relacional completa de Candidate → Education/WorkExperience/Resume/Application.
  - Upload de CV a disco (`/upload`) con filtros MIME (PDF, DOCX).
  - Semillas de datos (`prisma/seed.ts`) para poblar compañía, puestos, flujos de entrevistas y candidatos de ejemplo.
- **Limitaciones actuales**: sin autenticación/autorización, observabilidad mínima, pipelines CI/CD no definidos, frontend base de CRA sin routing conectado.

## Estructura del Repositorio

- `backend/`: API Express TS, Prisma, scripts `dev/build/test`.
- `frontend/`: CRA con React, Bootstrap y servicios fetch/axios para API.
- `docker-compose.yml`: servicio Postgres configurable por variables de entorno.
- `docs/ai-specs/`: documentación técnica generada.

## Dependencias y Herramientas Clave

- Backend: `express`, `@prisma/client`, `multer`, `cors`, `dotenv`; desarrollo con `ts-node-dev`, `jest`, `eslint`, `prettier`.
- Frontend: `react`, `react-bootstrap`, `react-router-dom`, `react-datepicker`, `axios`.
- DB: PostgreSQL; migraciones Prisma.

## Flujo Alto Nivel

1) Frontend envía POST `/upload` (PDF/DOCX) → devuelve `filePath` y `fileType`.
2) Frontend envía POST `/candidates` con datos y CV → backend valida, crea candidato y relaciones.
3) GET `/candidates/:id` devuelve candidato con educaciones, experiencias, CVs y aplicaciones.

## Componentes y Patrones
- **Tipos de componentes**: rutas (`candidateRoutes`), controllers (`candidateController`), servicios (`candidateService`, `fileUploadService`), validadores (`validator`), modelos/entidades + ORM (`domain/models/*` con Prisma Client), vista SPA React.
- **Arquitectura**: monolito por capas (presentation → application/services/validator → domain models → Prisma → Postgres); estilo DDD ligero (capas nombradas) sin aggregates explícitos.
- **Principios**: KISS y DRY parcial (validación centralizada). SRP moderado en servicios; falta SOLID estricto y versionado API. Ausente autenticación/autorización.
- **Patrones**: Service Layer (candidateService), Repository implícito (Prisma Client en modelos), DTO/Validator manual, Middleware para CORS/logging, Upload via Multer. Sin factories ni value objects; marcar [PLACEHOLDER] si se añaden.



```

```markdown
Puntos clave: prerrequisitos (Node, npm, Docker/Postgres), variables de entorno, instalación y scripts, flujo local dev (frontend+backend), migraciones y seed Prisma, convenciones Git y contribución.

# Pensamiento previo
- El flujo de desarrollo depende de Node/npm, Prisma y Docker para Postgres.
- Capas backend: routes → controllers → services/validator → models/Prisma.
- Principios: KISS y DRY en validación; falta CI/CD formal.
- Patrones: Service Layer y Repository (Prisma) usados; no hay auth ni factories.

# Guía de Desarrollo

## Prerrequisitos
- Node.js >= 18, npm.
- Docker (para Postgres) o Postgres local.
- Variables de entorno (backend):
  - `DATABASE_URL` o `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_PORT` (según `docker-compose.yml`).
  - Opcional: `PORT` (por defecto 3010), ruta `UPLOAD_DIR` [POR COMPLETAR] si se parametriza.

## Setup Local
1. Clonar repo.
2. Backend:
   ```sh
   cd backend
   npm install
   npm run prisma:generate
   npm run prisma:migrate   # crea/actualiza esquema
   npm run prisma:seed      # datos de ejemplo
   npm run dev              # arranca en 3010
   ```
3. Frontend:
   ```sh
   cd frontend
   npm install
   npm start                # arranca en 3000
   ```
4. DB vía Docker:
   ```sh
   DB_USER=postgres DB_PASSWORD=password DB_NAME=mydatabase DB_PORT=5432 docker-compose up -d
   ```

## Scripts y Herramientas
- Backend: `npm run dev` (watch), `npm run build`, `npm start`, `npm test`, comandos Prisma (`init/generate/migrate/seed`).
- Frontend: `npm start`, `npm run build`, `npm test`.
- Linters: ESLint + Prettier en backend; CRA ESLint en frontend.

## Flujo de Trabajo Git (sugerido)
- Branches: `main` protegido; feature branches `feat/*`, `fix/*`, `chore/*`.
- Commits: convención `type(scope): mensaje` (ej. `feat(candidates): validar teléfono`).
- PRs: incluir descripción, pasos de prueba, checklist de lint/tests/migraciones aplicadas.

## Contribución
- Abrir issue describiendo cambio/bug.
- PR checklist sugerido:
  - [ ] Lint ok
  - [ ] Tests relevantes ejecutados/añadidos
  - [ ] Migraciones Prisma aplicadas/documentadas
  - [ ] Docs/README actualizados si procede
  - [ ] Endpoints nuevos añadidos a `API_SPEC.md`

## Entornos
- Dev: localhost 3000/3010, DB local/Docker.
- Staging/Prod: [POR COMPLETAR] (no definidos en repo).

## Componentes y Patrones (para desarrolladores)
- **Componentes clave**: controllers, services, validator, modelos (Prisma), rutas Express, frontend React components y servicios HTTP.
- **Arquitectura**: capas simples (presentation/application/domain/infra) con Prisma como repositorio; no hay capa separada de infraestructura explícita.
- **Principios**: DRY (validator), KISS; mejorar SRP en controladores/servicios con manejo de errores uniforme; falta SOLID completo.
- **Patrones**: Service Layer, Repository/ORM, DTO/Validator manual, Middleware (CORS/log). No se observan factories ni value objects; [PLACEHOLDER para futuros].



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

## Ejemplos de Uso
- Creación desde API POST `/candidates` (ver `API_SPEC.md`).
- Poblar datos con `prisma/seed.ts` para demos y pruebas.

## Componentes y Patrones
- **Componentes**: modelos/clases en `domain/models/*` que encapsulan Prisma Client para CRUD; no hay value objects ni aggregates explícitos; `validator.ts` actúa como DTO/validador de entrada.
- **Arquitectura**: capa de dominio delgada; Prisma funciona como repositorio; Service Layer en application orquesta la creación de agregados simples de candidato + subentidades.
- **Principios**: SRP parcial (cada modelo gestiona su tabla); DRY en validación compartida; falta invariantes más ricas en entidades (p.ej., control de fechas).
- **Patrones**: Repository (implícito por Prisma), Service Layer (en application), DTO/Validator; sin factories/builders; [PLACEHOLDER para value objects si se añaden reglas ricas].



```

```markdown
Puntos clave: arquitectura monolítica simple (frontend React + backend Express), capas backend (routes→controllers→services→model/Prisma), almacenamiento Postgres vía Prisma, subida de ficheros a disco, CORS local, sin auth, diagramas C4 niveles 1-3 y secuencia de alta de candidato.

# Pensamiento previo
- Evidencias: capas en backend (`routes`, `controllers`, `application/services`, `domain/models` con Prisma).
- Arquitectura: monolito en capas; DDD ligero (nombres de carpetas) sin aggregates formales.
- Patrones: Service Layer, Repository (Prisma), Middleware (CORS/log), Validator como DTO; Upload con Multer.
- Principios: KISS, DRY parcial; SOLID incompleto; sin auth ni versionado.

# Documento de Arquitectura

## Visión General
- Arquitectura de 2 capas cliente-servidor.
- Frontend CRA consume API REST `localhost:3010`.
- Backend Express TS orquesta rutas, validaciones, acceso a datos mediante Prisma.
- Persistencia en PostgreSQL; ficheros subidos al filesystem (`../uploads/`).

## C4 Nivel 1 - Contexto
```mermaid
flowchart LR
  User([Reclutador]) --> Frontend["React App (SPA)"]
  Frontend --> API[Express API 3010]
  API --> DB[(PostgreSQL)]
  API --> FS[(Almacenamiento de archivos)]
```

## C4 Nivel 2 - Contenedores
```mermaid
flowchart LR
  subgraph Web
    React[React CRA\nBrowser]
  end
  subgraph Server
    Express[Express + TS]
    Prisma[Prisma Client]
    Multer[Multer Upload]
  end
  DB[(PostgreSQL)]
  FS[(Carpeta uploads)]

  React -->|"HTTP JSON"| Express
  Express --> Prisma
  Express --> Multer
  Prisma --> DB
  Multer --> FS
```

## C4 Nivel 3 - Componentes Backend
```mermaid
flowchart TD
  Routes[/candidateRoutes.ts/] --> Controllers[/candidateController.ts/]
  Controllers --> Services[/candidateService.ts/]
  Controllers --> Upload[/fileUploadService.ts/]
  Services --> Validator[/validator.ts/]
  Services --> DomainModels[/domain models + Prisma/]
  DomainModels --> PrismaClient[(Prisma Client)]
  Upload --> Multer[(Multer)]
  PrismaClient --> Postgres[(PostgreSQL)]
```

## Flujo Principal: Alta de Candidato (sequence)
```mermaid
sequenceDiagram
  participant FE as React SPA
  participant API as Express
  participant Service as candidateService
  participant Prisma as Prisma Client
  FE->>API: POST /upload (multipart)
  API->>API: multer valida MIME y guarda archivo
  API-->>FE: filePath, fileType
  FE->>API: POST /candidates (JSON)
  API->>Service: addCandidate(data)
  Service->>Service: validateCandidateData
  Service->>Prisma: create candidate + relaciones
  Prisma-->>Service: candidato creado
  Service-->>API: resultado
  API-->>FE: 201 Created
```

## Decisiones y Trade-offs
- **ORM Prisma**: productividad y tipado; requiere migraciones sincronizadas.
- **Multer a FS**: sencillo pero no escalable para múltiples instancias; considerar S3/Blob en futuro.
- **Sin autenticación**: facilita demo; riesgo de exposición en producción.
- **Validación manual**: regex en `validator.ts`; podría migrarse a Zod/Joi para consistencia.

## Riesgos y Limitaciones
- Sin control de concurrencia en uploads ni limpieza de ficheros.
- Conexión DB configurada en claro en `schema.prisma`; mover a `.env`.
- Falta de observabilidad, tracing y rate-limiting.

## Componentes y Patrones
- **Tipos de componentes**: rutas Express (`candidateRoutes`), controllers (`candidateController`), servicios (`candidateService`, `fileUploadService`), validator (`validator.ts`), modelos/ORM (`domain/models/*` con Prisma Client), middleware de logging/CORS, SPA React como cliente.
- **Arquitectura**: monolito en capas (presentation → application/service → domain models → infraestructura Prisma/Postgres); DDD muy ligero (naming de capas), sin hexagonal ni CQRS.
- **Principios**: KISS, DRY en validación; SRP parcial (controladores finos, servicios combinan validación y persistencia); falta OCP/ISP y separación infra-dominio estricta; sin autenticación/ autorización.
- **Patrones**: Service Layer, Repository implícito (Prisma), DTO/Validator manual, Middleware para CORS/log, Strategy de storage no implementada (FS fijo). Sin factories ni value objects; [PLACEHOLDER si se agregan].



```

```markdown
Puntos clave: estructura recomendada docs, estándar de comentarios y OpenAPI, mantenimiento y responsables, uso de placeholders cuando falte info.

# Pensamiento previo
- Objetivo: homogeneizar documentación y trazar cambios de API/modelo.
- Componentes relevantes: OpenAPI, README, docs por módulo.
- Principios: DRY en documentación, mantener versión; KISS.

# Estándares de Documentación

## Estructura Recomendada
- `docs/ai-specs/OVERVIEW.md`: visión general.
- `docs/ai-specs/ARCHITECTURE.md`: C4 y flujos.
- `docs/ai-specs/DATA_MODEL.md`: ER y entidades.
- `docs/ai-specs/API_SPEC.md`: contratos REST.
- `docs/ai-specs/DEVELOPMENT_GUIDE.md`: setup y contribución.
- Resto de estándares (backend, frontend, seguridad, testing, observabilidad, devops).

## Convenciones de Comentarios en Código
- Backend TS: usar comentarios breves antes de bloques no triviales; preferir JSDoc para funciones públicas.
- Frontend React: comentarios sólo cuando la intención no sea obvia.

## Herramientas de Documentación Detectadas
- OpenAPI 3.0 en `backend/api-spec.yaml`.
- README bilingüe con pasos de ejecución.

## Mantenimiento
- Actualizar `API_SPEC.md` y `api-spec.yaml` al añadir/modificar endpoints.
- Documentar nuevas migraciones Prisma en `DATA_MODEL.md`.
- Añadir sección de cambios en `ARCHITECTURE.md` cuando se agreguen componentes relevantes.
- Marcar con `[POR COMPLETAR]` o `[PLACEHOLDER]` cuando falte información; reemplazar en cuanto se disponga.

## Componentes y Patrones (documentación)
- **Componentes**: OpenAPI (`backend/api-spec.yaml`), README, docs markdown, comentarios breves en código.
- **Principios**: DRY (centralizar specs), trazabilidad de cambios, KISS en formatos; mantener versionado semántico de docs.
- **Patrones**: Estructura en capas de documentación (overview/arquitectura/modelo/API/estándares); uso de placeholders para deuda documental.



```

```markdown
Puntos clave: principios de calidad, formato de commits, criterios de merge, linters y estilo compartido.

# Pensamiento previo
- Necesitamos principios transversales: SOLID parcial, DRY, KISS.
- Componentes: backend/ frontend comparten convención de commits y lint.
- Patrones: versionado semántico y checklist de calidad.

# Estándares Generales de Desarrollo

## Principios
- Simplicidad y legibilidad primero.
- Validar entradas en límites (API y cliente).
- Evitar duplicación; reutilizar servicios/validadores.
- Manejo explícito de errores y mensajes claros.

## Linters y Formato
- Backend: ESLint + Prettier (`npm run lint` [PLACEHOLDER script]) — integrar en CI.
- Frontend: ESLint de CRA; mantener reglas por defecto.

## Commits y Branches
- Formato recomendado: `type(scope): mensaje` (`feat`, `fix`, `chore`, `docs`, `refactor`, `test`).
- Referenciar issue/ticket si aplica.

## Calidad antes de Merge
- Lint y tests verdes.
- Migraciones aplicadas y descritas.
- Evidencia manual de endpoints afectados (curl/postman) o tests automáticos.
- Documentación actualizada.

## Dependencias
- Revisar vulnerabilidades (`npm audit`) y actualizar de forma controlada.
- Bloquear versiones mayores en producción hasta validar compatibilidad.

## Componentes y Patrones
- **Componentes**: repos backend/frontend, linters, pipelines propuestos, convención de commits.
- **Principios**: DRY, KISS; aplicar SRP y SOLID donde proceda; fomentar tests antes de merge.
- **Patrones**: Convencional commits (`type(scope): msg)`), control de calidad previo a merge (lint+tests), versionado por tags; [PLACEHOLDER] para política formal de releases.



```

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



```

```markdown
Puntos clave: CRA con React, componentes funcionales, manejo de formularios y fechas, consumo de API fetch/axios, estilos Bootstrap, futuros estándares de accesibilidad y routing.

# Pensamiento previo
- Frontend actual es simple: componentes de formulario y dashboard, servicios fetch/axios.
- Componentes: AddCandidateForm, FileUploader, RecruiterDashboard; servicios en `services/candidateService.js`.
- Principios: KISS; DRY limitado; falta pruebas y routing real.
- Patrones: Composición de componentes, servicio HTTP separado.

# Estándares de Frontend (React)

## Stack y Organización
- CRA con TypeScript/JS mixto.
- Componentes actuales: `AddCandidateForm`, `FileUploader`, `RecruiterDashboard`.
- Servicios API en `src/services/candidateService.js`.

## Prácticas Recomendadas
- Usar componentes funcionales con hooks; manejar estado local con `useState`.
- Formatear fechas a `YYYY-MM-DD` antes de enviar (ya implementado).
- Centralizar llamadas HTTP en servicios (preferir axios/fetch consistente).
- Manejar errores mostrando mensajes claros al usuario.
- Reutilizar componentes de formulario; extraer validaciones de UI [POR COMPLETAR].

## Estilos y UX
- Bootstrap/React-Bootstrap para layout y controles.
- Asegurar etiquetado accesible (`aria-*`) en inputs y botones.
- Validar tipos de archivo en cliente para `/upload` antes de enviar.

## Routing
- `react-router-dom` está instalado; definir rutas (ej. `/add-candidate`, `/dashboard`) [POR COMPLETAR].

## Tests
- Testing Library disponible vía CRA; añadir pruebas de formularios y servicios HTTP [POR COMPLETAR].

## Componentes y Patrones
- **Componentes**: SPA CRA, componentes funcionales (formularios, uploader, dashboard), servicios HTTP (fetch/axios), estilos con Bootstrap.
- **Arquitectura**: estructura plana de componentes; servicios separan llamadas; sin state management global.
- **Principios**: KISS; DRY parcial (servicio HTTP). Mejorar SRP con separación de validación UI. Añadir accesibilidad ARIA.
- **Patrones**: Contenedores simples + servicios; no hay hooks personalizados ni store; [PLACEHOLDER] para patrones de routing/protected routes.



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
- **Componentes**: rutas `/candidates` y `/upload`, controller `candidateController`, servicios `candidateService` y `fileUploadService`, validator, middleware Multer.
- **Arquitectura**: capa REST del monolito; sin versión de API (recomendado `/api/v1`).
- **Principios**: KISS; falta DRY en manejo uniforme de errores; añadir SOLID (separar validación/respuesta).
- **Patrones**: Service Layer para negocio, Repository/ORM Prisma, DTO/Validator manual, Middleware para upload. Sin versioning ni auth; [PLACEHOLDER] para future JWT/OAuth.



```

```markdown
Puntos clave: no hay autenticación ni autorización, CORS abierto a localhost, gestión de secretos pendiente, validación de entrada existente, riesgos de uploads en disco, recomendaciones de hardening.

# Pensamiento previo
- Evaluar auth/roles: no implementados.
- Secretos: DB URL en schema.prisma.
- Componentes: CORS, validator, multer.
- Principios: KISS; falta least privilege y hardening.

# Seguridad y Cumplimiento

## Estado Actual
- **Autenticación/Autorización**: no implementada; API expuesta localmente.
- **CORS**: permitido solo desde `http://localhost:3000` (mejora: parametrizar por entorno).
- **Gestión de secretos**: credenciales DB hardcodeadas en `schema.prisma`; mover a `.env`.
- **Validación de entrada**: regex y longitudes en `validator.ts` para candidatos.
- **Uploads**: acepta PDF/DOCX hasta 10MB, guardado en FS relativo `../uploads/`.

## Riesgos
- Exposición de DB URL en repositorio.
- Sin control de autenticación → cualquier cliente puede crear/leer candidatos.
- Almacenamiento de ficheros en disco sin antivirus ni cleanup.
- Logs sin sanitizar podrían incluir PII.

## Recomendaciones
- Implementar autenticación (JWT/OAuth2) y roles (recruiter/admin).
- Mover secrets a `.env` + gestor de secretos en despliegues.
- Validar tamaño y tipo en frontend y backend; añadir escaneo antivirus [PLACEHOLDER herramienta].
- Asegurar HTTPS en entornos productivos.
- Añadir cabeceras de seguridad (`helmet`) y rate limiting (`express-rate-limit`).
- Cifrar datos sensibles en reposo según cumplimiento requerido [POR COMPLETAR].
- Revisar retención y anonimización de PII para GDPR [POR COMPLETAR].

## Diagramas (si aplica)
```mermaid
%% [PLACEHOLDER]: sequence de login con JWT cuando se implemente
```

## Componentes y Patrones
- **Componentes**: middleware CORS, validator de entradas, multer para uploads; sin auth middleware.
- **Arquitectura**: monolito sin capa de seguridad dedicada; seguridad básica en borde (CORS y validación).
- **Principios**: mínimo privilegio no aplicado; falta defensa en profundidad; validar inputs ya existe (DRY). Añadir SOLID/ISP para middlewares de seguridad dedicados.
- **Patrones**: Middleware; no hay strategy para almacenamiento seguro ni policy; [PLACEHOLDER] para JWT/OAuth y secrets manager.



```

```markdown
Puntos clave: no tests implementados aunque Jest está configurado backend/CRA; necesidad de pruebas unitarias de servicios/validadores, integración de API y E2E; cobertura objetivo sugerida.

# Pensamiento previo
- Revisar toolchain: Jest/ts-jest en backend, Testing Library en frontend.
- Componentes a cubrir: validator, candidateService, fileUpload, controllers, React forms.
- Principios: TDD deseable; DRY en fixtures/seed.
- Patrones: pirámide de tests (unit > integración > E2E).

# Estrategia y Metodología de Testing

## Estado Actual
- Backend: Jest y ts-jest instalados, sin tests visibles en `backend/src`.
- Frontend: CRA incluye Testing Library, sin tests añadidos.
- Seed y API manualmente verificables (`/candidates`, `/upload`).

## Recomendación por Niveles
- **Unitarias**: validator (`validateCandidateData`), servicios (`candidateService.addCandidate` con mocks Prisma), modelos (manejo de errores Prisma).
- **Integración API**: endpoints `/candidates` y `/upload` usando supertest + sqlite in-memory o test DB.
- **E2E**: flujos FE->BE (llenar formulario, subir CV) con Playwright/Cypress [POR COMPLETAR].

## Cobertura Objetivo
- Mínimo 70% backend servicios/validadores.
- Casos críticos: duplicado de email, fechas inválidas, MIME inválido en upload.

## Ejemplos Representativos
- Test unitario (backend): [PLACEHOLDER ejemplo Jest para validar email].
- Test integración: [PLACEHOLDER supertest POST /candidates con payload válido].
- Test frontend: [PLACEHOLDER React Testing Library para `AddCandidateForm`].

## Datos de Prueba
- Usar `prisma/seed.ts` para base conocida en entornos locales.
- Limpiar base entre tests (transactions o test DB).

## Componentes y Patrones
- **Componentes**: validator, servicios, controladores, modelos/Prisma, endpoints `/candidates` y `/upload`, componentes React y servicios HTTP.
- **Arquitectura de pruebas**: propuesta de pirámide (unit → integración → E2E).
- **Principios**: DRY en fixtures; aislación de tests; SRP en pruebas unitarias; asegurar repetibilidad.
- **Patrones**: Test doubles/mocks para Prisma y Multer; supertest para integración; Testing Library para UI; [PLACEHOLDER] para E2E con Playwright/Cypress.



```

```markdown
Puntos clave: logging básico solo en consola, sin métricas ni tracing, recomendaciones para niveles y correlación, health checks pendientes.

# Pensamiento previo
- Observabilidad actual mínima: log consola, sin health ni métricas.
- Componentes: middleware log; no tracing ni Prometheus.
- Principios: KISS pero falta SRE good practices.
- Patrones: Middleware; proponer metrics/tracing.

# Observabilidad, Logging y Monitorización

## Estado Actual
- Middleware log de requests en `index.ts` (timestamp, método, path).
- No hay niveles de log, correlación de peticiones ni almacenamiento centralizado.
- Sin métricas, tracing o alertas.
- Sin health-check explícito (solo `GET /` devuelve texto).

## Recomendaciones
- Logging estructurado (JSON) con niveles `info/warn/error`.
- Incluir `requestId` (uuid) por petición; propagar a logs.
- Añadir endpoint `/health` con estado de DB (ping Prisma).
- Métricas: latencia por endpoint, tasa de errores, throughput; usar Prometheus + grafana [POR COMPLETAR].
- Tracing distribuido (OpenTelemetry) si se añaden más servicios.
- Alertas básicas sobre 5xx y disponibilidad.

## Componentes y Patrones
- **Componentes**: middleware logger actual; no hay healthcheck ni métricas.
- **Arquitectura**: monolito sin capa observabilidad; se propone añadir capa cross-cutting.
- **Principios**: observabilidad 3 pilares (logs/metrics/traces) no cumplidos; KISS aplicado pero insuficiente.
- **Patrones**: Middleware para logging; [PLACEHOLDER] para Instrumentation (OpenTelemetry), metrics exporter, health endpoint.



```

```markdown
Puntos clave: infra actual mínima (Express + Postgres vía docker-compose), entornos por definir, pipelines CI/CD ausentes, diagramas de despliegue, entornos y pipeline con placeholders.

# Pensamiento previo
- Infra actual: docker-compose solo para Postgres; backend/frontend locales.
- Componentes: API, DB, almacenamiento de ficheros local; sin CI/CD.
- Principios: KISS; falta automatización y reproducibilidad.
- Patrones: pipelines propuestos, despliegue contenedorizado pendiente.

# Infraestructura, Despliegue y DevOps

## Infraestructura Actual
- Servicio backend Node/Express (3010).
- Base de datos PostgreSQL (docker-compose, puerto configurable).
- Almacenamiento de ficheros local (`../uploads`).
- Frontend CRA sirviéndose en dev desde `npm start` (3000).

## Despliegue
- Local: `docker-compose up -d` para DB; backend y frontend se ejecutan con npm.
- No hay definición de contenedores para frontend/backend; sin orquestador.

## Diagrama de Arquitectura de Despliegue
```mermaid
flowchart LR
  User --> FE[React App (3000)]
  FE --> BE[Express API (3010)]
  BE --> DB[(PostgreSQL - Docker)]
  BE --> FS[(Carpeta uploads local)]
```

## Diagrama de Entornos
```mermaid
graph LR
  Dev[Dev: localhost 3000/3010 + Postgres docker] -->|CI/CD| Staging[Staging: [POR COMPLETAR]]
  Staging -->|CI/CD| Prod[Prod: [POR COMPLETAR]]
  CI[CI/CD Pipeline] --> Dev
  CI --> Staging
  CI --> Prod
```

## Pipeline CI/CD (propuesto)
```mermaid
flowchart LR
  A[Push/PR] --> B[CI: npm test backend]
  B --> C[CI: npm test frontend]
  C --> D[Lint backend/frontend]
  D --> E[Build backend/tsc]
  E --> F[Build frontend]
  F --> G[Package artifacts/docker images]
  G --> H[Deploy Staging - migrations Prisma]
  H --> I[Smoke tests]
  I --> J[Deploy Prod - gated]
```

## Configuración por Entorno
- Variables para DB (`DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_PORT`, `DATABASE_URL`).
- Orígenes CORS y URLs API/FE por entorno [POR COMPLETAR].
- Ruta de uploads y almacenamiento alternativo (S3/Blob) [POR COMPLETAR].

## Rendimiento y Escalabilidad
- Riesgo: uploads en disco local → considerar almacenamiento externo y balanceo.
- DB única; escalar verticalmente o usar replicas según carga.
- Añadir caché para lecturas frecuentes de candidatos [POR COMPLETAR].

## Componentes y Patrones
- **Componentes**: servicio backend (Node/Express), frontend CRA, DB Postgres (docker-compose), almacenamiento de ficheros local.
- **Arquitectura**: monolito desplegado en host/dev; infra mínima; sin orquestador.
- **Principios**: Infra as Code parcial (docker-compose solo DB); falta inmutabilidad/automatización CI/CD.
- **Patrones**: Pipeline propuesto (build/test/lint/build artifacts/deploy); patrón de entornos (dev→stg→prod) con gates. [PLACEHOLDER] para contenedores de app y IaC (Terraform/K8s).



```

```markdown
Puntos clave: notas de migración, roadmap técnico, FAQ con placeholders.

# Pensamiento previo
- Identificar deudas y roadmap: auth, storage, observabilidad, tests E2E.
- Componentes afectados: servicios, upload, seguridad, frontend.
- Principios: priorizar seguridad y calidad antes de escalar.

# Documentos Adicionales

## Roadmap Técnico
- Autenticación y roles para reclutadores.
- Almacenamiento de CV en S3/Blob y firma temporal.
- Panel de candidatos con listado y filtros en frontend.
- Observabilidad (logs estructurados + métricas).
- Tests E2E con Playwright/Cypress.

## Notas de Migración/Upgrade
- Cambios en schema Prisma deben acompañarse de migración (`prisma migrate`) y actualización de docs.
- Si se mueve storage de ficheros a objeto, actualizar `fileUploadService` y `API_SPEC`.

## FAQ Técnico
- **¿Cómo regenerar el cliente Prisma?** `npm run prisma:generate`.
- **¿Cómo resetear base local?** `prisma migrate reset` [usar con precaución].
- **¿Cómo cambiar origen CORS?** Ajustar `cors` en `src/index.ts`.
- **¿Cómo aumentar límite de tamaño de fichero?** Actualizar `limits.fileSize` en `fileUploadService.ts`.

## Placeholders Pendientes
- [PLACEHOLDER] Decisión de proveedor cloud y pipeline real.
- [PLACEHOLDER] Política de retención de datos y backups.

## Componentes y Patrones
- **Componentes**: auth futuro, storage externo, panel de candidatos, observabilidad, E2E.
- **Principios**: priorizar seguridad (least privilege), confiabilidad (tests), mantenibilidad (observabilidad).
- **Patrones**: se añadirían Adapter/Strategy para storage, Middleware auth, Service Layer extendida. [PLACEHOLDER] para diseño detallado.



```

```markdown
Puntos clave: plantilla de endpoint con placeholders para completar.

# Pensamiento previo
- Plantilla debe capturar componentes: controller, service, validator, repo.
- Principios: claridad y consistencia; DRY reutilizando formato.
- Patrones: Service Layer + DTO.

# Ejemplo de Documento de API (Plantilla)

- **Endpoint**: [PLACEHOLDER ruta]
- **Método**: [PLACEHOLDER GET/POST...]
- **Descripción**: [PLACEHOLDER descripción breve]
- **Request**:
  - Headers: `[PLACEHOLDER]`
  - Body: `[PLACEHOLDER JSON schema]`
- **Response 200**:
  - Ejemplo:
```json
[PLACEHOLDER payload de respuesta]
```
- **Errores**:
  - 400: `[PLACEHOLDER motivo]`
  - 401: `[PLACEHOLDER auth requerida]`
  - 500: `[PLACEHOLDER error interno]`

## Componentes y Patrones
- **Componentes**: endpoint→ruta→controller→service→repo/ORM→DB; validator/DTO para entrada.
- **Principios**: KISS; DRY en estructura; SOLID aplicable separando responsabilidades.
- **Patrones**: Service Layer, Repository, DTO/Validator; [PLACEHOLDER ejemplo] si no existe implementación.



```

```markdown
Puntos clave: plantilla de plan de pruebas con placeholders.

# Pensamiento previo
- Debe reflejar pirámide de pruebas y componentes bajo test.
- Principios: aislación, repetibilidad, DRY en fixtures.
- Patrones: test doubles/mocks.

# Ejemplo de Plan de Pruebas (Plantilla)

## Alcance
- [PLACEHOLDER módulos/endpoints a cubrir]

## Casos Críticos
- [PLACEHOLDER] Validación de campos obligatorios.
- [PLACEHOLDER] Manejo de error de duplicados.
- [PLACEHOLDER] Subida de fichero inválido.

## Matriz de Casos
- Caso: `[PLACEHOLDER]`
  - Pasos: `[PLACEHOLDER]`
  - Datos: `[PLACEHOLDER]`
  - Resultado esperado: `[PLACEHOLDER]`

## Datos de Prueba
- [PLACEHOLDER] fixtures/seeds necesarias.

## Criterios de Salida
- [PLACEHOLDER] Cobertura mínima o métricas.

## Componentes y Patrones
- **Componentes**: módulos a probar (controllers, services, repos, UI).
- **Principios**: aislación, repetibilidad, DRY en datos; SRP de casos de test.
- **Patrones**: mocks/stubs para dependencias; fixtures reutilizables; [PLACEHOLDER ejemplo].



```

```markdown
Puntos clave: logging básico solo en consola, sin métricas ni tracing, recomendaciones para niveles y correlación, health checks pendientes.

# Pensamiento previo
- Observabilidad actual mínima: log consola, sin health ni métricas.
- Componentes: middleware log; no tracing ni Prometheus.
- Principios: KISS pero falta SRE good practices.
- Patrones: Middleware; proponer metrics/tracing.

# Observabilidad, Logging y Monitorización

## Estado Actual
- Middleware log de requests en `index.ts` (timestamp, método, path).
- No hay niveles de log, correlación de peticiones ni almacenamiento centralizado.
- Sin métricas, tracing o alertas.
- Sin health-check explícito (solo `GET /` devuelve texto).

## Recomendaciones
- Logging estructurado (JSON) con niveles `info/warn/error`.
- Incluir `requestId` (uuid) por petición; propagar a logs.
- Añadir endpoint `/health` con estado de DB (ping Prisma).
- Métricas: latencia por endpoint, tasa de errores, throughput; usar Prometheus + grafana [POR COMPLETAR].
- Tracing distribuido (OpenTelemetry) si se añaden más servicios.
- Alertas básicas sobre 5xx y disponibilidad.

## Componentes y Patrones
- **Componentes**: middleware logger actual; no hay healthcheck ni métricas.
- **Arquitectura**: monolito sin capa observabilidad; se propone añadir capa cross-cutting.
- **Principios**: observabilidad 3 pilares (logs/metrics/traces) no cumplidos; KISS aplicado pero insuficiente.
- **Patrones**: Middleware para logging; [PLACEHOLDER] para Instrumentation (OpenTelemetry), metrics exporter, health endpoint.



```

Aquí tienes la ejecución completa del prompt actualizado, generando de nuevo todos los documentos en `docs/ai-specs` con secciones de “Pensamiento previo” y “Componentes y Patrones” (componentes, arquitectura, principios y patrones con ejemplos/placeholders). Formato JSON solicitado:

```json
[
  {
    "archivo": "docs/ai-specs/OVERVIEW.md",
    "contenido": "Puntos clave: arquitectura full-stack React+Express, ORM Prisma con PostgreSQL, rutas principales `/candidates` y `/upload`, validaciones en backend, formularios y subida de CV en frontend, tooling (Jest, ESLint/Prettier), docker-compose para base de datos.\n\n# Pensamiento previo\n- Identificar capas visibles: frontend CRA, backend Express TS, ORM Prisma a Postgres, uploads con multer.\n- Componentes clave: rutas/controladores/servicios/modelos; Prisma actúa como repositorio; validadores en application.\n- Principios: DRY parcial (validator central), KISS; faltan SOLID formal y versionado.\n- Patrones: Service Layer, Repository implícito (Prisma), DTO/Validator manual; sin auth ni CQRS.\n\n# Visión General del Proyecto\n- **Stack**: React 18 (CRA), Express + TypeScript, Prisma ORM sobre PostgreSQL, multer para subida de ficheros, CORS habilitado desde `http://localhost:3000`.\n- **Módulos principales**:\n  - Backend (`backend/src`): enrutado Express (`candidateRoutes`), controladores, servicios de aplicación, modelos de dominio con acceso Prisma, validador y servicio de subida de ficheros.\n  - Frontend (`frontend/src`): formulario de alta de candidatos, dashboard básico y componente de subida de CV.\n  - Infraestructura: `docker-compose.yml` para Postgres; esquema Prisma en `backend/prisma/schema.prisma`; API documentada en `backend/api-spec.yaml`.\n- **Puntos destacables**:\n  - Validación de datos antes de persistir candidatos (`validator.ts`).\n  - Persistencia relacional completa de Candidate → Education/WorkExperience/Resume/Application.\n  - Upload de CV a disco (`/upload`) con filtros MIME (PDF, DOCX).\n  - Semillas de datos (`prisma/seed.ts`) para poblar compañía, puestos, flujos de entrevistas y candidatos de ejemplo.\n- **Limitaciones actuales**: sin autenticación/autorización, observabilidad mínima, pipelines CI/CD no definidos, frontend base de CRA sin routing conectado.\n\n## Estructura del Repositorio\n- `backend/`: API Express TS, Prisma, scripts `dev/build/test`.\n- `frontend/`: CRA con React, Bootstrap y servicios fetch/axios para API.\n- `docker-compose.yml`: servicio Postgres configurable por variables de entorno.\n- `docs/ai-specs/`: documentación técnica generada.\n\n## Dependencias y Herramientas Clave\n- Backend: `express`, `@prisma/client`, `multer`, `cors`, `dotenv`; desarrollo con `ts-node-dev`, `jest`, `eslint`, `prettier`.\n- Frontend: `react`, `react-bootstrap`, `react-router-dom`, `react-datepicker`, `axios`.\n- DB: PostgreSQL; migraciones Prisma.\n\n## Flujo Alto Nivel\n1) Frontend envía POST `/upload` (PDF/DOCX) → devuelve `filePath` y `fileType`.\n2) Frontend envía POST `/candidates` con datos y CV → backend valida, crea candidato y relaciones.\n3) GET `/candidates/:id` devuelve candidato con educaciones, experiencias, CVs y aplicaciones.\n\n## Componentes y Patrones\n- **Tipos de componentes**: rutas (`candidateRoutes`), controllers (`candidateController`), servicios (`candidateService`, `fileUploadService`), validadores (`validator`), modelos/entidades + ORM (`domain/models/*` con Prisma Client), vista SPA React.\n- **Arquitectura**: monolito por capas (presentation → application/services/validator → domain models → Prisma → Postgres); estilo DDD ligero (capas nombradas) sin aggregates explícitos.\n- **Principios**: KISS y DRY parcial (validación centralizada). SRP moderado en servicios; falta SOLID estricto y versionado API. Ausente autenticación/autorización.\n- **Patrones**: Service Layer (candidateService), Repository implícito (Prisma Client en modelos), DTO/Validator manual, Middleware para CORS/logging, Upload via Multer. Sin factories ni value objects; marcar [PLACEHOLDER] si se añaden."
  },
  {
    "archivo": "docs/ai-specs/DEVELOPMENT_GUIDE.md",
    "contenido": "Puntos clave: prerrequisitos (Node, npm, Docker/Postgres), variables de entorno, instalación y scripts, flujo local dev (frontend+backend), migraciones y seed Prisma, convenciones Git y contribución.\n\n# Pensamiento previo\n- El flujo de desarrollo depende de Node/npm, Prisma y Docker para Postgres.\n- Capas backend: routes → controllers → services/validator → models/Prisma.\n- Principios: KISS y DRY en validación; falta CI/CD formal.\n- Patrones: Service Layer y Repository (Prisma) usados; no hay auth ni factories.\n\n# Guía de Desarrollo\n\n## Prerrequisitos\n- Node.js >= 18, npm.\n- Docker (para Postgres) o Postgres local.\n- Variables de entorno (backend):\n  - `DATABASE_URL` o `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_PORT` (según `docker-compose.yml`).\n  - Opcional: `PORT` (por defecto 3010), ruta `UPLOAD_DIR` [POR COMPLETAR] si se parametriza.\n\n## Setup Local\n1. Clonar repo.\n2. Backend:\n   ```sh\n   cd backend\n   npm install\n   npm run prisma:generate\n   npm run prisma:migrate   # crea/actualiza esquema\n   npm run prisma:seed      # datos de ejemplo\n   npm run dev              # arranca en 3010\n   ```\n3. Frontend:\n   ```sh\n   cd frontend\n   npm install\n   npm start                # arranca en 3000\n   ```\n4. DB vía Docker:\n   ```sh\n   DB_USER=postgres DB_PASSWORD=password DB_NAME=mydatabase DB_PORT=5432 docker-compose up -d\n   ```\n\n## Scripts y Herramientas\n- Backend: `npm run dev` (watch), `npm run build`, `npm start`, `npm test`, comandos Prisma (`init/generate/migrate/seed`).\n- Frontend: `npm start`, `npm run build`, `npm test`.\n- Linters: ESLint + Prettier en backend; CRA ESLint en frontend.\n\n## Flujo de Trabajo Git (sugerido)\n- Branches: `main` protegido; feature branches `feat/*`, `fix/*`, `chore/*`.\n- Commits: convención `type(scope): mensaje` (ej. `feat(candidates): validar teléfono`).\n- PRs: incluir descripción, pasos de prueba, checklist de lint/tests/migraciones aplicadas.\n\n## Contribución\n- Abrir issue describiendo cambio/bug.\n- PR checklist sugerido:\n  - [ ] Lint ok\n  - [ ] Tests relevantes ejecutados/añadidos\n  - [ ] Migraciones Prisma aplicadas/documentadas\n  - [ ] Docs/README actualizados si procede\n  - [ ] Endpoints nuevos añadidos a `API_SPEC.md`\n\n## Entornos\n- Dev: localhost 3000/3010, DB local/Docker.\n- Staging/Prod: [POR COMPLETAR] (no definidos en repo).\n\n## Componentes y Patrones (para desarrolladores)\n- **Componentes clave**: controllers, services, validator, modelos (Prisma), rutas Express, frontend React components y servicios HTTP.\n- **Arquitectura**: capas simples (presentation/application/domain/infra) con Prisma como repositorio; no hay capa separada de infraestructura explícita.\n- **Principios**: DRY (validator), KISS; mejorar SRP en controladores/servicios con manejo de errores uniforme; falta SOLID completo.\n- **Patrones**: Service Layer, Repository/ORM, DTO/Validator manual, Middleware (CORS/log). No se observan factories ni value objects; [PLACEHOLDER para futuros]."
  },
  {
    "archivo": "docs/ai-specs/DATA_MODEL.md",
    "contenido": "Puntos clave: entidades principales (Candidate, Education, WorkExperience, Resume, Application, Position, Company, InterviewFlow/Step/Type, Interview), relaciones uno-a-muchos, constraints Prisma (unicidad email), uso en servicios `candidateService`.\n\n# Pensamiento previo\n- Identificar entidades Prisma y relaciones: Candidate central con Education/WorkExperience/Resume/Application.\n- Verificar constraints (unique email) y claves foráneas.\n- Componentes: modelos de dominio envolviendo Prisma Client.\n- Patrones: Repository implícito; Service Layer usa estos modelos.\n\n# Modelo de Datos\n\n## Resumen de Entidades\n- **Candidate**: datos personales, `email` único, relaciona educations, workExperiences, resumes y applications.\n- **Education**: institución, título, fechas; pertenece a Candidate.\n- **WorkExperience**: empresa, puesto, descripción, fechas; pertenece a Candidate.\n- **Resume**: ruta y tipo de archivo, fecha de subida; pertenece a Candidate.\n- **Company**: empresas; relaciona employees y positions.\n- **Position**: puesto ofertado, enlaza a Company e InterviewFlow; tiene applications.\n- **Application**: postulación de Candidate a Position, paso actual de entrevista y notas.\n- **InterviewFlow / InterviewStep / InterviewType**: modelan pipeline de entrevistas y tipos.\n- **Interview**: evaluación en un paso para una application, con resultado/score.\n\n## Diagrama ER (Mermaid)\n```mermaid\nerDiagram\n  Candidate ||--o{ Education : \"tiene\"\n  Candidate ||--o{ WorkExperience : \"tiene\"\n  Candidate ||--o{ Resume : \"adjunta\"\n  Candidate ||--o{ Application : \"postula\"\n  Company ||--o{ Position : \"oferta\"\n  Position ||--o{ Application : \"recibe\"\n  InterviewFlow ||--o{ InterviewStep : \"define pasos\"\n  InterviewType ||--o{ InterviewStep : \"clasifica\"\n  InterviewStep ||--o{ Application : \"es paso actual\"\n  Application ||--o{ Interview : \"genera\"\n  InterviewStep ||--o{ Interview : \"pertenece a\"\n  Company ||--o{ Employee : \"emplea\"\n  Employee ||--o{ Interview : \"realiza\"\n```\n\n## Campos Relevantes\n- Candidate: `firstName(100)`, `lastName(100)`, `email(uniq,255)`, `phone(15?)`, `address(100)`.\n- Education: `institution(100)`, `title(250)`, `startDate`, `endDate?`.\n- WorkExperience: `company(100)`, `position(100)`, `description(200?)`, fechas.\n- Resume: `filePath(500)`, `fileType(50)`, `uploadDate`.\n- Position: estado (`status` default Draft), visibilidad (`isVisible`), `salaryMin/Max`, `employmentType`, `benefits`.\n- Application: `applicationDate`, `currentInterviewStep` (FK a InterviewStep), `notes`.\n- Interview: `interviewDate`, `result`, `score`, `notes`.\n\n## Uso en Lógica de Negocio\n- `candidateService.addCandidate`: valida datos, crea Candidate y relaciona Education, WorkExperience y Resume; maneja error Prisma `P2002` para email duplicado.\n- `Candidate.findOne`: incluye educations, workExperiences, resumes y applications con posición e entrevistas asociadas.\n\n## Ejemplos de Uso\n- Creación desde API POST `/candidates` (ver `API_SPEC.md`).\n- Poblar datos con `prisma/seed.ts` para demos y pruebas.\n\n## Componentes y Patrones\n- **Componentes**: modelos/clases en `domain/models/*` que encapsulan Prisma Client para CRUD; no hay value objects ni aggregates explícitos; `validator.ts` actúa como DTO/validador de entrada.\n- **Arquitectura**: capa de dominio delgada; Prisma funciona como repositorio; Service Layer en application orquesta la creación de agregados simples de candidato + subentidades.\n- **Principios**: SRP parcial (cada modelo gestiona su tabla); DRY en validación compartida; falta invariantes más ricas en entidades (p.ej., control de fechas).\n- **Patrones**: Repository (implícito por Prisma), Service Layer (en application), DTO/Validator; sin factories/builders; [PLACEHOLDER para value objects si se añaden reglas ricas]."
  },
  {
    "archivo": "docs/ai-specs/ARCHITECTURE.md",
    "contenido": "Puntos clave: arquitectura monolítica simple (frontend React + backend Express), capas backend (routes→controllers→services→model/Prisma), almacenamiento Postgres vía Prisma, subida de ficheros a disco, CORS local, sin auth, diagramas C4 niveles 1-3 y secuencia de alta de candidato.\n\n# Pensamiento previo\n- Evidencias: capas en backend (`routes`, `controllers`, `application/services`, `domain/models` con Prisma).\n- Arquitectura: monolito en capas; DDD ligero (nombres de carpetas) sin aggregates formales.\n- Patrones: Service Layer, Repository (Prisma), Middleware (CORS/log), Validator como DTO; Upload con Multer.\n- Principios: KISS, DRY parcial; SOLID incompleto; sin auth ni versionado.\n\n# Documento de Arquitectura\n\n## Visión General\n- Arquitectura de 2 capas cliente-servidor.\n- Frontend CRA consume API REST `localhost:3010`.\n- Backend Express TS orquesta rutas, validaciones, acceso a datos mediante Prisma.\n- Persistencia en PostgreSQL; ficheros subidos al filesystem (`../uploads/`).\n\n## C4 Nivel 1 - Contexto\n```mermaid\nflowchart LR\n  User([Reclutador]) --> Frontend[\"React App (SPA)\"]\n  Frontend --> API[Express API 3010]\n  API --> DB[(PostgreSQL)]\n  API --> FS[(Almacenamiento de archivos)]\n```\n\n## C4 Nivel 2 - Contenedores\n```mermaid\nflowchart LR\n  subgraph Web\n    React[React CRA\\nBrowser]\n  end\n  subgraph Server\n    Express[Express + TS]\n    Prisma[Prisma Client]\n    Multer[Multer Upload]\n  end\n  DB[(PostgreSQL)]\n  FS[(Carpeta uploads)]\n\n  React -->|\"HTTP JSON\"| Express\n  Express --> Prisma\n  Express --> Multer\n  Prisma --> DB\n  Multer --> FS\n```\n\n## C4 Nivel 3 - Componentes Backend\n```mermaid\nflowchart TD\n  Routes[/candidateRoutes.ts/] --> Controllers[/candidateController.ts/]\n  Controllers --> Services[/candidateService.ts/]\n  Controllers --> Upload[/fileUploadService.ts/]\n  Services --> Validator[/validator.ts/]\n  Services --> DomainModels[/domain models + Prisma/]\n  DomainModels --> PrismaClient[(Prisma Client)]\n  Upload --> Multer[(Multer)]\n  PrismaClient --> Postgres[(PostgreSQL)]\n```\n\n## Flujo Principal: Alta de Candidato (sequence)\n```mermaid\nsequenceDiagram\n  participant FE as React SPA\n  participant API as Express\n  participant Service as candidateService\n  participant Prisma as Prisma Client\n  FE->>API: POST /upload (multipart)\n  API->>API: multer valida MIME y guarda archivo\n  API-->>FE: filePath, fileType\n  FE->>API: POST /candidates (JSON)\n  API->>Service: addCandidate(data)\n  Service->>Service: validateCandidateData\n  Service->>Prisma: create candidate + relaciones\n  Prisma-->>Service: candidato creado\n  Service-->>API: resultado\n  API-->>FE: 201 Created\n```\n\n## Decisiones y Trade-offs\n- **ORM Prisma**: productividad y tipado; requiere migraciones sincronizadas.\n- **Multer a FS**: sencillo pero no escalable para múltiples instancias; considerar S3/Blob en futuro.\n- **Sin autenticación**: facilita demo; riesgo de exposición en producción.\n- **Validación manual**: regex en `validator.ts`; podría migrarse a Zod/Joi para consistencia.\n\n## Riesgos y Limitaciones\n- Sin control de concurrencia en uploads ni limpieza de ficheros.\n- Conexión DB configurada en claro en `schema.prisma`; mover a `.env`.\n- Falta de observabilidad, tracing y rate-limiting.\n\n## Componentes y Patrones\n- **Tipos de componentes**: rutas Express (`candidateRoutes`), controllers (`candidateController`), servicios (`candidateService`, `fileUploadService`), validator (`validator.ts`), modelos/ORM (`domain/models/*` con Prisma Client), middleware de logging/CORS, SPA React como cliente.\n- **Arquitectura**: monolito en capas (presentation → application/service → domain models → infraestructura Prisma/Postgres); DDD muy ligero (naming de capas), sin hexagonal ni CQRS.\n- **Principios**: KISS, DRY en validación; SRP parcial (controladores finos, servicios combinan validación y persistencia); falta OCP/ISP y separación infra-dominio estricta; sin autenticación/ autorización.\n- **Patrones**: Service Layer, Repository implícito (Prisma), DTO/Validator manual, Middleware para CORS/log, Strategy de storage no implementada (FS fijo). Sin factories ni value objects; [PLACEHOLDER si se agregan]."
  },
  {
    "archivo": "docs/ai-specs/DOC_STANDARDS.md",
    "contenido": "Puntos clave: estructura recomendada docs, estándar de comentarios y OpenAPI, mantenimiento y responsables, uso de placeholders cuando falte info.\n\n# Pensamiento previo\n- Objetivo: homogeneizar documentación y trazar cambios de API/modelo.\n- Componentes relevantes: OpenAPI, README, docs por módulo.\n- Principios: DRY en documentación, mantener versión; KISS.\n\n# Estándares de Documentación\n\n## Estructura Recomendada\n- `docs/ai-specs/OVERVIEW.md`: visión general.\n- `docs/ai-specs/ARCHITECTURE.md`: C4 y flujos.\n- `docs/ai-specs/DATA_MODEL.md`: ER y entidades.\n- `docs/ai-specs/API_SPEC.md`: contratos REST.\n- `docs/ai-specs/DEVELOPMENT_GUIDE.md`: setup y contribución.\n- Resto de estándares (backend, frontend, seguridad, testing, observabilidad, devops).\n\n## Convenciones de Comentarios en Código\n- Backend TS: usar comentarios breves antes de bloques no triviales; preferir JSDoc para funciones públicas.\n- Frontend React: comentarios sólo cuando la intención no sea obvia.\n\n## Herramientas de Documentación Detectadas\n- OpenAPI 3.0 en `backend/api-spec.yaml`.\n- README bilingüe con pasos de ejecución.\n\n## Mantenimiento\n- Actualizar `API_SPEC.md` y `api-spec.yaml` al añadir/modificar endpoints.\n- Documentar nuevas migraciones Prisma en `DATA_MODEL.md`.\n- Añadir sección de cambios en `ARCHITECTURE.md` cuando se agreguen componentes relevantes.\n- Marcar con `[POR COMPLETAR]` o `[PLACEHOLDER]` cuando falte información; reemplazar en cuanto se disponga.\n\n## Componentes y Patrones (documentación)\n- **Componentes**: OpenAPI (`backend/api-spec.yaml`), README, docs markdown, comentarios breves en código.\n- **Principios**: DRY (centralizar specs), trazabilidad de cambios, KISS en formatos; mantener versionado semántico de docs.\n- **Patrones**: Estructura en capas de documentación (overview/arquitectura/modelo/API/estándares); uso de placeholders para deuda documental."
  },
  {
    "archivo": "docs/ai-specs/GENERAL_STANDARDS.md",
    "contenido": "Puntos clave: principios de calidad, formato de commits, criterios de merge, linters y estilo compartido.\n\n# Pensamiento previo\n- Necesitamos principios transversales: SOLID parcial, DRY, KISS.\n- Componentes: backend/ frontend comparten convención de commits y lint.\n- Patrones: versionado semántico y checklist de calidad.\n\n# Estándares Generales de Desarrollo\n\n## Principios\n- Simplicidad y legibilidad primero.\n- Validar entradas en límites (API y cliente).\n- Evitar duplicación; reutilizar servicios/validadores.\n- Manejo explícito de errores y mensajes claros.\n\n## Linters y Formato\n- Backend: ESLint + Prettier (`npm run lint` [PLACEHOLDER script]) — integrar en CI.\n- Frontend: ESLint de CRA; mantener reglas por defecto.\n\n## Commits y Branches\n- Formato recomendado: `type(scope): mensaje` (`feat`, `fix`, `chore`, `docs`, `refactor`, `test`).\n- Referenciar issue/ticket si aplica.\n\n## Calidad antes de Merge\n- Lint y tests verdes.\n- Migraciones aplicadas y descritas.\n- Evidencia manual de endpoints afectados (curl/postman) o tests automáticos.\n- Documentación actualizada.\n\n## Dependencias\n- Revisar vulnerabilidades (`npm audit`) y actualizar de forma controlada.\n- Bloquear versiones mayores en producción hasta validar compatibilidad.\n\n## Componentes y Patrones\n- **Componentes**: repos backend/frontend, linters, pipelines propuestos, convención de commits.\n- **Principios**: DRY, KISS; aplicar SRP y SOLID donde proceda; fomentar tests antes de merge.\n- **Patrones**: Convencional commits (`type(scope): msg)`), control de calidad previo a merge (lint+tests), versionado por tags; [PLACEHOLDER] para política formal de releases."
  },
  {
    "archivo": "docs/ai-specs/BACKEND_STANDARDS.md",
    "contenido": "Puntos clave: estructura de carpetas, patrones (controllers-services-models), validación, manejo de errores, logging básico, Prisma/migraciones, versionado de API.\n\n# Pensamiento previo\n- Capas backend: routes → controllers → services/validator → models/Prisma.\n- Principios: SRP parcial, DRY en validator, KISS; falta OCP/ISP.\n- Patrones: Service Layer, Repository (Prisma), Middleware de error/log.\n\n# Estándares de Backend (Express + TS)\n\n## Estructura\n- `routes/` define paths y conecta controladores.\n- `presentation/controllers/` maneja Request/Response y códigos HTTP.\n- `application/services/` contiene lógica de orquestación y validación.\n- `domain/models/` encapsula persistencia vía Prisma Client.\n- `application/validator.ts` centraliza validaciones de entrada.\n\n## Patrones\n- Controller fino → delega en service.\n- Service valida y compone modelos; manejar errores de dominio y Prisma (`P2002` para duplicados).\n- Modelos exponen `save` y `findOne` con tipado.\n\n## Validación y Manejo de Errores\n- Validar campos con regex/longitudes (ver `validator.ts`); retornar 400 en datos inválidos.\n- Capturar errores Prisma: uniqueness (email) → 409/400 recomendado; errores de conexión → 503.\n- Middleware de error global devuelve texto plano hoy; migrar a JSON consistente [POR COMPLETAR].\n\n## Logging\n- Middleware simple de request en `index.ts`. Recomendado: niveles (info/error), correlación y mascar datos sensibles.\n\n## Prisma y DB\n- Mantener `schema.prisma` y migraciones sincronizadas.\n- Ejecutar `prisma generate` tras cambios de modelo.\n- Evitar credenciales hardcoded; usar `.env` para `DATABASE_URL`.\n\n## Versionado y Deprecación\n- API actual sin versión (`/candidates`). Recomendado prefijo `/api/v1` [POR COMPLETAR].\n- Documentar endpoints deprecados en `API_SPEC.md`.\n\n## Seguridad de Datos\n- Sanitizar entradas y limitar uploads (ya 10MB).\n- Configurar CORS según entornos; hoy abierto a `http://localhost:3000`.\n\n## Componentes y Patrones\n- **Componentes**: rutas `candidateRoutes`, controladores `candidateController`, servicios `candidateService`/`fileUploadService`, validador `validator.ts`, modelos `domain/models/*` con Prisma Client, middleware de CORS/logging/error.\n- **Arquitectura**: monolito por capas con inspiración DDD ligera; Prisma como repositorio; sin capa infra separada.\n- **Principios**: SRP parcial (controladores finos, servicios mezclan validación + persistencia), DRY en validator; KISS. Mejorar SOLID (OCP/ISP) y manejo uniforme de errores.\n- **Patrones**: Service Layer, Repository (ORM), DTO/Validator manual, Middleware. Sin factories/value objects; [PLACEHOLDER] para agregados explícitos."
  },
  {
    "archivo": "docs/ai-specs/FRONTEND_STANDARDS.md",
    "contenido": "Puntos clave: CRA con React, componentes funcionales, manejo de formularios y fechas, consumo de API fetch/axios, estilos Bootstrap, futuros estándares de accesibilidad y routing.\n\n# Pensamiento previo\n- Frontend actual es simple: componentes de formulario y dashboard, servicios fetch/axios.\n- Componentes: AddCandidateForm, FileUploader, RecruiterDashboard; servicios en `services/candidateService.js`.\n- Principios: KISS; DRY limitado; falta pruebas y routing real.\n- Patrones: Composición de componentes, servicio HTTP separado.\n\n# Estándares de Frontend (React)\n\n## Stack y Organización\n- CRA con TypeScript/JS mixto.\n- Componentes actuales: `AddCandidateForm`, `FileUploader`, `RecruiterDashboard`.\n- Servicios API en `src/services/candidateService.js`.\n\n## Prácticas Recomendadas\n- Usar componentes funcionales con hooks; manejar estado local con `useState`.\n- Formatear fechas a `YYYY-MM-DD` antes de enviar (ya implementado).\n- Centralizar llamadas HTTP en servicios (preferir axios/fetch consistente).\n- Manejar errores mostrando mensajes claros al usuario.\n- Reutilizar componentes de formulario; extraer validaciones de UI [POR COMPLETAR].\n\n## Estilos y UX\n- Bootstrap/React-Bootstrap para layout y controles.\n- Asegurar etiquetado accesible (`aria-*`) en inputs y botones.\n- Validar tipos de archivo en cliente para `/upload` antes de enviar.\n\n## Routing\n- `react-router-dom` está instalado; definir rutas (ej. `/add-candidate`, `/dashboard`) [POR COMPLETAR].\n\n## Tests\n- Testing Library disponible vía CRA; añadir pruebas de formularios y servicios HTTP [POR COMPLETAR].\n\n## Componentes y Patrones\n- **Componentes**: SPA CRA, componentes funcionales (formularios, uploader, dashboard), servicios HTTP (fetch/axios), estilos con Bootstrap.\n- **Arquitectura**: estructura plana de componentes; servicios separan llamadas; sin state management global.\n- **Principios**: KISS; DRY parcial (servicio HTTP). Mejorar SRP con separación de validación UI. Añadir accesibilidad ARIA.\n- **Patrones**: Contenedores simples + servicios; no hay hooks personalizados ni store; [PLACEHOLDER] para patrones de routing/protected routes."
  },
  {
    "archivo": "docs/ai-specs/API_SPEC.md",
    "contenido": "Puntos clave: endpoints `/candidates` (POST, GET by id) y `/upload`, validaciones clave, ejemplos request/response, manejo de errores y códigos HTTP, versionado pendiente.\n\n# Pensamiento previo\n- Endpoints detectados: POST /candidates, GET /candidates/{id}, POST /upload.\n- Componentes: rutas, controllers, servicios, validator, Multer.\n- Principios: KISS; falta versionado y manejo uniforme de errores JSON.\n- Patrones: Service Layer + Validator; Repository vía Prisma; Upload via middleware Multer.\n\n# Especificaciones de la API\n\n## Resumen\n- Base URL: `http://localhost:3010`\n- Formato: JSON; uploads multipart/form-data.\n- Versionado: no hay prefijo; recomendado `/api/v1` [POR COMPLETAR].\n\n## Endpoints\n\n### POST /candidates\n- **Descripción**: crea un candidato con educación, experiencia y CV opcional.\n- **Request**: `application/json`\n  - `firstName` (string 2-100, regex letras y espacios)\n  - `lastName` (string 2-100)\n  - `email` (string, regex email, único)\n  - `phone` (string opcional, regex móvil)\n  - `address` (string opcional, <=100)\n  - `educations[]`: `institution(<=100)`, `title(<=100)`, `startDate(YYYY-MM-DD)`, `endDate?`\n  - `workExperiences[]`: `company(<=100)`, `position(<=100)`, `description(<=200?)`, fechas\n  - `cv`: `{ filePath: string, fileType: string }` opcional\n- **Responses**:\n  - `201`: objeto candidato creado (id, datos básicos)\n  - `400`: validación fallida\n  - `409`: email duplicado [recomendado] (hoy retorna 400 con mensaje)\n  - `500`: error inesperado\n- **Ejemplo**:\n```json\n{\n  \"firstName\": \"Albert\",\n  \"lastName\": \"Saelices\",\n  \"email\": \"albert.saelices@gmail.com\",\n  \"phone\": \"656874937\",\n  \"address\": \"Calle ...\",\n  \"educations\": [{\"institution\":\"UC3M\",\"title\":\"CS\",\"startDate\":\"2006-12-31\",\"endDate\":\"2010-12-26\"}],\n  \"workExperiences\": [{\"company\":\"Coca Cola\",\"position\":\"SWE\",\"startDate\":\"2011-01-13\",\"endDate\":\"2013-01-17\"}],\n  \"cv\": {\"filePath\":\"uploads/1715760936750-cv.pdf\",\"fileType\":\"application/pdf\"}\n}\n```\n\n### GET /candidates/{id}\n- **Descripción**: obtiene candidato por id con relaciones (educations, workExperiences, resumes, applications con posición e interviews).\n- **Responses**:\n  - `200`: objeto candidato completo.\n  - `400`: id inválido.\n  - `404`: no encontrado.\n  - `500`: error interno.\n- **Ejemplo**: [PLACEHOLDER respuesta con arrays poblados]\n\n### POST /upload\n- **Descripción**: sube CV (PDF o DOCX) a disco.\n- **Request**: `multipart/form-data` con campo `file`.\n- **Responses**:\n  - `200`: `{ filePath, fileType }`\n  - `400`: tipo de archivo no permitido\n  - `500`: error al subir\n\n## Manejo de Errores\n- Validaciones previas retornan 400 con mensaje.\n- Duplicado de email: Prisma `P2002`; mapear a 409 sugerido.\n- Errores genéricos: middleware responde 500 texto plano; cambiar a JSON [POR COMPLETAR].\n\n## Reglas de Compatibilidad\n- Sin versiones; mantener compatibilidad hacia atrás al introducir campos nuevos haciéndolos opcionales.\n\n## Componentes y Patrones\n- **Componentes**: rutas `/candidates` y `/upload`, controller `candidateController`, servicios `candidateService` y `fileUploadService`, validator, middleware Multer.\n- **Arquitectura**: capa REST del monolito; sin versión de API (recomendado `/api/v1`).\n- **Principios**: KISS; falta DRY en manejo uniforme de errores; añadir SOLID (separar validación/respuesta).\n- **Patrones**: Service Layer para negocio, Repository/ORM Prisma, DTO/Validator manual, Middleware para upload. Sin versioning ni auth; [PLACEHOLDER] para future JWT/OAuth."
  },
  {
    "archivo": "docs/ai-specs/SECURITY.md",
    "contenido": "Puntos clave: no hay autenticación ni autorización, CORS abierto a localhost, gestión de secretos pendiente, validación de entrada existente, riesgos de uploads en disco, recomendaciones de hardening.\n\n# Pensamiento previo\n- Evaluar auth/roles: no implementados.\n- Secretos: DB URL en schema.prisma.\n- Componentes: CORS, validator, multer.\n- Principios: KISS; falta least privilege y hardening.\n\n# Seguridad y Cumplimiento\n\n## Estado Actual\n- **Autenticación/Autorización**: no implementada; API expuesta localmente.\n- **CORS**: permitido solo desde `http://localhost:3000` (mejora: parametrizar por entorno).\n- **Gestión de secretos**: credenciales DB hardcodeadas en `schema.prisma`; mover a `.env`.\n- **Validación de entrada**: regex y longitudes en `validator.ts` para candidatos.\n- **Uploads**: acepta PDF/DOCX hasta 10MB, guardado en FS relativo `../uploads/`.\n\n## Riesgos\n- Exposición de DB URL en repositorio.\n- Sin control de autenticación → cualquier cliente puede crear/leer candidatos.\n- Almacenamiento de ficheros en disco sin antivirus ni cleanup.\n- Logs sin sanitizar podrían incluir PII.\n\n## Recomendaciones\n- Implementar autenticación (JWT/OAuth2) y roles (recruiter/admin).\n- Mover secrets a `.env` + gestor de secretos en despliegues.\n- Validar tamaño y tipo en frontend y backend; añadir escaneo antivirus [PLACEHOLDER herramienta].\n- Asegurar HTTPS en entornos productivos.\n- Añadir cabeceras de seguridad (`helmet`) y rate limiting (`express-rate-limit`).\n- Cifrar datos sensibles en reposo según cumplimiento requerido [POR COMPLETAR].\n- Revisar retención y anonimización de PII para GDPR [POR COMPLETAR].\n\n## Diagramas (si aplica)\n```mermaid\n%% [PLACEHOLDER]: sequence de login con JWT cuando se implemente\n```\n\n## Componentes y Patrones\n- **Componentes**: middleware CORS, validator de entradas, multer para uploads; sin auth middleware.\n- **Arquitectura**: monolito sin capa de seguridad dedicada; seguridad básica en borde (CORS y validación).\n- **Principios**: mínimo privilegio no aplicado; falta defensa en profundidad; validar inputs ya existe (DRY). Añadir SOLID/ISP para middlewares de seguridad dedicados.\n- **Patrones**: Middleware; no hay strategy para almacenamiento seguro ni policy; [PLACEHOLDER] para JWT/OAuth y secrets manager."
  },
  {
    "archivo": "docs/ai-specs/TESTING.md",
    "contenido": "Puntos clave: no tests implementados aunque Jest está configurado backend/CRA; necesidad de pruebas unitarias de servicios/validadores, integración de API y E2E; cobertura objetivo sugerida.\n\n# Pensamiento previo\n- Revisar toolchain: Jest/ts-jest en backend, Testing Library en frontend.\n- Componentes a cubrir: validator, candidateService, fileUpload, controllers, React forms.\n- Principios: TDD deseable; DRY en fixtures/seed.\n- Patrones: pirámide de tests (unit > integración > E2E).\n\n# Estrategia y Metodología de Testing\n\n## Estado Actual\n- Backend: Jest y ts-jest instalados, sin tests visibles en `backend/src`.\n- Frontend: CRA incluye Testing Library, sin tests añadidos.\n- Seed y API manualmente verificables (`/candidates`, `/upload`).\n\n## Recomendación por Niveles\n- **Unitarias**: validator (`validateCandidateData`), servicios (`candidateService.addCandidate` con mocks Prisma), modelos (manejo de errores Prisma).\n- **Integración API**: endpoints `/candidates` y `/upload` usando supertest + sqlite in-memory o test DB.\n- **E2E**: flujos FE->BE (llenar formulario, subir CV) con Playwright/Cypress [POR COMPLETAR].\n\n## Cobertura Objetivo\n- Mínimo 70% backend servicios/validadores.\n- Casos críticos: duplicado de email, fechas inválidas, MIME inválido en upload.\n\n## Ejemplos Representativos\n- Test unitario (backend): [PLACEHOLDER ejemplo Jest para validar email].\n- Test integración: [PLACEHOLDER supertest POST /candidates con payload válido].\n- Test frontend: [PLACEHOLDER React Testing Library para `AddCandidateForm`].\n\n## Datos de Prueba\n- Usar `prisma/seed.ts` para base conocida en entornos locales.\n- Limpiar base entre tests (transactions o test DB).\n\n## Componentes y Patrones\n- **Componentes**: validator, servicios, controladores, modelos/Prisma, endpoints `/candidates` y `/upload`, componentes React y servicios HTTP.\n- **Arquitectura de pruebas**: propuesta de pirámide (unit → integración → E2E).\n- **Principios**: DRY en fixtures; aislación de tests; SRP en pruebas unitarias; asegurar repetibilidad.\n- **Patrones**: Test doubles/mocks para Prisma y Multer; supertest para integración; Testing Library para UI; [PLACEHOLDER] para E2E con Playwright/Cypress."
  },
  {
    "archivo": "docs/ai-specs/OBSERVABILITY.md",
    "contenido": "Puntos clave: logging básico solo en consola, sin métricas ni tracing, recomendaciones para niveles y correlación, health checks pendientes.\n\n# Pensamiento previo\n- Observabilidad actual mínima: log consola, sin health ni métricas.\n- Componentes: middleware log; no tracing ni Prometheus.\n- Principios: KISS pero falta SRE good practices.\n- Patrones: Middleware; proponer metrics/tracing.\n\n# Observabilidad, Logging y Monitorización\n\n## Estado Actual\n- Middleware log de requests en `index.ts` (timestamp, método, path).\n- No hay niveles de log, correlación de peticiones ni almacenamiento centralizado.\n- Sin métricas, tracing o alertas.\n- Sin health-check explícito (solo `GET /` devuelve texto).\n\n## Recomendaciones\n- Logging estructurado (JSON) con niveles `info/warn/error`.\n- Incluir `requestId` (uuid) por petición; propagar a logs.\n- Añadir endpoint `/health` con estado de DB (ping Prisma).\n- Métricas: latencia por endpoint, tasa de errores, throughput; usar Prometheus + grafana [POR COMPLETAR].\n- Tracing distribuido (OpenTelemetry) si se añaden más servicios.\n- Alertas básicas sobre 5xx y disponibilidad.\n\n## Componentes y Patrones\n- **Componentes**: middleware logger actual; no hay healthcheck ni métricas.\n- **Arquitectura**: monolito sin capa observabilidad; se propone añadir capa cross-cutting.\n- **Principios**: observabilidad 3 pilares (logs/metrics/traces) no cumplidos; KISS aplicado pero insuficiente.\n- **Patrones**: Middleware para logging; [PLACEHOLDER] para Instrumentation (OpenTelemetry), metrics exporter, health endpoint."
  },
  {
    "archivo": "docs/ai-specs/DEVOPS.md",
    "contenido": "Puntos clave: infra actual mínima (Express + Postgres vía docker-compose), entornos por definir, pipelines CI/CD ausentes, diagramas de despliegue, entornos y pipeline con placeholders.\n\n# Pensamiento previo\n- Infra actual: docker-compose solo para Postgres; backend/frontend locales.\n- Componentes: API, DB, almacenamiento de ficheros local; sin CI/CD.\n- Principios: KISS; falta automatización y reproducibilidad.\n- Patrones: pipelines propuestos, despliegue contenedorizado pendiente.\n\n# Infraestructura, Despliegue y DevOps\n\n## Infraestructura Actual\n- Servicio backend Node/Express (3010).\n- Base de datos PostgreSQL (docker-compose, puerto configurable).\n- Almacenamiento de ficheros local (`../uploads`).\n- Frontend CRA sirviéndose en dev desde `npm start` (3000).\n\n## Despliegue\n- Local: `docker-compose up -d` para DB; backend y frontend se ejecutan con npm.\n- No hay definición de contenedores para frontend/backend; sin orquestador.\n\n## Diagrama de Arquitectura de Despliegue\n```mermaid\nflowchart LR\n  User --> FE[React App (3000)]\n  FE --> BE[Express API (3010)]\n  BE --> DB[(PostgreSQL - Docker)]\n  BE --> FS[(Carpeta uploads local)]\n```\n\n## Diagrama de Entornos\n```mermaid\ngraph LR\n  Dev[Dev: localhost 3000/3010 + Postgres docker] -->|CI/CD| Staging[Staging: [POR COMPLETAR]]\n  Staging -->|CI/CD| Prod[Prod: [POR COMPLETAR]]\n  CI[CI/CD Pipeline] --> Dev\n  CI --> Staging\n  CI --> Prod\n```\n\n## Pipeline CI/CD (propuesto)\n```mermaid\nflowchart LR\n  A[Push/PR] --> B[CI: npm test backend]\n  B --> C[CI: npm test frontend]\n  C --> D[Lint backend/frontend]\n  D --> E[Build backend/tsc]\n  E --> F[Build frontend]\n  F --> G[Package artifacts/docker images]\n  G --> H[Deploy Staging - migrations Prisma]\n  H --> I[Smoke tests]\n  I --> J[Deploy Prod - gated]\n```\n\n## Configuración por Entorno\n- Variables para DB (`DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_PORT`, `DATABASE_URL`).\n- Orígenes CORS y URLs API/FE por entorno [POR COMPLETAR].\n- Ruta de uploads y almacenamiento alternativo (S3/Blob) [POR COMPLETAR].\n\n## Rendimiento y Escalabilidad\n- Riesgo: uploads en disco local → considerar almacenamiento externo y balanceo.\n- DB única; escalar verticalmente o usar replicas según carga.\n- Añadir caché para lecturas frecuentes de candidatos [POR COMPLETAR].\n\n## Componentes y Patrones\n- **Componentes**: servicio backend (Node/Express), frontend CRA, DB Postgres (docker-compose), almacenamiento de ficheros local.\n- **Arquitectura**: monolito desplegado en host/dev; infra mínima; sin orquestador.\n- **Principios**: Infra as Code parcial (docker-compose solo DB); falta inmutabilidad/automatización CI/CD.\n- **Patrones**: Pipeline propuesto (build/test/lint/build artifacts/deploy); patrón de entornos (dev→stg→prod) con gates. [PLACEHOLDER] para contenedores de app y IaC (Terraform/K8s)."
  },
  {
    "archivo": "docs/ai-specs/EXTRA.md",
    "contenido": "Puntos clave: notas de migración, roadmap técnico, FAQ con placeholders.\n\n# Pensamiento previo\n- Identificar deudas y roadmap: auth, storage, observabilidad, tests E2E.\n- Componentes afectados: servicios, upload, seguridad, frontend.\n- Principios: priorizar seguridad y calidad antes de escalar.\n\n# Documentos Adicionales\n\n## Roadmap Técnico\n- Autenticación y roles para reclutadores.\n- Almacenamiento de CV en S3/Blob y firma temporal.\n- Panel de candidatos con listado y filtros en frontend.\n- Observabilidad (logs estructurados + métricas).\n- Tests E2E con Playwright/Cypress.\n\n## Notas de Migración/Upgrade\n- Cambios en schema Prisma deben acompañarse de migración (`prisma migrate`) y actualización de docs.\n- Si se mueve storage de ficheros a objeto, actualizar `fileUploadService` y `API_SPEC`.\n\n## FAQ Técnico\n- **¿Cómo regenerar el cliente Prisma?** `npm run prisma:generate`.\n- **¿Cómo resetear base local?** `prisma migrate reset` [usar con precaución].\n- **¿Cómo cambiar origen CORS?** Ajustar `cors` en `src/index.ts`.\n- **¿Cómo aumentar límite de tamaño de fichero?** Actualizar `limits.fileSize` en `fileUploadService.ts`.\n\n## Placeholders Pendientes\n- [PLACEHOLDER] Decisión de proveedor cloud y pipeline real.\n- [PLACEHOLDER] Política de retención de datos y backups.\n\n## Componentes y Patrones\n- **Componentes**: auth futuro, storage externo, panel de candidatos, observabilidad, E2E.\n- **Principios**: priorizar seguridad (least privilege), confiabilidad (tests), mantenibilidad (observabilidad).\n- **Patrones**: se añadirían Adapter/Strategy para storage, Middleware auth, Service Layer extendida. [PLACEHOLDER] para diseño detallado."
  },
  {
    "archivo": "docs/ai-specs/EJEMPLO_API_SPEC.md",
    "contenido": "Puntos clave: plantilla de endpoint con placeholders para completar.\n\n# Pensamiento previo\n- Plantilla debe capturar componentes: controller, service, validator, repo.\n- Principios: claridad y consistencia; DRY reutilizando formato.\n- Patrones: Service Layer + DTO.\n\n# Ejemplo de Documento de API (Plantilla)\n\n- **Endpoint**: [PLACEHOLDER ruta]\n- **Método**: [PLACEHOLDER GET/POST...]\n- **Descripción**: [PLACEHOLDER descripción breve]\n- **Request**:\n  - Headers: `[PLACEHOLDER]`\n  - Body: `[PLACEHOLDER JSON schema]`\n- **Response 200**:\n  - Ejemplo:\n```json\n[PLACEHOLDER payload de respuesta]\n```\n- **Errores**:\n  - 400: `[PLACEHOLDER motivo]`\n  - 401: `[PLACEHOLDER auth requerida]`\n  - 500: `[PLACEHOLDER error interno]`\n\n## Componentes y Patrones\n- **Componentes**: endpoint→ruta→controller→service→repo/ORM→DB; validator/DTO para entrada.\n- **Principios**: KISS; DRY en estructura; SOLID aplicable separando responsabilidades.\n- **Patrones**: Service Layer, Repository, DTO/Validator; [PLACEHOLDER ejemplo] si no existe implementación."
  },
  {
    "archivo": "docs/ai-specs/EJEMPLO_TEST_PLAN.md",
    "contenido": "Puntos clave: plantilla de plan de pruebas con placeholders.\n\n# Pensamiento previo\n- Debe reflejar pirámide de pruebas y componentes bajo test.\n- Principios: aislación, repetibilidad, DRY en fixtures.\n- Patrones: test doubles/mocks.\n\n# Ejemplo de Plan de Pruebas (Plantilla)\n\n## Alcance\n- [PLACEHOLDER módulos/endpoints a cubrir]\n\n## Casos Críticos\n- [PLACEHOLDER] Validación de campos obligatorios.\n- [PLACEHOLDER] Manejo de error de duplicados.\n- [PLACEHOLDER] Subida de fichero inválido.\n\n## Matriz de Casos\n- Caso: `[PLACEHOLDER]`\n  - Pasos: `[PLACEHOLDER]`\n  - Datos: `[PLACEHOLDER]`\n  - Resultado esperado: `[PLACEHOLDER]`\n\n## Datos de Prueba\n- [PLACEHOLDER] fixtures/seeds necesarias.\n\n## Criterios de Salida\n- [PLACEHOLDER] Cobertura mínima o métricas.\n\n## Componentes y Patrones\n- **Componentes**: módulos a probar (controllers, services, repos, UI).\n- **Principios**: aislación, repetibilidad, DRY en datos; SRP de casos de test.\n- **Patrones**: mocks/stubs para dependencias; fixtures reutilizables; [PLACEHOLDER ejemplo]."
  }
]
```

```json
[
  {
    "archivo": "docs/ai-specs/OVERVIEW.md",
    "contenido": "Puntos clave: arquitectura full-stack React+Express, ORM Prisma con PostgreSQL, rutas principales `/candidates` y `/upload`, validaciones en backend, formularios y subida de CV en frontend, tooling (Jest, ESLint/Prettier), docker-compose para base de datos.\n\n# Pensamiento previo\n- Identificar capas visibles: frontend CRA, backend Express TS, ORM Prisma a Postgres, uploads con multer.\n- Componentes clave: rutas/controladores/servicios/modelos; Prisma actúa como repositorio; validadores en application.\n- Principios: DRY parcial (validator central), KISS; faltan SOLID formal y versionado.\n- Patrones: Service Layer, Repository implícito (Prisma), DTO/Validator manual; sin auth ni CQRS.\n\n# Visión General del Proyecto\n- **Stack**: React 18 (CRA), Express + TypeScript, Prisma ORM sobre PostgreSQL, multer para subida de ficheros, CORS habilitado desde `http://localhost:3000`.\n- **Módulos principales**:\n  - Backend (`backend/src`): enrutado Express (`candidateRoutes`), controladores, servicios de aplicación, modelos de dominio con acceso Prisma, validador y servicio de subida de ficheros.\n  - Frontend (`frontend/src`): formulario de alta de candidatos, dashboard básico y componente de subida de CV.\n  - Infraestructura: `docker-compose.yml` para Postgres; esquema Prisma en `backend/prisma/schema.prisma`; API documentada en `backend/api-spec.yaml`.\n- **Puntos destacables**:\n  - Validación de datos antes de persistir candidatos (`validator.ts`).\n  - Persistencia relacional completa de Candidate → Education/WorkExperience/Resume/Application.\n  - Upload de CV a disco (`/upload`) con filtros MIME (PDF, DOCX).\n  - Semillas de datos (`prisma/seed.ts`) para poblar compañía, puestos, flujos de entrevistas y candidatos de ejemplo.\n- **Limitaciones actuales**: sin autenticación/autorización, observabilidad mínima, pipelines CI/CD no definidos, frontend base de CRA sin routing conectado.\n\n## Estructura del Repositorio\n- `backend/`: API Express TS, Prisma, scripts `dev/build/test`.\n- `frontend/`: CRA con React, Bootstrap y servicios fetch/axios para API.\n- `docker-compose.yml`: servicio Postgres configurable por variables de entorno.\n- `docs/ai-specs/`: documentación técnica generada.\n\n## Dependencias y Herramientas Clave\n- Backend: `express`, `@prisma/client`, `multer`, `cors`, `dotenv`; desarrollo con `ts-node-dev`, `jest`, `eslint`, `prettier`.\n- Frontend: `react`, `react-bootstrap`, `react-router-dom`, `react-datepicker`, `axios`.\n- DB: PostgreSQL; migraciones Prisma.\n\n## Flujo Alto Nivel\n1) Frontend envía POST `/upload` (PDF/DOCX) → devuelve `filePath` y `fileType`.\n2) Frontend envía POST `/candidates` con datos y CV → backend valida, crea candidato y relaciones.\n3) GET `/candidates/:id` devuelve candidato con educaciones, experiencias, CVs y aplicaciones.\n\n## Componentes y Patrones\n- **Tipos de componentes**: rutas (`candidateRoutes`), controllers (`candidateController`), servicios (`candidateService`, `fileUploadService`), validadores (`validator`), modelos/entidades + ORM (`domain/models/*` con Prisma Client), vista SPA React.\n- **Arquitectura**: monolito por capas (presentation → application/services/validator → domain models → Prisma → Postgres); estilo DDD ligero (capas nombradas) sin aggregates explícitos.\n- **Principios**: KISS y DRY parcial (validación centralizada). SRP moderado en servicios; falta SOLID estricto y versionado API. Ausente autenticación/autorización.\n- **Patrones**: Service Layer (candidateService), Repository implícito (Prisma Client en modelos), DTO/Validator manual, Middleware para CORS/logging, Upload via Multer. Sin factories ni value objects; marcar [PLACEHOLDER] si se añaden."
  },
  {
    "archivo": "docs/ai-specs/DEVELOPMENT_GUIDE.md",
    "contenido": "Puntos clave: prerrequisitos (Node, npm, Docker/Postgres), variables de entorno, instalación y scripts, flujo local dev (frontend+backend), migraciones y seed Prisma, convenciones Git y contribución.\n\n# Pensamiento previo\n- El flujo de desarrollo depende de Node/npm, Prisma y Docker para Postgres.\n- Capas backend: routes → controllers → services/validator → models/Prisma.\n- Principios: KISS y DRY en validación; falta CI/CD formal.\n- Patrones: Service Layer y Repository (Prisma) usados; no hay auth ni factories.\n\n# Guía de Desarrollo\n\n## Prerrequisitos\n- Node.js >= 18, npm.\n- Docker (para Postgres) o Postgres local.\n- Variables de entorno (backend):\n  - `DATABASE_URL` o `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_PORT` (según `docker-compose.yml`).\n  - Opcional: `PORT` (por defecto 3010), ruta `UPLOAD_DIR` [POR COMPLETAR] si se parametriza.\n\n## Setup Local\n1. Clonar repo.\n2. Backend:\n  \n   cd backend\n   npm install\n   npm run prisma:generate\n   npm run prisma:migrate   # crea/actualiza esquema\n   npm run prisma:seed      # datos de ejemplo\n   npm run dev              # arranca en 3010\n   ```\n3. Frontend:\n\n   cd frontend\n   npm install\n   npm start                # arranca en 3000\n   ```\n4. DB vía Docker:\n\n   DB_USER=postgres DB_PASSWORD=password DB_NAME=mydatabase DB_PORT=5432 docker-compose up -d\n   ```\n\n## Scripts y Herramientas\n- Backend: `npm run dev` (watch), `npm run build`, `npm start`, `npm test`, comandos Prisma (`init/generate/migrate/seed`).\n- Frontend: `npm start`, `npm run build`, `npm test`.\n- Linters: ESLint + Prettier en backend; CRA ESLint en frontend.\n\n## Flujo de Trabajo Git (sugerido)\n- Branches: `main` protegido; feature branches `feat/*`, `fix/*`, `chore/*`.\n- Commits: convención `type(scope): mensaje` (ej. `feat(candidates): validar teléfono`).\n- PRs: incluir descripción, pasos de prueba, checklist de lint/tests/migraciones aplicadas.\n\n## Contribución\n- Abrir issue describiendo cambio/bug.\n- PR checklist sugerido:\n  - [ ] Lint ok\n  - [ ] Tests relevantes ejecutados/añadidos\n  - [ ] Migraciones Prisma aplicadas/documentadas\n  - [ ] Docs/README actualizados si procede\n  - [ ] Endpoints nuevos añadidos a `API_SPEC.md`\n\n## Entornos\n- Dev: localhost 3000/3010, DB local/Docker.\n- Staging/Prod: [POR COMPLETAR] (no definidos en repo).\n\n## Componentes y Patrones (para desarrolladores)\n- **Componentes clave**: controllers, services, validator, modelos (Prisma), rutas Express, frontend React components y servicios HTTP.\n- **Arquitectura**: capas simples (presentation/application/domain/infra) con Prisma como repositorio; no hay capa separada de infraestructura explícita.\n- **Principios**: DRY (validator), KISS; mejorar SRP en controladores/servicios con manejo de errores uniforme; falta SOLID completo.\n- **Patrones**: Service Layer, Repository/ORM, DTO/Validator manual, Middleware (CORS/log). No se observan factories ni value objects; [PLACEHOLDER para futuros]."
  },
  {
    "archivo": "docs/ai-specs/DATA_MODEL.md",
    "contenido": "Puntos clave: entidades principales (Candidate, Education, WorkExperience, Resume, Application, Position, Company, InterviewFlow/Step/Type, Interview), relaciones uno-a-muchos, constraints Prisma (unicidad email), uso en servicios `candidateService`.\n\n# Pensamiento previo\n- Identificar entidades Prisma y relaciones: Candidate central con Education/WorkExperience/Resume/Application.\n- Verificar constraints (unique email) y claves foráneas.\n- Componentes: modelos de dominio envolviendo Prisma Client.\n- Patrones: Repository implícito; Service Layer usa estos modelos.\n\n# Modelo de Datos\n\n## Resumen de Entidades\n- **Candidate**: datos personales, `email` único, relaciona educations, workExperiences, resumes y applications.\n- **Education**: institución, título, fechas; pertenece a Candidate.\n- **WorkExperience**: empresa, puesto, descripción, fechas; pertenece a Candidate.\n- **Resume**: ruta y tipo de archivo, fecha de subida; pertenece a Candidate.\n- **Company**: empresas; relaciona employees y positions.\n- **Position**: puesto ofertado, enlaza a Company e InterviewFlow; tiene applications.\n- **Application**: postulación de Candidate a Position, paso actual de entrevista y notas.\n- **InterviewFlow / InterviewStep / InterviewType**: modelan pipeline de entrevistas y tipos.\n- **Interview**: evaluación en un paso para una application, con resultado/score.\n\n## Diagrama ER (Mermaid)\nmaid\nerDiagram\n  Candidate ||--o{ Education : \"tiene\"\n  Candidate ||--o{ WorkExperience : \"tiene\"\n  Candidate ||--o{ Resume : \"adjunta\"\n  Candidate ||--o{ Application : \"postula\"\n  Company ||--o{ Position : \"oferta\"\n  Position ||--o{ Application : \"recibe\"\n  InterviewFlow ||--o{ InterviewStep : \"define pasos\"\n  InterviewType ||--o{ InterviewStep : \"clasifica\"\n  InterviewStep ||--o{ Application : \"es paso actual\"\n  Application ||--o{ Interview : \"genera\"\n  InterviewStep ||--o{ Interview : \"pertenece a\"\n  Company ||--o{ Employee : \"emplea\"\n  Employee ||--o{ Interview : \"realiza\"\n```\n\n## Campos Relevantes\n- Candidate: `firstName(100)`, `lastName(100)`, `email(uniq,255)`, `phone(15?)`, `address(100)`.\n- Education: `institution(100)`, `title(250)`, `startDate`, `endDate?`.\n- WorkExperience: `company(100)`, `position(100)`, `description(200?)`, fechas.\n- Resume: `filePath(500)`, `fileType(50)`, `uploadDate`.\n- Position: estado (`status` default Draft), visibilidad (`isVisible`), `salaryMin/Max`, `employmentType`, `benefits`.\n- Application: `applicationDate`, `currentInterviewStep` (FK a InterviewStep), `notes`.\n- Interview: `interviewDate`, `result`, `score`, `notes`.\n\n## Uso en Lógica de Negocio\n- `candidateService.addCandidate`: valida datos, crea Candidate y relaciona Education, WorkExperience y Resume; maneja error Prisma `P2002` para email duplicado.\n- `Candidate.findOne`: incluye educations, workExperiences, resumes y applications con posición e entrevistas asociadas.\n\n## Ejemplos de Uso\n- Creación desde API POST `/candidates` (ver `API_SPEC.md`).\n- Poblar datos con `prisma/seed.ts` para demos y pruebas.\n\n## Componentes y Patrones\n- **Componentes**: modelos/clases en `domain/models/*` que encapsulan Prisma Client para CRUD; no hay value objects ni aggregates explícitos; `validator.ts` actúa como DTO/validador de entrada.\n- **Arquitectura**: capa de dominio delgada; Prisma funciona como repositorio; Service Layer en application orquesta la creación de agregados simples de candidato + subentidades.\n- **Principios**: SRP parcial (cada modelo gestiona su tabla); DRY en validación compartida; falta invariantes más ricas en entidades (p.ej., control de fechas).\n- **Patrones**: Repository (implícito por Prisma), Service Layer (en application), DTO/Validator; sin factories/builders; [PLACEHOLDER para value objects si se añaden reglas ricas]."
  },
  {
    "archivo": "docs/ai-specs/ARCHITECTURE.md",
    "contenido": "Puntos clave: arquitectura monolítica simple (frontend React + backend Express), capas backend (routes→controllers→services→model/Prisma), almacenamiento Postgres vía Prisma, subida de ficheros a disco, CORS local, sin auth, diagramas C4 niveles 1-3 y secuencia de alta de candidato.\n\n# Pensamiento previo\n- Evidencias: capas en backend (`routes`, `controllers`, `application/services`, `domain/models` con Prisma).\n- Arquitectura: monolito en capas; DDD ligero (nombres de carpetas) sin aggregates formales.\n- Patrones: Service Layer, Repository (Prisma), Middleware (CORS/log), Validator como DTO; Upload con Multer.\n- Principios: KISS, DRY parcial; SOLID incompleto; sin auth ni versionado.\n\n# Documento de Arquitectura\n\n## Visión General\n- Arquitectura de 2 capas cliente-servidor.\n- Frontend CRA consume API REST `localhost:3010`.\n- Backend Express TS orquesta rutas, validaciones, acceso a datos mediante Prisma.\n- Persistencia en PostgreSQL; ficheros subidos al filesystem (`../uploads/`).\n\n## C4 Nivel 1 - Contexto\nmaid\nflowchart LR\n  User([Reclutador]) --> Frontend[\"React App (SPA)\"]\n  Frontend --> API[Express API 3010]\n  API --> DB[(PostgreSQL)]\n  API --> FS[(Almacenamiento de archivos)]\n```\n\n## C4 Nivel 2 - Contenedores\n\nflowchart LR\n  subgraph Web\n    React[React CRA\\nBrowser]\n  end\n  subgraph Server\n    Express[Express + TS]\n    Prisma[Prisma Client]\n    Multer[Multer Upload]\n  end\n  DB[(PostgreSQL)]\n  FS[(Carpeta uploads)]\n\n  React -->|\"HTTP JSON\"| Express\n  Express --> Prisma\n  Express --> Multer\n  Prisma --> DB\n  Multer --> FS\n```\n\n## C4 Nivel 3 - Componentes Backend\n\nflowchart TD\n  Routes[/candidateRoutes.ts/] --> Controllers[/candidateController.ts/]\n  Controllers --> Services[/candidateService.ts/]\n  Controllers --> Upload[/fileUploadService.ts/]\n  Services --> Validator[/validator.ts/]\n  Services --> DomainModels[/domain models + Prisma/]\n  DomainModels --> PrismaClient[(Prisma Client)]\n  Upload --> Multer[(Multer)]\n  PrismaClient --> Postgres[(PostgreSQL)]\n```\n\n## Flujo Principal: Alta de Candidato (sequence)\n\nsequenceDiagram\n  participant FE as React SPA\n  participant API as Express\n  participant Service as candidateService\n  participant Prisma as Prisma Client\n  FE->>API: POST /upload (multipart)\n  API->>API: multer valida MIME y guarda archivo\n  API-->>FE: filePath, fileType\n  FE->>API: POST /candidates (JSON)\n  API->>Service: addCandidate(data)\n  Service->>Service: validateCandidateData\n  Service->>Prisma: create candidate + relaciones\n  Prisma-->>Service: candidato creado\n  Service-->>API: resultado\n  API-->>FE: 201 Created\n```\n\n## Decisiones y Trade-offs\n- **ORM Prisma**: productividad y tipado; requiere migraciones sincronizadas.\n- **Multer a FS**: sencillo pero no escalable para múltiples instancias; considerar S3/Blob en futuro.\n- **Sin autenticación**: facilita demo; riesgo de exposición en producción.\n- **Validación manual**: regex en `validator.ts`; podría migrarse a Zod/Joi para consistencia.\n\n## Riesgos y Limitaciones\n- Sin control de concurrencia en uploads ni limpieza de ficheros.\n- Conexión DB configurada en claro en `schema.prisma`; mover a `.env`.\n- Falta de observabilidad, tracing y rate-limiting.\n\n## Componentes y Patrones\n- **Tipos de componentes**: rutas Express (`candidateRoutes`), controllers (`candidateController`), servicios (`candidateService`, `fileUploadService`), validator (`validator.ts`), modelos/ORM (`domain/models/*` con Prisma Client), middleware de logging/CORS, SPA React como cliente.\n- **Arquitectura**: monolito en capas (presentation → application/service → domain models → infraestructura Prisma/Postgres); DDD muy ligero (naming de capas), sin hexagonal ni CQRS.\n- **Principios**: KISS, DRY en validación; SRP parcial (controladores finos, servicios combinan validación y persistencia); falta OCP/ISP y separación infra-dominio estricta; sin autenticación/ autorización.\n- **Patrones**: Service Layer, Repository implícito (Prisma), DTO/Validator manual, Middleware para CORS/log, Strategy de storage no implementada (FS fijo). Sin factories ni value objects; [PLACEHOLDER si se agregan]."
  },
  {
    "archivo": "docs/ai-specs/DOC_STANDARDS.md",
    "contenido": "Puntos clave: estructura recomendada docs, estándar de comentarios y OpenAPI, mantenimiento y responsables, uso de placeholders cuando falte info.\n\n# Pensamiento previo\n- Objetivo: homogeneizar documentación y trazar cambios de API/modelo.\n- Componentes relevantes: OpenAPI, README, docs por módulo.\n- Principios: DRY en documentación, mantener versión; KISS.\n\n# Estándares de Documentación\n\n## Estructura Recomendada\n- `docs/ai-specs/OVERVIEW.md`: visión general.\n- `docs/ai-specs/ARCHITECTURE.md`: C4 y flujos.\n- `docs/ai-specs/DATA_MODEL.md`: ER y entidades.\n- `docs/ai-specs/API_SPEC.md`: contratos REST.\n- `docs/ai-specs/DEVELOPMENT_GUIDE.md`: setup y contribución.\n- Resto de estándares (backend, frontend, seguridad, testing, observabilidad, devops).\n\n## Convenciones de Comentarios en Código\n- Backend TS: usar comentarios breves antes de bloques no triviales; preferir JSDoc para funciones públicas.\n- Frontend React: comentarios sólo cuando la intención no sea obvia.\n\n## Herramientas de Documentación Detectadas\n- OpenAPI 3.0 en `backend/api-spec.yaml`.\n- README bilingüe con pasos de ejecución.\n\n## Mantenimiento\n- Actualizar `API_SPEC.md` y `api-spec.yaml` al añadir/modificar endpoints.\n- Documentar nuevas migraciones Prisma en `DATA_MODEL.md`.\n- Añadir sección de cambios en `ARCHITECTURE.md` cuando se agreguen componentes relevantes.\n- Marcar con `[POR COMPLETAR]` o `[PLACEHOLDER]` cuando falte información; reemplazar en cuanto se disponga.\n\n## Componentes y Patrones (documentación)\n- **Componentes**: OpenAPI (`backend/api-spec.yaml`), README, docs markdown, comentarios breves en código.\n- **Principios**: DRY (centralizar specs), trazabilidad de cambios, KISS en formatos; mantener versionado semántico de docs.\n- **Patrones**: Estructura en capas de documentación (overview/arquitectura/modelo/API/estándares); uso de placeholders para deuda documental."
  },
  {
    "archivo": "docs/ai-specs/GENERAL_STANDARDS.md",
    "contenido": "Puntos clave: principios de calidad, formato de commits, criterios de merge, linters y estilo compartido.\n\n# Pensamiento previo\n- Necesitamos principios transversales: SOLID parcial, DRY, KISS.\n- Componentes: backend/ frontend comparten convención de commits y lint.\n- Patrones: versionado semántico y checklist de calidad.\n\n# Estándares Generales de Desarrollo\n\n## Principios\n- Simplicidad y legibilidad primero.\n- Validar entradas en límites (API y cliente).\n- Evitar duplicación; reutilizar servicios/validadores.\n- Manejo explícito de errores y mensajes claros.\n\n## Linters y Formato\n- Backend: ESLint + Prettier (`npm run lint` [PLACEHOLDER script]) — integrar en CI.\n- Frontend: ESLint de CRA; mantener reglas por defecto.\n\n## Commits y Branches\n- Formato recomendado: `type(scope): mensaje` (`feat`, `fix`, `chore`, `docs`, `refactor`, `test`).\n- Referenciar issue/ticket si aplica.\n\n## Calidad antes de Merge\n- Lint y tests verdes.\n- Migraciones aplicadas y descritas.\n- Evidencia manual de endpoints afectados (curl/postman) o tests automáticos.\n- Documentación actualizada.\n\n## Dependencias\n- Revisar vulnerabilidades (`npm audit`) y actualizar de forma controlada.\n- Bloquear versiones mayores en producción hasta validar compatibilidad.\n\n## Componentes y Patrones\n- **Componentes**: repos backend/frontend, linters, pipelines propuestos, convención de commits.\n- **Principios**: DRY, KISS; aplicar SRP y SOLID donde proceda; fomentar tests antes de merge.\n- **Patrones**: Convencional commits (`type(scope): msg)`), control de calidad previo a merge (lint+tests), versionado por tags; [PLACEHOLDER] para política formal de releases."
  },
  {
    "archivo": "docs/ai-specs/BACKEND_STANDARDS.md",
    "contenido": "Puntos clave: estructura de carpetas, patrones (controllers-services-models), validación, manejo de errores, logging básico, Prisma/migraciones, versionado de API.\n\n# Pensamiento previo\n- Capas backend: routes → controllers → services/validator → models/Prisma.\n- Principios: SRP parcial, DRY en validator, KISS; falta OCP/ISP.\n- Patrones: Service Layer, Repository (Prisma), Middleware de error/log.\n\n# Estándares de Backend (Express + TS)\n\n## Estructura\n- `routes/` define paths y conecta controladores.\n- `presentation/controllers/` maneja Request/Response y códigos HTTP.\n- `application/services/` contiene lógica de orquestación y validación.\n- `domain/models/` encapsula persistencia vía Prisma Client.\n- `application/validator.ts` centraliza validaciones de entrada.\n\n## Patrones\n- Controller fino → delega en service.\n- Service valida y compone modelos; manejar errores de dominio y Prisma (`P2002` para duplicados).\n- Modelos exponen `save` y `findOne` con tipado.\n\n## Validación y Manejo de Errores\n- Validar campos con regex/longitudes (ver `validator.ts`); retornar 400 en datos inválidos.\n- Capturar errores Prisma: uniqueness (email) → 409/400 recomendado; errores de conexión → 503.\n- Middleware de error global devuelve texto plano hoy; migrar a JSON consistente [POR COMPLETAR].\n\n## Logging\n- Middleware simple de request en `index.ts`. Recomendado: niveles (info/error), correlación y mascar datos sensibles.\n\n## Prisma y DB\n- Mantener `schema.prisma` y migraciones sincronizadas.\n- Ejecutar `prisma generate` tras cambios de modelo.\n- Evitar credenciales hardcoded; usar `.env` para `DATABASE_URL`.\n\n## Versionado y Deprecación\n- API actual sin versión (`/candidates`). Recomendado prefijo `/api/v1` [POR COMPLETAR].\n- Documentar endpoints deprecados en `API_SPEC.md`.\n\n## Seguridad de Datos\n- Sanitizar entradas y limitar uploads (ya 10MB).\n- Configurar CORS según entornos; hoy abierto a `http://localhost:3000`.\n\n## Componentes y Patrones\n- **Componentes**: rutas `candidateRoutes`, controladores `candidateController`, servicios `candidateService`/`fileUploadService`, validador `validator.ts`, modelos `domain/models/*` con Prisma Client, middleware de CORS/logging/error.\n- **Arquitectura**: monolito por capas con inspiración DDD ligera; Prisma como repositorio; sin capa infra separada.\n- **Principios**: SRP parcial (controladores finos, servicios mezclan validación + persistencia), DRY en validator; KISS. Mejorar SOLID (OCP/ISP) y manejo uniforme de errores.\n- **Patrones**: Service Layer, Repository (ORM), DTO/Validator manual, Middleware. Sin factories/value objects; [PLACEHOLDER] para agregados explícitos."
  },
  {
    "archivo": "docs/ai-specs/FRONTEND_STANDARDS.md",
    "contenido": "Puntos clave: CRA con React, componentes funcionales, manejo de formularios y fechas, consumo de API fetch/axios, estilos Bootstrap, futuros estándares de accesibilidad y routing.\n\n# Pensamiento previo\n- Frontend actual es simple: componentes de formulario y dashboard, servicios fetch/axios.\n- Componentes: AddCandidateForm, FileUploader, RecruiterDashboard; servicios en `services/candidateService.js`.\n- Principios: KISS; DRY limitado; falta pruebas y routing real.\n- Patrones: Composición de componentes, servicio HTTP separado.\n\n# Estándares de Frontend (React)\n\n## Stack y Organización\n- CRA con TypeScript/JS mixto.\n- Componentes actuales: `AddCandidateForm`, `FileUploader`, `RecruiterDashboard`.\n- Servicios API en `src/services/candidateService.js`.\n\n## Prácticas Recomendadas\n- Usar componentes funcionales con hooks; manejar estado local con `useState`.\n- Formatear fechas a `YYYY-MM-DD` antes de enviar (ya implementado).\n- Centralizar llamadas HTTP en servicios (preferir axios/fetch consistente).\n- Manejar errores mostrando mensajes claros al usuario.\n- Reutilizar componentes de formulario; extraer validaciones de UI [POR COMPLETAR].\n\n## Estilos y UX\n- Bootstrap/React-Bootstrap para layout y controles.\n- Asegurar etiquetado accesible (`aria-*`) en inputs y botones.\n- Validar tipos de archivo en cliente para `/upload` antes de enviar.\n\n## Routing\n- `react-router-dom` está instalado; definir rutas (ej. `/add-candidate`, `/dashboard`) [POR COMPLETAR].\n\n## Tests\n- Testing Library disponible vía CRA; añadir pruebas de formularios y servicios HTTP [POR COMPLETAR].\n\n## Componentes y Patrones\n- **Componentes**: SPA CRA, componentes funcionales (formularios, uploader, dashboard), servicios HTTP (fetch/axios), estilos con Bootstrap.\n- **Arquitectura**: estructura plana de componentes; servicios separan llamadas; sin state management global.\n- **Principios**: KISS; DRY parcial (servicio HTTP). Mejorar SRP con separación de validación UI. Añadir accesibilidad ARIA.\n- **Patrones**: Contenedores simples + servicios; no hay hooks personalizados ni store; [PLACEHOLDER] para patrones de routing/protected routes."
  },
  {
    "archivo": "docs/ai-specs/API_SPEC.md",
    "contenido": "Puntos clave: endpoints `/candidates` (POST, GET by id) y `/upload`, validaciones clave, ejemplos request/response, manejo de errores y códigos HTTP, versionado pendiente.\n\n# Pensamiento previo\n- Endpoints detectados: POST /candidates, GET /candidates/{id}, POST /upload.\n- Componentes: rutas, controllers, servicios, validator, Multer.\n- Principios: KISS; falta versionado y manejo uniforme de errores JSON.\n- Patrones: Service Layer + Validator; Repository vía Prisma; Upload via middleware Multer.\n\n# Especificaciones de la API\n\n## Resumen\n- Base URL: `http://localhost:3010`\n- Formato: JSON; uploads multipart/form-data.\n- Versionado: no hay prefijo; recomendado `/api/v1` [POR COMPLETAR].\n\n## Endpoints\n\n### POST /candidates\n- **Descripción**: crea un candidato con educación, experiencia y CV opcional.\n- **Request**: `application/json`\n  - `firstName` (string 2-100, regex letras y espacios)\n  - `lastName` (string 2-100)\n  - `email` (string, regex email, único)\n  - `phone` (string opcional, regex móvil)\n  - `address` (string opcional, <=100)\n  - `educations[]`: `institution(<=100)`, `title(<=100)`, `startDate(YYYY-MM-DD)`, `endDate?`\n  - `workExperiences[]`: `company(<=100)`, `position(<=100)`, `description(<=200?)`, fechas\n  - `cv`: `{ filePath: string, fileType: string }` opcional\n- **Responses**:\n  - `201`: objeto candidato creado (id, datos básicos)\n  - `400`: validación fallida\n  - `409`: email duplicado [recomendado] (hoy retorna 400 con mensaje)\n  - `500`: error inesperado\n- **Ejemplo**:\n\n{\n  \"firstName\": \"Albert\",\n  \"lastName\": \"Saelices\",\n  \"email\": \"albert.saelices@gmail.com\",\n  \"phone\": \"656874937\",\n  \"address\": \"Calle ...\",\n  \"educations\": [{\"institution\":\"UC3M\",\"title\":\"CS\",\"startDate\":\"2006-12-31\",\"endDate\":\"2010-12-26\"}],\n  \"workExperiences\": [{\"company\":\"Coca Cola\",\"position\":\"SWE\",\"startDate\":\"2011-01-13\",\"endDate\":\"2013-01-17\"}],\n  \"cv\": {\"filePath\":\"uploads/1715760936750-cv.pdf\",\"fileType\":\"application/pdf\"}\n}\n```\n\n### GET /candidates/{id}\n- **Descripción**: obtiene candidato por id con relaciones (educations, workExperiences, resumes, applications con posición e interviews).\n- **Responses**:\n  - `200`: objeto candidato completo.\n  - `400`: id inválido.\n  - `404`: no encontrado.\n  - `500`: error interno.\n- **Ejemplo**: [PLACEHOLDER respuesta con arrays poblados]\n\n### POST /upload\n- **Descripción**: sube CV (PDF o DOCX) a disco.\n- **Request**: `multipart/form-data` con campo `file`.\n- **Responses**:\n  - `200`: `{ filePath, fileType }`\n  - `400`: tipo de archivo no permitido\n  - `500`: error al subir\n\n## Manejo de Errores\n- Validaciones previas retornan 400 con mensaje.\n- Duplicado de email: Prisma `P2002`; mapear a 409 sugerido.\n- Errores genéricos: middleware responde 500 texto plano; cambiar a JSON [POR COMPLETAR].\n\n## Reglas de Compatibilidad\n- Sin versiones; mantener compatibilidad hacia atrás al introducir campos nuevos haciéndolos opcionales.\n\n## Componentes y Patrones\n- **Componentes**: rutas `/candidates` y `/upload`, controller `candidateController`, servicios `candidateService` y `fileUploadService`, validator, middleware Multer.\n- **Arquitectura**: capa REST del monolito; sin versión de API (recomendado `/api/v1`).\n- **Principios**: KISS; falta DRY en manejo uniforme de errores; añadir SOLID (separar validación/respuesta).\n- **Patrones**: Service Layer para negocio, Repository/ORM Prisma, DTO/Validator manual, Middleware para upload. Sin versioning ni auth; [PLACEHOLDER] para future JWT/OAuth."
  },
  {
    "archivo": "docs/ai-specs/SECURITY.md",
    "contenido": "Puntos clave: no hay autenticación ni autorización, CORS abierto a localhost, gestión de secretos pendiente, validación de entrada existente, riesgos de uploads en disco, recomendaciones de hardening.\n\n# Pensamiento previo\n- Evaluar auth/roles: no implementados.\n- Secretos: DB URL en schema.prisma.\n- Componentes: CORS, validator, multer.\n- Principios: KISS; falta least privilege y hardening.\n\n# Seguridad y Cumplimiento\n\n## Estado Actual\n- **Autenticación/Autorización**: no implementada; API expuesta localmente.\n- **CORS**: permitido solo desde `http://localhost:3000` (mejora: parametrizar por entorno).\n- **Gestión de secretos**: credenciales DB hardcodeadas en `schema.prisma`; mover a `.env`.\n- **Validación de entrada**: regex y longitudes en `validator.ts` para candidatos.\n- **Uploads**: acepta PDF/DOCX hasta 10MB, guardado en FS relativo `../uploads/`.\n\n## Riesgos\n- Exposición de DB URL en repositorio.\n- Sin control de autenticación → cualquier cliente puede crear/leer candidatos.\n- Almacenamiento de ficheros en disco sin antivirus ni cleanup.\n- Logs sin sanitizar podrían incluir PII.\n\n## Recomendaciones\n- Implementar autenticación (JWT/OAuth2) y roles (recruiter/admin).\n- Mover secrets a `.env` + gestor de secretos en despliegues.\n- Validar tamaño y tipo en frontend y backend; añadir escaneo antivirus [PLACEHOLDER herramienta].\n- Asegurar HTTPS en entornos productivos.\n- Añadir cabeceras de seguridad (`helmet`) y rate limiting (`express-rate-limit`).\n- Cifrar datos sensibles en reposo según cumplimiento requerido [POR COMPLETAR].\n- Revisar retención y anonimización de PII para GDPR [POR COMPLETAR].\n\n## Diagramas (si aplica)\nmaid\n%% [PLACEHOLDER]: sequence de login con JWT cuando se implemente\n```\n\n## Componentes y Patrones\n- **Componentes**: middleware CORS, validator de entradas, multer para uploads; sin auth middleware.\n- **Arquitectura**: monolito sin capa de seguridad dedicada; seguridad básica en borde (CORS y validación).\n- **Principios**: mínimo privilegio no aplicado; falta defensa en profundidad; validar inputs ya existe (DRY). Añadir SOLID/ISP para middlewares de seguridad dedicados.\n- **Patrones**: Middleware; no hay strategy para almacenamiento seguro ni policy; [PLACEHOLDER] para JWT/OAuth y secrets manager."
  },
  {
    "archivo": "docs/ai-specs/TESTING.md",
    "contenido": "Puntos clave: no tests implementados aunque Jest está configurado backend/CRA; necesidad de pruebas unitarias de servicios/validadores, integración de API y E2E; cobertura objetivo sugerida.\n\n# Pensamiento previo\n- Revisar toolchain: Jest/ts-jest en backend, Testing Library en frontend.\n- Componentes a cubrir: validator, candidateService, fileUpload, controllers, React forms.\n- Principios: TDD deseable; DRY en fixtures/seed.\n- Patrones: pirámide de tests (unit > integración > E2E).\n\n# Estrategia y Metodología de Testing\n\n## Estado Actual\n- Backend: Jest y ts-jest instalados, sin tests visibles en `backend/src`.\n- Frontend: CRA incluye Testing Library, sin tests añadidos.\n- Seed y API manualmente verificables (`/candidates`, `/upload`).\n\n## Recomendación por Niveles\n- **Unitarias**: validator (`validateCandidateData`), servicios (`candidateService.addCandidate` con mocks Prisma), modelos (manejo de errores Prisma).\n- **Integración API**: endpoints `/candidates` y `/upload` usando supertest + sqlite in-memory o test DB.\n- **E2E**: flujos FE->BE (llenar formulario, subir CV) con Playwright/Cypress [POR COMPLETAR].\n\n## Cobertura Objetivo\n- Mínimo 70% backend servicios/validadores.\n- Casos críticos: duplicado de email, fechas inválidas, MIME inválido en upload.\n\n## Ejemplos Representativos\n- Test unitario (backend): [PLACEHOLDER ejemplo Jest para validar email].\n- Test integración: [PLACEHOLDER supertest POST /candidates con payload válido].\n- Test frontend: [PLACEHOLDER React Testing Library para `AddCandidateForm`].\n\n## Datos de Prueba\n- Usar `prisma/seed.ts` para base conocida en entornos locales.\n- Limpiar base entre tests (transactions o test DB).\n\n## Componentes y Patrones\n- **Componentes**: validator, servicios, controladores, modelos/Prisma, endpoints `/candidates` y `/upload`, componentes React y servicios HTTP.\n- **Arquitectura de pruebas**: propuesta de pirámide (unit → integración → E2E).\n- **Principios**: DRY en fixtures; aislación de tests; SRP en pruebas unitarias; asegurar repetibilidad.\n- **Patrones**: Test doubles/mocks para Prisma y Multer; supertest para integración; Testing Library para UI; [PLACEHOLDER] para E2E con Playwright/Cypress."
  },
  {
    "archivo": "docs/ai-specs/OBSERVABILITY.md",
    "contenido": "Puntos clave: logging básico solo en consola, sin métricas ni tracing, recomendaciones para niveles y correlación, health checks pendientes.\n\n# Pensamiento previo\n- Observabilidad actual mínima: log consola, sin health ni métricas.\n- Componentes: middleware log; no tracing ni Prometheus.\n- Principios: KISS pero falta SRE good practices.\n- Patrones: Middleware; proponer metrics/tracing.\n\n# Observabilidad, Logging y Monitorización\n\n## Estado Actual\n- Middleware log de requests en `index.ts` (timestamp, método, path).\n- No hay niveles de log, correlación de peticiones ni almacenamiento centralizado.\n- Sin métricas, tracing o alertas.\n- Sin health-check explícito (solo `GET /` devuelve texto).\n\n## Recomendaciones\n- Logging estructurado (JSON) con niveles `info/warn/error`.\n- Incluir `requestId` (uuid) por petición; propagar a logs.\n- Añadir endpoint `/health` con estado de DB (ping Prisma).\n- Métricas: latencia por endpoint, tasa de errores, throughput; usar Prometheus + grafana [POR COMPLETAR].\n- Tracing distribuido (OpenTelemetry) si se añaden más servicios.\n- Alertas básicas sobre 5xx y disponibilidad.\n\n## Componentes y Patrones\n- **Componentes**: middleware logger actual; no hay healthcheck ni métricas.\n- **Arquitectura**: monolito sin capa observabilidad; se propone añadir capa cross-cutting.\n- **Principios**: observabilidad 3 pilares (logs/metrics/traces) no cumplidos; KISS aplicado pero insuficiente.\n- **Patrones**: Middleware para logging; [PLACEHOLDER] para Instrumentation (OpenTelemetry), metrics exporter, health endpoint."
  },
  {
    "archivo": "docs/ai-specs/DEVOPS.md",
    "contenido": "Puntos clave: infra actual mínima (Express + Postgres vía docker-compose), entornos por definir, pipelines CI/CD ausentes, diagramas de despliegue, entornos y pipeline con placeholders.\n\n# Pensamiento previo\n- Infra actual: docker-compose solo para Postgres; backend/frontend locales.\n- Componentes: API, DB, almacenamiento de ficheros local; sin CI/CD.\n- Principios: KISS; falta automatización y reproducibilidad.\n- Patrones: pipelines propuestos, despliegue contenedorizado pendiente.\n\n# Infraestructura, Despliegue y DevOps\n\n## Infraestructura Actual\n- Servicio backend Node/Express (3010).\n- Base de datos PostgreSQL (docker-compose, puerto configurable).\n- Almacenamiento de ficheros local (`../uploads`).\n- Frontend CRA sirviéndose en dev desde `npm start` (3000).\n\n## Despliegue\n- Local: `docker-compose up -d` para DB; backend y frontend se ejecutan con npm.\n- No hay definición de contenedores para frontend/backend; sin orquestador.\n\n## Diagrama de Arquitectura de Despliegue\nmaid\nflowchart LR\n  User --> FE[React App (3000)]\n  FE --> BE[Express API (3010)]\n  BE --> DB[(PostgreSQL - Docker)]\n  BE --> FS[(Carpeta uploads local)]\n```\n\n## Diagrama de Entornos\n\ngraph LR\n  Dev[Dev: localhost 3000/3010 + Postgres docker] -->|CI/CD| Staging[Staging: [POR COMPLETAR]]\n  Staging -->|CI/CD| Prod[Prod: [POR COMPLETAR]]\n  CI[CI/CD Pipeline] --> Dev\n  CI --> Staging\n  CI --> Prod\n```\n\n## Pipeline CI/CD (propuesto)\n\nflowchart LR\n  A[Push/PR] --> B[CI: npm test backend]\n  B --> C[CI: npm test frontend]\n  C --> D[Lint backend/frontend]\n  D --> E[Build backend/tsc]\n  E --> F[Build frontend]\n  F --> G[Package artifacts/docker images]\n  G --> H[Deploy Staging - migrations Prisma]\n  H --> I[Smoke tests]\n  I --> J[Deploy Prod - gated]\n```\n\n## Configuración por Entorno\n- Variables para DB (`DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_PORT`, `DATABASE_URL`).\n- Orígenes CORS y URLs API/FE por entorno [POR COMPLETAR].\n- Ruta de uploads y almacenamiento alternativo (S3/Blob) [POR COMPLETAR].\n\n## Rendimiento y Escalabilidad\n- Riesgo: uploads en disco local → considerar almacenamiento externo y balanceo.\n- DB única; escalar verticalmente o usar replicas según carga.\n- Añadir caché para lecturas frecuentes de candidatos [POR COMPLETAR].\n\n## Componentes y Patrones\n- **Componentes**: servicio backend (Node/Express), frontend CRA, DB Postgres (docker-compose), almacenamiento de ficheros local.\n- **Arquitectura**: monolito desplegado en host/dev; infra mínima; sin orquestador.\n- **Principios**: Infra as Code parcial (docker-compose solo DB); falta inmutabilidad/automatización CI/CD.\n- **Patrones**: Pipeline propuesto (build/test/lint/build artifacts/deploy); patrón de entornos (dev→stg→prod) con gates. [PLACEHOLDER] para contenedores de app y IaC (Terraform/K8s)."
  },
  {
    "archivo": "docs/ai-specs/EXTRA.md",
    "contenido": "Puntos clave: notas de migración, roadmap técnico, FAQ con placeholders.\n\n# Pensamiento previo\n- Identificar deudas y roadmap: auth, storage, observabilidad, tests E2E.\n- Componentes afectados: servicios, upload, seguridad, frontend.\n- Principios: priorizar seguridad y calidad antes de escalar.\n\n# Documentos Adicionales\n\n## Roadmap Técnico\n- Autenticación y roles para reclutadores.\n- Almacenamiento de CV en S3/Blob y firma temporal.\n- Panel de candidatos con listado y filtros en frontend.\n- Observabilidad (logs estructurados + métricas).\n- Tests E2E con Playwright/Cypress.\n\n## Notas de Migración/Upgrade\n- Cambios en schema Prisma deben acompañarse de migración (`prisma migrate`) y actualización de docs.\n- Si se mueve storage de ficheros a objeto, actualizar `fileUploadService` y `API_SPEC`.\n\n## FAQ Técnico\n- **¿Cómo regenerar el cliente Prisma?** `npm run prisma:generate`.\n- **¿Cómo resetear base local?** `prisma migrate reset` [usar con precaución].\n- **¿Cómo cambiar origen CORS?** Ajustar `cors` en `src/index.ts`.\n- **¿Cómo aumentar límite de tamaño de fichero?** Actualizar `limits.fileSize` en `fileUploadService.ts`.\n\n## Placeholders Pendientes\n- [PLACEHOLDER] Decisión de proveedor cloud y pipeline real.\n- [PLACEHOLDER] Política de retención de datos y backups.\n\n## Componentes y Patrones\n- **Componentes**: auth futuro, storage externo, panel de candidatos, observabilidad, E2E.\n- **Principios**: priorizar seguridad (least privilege), confiabilidad (tests), mantenibilidad (observabilidad).\n- **Patrones**: se añadirían Adapter/Strategy para storage, Middleware auth, Service Layer extendida. [PLACEHOLDER] para diseño detallado."
  },
  {
    "archivo": "docs/ai-specs/EJEMPLO_API_SPEC.md",
    "contenido": "Puntos clave: plantilla de endpoint con placeholders para completar.\n\n# Pensamiento previo\n- Plantilla debe capturar componentes: controller, service, validator, repo.\n- Principios: claridad y consistencia; DRY reutilizando formato.\n- Patrones: Service Layer + DTO.\n\n# Ejemplo de Documento de API (Plantilla)\n\n- **Endpoint**: [PLACEHOLDER ruta]\n- **Método**: [PLACEHOLDER GET/POST...]\n- **Descripción**: [PLACEHOLDER descripción breve]\n- **Request**:\n  - Headers: `[PLACEHOLDER]`\n  - Body: `[PLACEHOLDER JSON schema]`\n- **Response 200**:\n  - Ejemplo:\n\n[PLACEHOLDER payload de respuesta]\n```\n- **Errores**:\n  - 400: `[PLACEHOLDER motivo]`\n  - 401: `[PLACEHOLDER auth requerida]`\n  - 500: `[PLACEHOLDER error interno]`\n\n## Componentes y Patrones\n- **Componentes**: endpoint→ruta→controller→service→repo/ORM→DB; validator/DTO para entrada.\n- **Principios**: KISS; DRY en estructura; SOLID aplicable separando responsabilidades.\n- **Patrones**: Service Layer, Repository, DTO/Validator; [PLACEHOLDER ejemplo] si no existe implementación."
  },
  {
    "archivo": "docs/ai-specs/EJEMPLO_TEST_PLAN.md",
    "contenido": "Puntos clave: plantilla de plan de pruebas con placeholders.\n\n# Pensamiento previo\n- Debe reflejar pirámide de pruebas y componentes bajo test.\n- Principios: aislación, repetibilidad, DRY en fixtures.\n- Patrones: test doubles/mocks.\n\n# Ejemplo de Plan de Pruebas (Plantilla)\n\n## Alcance\n- [PLACEHOLDER módulos/endpoints a cubrir]\n\n## Casos Críticos\n- [PLACEHOLDER] Validación de campos obligatorios.\n- [PLACEHOLDER] Manejo de error de duplicados.\n- [PLACEHOLDER] Subida de fichero inválido.\n\n## Matriz de Casos\n- Caso: `[PLACEHOLDER]`\n  - Pasos: `[PLACEHOLDER]`\n  - Datos: `[PLACEHOLDER]`\n  - Resultado esperado: `[PLACEHOLDER]`\n\n## Datos de Prueba\n- [PLACEHOLDER] fixtures/seeds necesarias.\n\n## Criterios de Salida\n- [PLACEHOLDER] Cobertura mínima o métricas.\n\n## Componentes y Patrones\n- **Componentes**: módulos a probar (controllers, services, repos, UI).\n- **Principios**: aislación, repetibilidad, DRY en datos; SRP de casos de test.\n- **Patrones**: mocks/stubs para dependencias; fixtures reutilizables; [PLACEHOLDER ejemplo]."
  }
]
```

---

**User**

En los ejemplos, quiero que se visualice código no nombres de elementos, quiero que el programador pueda ver en la documentación cómo se desarrollan las cosas en el proyecto

---

**Cursor**

```markdown
Puntos clave: arquitectura monolítica simple (frontend React + backend Express), capas backend (routes→controllers→services→model/Prisma), almacenamiento Postgres vía Prisma, subida de ficheros a disco, CORS local, sin auth, diagramas C4 niveles 1-3 y secuencia de alta de candidato.

# Pensamiento previo
- Evidencias: capas en backend (`routes`, `controllers`, `application/services`, `domain/models` con Prisma).
- Arquitectura: monolito en capas; DDD ligero (nombres de carpetas) sin aggregates formales.
- Patrones: Service Layer, Repository (Prisma), Middleware (CORS/log), Validator como DTO; Upload con Multer.
- Principios: KISS, DRY parcial; SOLID incompleto; sin auth ni versionado.

# Documento de Arquitectura

## Visión General
- Arquitectura de 2 capas cliente-servidor.
- Frontend CRA consume API REST `localhost:3010`.
- Backend Express TS orquesta rutas, validaciones, acceso a datos mediante Prisma.
- Persistencia en PostgreSQL; ficheros subidos al filesystem (`../uploads/`).

## C4 Nivel 1 - Contexto
```mermaid
flowchart LR
  User([Reclutador]) --> Frontend["React App (SPA)"]
  Frontend --> API[Express API 3010]
  API --> DB[(PostgreSQL)]
  API --> FS[(Almacenamiento de archivos)]
```

## C4 Nivel 2 - Contenedores
```mermaid
flowchart LR
  subgraph Web
    React[React CRA\nBrowser]
  end
  subgraph Server
    Express[Express + TS]
    Prisma[Prisma Client]
    Multer[Multer Upload]
  end
  DB[(PostgreSQL)]
  FS[(Carpeta uploads)]

  React -->|"HTTP JSON"| Express
  Express --> Prisma
  Express --> Multer
  Prisma --> DB
  Multer --> FS
```

## C4 Nivel 3 - Componentes Backend
```mermaid
flowchart TD
  Routes[/candidateRoutes.ts/] --> Controllers[/candidateController.ts/]
  Controllers --> Services[/candidateService.ts/]
  Controllers --> Upload[/fileUploadService.ts/]
  Services --> Validator[/validator.ts/]
  Services --> DomainModels[/domain models + Prisma/]
  DomainModels --> PrismaClient[(Prisma Client)]
  Upload --> Multer[(Multer)]
  PrismaClient --> Postgres[(PostgreSQL)]
```

## Flujo Principal: Alta de Candidato (sequence)
```mermaid
sequenceDiagram
  participant FE as React SPA
  participant API as Express
  participant Service as candidateService
  participant Prisma as Prisma Client
  FE->>API: POST /upload (multipart)
  API->>API: multer valida MIME y guarda archivo
  API-->>FE: filePath, fileType
  FE->>API: POST /candidates (JSON)
  API->>Service: addCandidate(data)
  Service->>Service: validateCandidateData
  Service->>Prisma: create candidate + relaciones
  Prisma-->>Service: candidato creado
  Service-->>API: resultado
  API-->>FE: 201 Created
```

## Decisiones y Trade-offs
- **ORM Prisma**: productividad y tipado; requiere migraciones sincronizadas.
- **Multer a FS**: sencillo pero no escalable para múltiples instancias; considerar S3/Blob en futuro.
- **Sin autenticación**: facilita demo; riesgo de exposición en producción.
- **Validación manual**: regex en `validator.ts`; podría migrarse a Zod/Joi para consistencia.

## Riesgos y Limitaciones
- Sin control de concurrencia en uploads ni limpieza de ficheros.
- Conexión DB configurada en claro en `schema.prisma`; mover a `.env`.
- Falta de observabilidad, tracing y rate-limiting.

## Componentes y Patrones
- **Tipos de componentes**: rutas Express (`candidateRoutes`), controllers (`candidateController`), servicios (`candidateService`, `fileUploadService`), validator (`validator.ts`), modelos/ORM (`domain/models/*` con Prisma Client), middleware de logging/CORS, SPA React como cliente.
- **Arquitectura**: monolito en capas (presentation → application/service → domain models → infraestructura Prisma/Postgres); DDD muy ligero (naming de capas), sin hexagonal ni CQRS.
- **Principios**: KISS, DRY en validación; SRP parcial (controladores finos, servicios combinan validación y persistencia); falta OCP/ISP y separación infra-dominio estricta; sin autenticación/ autorización.
- **Patrones**: Service Layer, Repository implícito (Prisma), DTO/Validator manual, Middleware para CORS/log, Strategy de storage no implementada (FS fijo). Sin factories ni value objects; [PLACEHOLDER si se agregan].

### Ejemplos de código
Rutas → controlador:
```
router.post('/', async (req, res) => {
  const result = await addCandidate(req.body);
  res.status(201).send(result);
});
```

Servicio + validación + persistencia:
```
export const addCandidate = async (candidateData: any) => {
  validateCandidateData(candidateData);
  const candidate = new Candidate(candidateData);
  const savedCandidate = await candidate.save();
  if (candidateData.educations) { /* crea Education[] */ }
  if (candidateData.workExperiences) { /* crea WorkExperience[] */ }
  if (candidateData.cv) { /* crea Resume */ }
  return savedCandidate;
};
```

Validator (DRY de reglas):
```
const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const validateEmail = (email: string) => {
  if (!email || !EMAIL_REGEX.test(email)) {
    throw new Error('Invalid email');
  }
};
```

Model/Repositorio (Prisma implícito):
```
async save() {
  if (this.id) {
    return await prisma.candidate.update({ where: { id: this.id }, data: candidateData });
  }
  return await prisma.candidate.create({ data: candidateData });
}
```



```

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
Puntos clave: CRA con React, componentes funcionales, manejo de formularios y fechas, consumo de API fetch/axios, estilos Bootstrap, futuros estándares de accesibilidad y routing.

# Pensamiento previo
- Frontend actual es simple: componentes de formulario y dashboard, servicios fetch/axios.
- Componentes: AddCandidateForm, FileUploader, RecruiterDashboard; servicios en `services/candidateService.js`.
- Principios: KISS; DRY limitado; falta pruebas y routing real.
- Patrones: Composición de componentes, servicio HTTP separado.

# Estándares de Frontend (React)

## Stack y Organización
- CRA con TypeScript/JS mixto.
- Componentes actuales: `AddCandidateForm`, `FileUploader`, `RecruiterDashboard`.
- Servicios API en `src/services/candidateService.js`.

## Prácticas Recomendadas
- Usar componentes funcionales con hooks; manejar estado local con `useState`.
- Formatear fechas a `YYYY-MM-DD` antes de enviar (ya implementado).
- Centralizar llamadas HTTP en servicios (preferir axios/fetch consistente).
- Manejar errores mostrando mensajes claros al usuario.
- Reutilizar componentes de formulario; extraer validaciones de UI [POR COMPLETAR].

## Estilos y UX
- Bootstrap/React-Bootstrap para layout y controles.
- Asegurar etiquetado accesible (`aria-*`) en inputs y botones.
- Validar tipos de archivo en cliente para `/upload` antes de enviar.

## Routing
- `react-router-dom` está instalado; definir rutas (ej. `/add-candidate`, `/dashboard`) [POR COMPLETAR].

## Tests
- Testing Library disponible vía CRA; añadir pruebas de formularios y servicios HTTP [POR COMPLETAR].

## Componentes y Patrones
- **Componentes**: SPA CRA, componentes funcionales (formularios, uploader, dashboard), servicios HTTP (fetch/axios), estilos con Bootstrap.
- **Arquitectura**: estructura plana de componentes; servicios separan llamadas; sin state management global.
- **Principios**: KISS; DRY parcial (servicio HTTP). Mejorar SRP con separación de validación UI. Añadir accesibilidad ARIA.
- **Patrones**: Contenedores simples + servicios; no hay hooks personalizados ni store; [PLACEHOLDER] para patrones de routing/protected routes.

### Ejemplos de código
Formulario con formateo de fechas y envío:
```
const handleSubmit = async (e) => {
  e.preventDefault();
  const candidateData = {
    ...candidate,
    cv: candidate.cv ? { filePath: candidate.cv.filePath, fileType: candidate.cv.fileType } : null,
    educations: candidate.educations.map(education => ({
      ...education,
      startDate: education.startDate ? education.startDate.toISOString().slice(0, 10) : '',
      endDate: education.endDate ? education.endDate.toISOString().slice(0, 10) : ''
    }))
  };
  await fetch('http://localhost:3010/candidates', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(candidateData) });
};
```

Uploader (axios/fetch) con Multer backend:
```
const handleFileUpload = async () => {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch('http://localhost:3010/upload', { method: 'POST', body: formData });
  const fileData = await res.json();
  onUpload(fileData);
};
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
- **Componentes**: rutas `/candidates` y `/upload`, controller `candidateController`, servicios `candidateService` y `fileUploadService`, validator, middleware Multer.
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

```markdown
Puntos clave: no tests implementados aunque Jest está configurado backend/CRA; necesidad de pruebas unitarias de servicios/validadores, integración de API y E2E; cobertura objetivo sugerida.

# Pensamiento previo
- Revisar toolchain: Jest/ts-jest en backend, Testing Library en frontend.
- Componentes a cubrir: validator, candidateService, fileUpload, controllers, React forms.
- Principios: TDD deseable; DRY en fixtures/seed.
- Patrones: pirámide de tests (unit > integración > E2E).

# Estrategia y Metodología de Testing

## Estado Actual
- Backend: Jest y ts-jest instalados, sin tests visibles en `backend/src`.
- Frontend: CRA incluye Testing Library, sin tests añadidos.
- Seed y API manualmente verificables (`/candidates`, `/upload`).

## Recomendación por Niveles
- **Unitarias**: validator (`validateCandidateData`), servicios (`candidateService.addCandidate` con mocks Prisma), modelos (manejo de errores Prisma).
- **Integración API**: endpoints `/candidates` y `/upload` usando supertest + sqlite in-memory o test DB.
- **E2E**: flujos FE->BE (llenar formulario, subir CV) con Playwright/Cypress [POR COMPLETAR].

## Cobertura Objetivo
- Mínimo 70% backend servicios/validadores.
- Casos críticos: duplicado de email, fechas inválidas, MIME inválido en upload.

## Ejemplos Representativos
- Test unitario (backend): [PLACEHOLDER ejemplo Jest para validar email].
- Test integración: [PLACEHOLDER supertest POST /candidates con payload válido].
- Test frontend: [PLACEHOLDER React Testing Library para `AddCandidateForm`].

## Datos de Prueba
- Usar `prisma/seed.ts` para base conocida en entornos locales.
- Limpiar base entre tests (transactions o test DB).

## Componentes y Patrones
- **Componentes**: validator, servicios, controladores, modelos/Prisma, endpoints `/candidates` y `/upload`, componentes React y servicios HTTP.
- **Arquitectura de pruebas**: propuesta de pirámide (unit → integración → E2E).
- **Principios**: DRY en fixtures; aislación de tests; SRP en pruebas unitarias; asegurar repetibilidad.
- **Patrones**: Test doubles/mocks para Prisma y Multer; supertest para integración; Testing Library para UI; [PLACEHOLDER] para E2E con Playwright/Cypress.

### Ejemplos de código (placeholders)
- Unit test validator (Jest):
```ts
test('rejects invalid email', () => {
  expect(() => validateCandidateData({ firstName: 'A', lastName: 'B', email: 'bad', phone: '612345678' }))
    .toThrow('Invalid email');
});
```
- Integración con supertest:
```ts
await request(app)
  .post('/candidates')
  .send({ firstName: 'John', lastName: 'Doe', email: 'john@x.com', phone: '612345678' })
  .expect(201);
```
- Frontend RTL:
```ts
render(<AddCandidateForm />);
fireEvent.change(screen.getByLabelText(/Nombre/i), { target: { value: 'John' } });
```



```

Actualicé la documentación para mostrar fragmentos de código reales (no solo nombres) en las secciones de componentes, patrones y ejemplos:

- `ARCHITECTURE.md`: añadí ejemplos de rutas, servicio, validador y modelo (Prisma).
- `BACKEND_STANDARDS.md`: ejemplos de ruta/controlador, servicio, validador, upload Multer y repositorio Prisma.
- `FRONTEND_STANDARDS.md`: ejemplos de envío de formulario con formateo de fechas y uploader.
- `DATA_MODEL.md`: ejemplos de métodos `save` en Candidate y Resume.
- `API_SPEC.md`: ejemplos de ruta/controlador GET y endpoint de upload con Multer.
- `TESTING.md`: ejemplos (placeholders con código) para unit, integración y RTL.

Si quieres más fragmentos de frontend (p.ej. `FileUploader` completo) o del seed de Prisma, los añadimos.

