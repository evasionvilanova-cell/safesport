# SafeSport 🏃‍♂️

**App de seguridad para actividades al aire libre** — comparte tu ubicación en tiempo real con tus contactos de confianza y activa una alerta SOS en caso de emergencia.

> Running · Ciclismo · Senderismo · Triatlón · Montaña

---

## ¿Qué hace la app?

1. **Inicia tu actividad** → se genera un enlace único de seguimiento
2. **Tus contactos reciben** el enlace por email y WhatsApp automáticamente
3. **Ellos ven tu ruta** en tiempo real desde cualquier navegador, sin instalar nada
4. **Si hay emergencia** → pulsa SOS y todos reciben tu ubicación exacta al instante

---

## Stack tecnológico

| Capa | Tecnología | Motivo |
|---|---|---|
| App móvil | React Native + Expo (SDK 51) | iOS + Android desde un único código |
| Navegación | React Navigation v6 | Stack + Tab + Modal |
| Estado global | Zustand | Ligero, sin boilerplate |
| Autenticación | Firebase Auth | Email/password + Google OAuth |
| Base de datos | Cloud Firestore | Tiempo real con `onSnapshot` |
| Backend logic | Firebase Cloud Functions | Tokens, notificaciones, expiración |
| GPS | expo-location | Foreground + background tracking |
| Mapas | react-native-maps | Google Maps / Apple Maps nativo |
| Email | SendGrid API | Emails transaccionales |
| WhatsApp | Twilio API | Mensajes automatizados |
| Push | Firebase Cloud Messaging | Alertas en dispositivo |

---

## Arquitectura del sistema

```
┌─────────────────────────────────────────────────────┐
│                   App móvil (Expo)                  │
│  Auth → Home → Actividad → Mapa GPS → SOS Modal     │
└───────────────────┬─────────────────────────────────┘
                    │ Firebase SDK
        ┌───────────▼───────────┐
        │   Cloud Firestore     │  ← onSnapshot (tiempo real)
        │   Firebase Auth       │
        │   Cloud Functions     │  ← triggers y scheduled jobs
        └───────────┬───────────┘
                    │
        ┌───────────▼───────────┐
        │  SendGrid  │  Twilio  │  ← Email + WhatsApp
        └───────────────────────┘

Página pública de tracking (sin auth):
  https://safesport.app/track/{token}
  → Next.js / Web estática con Mapbox GL JS
  → Lee Firestore con token efímero
```

### Colecciones de Firestore

```
users/{uid}
  ├── name: string
  ├── email: string
  ├── createdAt: timestamp
  └── activeSessionId: string | null

users/{uid}/contacts/{cid}
  ├── name: string
  ├── email: string
  ├── phone: string
  ├── notifyOnStart: boolean
  └── notifyOnSOS: boolean

sessions/{sessionId}
  ├── userId: string
  ├── trackingToken: string       ← token opaco (nanoid)
  ├── status: 'active'|'ended'|'sos'
  ├── startedAt: timestamp
  ├── expiresAt: timestamp
  ├── currentPosition: GeoPoint
  └── route: GeoPoint[]          ← array de coordenadas
```

---

## Pantallas

| # | Pantalla | Descripción |
|---|---|---|
| 1 | Welcome | Splash + onboarding de 3 slides |
| 2 | Auth | Login / Registro / Google OAuth / Recuperación |
| 3 | Home | Dashboard pre-actividad con checklist |
| 4 | Contacts | CRUD de contactos de emergencia |
| 5 | Activity | Mapa a pantalla completa + HUD + botón SOS |
| 6 | SOS Modal | Confirmación con countdown de 5 segundos |
| 7 | Summary | Resumen post-actividad |

---

## Flujo principal

```
Apertura
  └─► Token guardado? ──Yes──► Home
            │ No
            ▼
        Welcome / Auth
            │
            ▼
        Home (seleccionar duración)
            │
            ▼ [Iniciar actividad]
        Cloud Function: genera sessionId + trackingToken
        Firestore: sessions/{id} status=active
        GPS background: activo
        Email + WhatsApp → contactos
            │
            ▼
        Pantalla de actividad (mapa live)
            │
       ┌────┴────┐
    [SOS]    [Finalizar]
       │           │
       ▼           ▼
   Modal 5s    status=ended
   confirmación  GPS off
       │        enlace expira
       ▼
   status=sos
   Alerta urgente → contactos
```

---

## Instalación y configuración

### Requisitos previos

- Node.js 18+
- Expo CLI: `npm install -g expo`
- Cuenta Firebase con proyecto creado
- Cuenta SendGrid (plan gratuito suficiente para MVP)
- Cuenta Twilio (opcional para WhatsApp)

### 1. Clonar el repositorio

```bash
git clone https://github.com/tu-usuario/safesport.git
cd safesport
npm install
```

### 2. Configurar variables de entorno

```bash
cp .env.example .env
```

Rellena `.env` con tus claves (ver [docs/firebase-setup.md](docs/firebase-setup.md)).

### 3. Configurar Firebase

```bash
npm install -g firebase-tools
firebase login
firebase init
```

Ver instrucciones detalladas en [docs/firebase-setup.md](docs/firebase-setup.md).

### 4. Arrancar en desarrollo

```bash
npx expo start
```

Escanea el QR con Expo Go (Android) o la cámara (iOS).

### 5. Deploy de Cloud Functions

```bash
cd functions
npm install
cd ..
firebase deploy --only functions
```

---

## Estructura de carpetas

```
safesport/
├── src/
│   ├── screens/          # Pantallas de la app
│   ├── components/       # Componentes reutilizables
│   ├── navigation/       # Configuración de navegación
│   ├── hooks/            # Custom hooks (useLocation, useActivity...)
│   ├── services/         # Firebase, SendGrid, Twilio
│   ├── store/            # Estado global (Zustand)
│   ├── utils/            # Funciones auxiliares
│   └── constants/        # Colores, rutas, config
├── functions/            # Firebase Cloud Functions
│   └── src/
├── docs/                 # Documentación técnica
├── assets/               # Imágenes, iconos, fuentes
├── app.json              # Config Expo
├── firebase.json         # Config Firebase
└── .env.example          # Variables de entorno necesarias
```

---

## Seguridad y privacidad

- Los enlaces de tracking son **efímeros** — expiran al finalizar la actividad
- El token no contiene datos personales (nanoid opaco de 16 chars)
- Las Firestore Security Rules solo permiten lectura con token válido y sesión activa
- El GPS background solo se activa durante una sesión en curso
- Los datos de ruta se eliminan automáticamente tras 30 días (Cloud Function scheduled)

---

## Roadmap

- [ ] MVP: Auth + Contactos + Tracking + SOS
- [ ] Historial de actividades
- [ ] Estadísticas (velocidad media, desnivel)
- [ ] Integración con Garmin / Apple Health
- [ ] Modo sin conexión con sincronización posterior
- [ ] Zona segura (alerta si el usuario sale de un área definida)
- [ ] App Watch (Apple Watch / WearOS)

---

## Contribuir

1. Fork del repositorio
2. Crea tu rama: `git checkout -b feature/nueva-funcionalidad`
3. Commit: `git commit -m 'feat: descripción del cambio'`
4. Push: `git push origin feature/nueva-funcionalidad`
5. Abre un Pull Request

Usamos [Conventional Commits](https://www.conventionalcommits.org/).

---

## Licencia

MIT — ver [LICENSE](LICENSE)
