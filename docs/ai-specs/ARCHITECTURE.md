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


