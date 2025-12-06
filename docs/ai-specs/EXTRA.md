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


