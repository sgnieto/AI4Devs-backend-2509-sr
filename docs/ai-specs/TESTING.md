Puntos clave: no tests implementados aunque Jest está configurado backend/CRA; necesidad de pruebas unitarias de servicios/validadores, integración de API y E2E; cobertura objetivo sugerida.

# Pensamiento previo
- Revisar toolchain: Jest/ts-jest en backend, Testing Library en frontend.
- Componentes a cubrir: validator, candidateService, fileUpload, controllers, React forms.
- Principios: TDD deseable; DRY en fixtures/seed.
- Patrones: pirámide de tests (unit > integración > E2E).

# Estrategia y Metodología de Testing

## Estado Actual
- Backend: Jest y ts-jest instalados, sin tests visibles en `backend/src`.
- Frontend: CRA incluye Testing Library, sin tests añadidos.
- Seed y API manualmente verificables (`/candidates`, `/upload`).

## Recomendación por Niveles
- **Unitarias**: validator (`validateCandidateData`), servicios (`candidateService.addCandidate` con mocks Prisma), modelos (manejo de errores Prisma).
- **Integración API**: endpoints `/candidates` y `/upload` usando supertest + sqlite in-memory o test DB.
- **E2E**: flujos FE->BE (llenar formulario, subir CV) con Playwright/Cypress [POR COMPLETAR].

## Cobertura Objetivo
- Mínimo 70% backend servicios/validadores.
- Casos críticos: duplicado de email, fechas inválidas, MIME inválido en upload.

## Ejemplos Representativos
- Test unitario (backend): [PLACEHOLDER ejemplo Jest para validar email].
- Test integración: [PLACEHOLDER supertest POST /candidates con payload válido].
- Test frontend: [PLACEHOLDER React Testing Library para `AddCandidateForm`].

## Datos de Prueba
- Usar `prisma/seed.ts` para base conocida en entornos locales.
- Limpiar base entre tests (transactions o test DB).

## Componentes y Patrones
- **Componentes**: validator, servicios, controladores, modelos/Prisma, endpoints `/candidates` y `/upload`, componentes React y servicios HTTP.
- **Arquitectura de pruebas**: propuesta de pirámide (unit → integración → E2E).
- **Principios**: DRY en fixtures; aislación de tests; SRP en pruebas unitarias; asegurar repetibilidad.
- **Patrones**: Test doubles/mocks para Prisma y Multer; supertest para integración; Testing Library para UI; [PLACEHOLDER] para E2E con Playwright/Cypress.

### Ejemplos de código (placeholders)
- Unit test validator (Jest):
```ts
test('rejects invalid email', () => {
  expect(() => validateCandidateData({ firstName: 'A', lastName: 'B', email: 'bad', phone: '612345678' }))
    .toThrow('Invalid email');
});
```
- Integración con supertest:
```ts
await request(app)
  .post('/candidates')
  .send({ firstName: 'John', lastName: 'Doe', email: 'john@x.com', phone: '612345678' })
  .expect(201);
```
- Frontend RTL:
```ts
render(<AddCandidateForm />);
fireEvent.change(screen.getByLabelText(/Nombre/i), { target: { value: 'John' } });
```


