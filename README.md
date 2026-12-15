# Clara — Entiende antes de actuar

> *"Saca una foto al mensaje o papel que no entiendes: Clara detecta señales de estafa y te dice primero qué hacer, en voz alta y sin guardar tus datos."*

**Clara** es una aplicación web accesible que analiza mensajes, avisos y trámites complejos para detectar señales de posible estafa. Muestra primero el nivel de riesgo (`Peligro`, `Cuidado` o `Sin señales claras`) y qué hacer, con **lectura en voz alta** de la guía y **ayuda contextual local en lenguaje simple**.

| | |
|---|---|
| **Hackathon** | Hackathon AWS desde Cero — diciembre 2026 |
| **Reto** | **Impacto social** — construir una solución que beneficie a tu comunidad |
| **Demo en línea** | <https://d1azp2zk5c2nay.cloudfront.net> (rama `main` desplegada) |
| **Región AWS** | `us-east-2` (Ohio) |
| **Especificación** | [`PRODUCT.md`](PRODUCT.md) · Plan de ejecución: [`plan.md`](plan.md) · Modelo de amenazas: [`THREAT-MODEL.md`](THREAT-MODEL.md) |

---

## El problema

Turnos médicos, avisos de paquetes, boletas y SMS bancarios llegan escritos en jerga técnica, con letra chica y, cada vez más, como **estafas** que imitan a organismos reales. Las personas mayores, con baja visión o con poca experiencia digital dependen de un tercero para entenderlos — o actúan rápido y caen en el engaño.

**Persona principal:** Rosa, 68 años, baja visión leve. Hoy depende de que su nieto le lea y complete las notificaciones. **Con Clara lo hace sola.**

### Cómo se diferencia Clara

| Alternativa | Enfoque actual | Diferencial de Clara |
|---|---|---|
| **Apps para mayores** (*Ask Silver, Shield Our Elders, SeniorShield.ai, ZoraSafe, Cordi*) | Requieren instalar app, usar WhatsApp o permisos móviles; algunas se enfocan en alertas reactivas. | Web **sin instalación ni cuenta**, lista para usar desde cualquier navegador. |
| **Verificadores de ciberseguridad** (*Norton Genie, Bitdefender Scamio, Trend Micro ScamCheck, Malwarebytes Scam Guard*) | Chatbots o suites de antivirus sin accesibilidad WCAG estructural ni enfoque en avisos/boletas cotidianas. | Interfaz **WCAG 2.2 AA** resultado-primero, alto contraste, `A−/A+` y lectura con Polly. |
| **Lectores visuales y portales cívicos** (*Seeing AI, Be My AI, GOV.UK*) | Leen texto o guían portales propios, pero no detectan fraude en mensajes reales ni arman un plan de acción ante estafas. | Revisión local del texto pegado y detección híbrida en fotos (reglas deterministas + Bedrock) **sin guardar datos personales ni exponer prosa libre del modelo**, con guía limpia para compartir. |

### Limitaciones actuales y próximos pasos

Varias capacidades de las herramientas comparadas quedan fuera del alcance actual de forma deliberada (para mantener cero instalación, cero cuentas y cero datos personales):

- **Uso bajo demanda:** Clara no bloquea llamadas/SMS ni intercepta acciones en tiempo real a nivel sistema operativo.
- **Sin entrada desde WhatsApp ni extensión:** la persona debe abrir la web para pegar el texto o subir la foto.
- **El texto pegado parte de un análisis 100 % local y ofrece segunda opinión opt-in:** por defecto, el texto pegado se evalúa solo en el dispositivo mediante el núcleo determinista compartido ([`shared/scamCore.ts`](shared/scamCore.ts)) para detectar señales explícitas sin transmitir el mensaje. De forma opcional, la persona puede autorizar paso a paso una segunda opinión con Bedrock (`POST /api/analyze-text`, enums cerrados, con caja editable para borrar datos antes de enviar y conservando el piso determinista). Un resultado «Sin señales claras» nunca garantiza que el mensaje sea auténtico.
- **Sin reputación viva de dominios/teléfonos:** usa reglas deterministas y Bedrock, sin consultar aún listas activas de phishing ni antigüedad de dominios.
- **Vectores no cubiertos:** audio/llamadas, video (*deepfakes*), códigos QR dedicados, PDF multipágina, cámara en vivo y alertas automáticas a familiares.

**Próximos pasos prioritarios:** sumar verificación en vivo del dominio base sanitizado (sin almacenar el mensaje) y un canal de entrada por WhatsApp que devuelva la guía accesible con audio.

## Qué hace

1. **Pega el texto, elige una foto o prueba un ejemplo ficticio.** El texto pegado se analiza en el dispositivo (con fuentes `Noto Sans` y `Noto Serif` autoalojadas, sin peticiones externas por defecto). Puedes revisar hasta 4.000 caracteres por vez; si te pasas del límite, Clara conserva el texto editable, indica el exceso y no emite un veredicto parcial. Si quieres una revisión contextual adicional sobre el texto pegado, puedes pedir explícitamente una **segunda opinión con Bedrock** tras revisar y borrar datos sensibles en una caja editable (nunca se envía automáticamente y el resultado local se conserva si falla la red). Si eliges una foto, Clara la muestra y te pide tapar datos sensibles antes de confirmar su envío a AWS. El código intenta primero Amazon Textract y usa Amazon Bedrock Nova Lite multimodal como respaldo. Una política de AWS Organizations (SCP) denegó la llamada directa a Textract con el rol de prueba; esa comprobación no identifica qué motor usó la Lambda en cada foto.
2. **Lee primero el resultado.** Clara muestra el nivel de alerta (`Peligro`, `Cuidado` o `Sin señales claras`) y qué hacer ahora. «Sin señales claras» no confirma autenticidad: verifica por un canal oficial que ya conozcas, fuera del mensaje. Si hay alertas, indica qué hacer si ya abriste el enlace, compartiste datos o pagaste, y en casos de **`Cuidado`** ofrece una pregunta opcional de catálogo cerrado (*"¿Esperabas este mensaje o aviso?"*) con 3 respuestas que ajustan los pasos en memoria. En ejemplos y texto pegado, las señales y el mensaje resaltado quedan aparte en `"Ver señales y mensaje"`; en fotos subidas, `"Ver señales encontradas"` muestra solo categorías deterministas y dominios señalados sin exponer OCR ni texto libre del modelo.
3. **Guarda, copia o comparte solo la guía.** El PDF, el portapapeles y el botón **"Compartir guía"** (cuando el navegador soporta Web Share) comparten la primera recomendación de la pantalla y la voz. Incluyen orientación fija según las señales, sin la foto, el mensaje original, dominios ni datos personales. Si respondes la pregunta de «Cuidado», sus pasos personalizados aparecen solo en pantalla.

La guía se puede **escuchar en voz alta** (Amazon Polly, con respaldo en la voz del navegador) a **0,8× / 1× / 1,25×** junto al botón de audio, en **español o inglés**. Para generar ese audio, Clara envía a Polly solo la orientación general fija, no el mensaje original. La ayuda contextual (`"No entiendo esto"`) es un desplegable local, sin Bedrock ni pregunta libre. El pie incluye «Cómo usar Clara», un resumen de privacidad y «Volver arriba».

### Casos de uso

```mermaid
flowchart LR
    U(["Persona usuaria<br/>mayor, baja visión o<br/>poca experiencia digital"])
    F(["Familiar o<br/>persona de apoyo"])

    subgraph Clara["Clara"]
        UC1["Subir foto del documento<br/>(confirmación previa)"]
        UC2["Pegar texto de un mensaje<br/>(local + opt-in IA opcional)"]
        UC3["Probar un caso de ejemplo"]
        UC4["Ver nivel de alerta<br/>y qué hacer ahora"]
        UC5["Ver señales y ayuda<br/>'No entiendo esto'"]
        UC6["Escuchar guía en voz alta<br/>0,8× · 1× · 1,25×"]
        UC7["Ajustar accesibilidad<br/>idioma · contraste · A−/A+"]
        UC8["Guardar PDF, copiar o compartir<br/>guía sin datos personales"]
    end

    U --> UC1 & UC2 & UC3
    UC1 & UC2 & UC3 --> UC4 --> UC5 & UC8
    U --> UC6 & UC7
    UC8 --> F
```

## Arquitectura

```mermaid
flowchart LR
    User(["Navegador<br/>Svelte 5 + Vite"])

    subgraph Edge["Entrega del frontend"]
        CF["Amazon CloudFront<br/>HTTPS + fallback SPA"]
        S3[("Amazon S3<br/>bucket privado · OAC")]
    end

    subgraph API["Backend serverless"]
        APIGW["Amazon API Gateway<br/>HTTP API · throttling por ruta<br/>CORS limitado a CloudFront"]
        L["AWS Lambda<br/>Node.js 20 · TypeScript"]
    end

    subgraph AI["Servicios de IA"]
        TX["Amazon Textract<br/>primer intento de OCR"]
        BR["Amazon Bedrock<br/>Nova Lite · fotos, opt-in /api/analyze-text<br/>y /api/explain-step"]
        PO["Amazon Polly<br/>voz Lupe / Joanna<br/>SSML prosody rate"]
    end

    subgraph Ops["Operación"]
        CW["Amazon CloudWatch<br/>logs sin PII · alarma de errores"]
        BU["AWS Budgets<br/>alerta USD 10 · configuración manual"]
    end

    User -->|"GET estáticos"| CF --> S3
    User -->|"GET /api/health<br/>POST /api/*"| APIGW --> L
    L -.->|"primer intento de OCR"| TX
    L -->|"error o menos de 20 palabras · OCR de respaldo"| BR
    L -->|"/api/analyze-document<br/>/api/analyze-text · /api/explain-step"| BR
    L -->|"/api/speak"| PO
    L -.-> CW
```

**Flujo de análisis de una foto:** el navegador reduce la imagen y pide confirmación antes de subirla → Lambda intenta primero **Textract** (`DetectDocumentText`); ante error o menos de 20 palabras usa **Bedrock Nova Lite multimodal** para el OCR → el núcleo determinista compartido ([`shared/scamCore.ts`](shared/scamCore.ts) / `scamRules.ts`, incluidas señales como `IMPERSONATION_OR_LURE`) establece un piso de riesgo y el análisis estructurado de Bedrock puede elevarlo → se valida el `GuidePlan` con Zod → la interfaz muestra primero el resultado, evidencia determinista `photoEvidence` y orientación fija, no la prosa del modelo. Las reglas usan casos sintéticos sin PII inspirados en INCIBE/OSI, FTC, NCSC y BCRA/UFECI. El flujo tiene dos pantallas: Inicio → Resultado.

### Servicios de AWS utilizados

| Servicio | Rol en Clara |
|---|---|
| **Amazon S3** | Hosting estático del frontend en un bucket privado. |
| **Amazon CloudFront** (OAC) | URL pública HTTPS, caché y fallback SPA (`403`/`404` → `index.html`). |
| **Amazon API Gateway** (HTTP API) | 5 rutas (`GET /api/health`, `POST /api/analyze-document`, `POST /api/analyze-text`, `POST /api/explain-step`, `POST /api/speak`) con CORS limitado al dominio de CloudFront y throttling por ruta (`1 req/s` ráfaga `3` en análisis de foto, análisis de texto y voz; `2 req/s` ráfaga `5` en explicación). |
| **AWS Lambda** | Una función Node.js 20 en TypeScript que valida entradas, orquesta los servicios de IA y aplica el núcleo antiestafa compartido. |
| **Amazon Textract** | Primer intento de OCR (`DetectDocumentText`). La prueba directa con el rol de prueba recibió `AccessDeniedException` por una SCP de la organización. |
| **Amazon Bedrock** (`amazon.nova-lite-v1:0`) | OCR multimodal de respaldo, análisis estructurado de documentos y segunda opinión opt-in de texto (`POST /api/analyze-text`, enums cerrados que nunca degradan el piso local); atiende también `POST /api/explain-step`, desplegado pero sin uso en la interfaz. |
| **Amazon Polly** (standard) | Lectura en voz alta con `Lupe` (es-US) y `Joanna` (en-US), velocidad con SSML `<prosody rate>`. |
| **Amazon CloudWatch** | Logs estructurados **sin contenido del documento**, retención de 7 días y alarma de errores de Lambda. |
| **AWS SAM / CloudFormation** | Infraestructura de la aplicación en [`template.yaml`](template.yaml); no configura Budgets. |
| **AWS Budgets** | Presupuesto de USD 10 con alerta, configurado manualmente; no es un tope de gasto. |

## Accesibilidad

Clara se diseñó para **WCAG 2.2 AA** desde el primer día:

- **Alto contraste** negro/amarillo persistente y **3 tamaños de letra** (`A−` / `A+`) que no generan scroll horizontal a 360 px.
- **Objetivos táctiles ≥ 48 px**, navegación **100% con teclado**, foco visible y foco automático en el título de cada pantalla.
- Anuncios con `aria-live` para lectores de pantalla y foco en el título al pasar de la entrada al resultado.
- Voz con velocidad ajustable; si Polly o la red fallan, aparece un aviso visible y se selecciona una voz natural del navegador (`selectBestBrowserVoice`, pitch 1).
- **Lighthouse Accessibility 100** se midió antes del rediseño, no en la interfaz actual. La evidencia actual es **0 violaciones axe-core WCAG 2.2 AA** mediante Playwright en Chromium y Firefox.

## Privacidad: cero datos personales

- **No hay base de datos.** La aplicación procesa los documentos en memoria; no promete plazos de retención o eliminación de los servicios AWS.
- Los **logs de CloudWatch** registran solo `event`, `route`, `statusCode`, `durationMs` y `errorCode`, nunca el texto ni la imagen.
- En el navegador solo se guardan **preferencias de accesibilidad** (idioma, contraste, tamaño de letra, velocidad de voz). Por eso se descartó "retomar progreso": hubiera dejado el contenido del documento en equipos compartidos ([D-19](PRODUCT.md#12-registro-de-decisiones)).
- Todos los documentos de prueba y casos de ejemplo son **sintéticos y ficticios**.
- El repositorio no contiene secretos ni credenciales (verificado con `gitleaks`).

## Calidad y pruebas

Última verificación: backend **227/227**, frontend **260/260**, paridad exacta entre motores **180/180** (`diffs: 0`), Playwright local **70/70 Chromium + Firefox** (`0` violaciones `axe-core` WCAG 2.2 AA, fuentes locales sin peticiones externas y flujo opt-in de segunda opinión) y evaluación ciega M7 aprobada en dos reservas inéditas ES/EN (`0/24` críticos en bajo). WebKit **9/9** en Docker se verificó por última vez sobre la versión previa (`1d9b386`); Safari real, Edge, lector de pantalla y móvil físico quedan como comprobaciones manuales. Verificación de secretos con `gitleaks` sin filtraciones.

| Capa | Herramienta | Qué cubre |
|---|---|---|
| Backend | Vitest | Reglas antiestafa, router, validación de esquemas, respaldo OCR y SSML de Polly. |
| Frontend | Vitest + Testing Library + axe-core | Flujos completos de los 3 casos, preferencias, voz y accesibilidad. |
| E2E | Playwright + `@axe-core/playwright` | Chromium, Firefox y WebKit: casos ES/EN, teclado, 360 px con `A+`, alto contraste, SEO y subida simulada. Las pruebas contra la demo usan únicamente fotos sintéticas. |

```bash
cd backend && npm test
cd frontend
npx playwright install chromium firefox webkit
npm test
npm run build
npm run test:e2e
# Solo WebKit (no reemplaza una prueba en Safari real):
npm run test:e2e -- --project=webkit
# Contra la demo desplegada:
PLAYWRIGHT_BASE_URL=https://d1azp2zk5c2nay.cloudfront.net npm run test:e2e
```

Si WebKit no arranca en tu distribución Linux por dependencias del sistema, puedes correr las pruebas locales con la imagen oficial. Desde `frontend/`, con Vite escuchando en `127.0.0.1:4178` (por ejemplo, `npm run dev -- --host 127.0.0.1 --port 4178`):

```bash
PW_VERSION=$(node -p 'require("@playwright/test/package.json").version')
docker run --rm --network host --user "$(id -u):$(id -g)" \
  --cap-drop ALL --security-opt no-new-privileges \
  --mount "type=bind,source=$(realpath ..),target=/clara,readonly" \
  -w /clara/frontend -e PLAYWRIGHT_BASE_URL=http://127.0.0.1:4178 \
  "mcr.microsoft.com/playwright:v${PW_VERSION}-noble" \
  node node_modules/@playwright/test/cli.js test --project=webkit \
  --grep-invert 'Live AWS' --workers=1 --reporter=list --output=/tmp/clara-webkit-output
```

## Despliegue reproducible

### Requisitos

- Cuenta de AWS con acceso al modelo **Amazon Nova Lite** habilitado en Bedrock (`us-east-2`).
- [AWS CLI v2](https://docs.aws.amazon.com/cli/) y [AWS SAM CLI](https://docs.aws.amazon.com/serverless-application-model/) configurados.
- Node.js 20 o superior.

### 1. Backend e infraestructura (SAM)

```bash
cd backend
npm ci && npm test && npm run build   # genera backend/dist/handler.js
cd ..

sam deploy --guided --stack-name clara-stack --region us-east-2 \
  --capabilities CAPABILITY_IAM
```

Toma los outputs `ApiUrl`, `CloudFrontUrl`, `CloudFrontDistributionId` y `FrontendBucketName`:

```bash
aws cloudformation describe-stacks --stack-name clara-stack --region us-east-2 \
  --query "Stacks[0].Outputs" --output table
```

El parámetro `CorsOrigin` de la plantilla tiene `*` por defecto: el despliegue inicial requiere dos pasos y acepta un solo origen, una brecha conocida. La pila activa lo limita al origen de CloudFront; CORS no impide llamadas directas. Después limita CORS al dominio de CloudFront:

```bash
sam deploy --stack-name clara-stack --region us-east-2 --capabilities CAPABILITY_IAM \
  --parameter-overrides CorsOrigin=<CloudFrontUrl>
```

### 2. Frontend (S3 + CloudFront)

```bash
cd frontend
npm ci
VITE_API_URL=<ApiUrl> npm run build

aws s3 sync dist/ s3://<FrontendBucketName> --delete
aws cloudfront create-invalidation --distribution-id <CloudFrontDistributionId> --paths "/*"
```

`GET /api/health` responde `{"status":"ok","service":"clara-api"}`.

### Desarrollo local

```bash
cd backend && npm run dev                                   # API local en http://localhost:3001 (usa tus credenciales AWS)
cd frontend && VITE_API_URL=http://localhost:3001 npm run dev
```

## Estructura del repositorio

```text
.
├── template.yaml        # Infraestructura AWS SAM / CloudFormation
├── shared/              # Núcleo determinista antiestafa compartido (frontend y backend)
├── backend/             # Lambda en TypeScript (router, reglas antiestafa, clientes AWS)
├── frontend/            # Svelte 5 + Vite + TypeScript, pruebas Vitest y Playwright
├── design/              # Dirección visual e identidad de marca "Warm Linen Reading Desk"
├── PRODUCT.md           # Especificación de producto (fuente de verdad)
├── DESIGN.md            # Sistema de diseño y tokens
├── THREAT-MODEL.md      # Modelo de amenazas y controles de privacidad
├── plan.md              # Plan de ejecución por fases
└── LICENSE              # MIT
```

## Licencia

Distribuido bajo la licencia [MIT](LICENSE).

---

Hecho para el **Hackathon AWS desde Cero 2026 — Reto Impacto social**.
