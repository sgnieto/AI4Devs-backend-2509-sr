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


