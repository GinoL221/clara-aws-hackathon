# Clara — Entiende antes de actuar

> *"Sacá una foto al mensaje o papel que no entendés: Clara detecta señales de estafa y te dice primero qué hacer, en voz alta y sin guardar tus datos."*

**Clara** es una aplicación web accesible que analiza mensajes, avisos y trámites complejos para detectar señales de posible estafa. Muestra primero el nivel de riesgo (`Peligro`, `Cuidado` o `Trámite habitual`) y qué hacer, con **lectura en voz alta** de la guía y **ayuda contextual local en lenguaje simple**.

| | |
|---|---|
| **Hackathon** | Hackathon AWS desde Cero — diciembre 2026 |
| **Reto** | **Impacto social** — construir una solución que beneficie a tu comunidad |
| **Demo en línea** | <https://d1azp2zk5c2nay.cloudfront.net> *(la rama `docs/data-content-rules` con el flujo resultado-primero está lista en local, pendiente de despliegue)* |
| **Región AWS** | `us-east-2` (Ohio) |
| **Especificación** | [`PRODUCT.md`](PRODUCT.md) · Plan de ejecución: [`plan.md`](plan.md) · Modelo de amenazas: [`THREAT-MODEL.md`](THREAT-MODEL.md) |

---

## El problema

Turnos médicos, avisos de paquetes, boletas y SMS bancarios llegan escritos en jerga técnica, con letra chica y, cada vez más, como **estafas** que imitan a organismos reales. Las personas mayores, con baja visión o con poca experiencia digital dependen de un tercero para entenderlos — o actúan rápido y caen en el engaño.

**Persona principal:** Rosa, 68 años, baja visión leve. Hoy depende de que su nieto le lea y complete las notificaciones. **Con Clara lo hace sola.**

## Qué hace

1. **Pegá el texto, elegí una foto o probá un ejemplo ficticio.** El texto pegado se analiza en el dispositivo. Si elegís una foto, Clara la muestra y te pide tapar datos sensibles antes de confirmar su envío a AWS (Amazon Textract y Amazon Bedrock) para analizarla.
2. **Leé primero el resultado.** Clara muestra el nivel de alerta (`Peligro`, `Cuidado` o `Trámite habitual`) y qué hacer ahora; si hay alertas, indica qué hacer si ya abriste el enlace, compartiste datos o pagaste, y en casos de **`Cuidado`** ofrece una pregunta opcional de catálogo cerrado (*"¿Esperabas este mensaje o aviso?"*) con 3 respuestas que ajustan los pasos en memoria. En ejemplos y texto pegado, las señales y el mensaje resaltado quedan aparte en `"Ver señales y mensaje"`; en fotos subidas, `"Ver señales encontradas"` muestra solo categorías deterministas y dominios señalados sin exponer OCR ni texto libre del modelo.
3. **Guardá, copiá o compartí solo la guía.** El PDF, el portapapeles y el botón **"Compartir guía"** (cuando el navegador soporta Web Share) incluyen orientación fija de Clara, pasos concretos según las señales detectadas y dominios base sanitizados, sin la foto, el mensaje original, rutas/parámetros URL ni datos personales.

La guía se puede **escuchar en voz alta** (Amazon Polly, con respaldo en la voz del navegador) a **0,8× / 1× / 1,25×** junto al botón de audio, en **español o inglés**. Para generar ese audio, Clara envía a Polly solo la orientación general fija, no el mensaje original. La ayuda contextual (`"No entiendo esto"`) funciona en el navegador sin enviar tu texto ni pedir una pregunta libre.

### Casos de uso

```mermaid
flowchart LR
    U(["Persona usuaria<br/>mayor, baja visión o<br/>poca experiencia digital"])
    F(["Familiar o<br/>persona de apoyo"])

    subgraph Clara["Clara"]
        UC1["Subir foto del documento<br/>(confirmación previa)"]
        UC2["Pegar texto de un mensaje<br/>(análisis local)"]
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
        TX["Amazon Textract<br/>OCR de la foto"]
        BR["Amazon Bedrock<br/>Nova Lite · análisis, respaldo OCR<br/>y endpoint /api/explain-step"]
        PO["Amazon Polly<br/>voz Lupe / Joanna<br/>SSML prosody rate"]
    end

    subgraph Ops["Operación"]
        CW["Amazon CloudWatch<br/>logs sin PII · alarma de errores"]
        BU["AWS Budgets<br/>tope USD 10"]
    end

    User -->|"GET estáticos"| CF --> S3
    User -->|"GET /api/health<br/>POST /api/*"| APIGW --> L
    L -->|"/api/analyze-document"| TX
    L -->|"menos de 20 palabras o error"| BR
    L -->|"/api/analyze-document<br/>/api/explain-step (API)"| BR
    L -->|"/api/speak"| PO
    L -.-> CW
```

**Flujo de análisis de una foto:** el navegador reduce la imagen y pide confirmación antes de subirla → Lambda intenta leerla con **Textract**; si Textract falla o devuelve menos de 20 palabras, la envía a **Bedrock Nova Lite multimodal** → las reglas deterministas (`scamRules.ts`, validadas con casos sintéticos sin PII inspirados en tipologías públicas de INCIBE/OSI, FTC, NCSC y BCRA/UFECI) y Bedrock producen un `GuidePlan` validado con Zod (solo pasos `info`, texto plano sanitizado) → el frontend muestra el resultado primero con orientación segura.

### Servicios de AWS utilizados

| Servicio | Rol en Clara |
|---|---|
| **Amazon S3** | Hosting estático del frontend en un bucket privado. |
| **Amazon CloudFront** (OAC) | URL pública HTTPS, caché y fallback SPA (`403`/`404` → `index.html`). |
| **Amazon API Gateway** (HTTP API) | 4 rutas (`GET /api/health`, `POST /api/analyze-document`, `POST /api/explain-step`, `POST /api/speak`) con CORS limitado al dominio de CloudFront y throttling por ruta (`1 req/s` ráfaga `3` en análisis/voz; `2 req/s` ráfaga `5` en explicación). |
| **AWS Lambda** | Una función Node.js 20 en TypeScript que valida entradas, orquesta los servicios de IA y aplica las reglas antiestafa. |
| **Amazon Textract** | OCR del texto de la foto (`DetectDocumentText`). |
| **Amazon Bedrock** (`amazon.nova-lite-v1:0`) | Clasifica el mensaje y actúa como OCR multimodal de respaldo; además atiende `POST /api/explain-step` en la API. |
| **Amazon Polly** (standard) | Lectura en voz alta con `Lupe` (es-US) y `Joanna` (en-US), velocidad con SSML `<prosody rate>`. |
| **Amazon CloudWatch** | Logs estructurados **sin contenido del documento**, retención de 7 días y alarma de errores de Lambda. |
| **AWS SAM / CloudFormation** | Toda la infraestructura como código en [`template.yaml`](template.yaml). |
| **AWS Budgets** | Presupuesto con alerta para no superar USD 10. |

## Accesibilidad

Clara se diseñó para **WCAG 2.2 AA** desde el primer día:

- **Alto contraste** negro/amarillo persistente y **3 tamaños de letra** (`A−` / `A+`) que no generan scroll horizontal a 360 px.
- **Objetivos táctiles ≥ 48 px**, navegación **100% con teclado**, foco visible y foco automático en el título de cada pantalla.
- Anuncios con `aria-live` para lectores de pantalla y foco en el título al pasar de la entrada al resultado.
- Voz con velocidad ajustable y respaldo silencioso en la Web Speech API si Polly o la red fallan.
- **Lighthouse Accessibility 100** y **0 violaciones de axe-core** en Chromium, Firefox y WebKit, en ambos temas.

## Privacidad: cero datos personales

- **No hay base de datos.** Los documentos se procesan en memoria y no se guardan en ningún servicio.
- Los **logs de CloudWatch** registran solo métricas (ruta, duración, tamaños, códigos de error), nunca el texto ni la imagen.
- En el navegador solo se guardan **preferencias de accesibilidad** (idioma, contraste, tamaño de letra, velocidad de voz). Por eso se descartó "retomar progreso": hubiera dejado el contenido del documento en equipos compartidos ([D-19](PRODUCT.md#12-registro-de-decisiones)).
- Todos los documentos de prueba y casos de ejemplo son **sintéticos y ficticios**.
- El repositorio no contiene secretos ni credenciales (verificado con `gitleaks`).

## Calidad y pruebas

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

Si WebKit no arranca en tu distribución Linux por dependencias del sistema, podés correr las pruebas locales con la imagen oficial. Desde `frontend/`, con Vite escuchando en `127.0.0.1:4178` (por ejemplo, `npm run dev -- --host 127.0.0.1 --port 4178`):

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

Tomá los outputs `ApiUrl`, `CloudFrontUrl`, `CloudFrontDistributionId` y `FrontendBucketName`:

```bash
aws cloudformation describe-stacks --stack-name clara-stack --region us-east-2 \
  --query "Stacks[0].Outputs" --output table
```

Después bloqueá CORS al dominio de CloudFront:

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

### Desarrollo local

```bash
cd backend && npm run dev                                   # API local en http://localhost:3001 (usa tus credenciales AWS)
cd frontend && VITE_API_URL=http://localhost:3001 npm run dev
```

## Estructura del repositorio

```text
.
├── template.yaml        # Infraestructura AWS SAM / CloudFormation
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
