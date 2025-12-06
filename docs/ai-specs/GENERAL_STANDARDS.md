Puntos clave: principios de calidad, formato de commits, criterios de merge, linters y estilo compartido.

# Pensamiento previo
- Necesitamos principios transversales: SOLID parcial, DRY, KISS.
- Componentes: backend/ frontend comparten convención de commits y lint.
- Patrones: versionado semántico y checklist de calidad.

# Estándares Generales de Desarrollo

## Principios
- Simplicidad y legibilidad primero.
- Validar entradas en límites (API y cliente).
- Evitar duplicación; reutilizar servicios/validadores.
- Manejo explícito de errores y mensajes claros.

## Linters y Formato
- Backend: ESLint + Prettier (`npm run lint` [PLACEHOLDER script]) — integrar en CI.
- Frontend: ESLint de CRA; mantener reglas por defecto.

## Commits y Branches
- Formato recomendado: `type(scope): mensaje` (`feat`, `fix`, `chore`, `docs`, `refactor`, `test`).
- Referenciar issue/ticket si aplica.

## Calidad antes de Merge
- Lint y tests verdes.
- Migraciones aplicadas y descritas.
- Evidencia manual de endpoints afectados (curl/postman) o tests automáticos.
- Documentación actualizada.

## Dependencias
- Revisar vulnerabilidades (`npm audit`) y actualizar de forma controlada.
- Bloquear versiones mayores en producción hasta validar compatibilidad.

## Componentes y Patrones
- **Componentes**: repos backend/frontend, linters, pipelines propuestos, convención de commits.
- **Principios**: DRY, KISS; aplicar SRP y SOLID donde proceda; fomentar tests antes de merge.
- **Patrones**: Convencional commits (`type(scope): msg)`), control de calidad previo a merge (lint+tests), versionado por tags; [PLACEHOLDER] para política formal de releases.


