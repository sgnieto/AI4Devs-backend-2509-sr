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


