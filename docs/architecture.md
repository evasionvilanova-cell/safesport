# Arquitectura del sistema

## Visión general

SafeSport es una aplicación React Native (Expo) con backend Firebase. Sigue una arquitectura **cliente-pesado / serverless**: la lógica de negocio crítica (generación de tokens, envío de notificaciones, expiración de sesiones) vive en Cloud Functions, mientras que el cliente gestiona el estado local y el GPS.

---

## Capas del sistema

```
┌──────────────────────────────────────────────────────────────────┐
│                      CLIENTE (React Native)                      │
│                                                                  │
│  Screens       Navigation     Hooks        Store                 │
│  ─────────     ──────────     ──────       ──────                │
│  Welcome       RootNav        useAuth      authStore             │
│  Login         AuthNav        useLocation  activityStore         │
│  Home          AppNav         useActivity                        │
│  Activity                                                        │
│  SOSModal                                                        │
│  Contacts                                                        │
│                                                                  │
│  Services                                                        │
│  ────────                                                        │
│  auth.ts       contacts.ts    activity.ts   location.ts          │
└──────────────────────┬───────────────────────────────────────────┘
                       │ Firebase SDK (Realtime listeners)
┌──────────────────────▼───────────────────────────────────────────┐
│                    FIREBASE BACKEND                              │
│                                                                  │
│  Auth            Firestore          Cloud Functions              │
│  ────            ─────────          ────────────────             │
│  Email/Pass      users/             onSessionCreate              │
│  Google OAuth    users/contacts     onSOSActivated               │
│  Token persist   sessions/          expireOldSessions            │
│                                                                  │
│  FCM (Push notifications)                                        │
└──────────────────────┬───────────────────────────────────────────┘
                       │ API calls
┌──────────────────────▼───────────────────────────────────────────┐
│               SERVICIOS EXTERNOS                                 │
│                                                                  │
│  SendGrid (email)          Twilio (WhatsApp)                     │
└──────────────────────────────────────────────────────────────────┘
```

---

## Modelo de datos

### Colección `users`

```
users/{uid}
  name:            string
  email:           string
  createdAt:       Timestamp
  activeSessionId: string | null
  fcmToken:        string | null    (para push notifications)
```

### Subcolección `users/{uid}/contacts`

```
contacts/{contactId}
  name:            string
  email:           string
  phone:           string           (formato E.164: +34600000000)
  notifyOnStart:   boolean
  notifyOnSOS:     boolean
  createdAt:       Timestamp
```

### Colección `sessions`

```
sessions/{sessionId}
  userId:          string           (ref a users/{uid})
  trackingToken:   string           (nanoid 16 chars, generado por CF)
  status:          'active' | 'ended' | 'sos'
  startedAt:       Timestamp
  expiresAt:       Timestamp | null (null = sin límite)
  endedAt:         Timestamp | null
  sosActivatedAt:  Timestamp | null
  currentPosition: GeoPoint | null  (posición más reciente)
  route:           GeoPoint[]       (array histórico de posiciones)
  lastUpdatedAt:   Timestamp
```

---

## Flujo de datos del tracking

```
App (expo-location)
  │
  │ cada 3s (foreground) / 10s (background)
  ▼
Firebase SDK
  │
  │ db.collection('sessions').doc(id).update({ currentPosition, route })
  ▼
Cloud Firestore
  │
  │ onSnapshot listener (tiempo real)
  ▼
Página web de tracking (Next.js)
  │
  │ actualiza marcador en Mapbox GL JS
  ▼
Observador en el navegador (sin latencia perceptible)
```

---

## Seguridad

### Autenticación
- Firebase Auth gestiona tokens JWT automáticamente
- Persistencia de sesión con `expo-secure-store` (keychain iOS / keystore Android)
- Google OAuth con `@react-native-google-signin`

### Firestore Security Rules
```
users/{uid}       → solo el propietario (auth.uid == userId)
users/contacts    → solo el propietario
sessions          → propietario o lectura pública con token válido y status=active
```

### Token de tracking
- Generado con `nanoid(16)` → 16 caracteres alfanuméricos = 2^95 combinaciones
- No contiene datos personales ni el UID del usuario
- Válido únicamente mientras `status == 'active'`
- Invalidado inmediatamente al finalizar o expirar la sesión

### GPS Background
- Requiere permiso explícito del usuario (`ACCESS_BACKGROUND_LOCATION`)
- Notificación persistente visible mientras la sesión está activa (requerimiento de iOS/Android)
- GPS se detiene automáticamente al finalizar la actividad

---

## Optimización de batería

| Escenario | Intervalo GPS | Precisión |
|---|---|---|
| App en primer plano | 3 segundos | Alta |
| App en background | 10 segundos | Alta |
| Distancia mínima de update | 5 metros | — |
| Background + distancia mínima | 20 metros | — |

Estrategia: si el usuario no se mueve (parado más de 30s), el intervalo se aumenta automáticamente a 30s.

---

## Escalabilidad

- **Firestore**: escala automáticamente hasta millones de usuarios
- **Cloud Functions**: serverless, escala según demanda
- **Límites actuales del plan gratuito (Spark)**:
  - Firestore: 50K lecturas/día, 20K escrituras/día
  - Functions: 2M invocaciones/mes
  - Para producción se recomienda el plan **Blaze** (pay-as-you-go)

---

## Página web de tracking (fuera de este repo)

La página pública `https://safesport.app/track/{token}` es una web separada recomendada en **Next.js 14** que:

1. Lee el token de la URL
2. Busca la sesión en Firestore con el token
3. Valida que `status == 'active'`
4. Suscribe un listener `onSnapshot` a la sesión
5. Renderiza el mapa con Mapbox GL JS
6. Actualiza el marcador en cada update de Firestore

No requiere autenticación del usuario observador.
