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


