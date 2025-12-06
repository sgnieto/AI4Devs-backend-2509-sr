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


