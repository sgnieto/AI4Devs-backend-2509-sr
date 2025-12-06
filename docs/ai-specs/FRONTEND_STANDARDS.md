Puntos clave: CRA con React, componentes funcionales, manejo de formularios y fechas, consumo de API fetch/axios, estilos Bootstrap, futuros estándares de accesibilidad y routing.

# Pensamiento previo
- Frontend actual es simple: componentes de formulario y dashboard, servicios fetch/axios.
- Componentes: AddCandidateForm, FileUploader, RecruiterDashboard; servicios en `services/candidateService.js`.
- Principios: KISS; DRY limitado; falta pruebas y routing real.
- Patrones: Composición de componentes, servicio HTTP separado.

# Estándares de Frontend (React)

## Stack y Organización
- CRA con TypeScript/JS mixto.
- Componentes actuales: `AddCandidateForm`, `FileUploader`, `RecruiterDashboard`.
- Servicios API en `src/services/candidateService.js`.

## Prácticas Recomendadas
- Usar componentes funcionales con hooks; manejar estado local con `useState`.
- Formatear fechas a `YYYY-MM-DD` antes de enviar (ya implementado).
- Centralizar llamadas HTTP en servicios (preferir axios/fetch consistente).
- Manejar errores mostrando mensajes claros al usuario.
- Reutilizar componentes de formulario; extraer validaciones de UI [POR COMPLETAR].

## Estilos y UX
- Bootstrap/React-Bootstrap para layout y controles.
- Asegurar etiquetado accesible (`aria-*`) en inputs y botones.
- Validar tipos de archivo en cliente para `/upload` antes de enviar.

## Routing
- `react-router-dom` está instalado; definir rutas (ej. `/add-candidate`, `/dashboard`) [POR COMPLETAR].

## Tests
- Testing Library disponible vía CRA; añadir pruebas de formularios y servicios HTTP [POR COMPLETAR].

## Componentes y Patrones
- **Componentes**: SPA CRA, componentes funcionales (formularios, uploader, dashboard), servicios HTTP (fetch/axios), estilos con Bootstrap.
- **Arquitectura**: estructura plana de componentes; servicios separan llamadas; sin state management global.
- **Principios**: KISS; DRY parcial (servicio HTTP). Mejorar SRP con separación de validación UI. Añadir accesibilidad ARIA.
- **Patrones**: Contenedores simples + servicios; no hay hooks personalizados ni store; [PLACEHOLDER] para patrones de routing/protected routes.

### Ejemplos de código
Formulario con formateo de fechas y envío:
```
const handleSubmit = async (e) => {
  e.preventDefault();
  const candidateData = {
    ...candidate,
    cv: candidate.cv ? { filePath: candidate.cv.filePath, fileType: candidate.cv.fileType } : null,
    educations: candidate.educations.map(education => ({
      ...education,
      startDate: education.startDate ? education.startDate.toISOString().slice(0, 10) : '',
      endDate: education.endDate ? education.endDate.toISOString().slice(0, 10) : ''
    }))
  };
  await fetch('http://localhost:3010/candidates', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(candidateData) });
};
```

Uploader (axios/fetch) con Multer backend:
```
const handleFileUpload = async () => {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch('http://localhost:3010/upload', { method: 'POST', body: formData });
  const fileData = await res.json();
  onUpload(fileData);
};
```


