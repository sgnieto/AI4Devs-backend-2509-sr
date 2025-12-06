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


