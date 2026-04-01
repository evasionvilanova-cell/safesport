# Configuración de Firebase

## 1. Crear proyecto Firebase

1. Ve a [console.firebase.google.com](https://console.firebase.google.com)
2. Crea un nuevo proyecto → nombre: `safesport`
3. Desactiva Google Analytics (opcional para MVP)

---

## 2. Activar Authentication

1. Firebase Console → **Authentication** → **Comenzar**
2. Pestaña **Sign-in method** → Activar:
   - **Email/Password** → Habilitar
   - **Google** → Habilitar → añade tu email de soporte

---

## 3. Activar Firestore

1. Firebase Console → **Firestore Database** → **Crear base de datos**
2. Selecciona **Modo de producción**
3. Región: `europe-west1` (Bélgica, más cercana a España)
4. Despliega las reglas de seguridad:

```bash
firebase deploy --only firestore:rules
```

---

## 4. Configurar la app iOS

1. Firebase Console → Configuración del proyecto → **Añadir app** → iOS
2. Bundle ID: `com.safesport.app`
3. Descarga `GoogleService-Info.plist`
4. Colócalo en la raíz del proyecto (ya está en `.gitignore`, no se sube al repo)

---

## 5. Configurar la app Android

1. Firebase Console → Configuración del proyecto → **Añadir app** → Android
2. Package name: `com.safesport.app`
3. Descarga `google-services.json`
4. Colócalo en la raíz del proyecto (ya está en `.gitignore`)

---

## 6. Variables de entorno

Copia `.env.example` a `.env` y rellena los valores:

```bash
cp .env.example .env
```

Los valores de Firebase los encuentras en:
**Firebase Console → Configuración del proyecto → General → Tus apps → SDK configuration**

```
EXPO_PUBLIC_FIREBASE_API_KEY=AIza...
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=safesport.firebaseapp.com
EXPO_PUBLIC_FIREBASE_PROJECT_ID=safesport
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=safesport.appspot.com
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
EXPO_PUBLIC_FIREBASE_APP_ID=1:123...
```

---

## 7. Configurar Cloud Functions

Las funciones necesitan variables de entorno en el servidor:

```bash
cd functions

# Configurar variables de entorno de Firebase Functions
firebase functions:secrets:set SENDGRID_API_KEY
firebase functions:secrets:set TWILIO_ACCOUNT_SID
firebase functions:secrets:set TWILIO_AUTH_TOKEN
```

O usando el archivo `.env.local` dentro de `/functions` (solo para desarrollo local):

```
SENDGRID_API_KEY=SG.xxxx
SENDGRID_FROM_EMAIL=noreply@safesport.app
SENDGRID_FROM_NAME=SafeSport
TWILIO_ACCOUNT_SID=ACxxxx
TWILIO_AUTH_TOKEN=xxxx
TWILIO_WHATSAPP_FROM=whatsapp:+14155238886
TRACKING_BASE_URL=https://safesport.app/track
```

---

## 8. Deploy completo

```bash
# Instalar dependencias de funciones
cd functions && npm install && cd ..

# Compilar TypeScript de funciones
cd functions && npm run build && cd ..

# Deploy de todo
firebase deploy
```

O por partes:

```bash
firebase deploy --only firestore:rules    # Solo reglas Firestore
firebase deploy --only firestore:indexes  # Solo índices
firebase deploy --only functions          # Solo Cloud Functions
```

---

## 9. Emuladores locales (desarrollo)

Para desarrollar sin afectar a producción:

```bash
firebase emulators:start
```

Accede a la UI en: `http://localhost:4000`

---

## 10. Configurar SendGrid

1. Crea cuenta en [sendgrid.com](https://sendgrid.com) (plan gratuito: 100 emails/día)
2. Verifica tu dominio de envío o usa el email de prueba
3. Genera una API Key con permiso `Mail Send`
4. Configura el secreto en Firebase Functions (paso 7)

---

## 11. Configurar Twilio WhatsApp

1. Crea cuenta en [twilio.com](https://twilio.com)
2. Activa el Sandbox de WhatsApp:
   - Console → Messaging → Try it out → Send a WhatsApp message
3. Para producción, solicita acceso a la API oficial de WhatsApp Business
4. Configura `TWILIO_ACCOUNT_SID` y `TWILIO_AUTH_TOKEN` (paso 7)

> **Nota para MVP**: Puedes omitir Twilio y usar solo emails en una primera versión.
