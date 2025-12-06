Puntos clave: plantilla de endpoint con placeholders para completar.

# Pensamiento previo
- Plantilla debe capturar componentes: controller, service, validator, repo.
- Principios: claridad y consistencia; DRY reutilizando formato.
- Patrones: Service Layer + DTO.

# Ejemplo de Documento de API (Plantilla)

- **Endpoint**: [PLACEHOLDER ruta]
- **Método**: [PLACEHOLDER GET/POST...]
- **Descripción**: [PLACEHOLDER descripción breve]
- **Request**:
  - Headers: `[PLACEHOLDER]`
  - Body: `[PLACEHOLDER JSON schema]`
- **Response 200**:
  - Ejemplo:
```json
[PLACEHOLDER payload de respuesta]
```
- **Errores**:
  - 400: `[PLACEHOLDER motivo]`
  - 401: `[PLACEHOLDER auth requerida]`
  - 500: `[PLACEHOLDER error interno]`

## Componentes y Patrones
- **Componentes**: endpoint→ruta→controller→service→repo/ORM→DB; validator/DTO para entrada.
- **Principios**: KISS; DRY en estructura; SOLID aplicable separando responsabilidades.
- **Patrones**: Service Layer, Repository, DTO/Validator; [PLACEHOLDER ejemplo] si no existe implementación.


