# Guía de contribución

## Configuración del entorno de desarrollo

### Requisitos
- Node.js 18 o superior
- npm 9+
- Expo CLI: `npm install -g expo`
- Firebase CLI: `npm install -g firebase-tools`
- Expo Go en el móvil (para testing rápido)

### Primer setup
```bash
# 1. Clonar
git clone https://github.com/TU_USUARIO/safesport.git
cd safesport

# 2. Instalar dependencias
npm install
cd functions && npm install && cd ..

# 3. Configurar entorno
cp .env.example .env
# Edita .env con tus credenciales Firebase

# 4. Arrancar emuladores Firebase (opcional, para desarrollo offline)
firebase emulators:start

# 5. Arrancar la app
npx expo start
```

---

## Convenciones de código

### Commits (Conventional Commits)

```
feat: nueva funcionalidad
fix: corrección de bug
docs: cambios en documentación
style: formato, sin cambio de lógica
refactor: refactorización sin cambio de comportamiento
test: añadir o corregir tests
chore: tareas de mantenimiento (deps, config)
```

Ejemplos:
```
feat: añadir selector de duración de actividad
fix: corregir posición del botón SOS en Android
docs: actualizar instrucciones de Firebase setup
refactor: extraer lógica de haversine a utils/geo.ts
```

### Ramas

```
main          → producción estable
develop       → integración de features
feature/xxx   → nueva funcionalidad
fix/xxx       → corrección de bug
```

### Flujo de trabajo

```bash
# Crear rama desde develop
git checkout develop
git pull origin develop
git checkout -b feature/mi-funcionalidad

# Desarrollar...

# Commit
git add .
git commit -m "feat: descripción clara de lo que hace"

# Push
git push origin feature/mi-funcionalidad

# Abrir Pull Request hacia develop
```

---

## Estructura de archivos

Al añadir una nueva pantalla:

```
src/screens/MiNuevaPantalla.tsx      # Componente principal
src/screens/MiNuevaPantalla.test.tsx # Tests (si aplica)
```

Al añadir un nuevo servicio:

```
src/services/miServicio.ts           # Lógica de negocio y Firebase
```

Al añadir una nueva Cloud Function:

```
functions/src/index.ts               # Añadir el nuevo trigger aquí
```

---

## Tests

```bash
# Ejecutar todos los tests
npm test

# Tests en modo watch
npm test -- --watch

# Coverage
npm test -- --coverage
```

---

## Checklist antes de abrir un PR

- [ ] El código compila sin errores (`npm run type-check`)
- [ ] No hay errores de lint (`npm run lint`)
- [ ] Los tests pasan (`npm test`)
- [ ] Las variables sensibles NO están hardcodeadas (usar `.env`)
- [ ] No se han subido `google-services.json` ni `GoogleService-Info.plist`
- [ ] El PR tiene una descripción clara de los cambios
