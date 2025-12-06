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


