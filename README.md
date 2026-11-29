# FormAI Mobile App

Aplicación iOS y Android para clientes de gimnasios que entrenan con una rutina asignada. Es un proyecto Expo SDK 58 con flujo administrado (managed workflow), React Native 0.88.1, React 19.3.0, TypeScript y Tailwind CSS 4.3.3 mediante Uniwind 1.12.0. Las carpetas nativas `ios/` y `android/` se generan con `npx expo prebuild` y no se versionan.

Las ramas `feature/mobile-auth` y `feature/mobile-training-flow` ya fueron integradas en `develop`. La app conecta los flujos con el backend real bajo `/api`; las pantallas actuales no usan datos simulados.

## Funciones disponibles

- Bienvenida, activación con código del entrenador, consentimiento, inicio y cierre de sesión.
- Recuperación de contraseña mediante un enlace que abre la app.
- Pestaña **Hoy**: rutina vigente, día de descanso o sesión programada; registro y corrección de series; confirmación de sesión completa o parcial; resumen final.
- Detalle de la rutina vigente y de cada día prescrito, con cargas y descansos personalizados por el entrenador. Tarjeta “Nota de tu entrenador” cuando la asignación contiene una nota.
- Pestaña **Escanear**: cámara o galería JPEG, reconocimiento, top 3 incierto, selección manual y corrección; accesos desde Hoy y Mi rutina. Guías publicadas con video, pasos supervisados, errores comunes y registro de vista al abrir. Las máquinas vinculadas muestran “En tu rutina”; solo las de la sesión de hoy ofrecen “Registrar ejecución”.
- Pestaña **Progreso**: historial paginado, filtro por rango de fechas y detalle de cada sesión.
- Pestaña **Perfil**: nombre y correo del backend, rutina vigente, recordatorios locales y cierre de sesión confirmado.
- **Recordatorios**: recordatorios push que envía la API (el teléfono se registra al iniciar sesión con su token de Expo y se da de baja al cerrarla) y recordatorios locales on-device (toggle, hora del aviso y preview; preferencias en AsyncStorage) con `expo-notifications`.
- Renovación compartida de sesión: ante el primer HTTP 401 o 403 de una solicitud autenticada, se renuevan las cookies y se reintenta una vez. Si falla la renovación, la app abre Inicio de sesión y explica que la sesión expiró. Un 403 después del reintento sigue siendo una respuesta de acceso denegado.

El reconocimiento envía multipart `photo` con `reuseAuthorized=false`; no autoriza conservar la foto para entrenamiento. Comparte cookies, refresh y `X-Client-Timezone` con las llamadas JSON. Si la cámara está denegada o el modelo no está disponible (503), puedes elegir del catálogo.

## User Stories Coverage

| Historias | Cobertura móvil |
|---|---|
| US-002, US-004, US-005, US-035 | Acceso, activación, recuperación y cambio de entrenador |
| US-012, US-013, US-014, US-015 | Rutina vigente, series, cierre y consulta del historial |
| US-018, US-036 | Gráficos de progreso y perfil del cliente |
| US-037, US-038 | Carga y descanso personalizados desde la API; nota condicional en la rutina |

Validación local (2026-11-28), tras la migración a Expo: `npm run doctor` (20/20), `npm run typecheck`, `npm run lint` y `npm test` (253 pruebas en 32 suites). Verificada en Expo Go (simulador de iOS 27, iPhone 18 Pro) contra la API local: inicio de sesión de cliente; Escanear con una foto de la galería reconocida como “Prensa de pierna 45°” con 97 %; guía abierta y animación MP4 reproducida. La verificación en Android tras la migración no está registrada.

## Arquitectura

```text
App → Navigation → Screens → Components
                         │
                         ▼
                       Hooks → Services → Backend /api
```

`src/components/ui` contiene los primitivos del design system; `src/components/layout` contiene los contenedores y la navegación propios de mobile. Las pantallas componen componentes y consumen hooks; los hooks manejan estado y llaman a services; solo los services usan `apiClient`. `src/context` comparte la sesión y el perfil entre pantallas. Cada capa tiene un `README.md` con sus reglas. `src/tokens.css` es compartido byte por byte con la app web y no se debe cambiar solo en este repositorio.

## Desarrollo con formai-api local

Requisitos: Node.js ≥ 22.11.0. Para probar en un iPhone, instala Expo Go desde la App Store. Para un dev build necesitas Xcode y CocoaPods (iOS), o Android Studio y JDK 17 (Android). Instala las dependencias con `npm install`. La API debe estar activa en el puerto 8080 y atender `/api`.

Configura **`JWT_COOKIE_SECURE=false` al iniciar formai-api local** (el valor predeterminado del backend es `true`). Los almacenes de cookies nativos de iOS y Android descartan las cookies `Secure` sobre HTTP; un inicio de sesión puede responder 200 y aun así no conservar la sesión. Navegadores y `curl` tratan `localhost` como seguro, por eso la web puede funcionar con la misma configuración. En producción, conserva `JWT_COOKIE_SECURE=true` y usa HTTPS.

La URL de la API se lee de `EXPO_PUBLIC_API_URL` al incorporarse al bundle. Déjala vacía en desarrollo: [`src/services/config.ts`](src/services/config.ts) calcula `http://<IP del Mac que ejecuta Metro>:8080/api/v1` a partir del host de Expo, así que un teléfono en la misma red Wi-Fi alcanza la API sin configuración. Crea `.env` a partir de [`.env.example`](.env.example); `.env` no se versiona. Tras cambiarlo, reinicia Metro con `npx expo start --clear`. En producción, usa un endpoint HTTPS.

```bash
npm install
npx expo start      # Metro y código QR para Expo Go
npm run ios         # dev build en el simulador de iOS (expo run:ios)
npm run android     # dev build en el emulador o teléfono Android (expo run:android)
npm run typecheck
npm run lint
npm run doctor      # expo-doctor
npm test -- --watchman=false
```

`npm run ios` y `npm run android` generan la carpeta nativa si falta. `ios/` y `android/` están en `.gitignore`: no las edites a mano y, para regenerarlas, usa `npx expo prebuild`. La configuración nativa vive en `app.json` (bloque `expo` y plugins): `expo-font` con los 5 TTF, `expo-image-picker` con permisos de cámara y biblioteca en español, `expo-notifications`, `expo-video`, `expo-status-bar`, datetimepicker y `expo-asset`.

Módulos de reconocimiento y medios: `expo-image-picker` y `expo-image-manipulator` re-codifican cada foto a JPEG de hasta 1600 px, porque el iPhone entrega HEIC o PNG; `expo-video` reproduce las guías con `useVideoPlayer` y `VideoView`. Las fuentes se cargan en tiempo de ejecución con `useFonts` de `expo-font` en `App.tsx`. “Permitir cámara” abre Ajustes si el permiso fue denegado; al volver, toca “Tomar foto”. La captura usa la cámara nativa y el marco inicial es una ayuda de encuadre, no una vista previa en vivo.

Los DTO siguen la sección “Exact JSON resources” del brief: la guía aporta video e instrucciones revisadas; el nombre y grupo muscular vienen de `GET /recognizable-machines`. Los videos relativos se resuelven desde el origen de la API, sin `/api/v1`. Los `machineId` de las prescripciones admiten null y ausencia para conservar compatibilidad con respuestas anteriores.

Los archivos de prueba viven en `__tests__/`; Jest simula los módulos nativos necesarios y no requiere red. CI (`.github/workflows/ci.yml`) ejecuta con Node 22 `npm ci`, `npm run lint`, `npm run typecheck` y `npm test`.

## Ejecutar en un iPhone con Expo Go

1. Instala Expo Go desde la App Store en el iPhone.
2. Conecta el Mac y el iPhone a la misma red Wi-Fi.
3. En `formai-api`, levanta la base de datos y la API:

   ```bash
   docker compose up -d
   JWT_COOKIE_SECURE=false mvn spring-boot:run
   ```

4. En `formai-mobile-app`, instala dependencias e inicia Metro:

   ```bash
   npm install
   npx expo start
   ```

5. Escanea el código QR con la cámara del iPhone; la app se abre en Expo Go.
6. Inicia sesión con el cliente de demostración que imprime `formai-api/scripts/demo/demo-setup.sh`.

Las notificaciones push funcionan en Expo Go para iOS: el proyecto EAS `@gonzaloqu3dena/formai` aporta el `projectId` de `app.json` y la app pide permiso al iniciar sesión. En Android, Expo Go ya no recibe push remotas (SDK 53+); allí se necesita una development build, y los recordatorios locales funcionan igual. En iOS, Expo Go no tiene lector de QR propio: usa la cámara del sistema o "Enter URL manually" con `exp://<IP del Mac>:8081`. Si el inicio de sesión responde 200 pero la sesión no se conserva, revisa `JWT_COOKIE_SECURE=false`.

## Ejecutar en un teléfono Android físico

Conecta el teléfono a la misma red Wi-Fi que la Mac y permite el puerto 8080 en el firewall de macOS. Comprueba que formai-api escuche en la red local, no solo en `127.0.0.1`, y ejecútala con `JWT_COOKIE_SECURE=false`. Con `EXPO_PUBLIC_API_URL` vacía, la app usa la IP del Mac que ejecuta Metro; si la detección falla, escribe la IP LAN en `.env` (por ejemplo, `EXPO_PUBLIC_API_URL=http://192.168.1.20:8080/api/v1`).

Con la depuración USB habilitada y el teléfono conectado, instala el dev build en otra terminal:

```bash
npm run android
```

Como alternativa por USB, ejecuta `adb reverse tcp:8080 tcp:8080`, coloca `EXPO_PUBLIC_API_URL=http://localhost:8080/api/v1` en `.env` y reinicia Metro. El reenvío requiere que el teléfono siga conectado por USB; para Wi-Fi usa la IP LAN.

La configuración de release (firma, endpoint HTTPS y variables privadas) no está documentada en este README tras la migración a Expo; defínela antes de distribuir una compilación.

## Enlace de recuperación de contraseña

El correo contiene `…/password-reset?token=…`. [`src/navigation/linking.ts`](src/navigation/linking.ts) acepta `formai://password-reset?token=…` y `https://formai.app/password-reset?token=…` y abre **Nueva contraseña**. En Expo Go, la navegación también reconoce la URL que devuelve `Linking.createURL('/')` (esquema `exp://`). Para probar el esquema `formai://` usa un dev build (`npm run ios` o `npm run android`) con el comando correspondiente:

```bash
xcrun simctl openurl booted 'formai://password-reset?token=<token>'
adb shell am start -a android.intent.action.VIEW -d 'formai://password-reset?token=<token>'
```

El enlace HTTPS requiere la asociación de dominio de iOS y `/.well-known/assetlinks.json` en Android para abrir directamente la app. Si el backend local genera un enlace web, copia el token y usa el esquema `formai://` para probar el flujo en el simulador o emulador.
