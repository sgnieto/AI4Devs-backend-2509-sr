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


