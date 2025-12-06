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


