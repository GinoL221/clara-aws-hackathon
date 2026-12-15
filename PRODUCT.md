# Clara — Especificación de producto

<!-- impeccable:product-schema 1 -->

> **Fuente de la verdad del proyecto.** Todo cambio de alcance, prioridad o decisión se registra **primero acá** y después se implementa. Si el código y este documento no coinciden, manda este documento (o se corrige con una entrada en el [registro de decisiones](#12-registro-de-decisiones)).

| Campo | Valor |
|-------|-------|
| **Versión** | 1.5 — 14/12/2026 |
| **Estado** | Requisitos cerrados · Plan de ejecución: [plan.md](plan.md) |
| **Nombre** | Clara *(cerrado — ver [D-12](#12-registro-de-decisiones))* |
| **Reto** | Impacto social — *"Construir una solución que beneficie a tu comunidad"* |
| **Modalidad** | Individual |

### Cómo leer este documento

- **IDs estables:** `RF` = requisito funcional, `RNF` = no funcional, `E` = entregable, `D` = decisión, `P` = pendiente. Un ID nunca se reutiliza; si un requisito se descarta, se marca ~~tachado~~ con la decisión que lo descartó.
- **Prioridad:**
  - **Debe:** sin esto no hay entrega válida o se pierde puntaje central. Entra en el Definition of Done.
  - **Debería:** suma puntaje o calidad; se hace después de todos los *Debe*.
  - **Podría:** solo si sobra tiempo.
- **Aporta a:** criterio de evaluación que mejora (ver [§2.3](#23-criterios-de-evaluación)): `AWS` · `IMP` (impacto) · `INN` (innovación) · `FUN` (funcional y entregables).

---

## Platform

web

## Stack

Svelte 5 + Vite + TypeScript frontend (S3 + CloudFront); Node.js 20 + TypeScript + Zod backend on AWS Lambda + API Gateway HTTP API + AWS SAM (`us-east-2`).

## Users

Older adults, people with mild low vision or reading/cognitive barriers, and non-technical family members facing confusing messages, utility bills, medical appointments, or suspected digital scams. Primary persona: Rosa, 68, mild low vision, who receives an urgent message or paper notice and wants to verify whether it is safe and handle it independently without waiting for a relative.

## Product Purpose

Help anyone independently verify whether a suspicious message, bill, or notice shows scam signals and understand what to do next with clear result-first guidance, read-aloud audio, and plain-language help.

## Positioning

Unlike cybersecurity scam checkers (Norton Genie, Bitdefender Scamio, Trend Micro ScamCheck, Malwarebytes Scam Guard) built around antivirus/chat ecosystems without structural WCAG accessibility, senior-focused mobile or chat apps (Ask Silver, Shield Our Elders, SeniorShield.ai, ZoraSafe, Cordi) that require app installation, accounts, messaging channels, or mobile-only OS hooks, civic portals (GOV.UK) limited to pre-built flows, or visual readers (Seeing AI, Be My AI) that do not assess fraud or guide action, Clara is a zero-install, zero-account bilingual (ES/EN) web app. It combines local on-device checks for pasted text and deterministic scam-signal heuristics (`scamRules.ts`) + Amazon Bedrock analysis for photos—without storing PII or exposing raw OCR or free-form model prose—with a zero-prompt, result-first two-screen WCAG 2.2 AA interface, Amazon Polly voice playback, and a clean printable/shareable action plan.

## Operating Context

Used on desktop or mobile browsers (Chrome, Firefox, Edge, Brave), often under anxiety after receiving an urgent SMS/WhatsApp screenshot, utility bill, or clinic notice. Tested and demonstrated exclusively with synthetic/fictional sample data (`RF-15`, `RNF-10`).

## Capabilities and Constraints

- 3 static bilingual (`es` / `en`) sample guides working offline without API calls (`RF-02`).
- Photo/screenshot upload (JPG/PNG resized <= 1600 px / <= 3 MB) analyzed via deterministic `scamRules` + Bedrock Nova Lite; Lambda attempts Textract first and falls back to Bedrock Nova Lite multimodal OCR on failure or insufficient text. A direct Textract test using the test role was denied by an organization SCP; the production OCR path was not independently verified (`RF-03`, `RF-04`, `RF-05`).
- Result-first accessible view (`Inicio` -> `Resultado`) with local "No entiendo esto" contextual help (`RF-09`) and Polly read-aloud + Web Speech fallback (`RF-10`); `POST /api/explain-step` remains available in the backend API.
- Shareable/printable final action plan (`RF-12`) for family; medium risk alone offers an optional closed question. The footer offers Cómo usar Clara, a privacy summary and Volver arriba. `IMPERSONATION_OR_LURE` is a deterministic signal.
- Home uses a single centered column, no decorative side notes or slip shadow, and only a 640px breakpoint. On this local branch, Noto Sans and Noto Serif Latin subsets are self-hosted via `@fontsource/noto-sans` and `@fontsource/noto-serif` with no runtime third-party font requests, and pasted-text results offer an optional, explicit opt-in AI second opinion (`POST /api/analyze-text`, closed-enum Bedrock Nova Lite + deterministic floor) after an editable redaction step (`RNF-25`/`RNF-28`). The already-deployed `1d9b386` CloudFront build still loads Google Fonts and does not include `POST /api/analyze-text` until redeployed.
- Constraints: no real PII stored in cloud, `us-east-2` region (`D-14`), USD 10 AWS budget (`RNF-15`), single-developer scope for Dec 14 hackathon deadline.

## Brand Commitments

- **Name:** Clara (`D-12`).
- **Voice:** Warm, calm, respectful, plain everyday Spanish and English — never patronizing, never alarmist, zero technical or legal jargon.
- **Explicit anti-reference:** MUST NOT look like an antivirus, antimalware, or corporate cybersecurity shield/padlock app. Clara is a warm, trustworthy human guide, not security software.

### Identidad visual aprobada (D-16)

- Dirección comp-led **Warm Linen Reading Desk** con acento violeta. Referencias locales no versionadas: `clara/.impeccable/mocks/decision/v4-1-home-violeta.png`, `v4-2-paso-violeta.png`, `v4-3-explicacion-violeta.png`, `v4-4-que-hacer-violeta.png`, tablero `v4-0-identidad.png` y pantallas `v5-hc-1..4`. Kit versionado: `clara/design/brand/`, `GUIA-DE-MARCA.md` (commit `4105548`).
- Logo **Mensaje resaltado**: burbuja de mensaje con una línea resaltada en violeta. Lema: **Entiende antes de actuar.** / **Understand before you act.**
- Paleta: `#6D28D9` solo marca y acciones primarias; `#4C1D95` hover/foco/presionado; `#EFE9FB` fondo lavanda suave; `#1C1917` texto tinta; `#F8F5EE` fondo lino; `#FFFDF8` tarjetas papel; `#57534E` texto secundario; `#78716C` solo bordes de controles (4.4:1, nunca texto pequeño).
- Señales unificadas con color + forma/ícono/borde + palabra ([D-21](#12-registro-de-decisiones)): **Peligro** `#B91C1C` (triángulo, banda sólida en resultado), **Cuidado** `#78350F` sobre `#FEF3C7` con borde `#B45309` (lupa), **Sin señales claras** `#0E5A6D` sobre `#EEF7F8` (check). Violeta nunca para alertas; colores de señal nunca para acciones.
- Noto Serif para títulos (wordmark cursiva 700), Noto Sans para texto y botones; base 18 px y controles ≥ 48 px.
- Alto contraste RNF-02 permanece negro/amarillo: fondo `#000000`, texto `#FFFFFF`, botones primarios `#FACC15` con texto negro, anillo de foco amarillo de 4 px (offset 5 px), bandas de señal con fondo `#000000` + borde/color (`#FCA5A5` / `#FDE68A` / `#7DD3FC`) para no confundirlas con botones, y logo en versión invertida.
- Recorrido visual en dos pantallas ([D-21](#12-registro-de-decisiones)): 1 **Inicio** (**Sube o pega**, o elige un ejemplo), 2 **Resultado** (veredicto primero, recuperación urgente contextual, **Qué hacer ahora**, señales/mensaje y «No entiendo esto» colapsables, audio con Polly y exportación limpia a PDF/portapapeles).

## Evidence on Hand

- Backend **43/43**, frontend **56/56**; E2E **18/18** Chromium + Firefox on live CloudFront (excluding Live AWS cases), WebKit **9/9** locally in Docker. Playwright axe-core WCAG 2.2 AA: 0 violations. Lighthouse Accessibility 100 was measured on the pre-redesign UI, not the current UI or Firefox/WebKit.
- `npm audit`: 0 vulnerabilities; gitleaks: 39 commits, 0 leaks. Main `1d9b386` is deployed at https://d1azp2zk5c2nay.cloudfront.net. Edge, real screen readers and physical mobile checks remain pending.

## Product Principles

1. **One thing at a time:** Never dump walls of text or multi-field forms; put the verdict and immediate actions first, with evidence and extra help neatly tucked behind clear disclosures.
2. **Verify before acting:** Always run deterministic + AI risk checks transparently before guiding action, without causing panic.
3. **Zero prompt required:** Users never write AI prompts; contextual help ("No entiendo esto") already knows the current document and step.
4. **Structural accessibility:** High contrast, `A-/A+`, `>= 48px` controls, full keyboard navigation, and audio are primary architecture, not an afterthought.
5. **Honest utility:** Never store real personal data; finish with a real-world action plan (print, copy for a relative, or verify official channels).
6. **Ask only what changes the advice:** Clara never asks for personal data. A question exists only if its answer changes the recommended steps, and it is always optional (`D-20`, §6.5).

## Accessibility & Inclusion

- WCAG 2.2 AA standard theme (`RNF-01`) + persisted black/yellow high-contrast mode (`RNF-02`).
- 3-level `A-`/`A+` `rem` typography scaling without horizontal scroll at `360px` (`RNF-03`).
- `>= 48x48px` targets with visible text (`RNF-04`), 100% keyboard operation (`RNF-05`), `aria-live="polite"` (`RNF-06`), `prefers-reduced-motion` (`RNF-07`), and Lighthouse Accessibility >= 95 / axe 0 critical errors (`RNF-09`).

---

## 1. Resumen del producto

**Clara** es una aplicación web accesible que analiza cualquier mensaje, boleta, aviso o trámite complejo, **detecta señales de posible estafa** antes de que la persona actúe y muestra primero **el nivel de alerta y qué hacer ahora**, con **lectura en voz alta**, **ayuda contextual en lenguaje simple** y **hoja limpia para imprimir o copiar**. Así, cualquier persona —sin importar sus barreras visuales, cognitivas, motrices, lingüísticas o de brecha digital— puede **verificar, comprender y resolver** lo que recibió sin caer en engaños ni depender de terceros.

> **Pitch:** *"Saca una foto al mensaje o papel que no entiendes: Clara detecta señales de estafa y te dice primero qué hacer, en voz alta y sin guardar tus datos."*

---

## 2. Contexto del hackathon (bases oficiales)

Fuentes: *Hackathon AWS desde Cero — diciembre 2026* (PDF de Código Facilito) y *Reglamento de Participación* (`reglas.aws.cero.docx`).

### 2.1 Fechas

| Hito | Fecha |
|------|-------|
| Hackathon | 11 al 14 de diciembre de 2026 (inicio: 11/12 17:00 UTC-6) |
| **Cierre oficial de entrega** | **14 de diciembre de 2026, 23:59 hrs (UTC-6 / CDMX)** — 15/12 02:59 Argentina (UTC-3) |
| Anuncio de ganadores | 17 de diciembre de 2026 |

**Hora límite oficial confirmada** ([D-13](#12-registro-de-decisiones)): `14/12 23:59 UTC-6` (`15/12 02:59 Argentina`, Reglamento §3). **Corte propio de trabajo** (decisión [D-11](#12-registro-de-decisiones)): la entrega queda cargada el **14/12 antes de las 18:00 CDMX (21:00 Argentina)**, dejando ~6 horas de margen de seguridad.

### 2.2 Entregables obligatorios

| ID | Entregable | Condición de aceptación |
|----|------------|-------------------------|
| **E-01** | Título | **Clara** ([D-12](#12-registro-de-decisiones)) |
| **E-02** | Breve descripción | Pitch + resumen de [§1](#1-resumen-del-producto) |
| **E-03** | Reto que resuelve | "Impacto social" |
| **E-04** | Repositorio público en GitHub + README | Público, sin secretos. El README incluye qué es, reto, URL de la demo, diagrama de arquitectura y casos de uso (suma a Innovación 25%, Reglamento §9.b), servicios de AWS usados y cómo desplegar |
| **E-05** | Demo en línea | URL HTTPS pública y funcional, **activa al menos hasta el 17/12** |
| **E-06** | **Video de presentación (excluyente)** | **≤ 5:00 (si se pasa, queda descalificado).** Muestra objetivos, componentes principales, demo funcional y **cómo se usaron los servicios de AWS**. Se puede mostrar código sin datos sensibles. Un único video final |

### 2.3 Criterios de evaluación

| Criterio | Peso | Cómo lo cubre Clara |
|----------|------|----------------------|
| **Uso de servicios de AWS** (`AWS`) | **35%** | S3 + CloudFront, API Gateway + Lambda, Bedrock, Polly, CloudWatch, SAM/CloudFormation y Budgets cumplen roles concretos; la prueba directa de Textract con el rol de prueba fue denegada por una SCP de organización; Lambda intenta Textract y recurre a Bedrock multimodal si falla, pero la ruta OCR de producción no se verificó independientemente |
| **Impacto tecnológico** (`IMP`) | 25% | Necesidad real: trámites y documentos inaccesibles para personas mayores, con baja visión o con baja alfabetización digital |
| **Innovación** (`INN`) | 25% | Los verificadores de ciberseguridad (Norton Genie, Bitdefender Scamio, Trend Micro ScamCheck, Malwarebytes Scam Guard) carecen de accesibilidad WCAG estructural y guía de trámites; las apps enfocadas en mayores (Ask Silver, Shield Our Elders, SeniorShield.ai, ZoraSafe, Cordi) requieren instalar apps, crear cuenta o depender de WhatsApp/móvil; GOV.UK solo cubre portales propios; Seeing AI y Be My AI leen texto pero no evalúan fraude ni guían acciones. Clara **une en una web bilingüe (ES/EN) sin instalación ni cuenta: revisión local del texto pegado, detección híbrida en fotos (reglas deterministas + Bedrock) sin guardar datos personales ni mostrar prosa libre del modelo, accesibilidad WCAG 2.2 AA con voz (Polly) y guía limpia compartible** |
| **Software funcional y entregables** (`FUN`) | 15% | Todos los requisitos *Debe* funcionando en la URL pública + E-01 a E-06 |

> Recordatorio de las bases: *"el hackathon evaluará las realidades y el producto ya existente"*. Lo que no funcione en la demo no suma.

---

## 3. Problema y usuarios

Turnos médicos, becas, boletas de servicios y prospectos de medicamentos dependen de documentos extensos escritos en jerga técnica o burocrática.

| Barrera | Cómo se manifiesta | Respuesta de Clara | Requisitos |
|---------|--------------------|------------------------|------------|
| Visual / baja visión | Letra chica, bajo contraste, sin audio | Alto contraste, `A-`/`A+`, voz | RF-10, RNF-02, RNF-03 |
| Cognitiva / comprensión | Muchos campos a la vez, texto denso, errores técnicos | Resultado primero, lenguaje simple, "No entiendo esto" | RF-07, RF-08, RF-09 |
| Brecha digital / etaria | Interfaces sobrecargadas, no saber qué sigue | Resultado claro, acciones y evidencia separada | RF-06, RF-07 |
| Lingüística | Términos legales/médicos u otro idioma | Español simple / inglés simple | RF-09, RF-14 |
| Motriz | Controles chicos, foco invisible, solo mouse | Objetivos ≥ 48 px, 100% teclado | RNF-04, RNF-05 |

**Persona principal:** Rosa, 68 años, baja visión leve. Recibió una notificación para renovar un turno médico y hoy depende de que su nieto se la lea y la complete. **Con Clara lo hace sola.**

---

## 4. Objetivos y métricas de éxito

| ID | Objetivo | Métrica verificable |
|----|----------|---------------------|
| O-01 | Autonomía | Una persona de prueba completa un caso precargado sin ayuda en **< 5 min** |
| O-02 | Accesibilidad real | **Lighthouse Accessibility ≥ 95** y **0 errores críticos en axe DevTools** en Inicio y Resultado; Lighthouse 100 se midió antes del rediseño, no en la interfaz actual |
| O-03 | Comprensión de documentos reales | Una foto de prueba legible genera una guía válida en **≤ 20 s** |
| O-04 | Costo controlado | **< USD 0,01** por documento analizado y **< USD 5** de gasto total del hackathon |
| O-05 | Escalabilidad del impacto | Agregar un trámite = sumar un JSON o subir una foto, **sin escribir código** |

---

## 5. Requisitos funcionales

| ID | Requisito | Prioridad | Criterio de aceptación | Aporta a |
|----|-----------|-----------|------------------------|----------|
| **RF-01** | Pantalla de inicio | Debe | Muestra los 3 casos precargados y las opciones "Subir foto" y "Pegar texto", cada caso con título y descripción de una línea | FUN |
| **RF-02** | Casos precargados | Debe | Hay 3 `GuidePlan` estáticos con datos ficticios (*SMS falso de bloqueo bancario* [alto riesgo], *Aviso de paquete retenido con enlace sospechoso* [precaución/alto riesgo] y *Turno médico legítimo de prueba* [sin señales de alerta]) que **funcionan de punta a punta sin llamar a la API** | FUN, IMP |
| **RF-03** | Subir foto de documento | Debe | Acepta JPG/PNG, lo redimensiona en el navegador a ≤ 1600 px y ≤ 3 MB y, **antes de enviar**, muestra la foto, dice que se envía a AWS (Amazon Textract y Amazon Bedrock) para leer el texto y pide tapar DNI, números de tarjeta o cuenta y claves ([RNF-25](#65-datos-y-contenido)). Nada se envía hasta que la persona confirma. Si el archivo no es válido, muestra un mensaje humano | AWS, INN |
| **RF-04** | Analizar documento | Debe | `POST /api/analyze-document` intenta primero **Textract** y, si falla o devuelve menos de 20 palabras, recurre a OCR multimodal Bedrock Nova Lite; la prueba directa con el rol de prueba fue denegada por SCP (`AccessDeniedException`, 14/12), pero la ruta OCR de producción no se verificó independientemente. Luego aplica reglas deterministas de señales de estafa (`scamRules`, validadas con casos sintéticos sin PII basados en tipologías públicas de INCIBE/OSI, FTC, NCSC y BCRA/UFECI) y **Bedrock** devuelve un `GuidePlan` con `riskLevel`, `redFlags`, `detectedDomains`, `recommendedActions` y `photoEvidence` determinista (`signalCodes` + `flaggedDomains` sin OCR crudo ni prosa del modelo) validado contra el esquema (≤ 12 pasos `info`, sin campos `input` generados por el modelo — [RNF-24](#65-datos-y-contenido), el `riskLevel` del modelo puede elevar el piso de riesgo determinista, nunca reducirlo). Si falla, muestra un error humano y sugiere los casos precargados | AWS, INN |
| **RF-05** | Respaldo de lectura | **Debe** *(D-18)* | Si Textract falla o devuelve < 20 palabras, la imagen se envía a Bedrock multimodal (`amazon.nova-lite-v1:0`) para obtener el texto | AWS |
| **RF-06** | Resultado primero | Debe | La pantalla de resultado muestra primero el nivel de alerta (color + ícono + palabra), la recuperación contextual (si aplica) y **"Qué hacer ahora"** ([D-21](#12-registro-de-decisiones)). En riesgo bajo, «Sin señales claras» / «No clear warning signs» no confirma que el mensaje sea auténtico; pantalla, voz y guía recomiendan verificar por un canal oficial conocido, no por los datos del mensaje. El texto pegado no se presenta como un turno o trámite. | IMP |
| **RF-07** | Evidencia separada | Debe | En ejemplos y texto pegado, las señales y el mensaje resaltado quedan aparte en `"Ver señales y mensaje"`. En fotos subidas, `"Ver señales encontradas"` muestra solo códigos de señal deterministas traducidos y dominios señalados (`photoEvidence`), nunca el OCR completo ni texto libre del modelo; la orientación mostrada es fija ([D-20](#12-registro-de-decisiones), [D-22](#12-registro-de-decisiones)) | IMP, FUN |
| **RF-08** | Pregunta opcional de catálogo cerrado | Debe *(D-22)* | En resultados `medium` (*Cuidado*), donde existe duda real, ofrece una única pregunta opcional del catálogo cerrado (`"¿Esperabas este mensaje o aviso?"`, con texto de ayuda y 3 planes concretos de pasos en memoria, incluyendo `"No sé"`), siempre sin texto libre, fechas ni datos personales ([RNF-24](#65-datos-y-contenido)). Se omite en riesgo `low` y `high` y nunca se exporta o persiste | IMP |
| **RF-09** | "No entiendo esto" | Debe | En el resultado, `"No entiendo esto"` ofrece ayuda contextual local adaptada al caso/nivel de riesgo en lenguaje simple sin enviar texto del usuario; el endpoint `POST /api/explain-step` está desplegado con Bedrock pero la interfaz no lo usa | AWS, INN |
| **RF-10** | "Escuchar" | Debe | Reproduce solo la orientación fija de la guía con **Polly** (voz estándar en `us-east-2` para el idioma activo), con reproducir, estado de carga y detener. Si Polly falla, muestra un aviso visible y usa Web Speech API, eligiendo una voz natural con `selectBestBrowserVoice` y tono 1 | AWS, IMP |
| **RF-11** | Velocidad de voz | Debería | Selector 0,8× / 1× / 1,25× junto a `"Escuchar la guía"`, persistido | IMP |
| **RF-12** | Plan de acción final y exportación | Debe | Muestra la orientación práctica y botones **"Guardar esta guía (PDF)"**, **"Copiar pasos"** y **"Compartir guía"** (cuando el navegador soporta Web Share) para compartir con un familiar. El PDF, el texto copiado y compartido siguen [RNF-26](#65-datos-y-contenido): usan las mismas acciones prioritarias de catálogo cerrado que la pantalla y la voz, con resúmenes deterministas de señales y sin dominios, sin controles de pantalla, texto pegado/OCR, rutas/parámetros URL ni respuestas personales, con título acorde al origen (solo *"Guía de prueba"* en ejemplos) | FUN, IMP |
| **RF-13** | Retomar progreso | ~~Debería~~ Descartado *(D-19)* | Al recargar, ofrece continuar desde el último paso (guardado en `localStorage`) | IMP |
| **RF-14** | Idioma: español simple / inglés simple | Debe | Un selector cambia los textos de la interfaz, los 3 casos precargados, la orientación fija y el análisis de Bedrock (RF-04) y la voz de Polly (RF-10). La elección persiste | IMP, INN |
| **RF-15** | Aviso de uso | Debe | Visible en inicio y al subir una foto: *"Clara detecta señales de alerta y orienta; no reemplaza el canal oficial de tu banco u organismo ni el asesoramiento legal o médico. No subas documentos con datos personales reales."* (y su versión en inglés) | IMP |

---

## 6. Requisitos no funcionales

### 6.1 Accesibilidad

| ID | Requisito | Prioridad | Criterio de aceptación |
|----|-----------|-----------|------------------------|
| **RNF-01** | Contraste | Debe | Tema estándar con contraste **WCAG 2.2 AA** (≥ 4,5:1 en texto normal) |
| **RNF-02** | Modo alto contraste | Debe | Conmutador negro/amarillo, persistido en `localStorage` |
| **RNF-03** | Tamaño de texto | Debe | `A-` / `A+` con 3 niveles basados en `rem`; en el nivel máximo, sin scroll horizontal a 360 px de ancho |
| **RNF-04** | Objetivos táctiles | Debe | Controles interactivos ≥ 48 × 48 px, con texto visible además del ícono |
| **RNF-05** | 100% teclado | Debe | El flujo completo (Inicio → Resultado) se opera solo con `Tab`, `Shift+Tab`, `Enter` y `Espacio`, con foco siempre visible |
| **RNF-06** | Lector de pantalla | Debe | HTML semántico, `<label>` en cada campo, foco en el título al cambiar de pantalla, `aria-live="polite"` para ayudas y errores |
| **RNF-07** | Movimiento reducido | Debe | Respeta `prefers-reduced-motion` |
| **RNF-08** | Atajos de teclado | Podría | Atajos para Escuchar / Siguiente / Atrás, documentados en pantalla |
| **RNF-09** | Auditoría | Debe | Lighthouse Accessibility ≥ 95 y 0 errores críticos en axe (O-02) |

### 6.2 Privacidad y seguridad

| ID | Requisito | Prioridad | Criterio de aceptación |
|----|-----------|-----------|------------------------|
| **RNF-10** | Sin datos personales | Debe | Solo datos públicos, sintéticos o de prueba. Ningún dato de usuario se persiste en la nube |
| **RNF-11** | Imágenes efímeras | Debe | La foto se procesa en memoria en Lambda y se descarta; no se guarda en S3 ni en los logs |
| **RNF-12** | Sin secretos | Debe | Cero credenciales en el repo; la Lambda usa su rol IAM |
| **RNF-13** | Mínimo privilegio | Debe | El rol IAM solo permite `textract:DetectDocumentText`, `bedrock:InvokeModel` (ARN del modelo) y `polly:SynthesizeSpeech` |
| **RNF-14** | CORS acotado | Debe | La pila desplegada acepta solo el origen de CloudFront, configurado mediante `CorsOrigin`; la plantilla tiene `*` por defecto (brecha conocida) y admite un solo origen |

### 6.3 Costo y protección ante abuso

| ID | Requisito | Prioridad | Criterio de aceptación |
|----|-----------|-----------|------------------------|
| **RNF-15** | Presupuesto | Debe | AWS Budgets de USD 10 con alertas por email al 50% y 80%, configurado manualmente fuera de la plantilla |
| **RNF-16** | Límites de IA | Debe | Texto de OCR a Bedrock ≤ 8.000 caracteres; `maxTokens` de 1.500 (plan) y 400 (explicación) |
| **RNF-17** | Límites de voz | Debe | ≤ 1.500 caracteres por llamada a Polly |
| **RNF-18** | Throttling | Debe | API Gateway HTTP API con límite por defecto de 5 req/s (ráfaga 10) y topes por ruta en las rutas pagas: `1 req/s` (ráfaga `3`) en `/api/analyze-document` y `/api/speak`, `2 req/s` (ráfaga `5`) en `/api/explain-step`; en cuenta nueva con cuota Lambda de 10 sin reserva se usa `ReservedConcurrency=-1` per `plan.md §2.3` |

### 6.4 Rendimiento, operación y disponibilidad

| ID | Requisito | Prioridad | Criterio de aceptación |
|----|-----------|-----------|------------------------|
| **RNF-19** | Latencia | Debería | Analizar documento ≤ 20 s; explicar ≤ 6 s; voz ≤ 3 s (p50, medido en la demo) |
| **RNF-20** | Infra como código | Debe | El backend se despliega con **AWS SAM** (`sam deploy`) de forma reproducible |
| **RNF-21** | Observabilidad | Debería | Logs estructurados en **CloudWatch** con solo `event`, `route`, `statusCode`, `durationMs`, `errorCode` (sin tamaños ni contenido) y una alarma de errores de Lambda |
| **RNF-22** | Disponibilidad | Debe | La URL pública y la API siguen activas al menos hasta el **17/12/2026** |
| **RNF-23** | Navegadores | Debe | Probado con Chromium y Firefox en CloudFront y WebKit en Docker local; Edge, lector de pantalla y móvil físico pendientes de comprobación manual |

### 6.5 Datos y contenido

Regla general: Clara pide solo lo que cambia el consejo y dice con exactitud adónde va cada dato **en el lugar donde se ingresa** ([D-20](#12-registro-de-decisiones)). Estas reglas se aplican en el código (esquema y tests), no solo en el texto de la interfaz; el modelo de amenazas está en [`THREAT-MODEL.md`](THREAT-MODEL.md).

| ID | Requisito | Prioridad | Criterio de aceptación |
|----|-----------|-----------|------------------------|
| **RNF-24** | Nunca pedir datos personales | Debe | Clara no pide DNI/CUIL, nombre, dirección, teléfono, correo, fecha de nacimiento, datos de salud, claves, PIN, códigos de verificación, números de tarjeta, CBU/CVU ni datos de cuenta. La interfaz no genera ni muestra campos de texto libre o fechas; cualquier pregunta futura solo podrá salir de un **catálogo cerrado** opcional definido en el código, nunca generada por el modelo |
| **RNF-25** | Aviso veraz en el punto de uso | Debe | Junto a cada forma de ingresar información se dice qué pasa con ella, sin prometer de más: **texto pegado** → se revisa en el dispositivo hasta 4.000 caracteres por vez; si excede el límite, se conserva el texto editable, se indica el exceso y se sugiere revisarlo por partes sin emitir un resultado parcial; **foto** → se envía a AWS (Amazon Textract y Amazon Bedrock) para leer el texto; **"Escuchar la guía"** → se envía a Amazon Polly solo la orientación general fija, nunca el mensaje. Ninguna frase dice "nada se envía" si algo se envía |
| **RNF-26** | Salidas limpias | Debe | El PDF es un documento propio, no una captura: título acorde al origen, nivel de riesgo con palabra e ícono, por qué merece cuidado, señales detectadas de catálogo cerrado sin dominios, subdominios ni URLs, qué hacer si ya pagaste o diste datos, qué hacer ahora (con pasos concretos del catálogo según las señales), qué evitar, fecha y alcance. **No incluye** botones, menús, campos, texto pegado/OCR, prosa del modelo ni respuestas personales. "Copiar pasos" y "Compartir guía" siguen las mismas reglas |
| **RNF-27** | Texto del modelo como texto plano | Debe | Todo texto generado por Bedrock se limpia de formato (markdown como `**`, HTML) antes de mostrarse y se muestra como texto, nunca como HTML (`{@html}` prohibido). Ningún cuadro de texto permite autocompletado del navegador (`autocomplete="off"`) |
| **RNF-28** | Sin promesas de retención sin verificar | Debe | La interfaz no afirma qué conserva AWS hasta verificar la configuración desplegada ([P-03](#13-pendientes-abiertos)). Lo que sí se puede afirmar: Clara no guarda el contenido en una base de datos ni en el navegador ([D-05](#12-registro-de-decisiones), [D-19](#12-registro-de-decisiones)) |

---

## 7. Restricciones

- **Individual:** todo el diseño prioriza pocas piezas que desplegar y depurar.
- **Tiempo:** la entrega es el 14/12 ([§2.1](#21-fechas)).
- **Datos:** solo datos de prueba ([RNF-10](#62-privacidad-y-seguridad)).
- **Región:** `us-east-2` (ver [D-14](#12-registro-de-decisiones)), donde operan Bedrock y las voces estándar de Polly; la prueba de Textract con el rol de prueba fue denegada por una SCP de organización.
- **Video:** ≤ 5:00, excluyente ([E-06](#22-entregables-obligatorios)).

## 8. Fuera de alcance

- Autenticación (Cognito) o perfiles de usuario.
- Base de datos en la nube (DynamoDB/RDS).
- Integración con portales reales del Estado, bancos o sistemas de salud.
- PDF multipágina o archivos pesados.
- Almacenar imágenes o datos personales.
- Modo offline o app móvil nativa.
- Idiomas distintos de español e inglés.

### 8.1 Brechas conocidas frente a soluciones existentes y evolución futura

Al comparar Clara con herramientas de ciberseguridad, apps para personas mayores y lectores visuales existentes, las siguientes capacidades quedan explícitamente fuera de esta entrega (varias por decisión de diseño para sostener cero instalación, cero cuentas y cero PII):

- **Protección proactiva en tiempo real:** Clara actúa bajo demanda cuando la persona abre la web; no intercepta llamadas, SMS ni acciones críticas del sistema operativo como *Cordi*, *Trend Micro ScamCheck* o *Norton Genie*.
- **Entrada directa desde canales de mensajería:** no recibe mensajes reenviados dentro de WhatsApp, SMS o una extensión de navegador como *Ask Silver*, *Bitdefender Scamio* o *SeniorShield.ai*.
- **Inteligencia de amenazas viva:** analiza texto y fotos con reglas heurísticas (`scamRules.ts`) y Bedrock, pero no consulta listas activas de phishing, antigüedad de dominios ni reputación de números telefónicos.
- **Comprensión limitada del texto pegado:** el análisis local por reglas detecta pedidos explícitos (dinero, códigos, claves, tarjeta, control del dispositivo, anticipos y «cuentas seguras») y no comprende el contexto. Una prueba local con 20 frases nuevas marcó como Peligro 3 de 12 mensajes peligrosos, sin alertar sobre los 8 normales. El texto pegado no se envía a Bedrock. La muestra independiente reservada para M6 se evalúa aparte, en `plan.md` §10.
- **Otros vectores de fraude:** no analiza grabaciones de audio, videollamadas (*deepfakes*), escaneo dedicado de códigos QR ni PDF multipágina.
- **Red familiar automatizada:** el envío de la guía a un familiar es manual (PDF, copiar o compartir); no existe vinculación de cuentas ni alertas automáticas a terceros.
- **Cámara en vivo y asistencia humana:** opera sobre texto pegado o una foto puntual, sin lectura continua en cámara (*Seeing AI*) ni derivación a voluntarios humanos (*Be My Eyes*).

**Próximos pasos prioritarios (compatibles con cero PII y accesibilidad):**
1. Verificación en tiempo real del **dominio base sanitizado** contra listas públicas de phishing y antigüedad de dominio, sin guardar el mensaje del usuario.
2. Canal de entrada por **WhatsApp** que devuelva la misma guía accesible y audio de Polly sin exigir recordar una URL en un momento de urgencia.

---

## 9. Solución técnica de referencia

> Describe **cómo** se cumplen los requisitos. Si un detalle técnico cambia sin alterar un requisito, se actualiza acá y se registra como decisión.

### 9.1 Modelo de datos (`GuidePlan`)

Tanto los casos precargados, el texto pegado como las fotos subidas producen `GuidePlan`:

```typescript
export type StepKind = "info";
export type Language = "es" | "en";
export type RiskLevel = "low" | "medium" | "high";

export interface GuideStep {
  id: string;
  kind: StepKind;                // El análisis admite solo "info" (RNF-24)
  title: string;                 // Título corto y directo
  plainExplanation: string;      // Explicación en lenguaje cotidiano
  alertText?: string;            // Advertencia opcional

}

export interface GuidePlan {
  id: string;
  sourceType: "preset" | "upload";
  language: Language;
  title: string;
  summary: string;               // 2-3 líneas
  riskLevel: RiskLevel;
  riskSummary: string;           // Diagnóstico claro del semáforo de riesgo
  redFlags: string[];            // Señales de alerta detectadas (vacío si es seguro)
  detectedDomains: string[];     // Dominios/enlaces extraídos del texto
  recommendedActions: string[];  // Qué hacer ahora al terminar la guía
  checklistRequirements: string[];
  steps: GuideStep[];            // 1 a 12 pasos
}
```

### 9.2 Arquitectura

```text
Navegador ──HTTPS──► CloudFront ──► S3 (Svelte 5 + Vite + TS, SPA)
    │
    └──HTTPS──► API Gateway (HTTP API, throttling + CORS)
                    └──► Lambda (Node.js 20, una función)
                            ├──► Textract  DetectDocumentText   (intentado primero; prueba con rol de prueba denegada por SCP)
                            ├──► Bedrock   Nova Lite            (OCR multimodal + análisis estructurado)
                            └──► Polly     SynthesizeSpeech     (voz estándar)
        CloudWatch (logs + alarma) · Budgets (alertas) · SAM/CloudFormation (infra)
```

| Servicio | Rol | Requisitos |
|----------|-----|------------|
| **S3** | Hosting estático del frontend | E-05 |
| **CloudFront** (OAC → S3) | URL HTTPS pública y fallback SPA | E-05, RNF-22 |
| **API Gateway HTTP API** | 4 rutas (`GET /api/health` + 3 `POST`), CORS y throttling por ruta | RNF-14, RNF-18 |
| **Lambda** (Node.js 20) | Valida entradas y orquesta los servicios | RF-04, RF-09, RF-10 |
| **Textract** | OCR diseñado e intentado primero; prueba con rol de prueba denegada por SCP; ruta de producción no verificada independientemente | RF-04 |
| **Bedrock** — Amazon Nova Lite | OCR multimodal de respaldo + análisis estructurado; `explain-step` disponible pero sin uso en UI | RF-04, RF-05, RF-09, RF-14 |
| **Polly** (standard: `Lupe` es-US, `Joanna` en-US) | Voz; velocidad con SSML `<prosody rate>` | RF-10, RF-11, RF-14 |
| **CloudWatch** | Logs y alarma de errores | RNF-21 |
| **SAM / CloudFormation** | Infra como código | RNF-20 |
| **Budgets** | Alertas de gasto configuradas manualmente fuera de SAM | RNF-15 |

### 9.3 Contrato de API

| Endpoint | Entrada | Salida |
|----------|---------|--------|
| `GET /api/health` | — | `{ status: "ok", service: "clara-api" }` |
| `POST /api/analyze-document` | `{ imageBase64, mimeType, language }` | `GuidePlan` |
| `POST /api/explain-step` | `{ step, planTitle, question?, language }` | `{ explanation, example }` |
| `POST /api/speak` | `{ text, language, rate }` | `{ audioBase64, mimeType: "audio/mpeg" }` |

Errores: `{ error: { code, message } }`, donde `message` está en lenguaje humano, en el idioma pedido y listo para mostrar.

### 9.4 Estructura del repositorio

```text
clara/
├── frontend/              # Svelte 5 + Vite + TS
│   └── src/presets/       # 3 GuidePlan × 2 idiomas (.ts)
├── backend/               # Lambda Node.js 20 (handlers + esquemas zod)
├── design/                # Dirección visual e identidad de marca
├── template.yaml          # SAM
├── PRODUCT.md             # Este documento
├── DESIGN.md              # Sistema de diseño
├── THREAT-MODEL.md        # Modelo de amenazas
├── plan.md                # Plan de ejecución por fases
├── LICENSE                # MIT
└── README.md
```

---

## 10. Entrega

### 10.1 Guion del video (objetivo 4:30, límite duro 5:00)

No se explica código: se muestra **qué hace** el producto y **con qué servicio de AWS** se logró cada cosa.

| Tiempo | Bloque | Contenido | Cubre |
|--------|--------|-----------|-------|
| 0:00–0:30 | Problema y objetivo | Rosa necesita verificar un mensaje y saber qué hacer sin depender de terceros. | IMP |
| 0:30–1:00 | Inicio y accesibilidad | Abrir la URL; mostrar ejemplos, pegar texto o subir foto, tamaño, alto contraste y teclado. | FUN, IMP |
| 1:00–2:00 | Foto sintética | Confirmar envío; Lambda intenta Textract y recurre automáticamente al OCR multimodal Bedrock Nova Lite si falla; la prueba directa con el rol de prueba fue denegada por SCP y la ruta OCR de producción no se verificó independientemente. Bedrock analiza el texto y puede elevar el piso determinista. | AWS, INN |
| 2:00–3:10 | Resultado | Mostrar veredicto, evidencia determinista, recuperación urgente si aplica, pasos fijos, ayuda local, audio y exportación/compartir con familia; no se muestra prosa libre del modelo. | FUN, IMP |
| 3:10–4:10 | Componentes AWS | S3 aloja la web y CloudFront la distribuye; API Gateway HTTP API aplica throttling y llama a Lambda; Polly usa Lupe/Joanna; CloudWatch registra eventos y alarma; SAM despliega infraestructura y Budgets manual alerta del gasto. | AWS |
| 4:10–4:30 | Cierre | Recordar alcance y privacidad sin prometer retención de AWS; impacto comunitario y URL. | INN, IMP |

- **Plan B:** grabar por tomas. Si Bedrock falla al grabar, el recorrido se hace con un caso precargado.
- **Control final:** medir la duración del archivo exportado antes de subirlo; si pasa de 4:50, recortar.

### 10.2 Definition of Done (entrega válida)

La entrega está lista cuando **todo** lo siguiente es verdadero:

- [ ] Todos los **RF** con prioridad *Debe* cumplen su criterio de aceptación en la URL pública.
- [ ] Todos los **RNF** con prioridad *Debe* cumplen su criterio de aceptación.
- [ ] **E-01 a E-06** completos y cargados antes del corte propio (D-11).
- [ ] Duración del video verificada ≤ 5:00.
- [ ] El repositorio público no contiene secretos (revisado antes de hacerlo público).

---

## 11. Riesgos

| Riesgo | Impacto | Mitigación |
|--------|---------|------------|
| Demora en el acceso al modelo de Bedrock | Bloquea el análisis de fotos RF-04 | Habilitar Nova Lite **antes** de escribir código |
| Bedrock devuelve JSON inválido | Rompe RF-04 | Converse API con tool + JSON Schema forzado, validación `zod`, 1 reintento, error humano (D-04) |
| Foto ilegible u OCR pobre | Rompe RF-04 en la demo | Fotos de prueba preparadas y probadas; RF-05 como respaldo |
| Falla de red o de un servicio en vivo | Demo incompleta | Casos precargados sin API (D-06); voz con fallback (RF-10); video grabado por tomas |
| Abuso del endpoint público | Costo | RNF-15 a RNF-18 |
| Video > 5:00 | **Descalificación** | Guion de 4:30 y control final de duración |

---

## 12. Registro de decisiones

| ID | Fecha | Decisión | Motivo |
|----|-------|----------|--------|
| D-01 | 13/12 | Arquitectura 100% serverless (S3, CloudFront, API Gateway, Lambda) | Costo cero en reposo y pocas piezas para una sola persona |
| D-02 | 13/12 | Respaldo de OCR con Bedrock multimodal, **no Rekognition** | `DetectText` lee como máximo 100 palabras por imagen, insuficiente para documentos |
| D-03 | 13/12 | Modelo: Amazon Nova Lite (referencia regional reemplazada por D-14) | Bajo costo y multimodal; región operativa `us-east-2` |
| D-04 | 13/12 | JSON con la Converse API + tool forzada + `zod` + 1 reintento | Salida estructurada confiable |
| D-05 | 13/12 | Sin base de datos; estado en `localStorage` (alcance reemplazado por D-19: solo preferencias) | Cero datos personales en la nube; menos piezas |
| D-06 | 13/12 | Casos precargados como JSON estático en el frontend | La demo funciona sin IA ni red |
| D-07 | 13/12 | Una sola Lambda para las 3 rutas | Simplicidad de despliegue y depuración |
| D-08 | 13/12 | **Subir foto (RF-03/RF-04) es *Debe*** — decisión del usuario | Es la innovación central y suma Textract + Bedrock al criterio AWS (35%) |
| D-09 | 13/12 | **Español + inglés simples (RF-14) es *Debe*** — decisión del usuario | Cubre la barrera lingüística |
| D-10 | 13/12 | Región `us-east-1` (reemplazada por D-14) | Disponibilidad de los servicios necesarios |
| D-11 | 13/12 | Corte propio: entrega cargada el 14/12 antes de las 18:00 CDMX (21:00 Argentina) | Mantiene ~6 h de margen antes del cierre oficial ([D-13](#12-registro-de-decisiones)) |
| D-12 | 13/12 | Nombre definitivo: **Clara** | Corto, cercano, accesible y 100% bilingüe ES/EN (cierra [P-01](#13-pendientes-abiertos)) |
| D-13 | 13/12 | Cierre oficial confirmado: 14/12 23:59 UTC-6 (15/12 02:59 ARG) | Verificado en `reglas.aws.cero.docx` §3; se mantiene corte propio D-11 (cierra [P-02](#13-pendientes-abiertos)) |
| D-14 | 13/12 | Región operativa: `us-east-2` (Ohio) y Polly motor `standard` (`Lupe` es-US, `Joanna` en-US) | Los proyectos AWS en LatAm aplican SCP restringida a `us-east-2`; Bedrock Nova Lite (texto, `toolChoice` y multimodal) funciona en `us-east-2`; la prueba de Textract con el rol de prueba fue denegada por SCP; la ruta OCR de producción no se verificó independientemente. Polly opera con motor `standard` (reemplaza D-10) |
| D-15 | 13/12 | Enfoque híbrido de Clara: entender trámites + detectar señales de estafa antes de actuar | Reutiliza reglas deterministas en backend (`scamRules.ts`) + análisis Bedrock + semáforo de riesgo y plan de acción compartible; diferencia a Clara de un chat genérico y cubre los huecos de Norton Genie, Scamio, GOV.UK y Seeing AI |
| D-16 | 13/12 | Identidad visual Warm Linen Reading Desk con violeta y logo Mensaje resaltado | Dirección comp-led aprobada; conserva alto contraste negro/amarillo de RNF-02 (ver Identidad visual aprobada) |
| D-17 | 13/12 | Frontend migrado a Svelte 5 + Vite + TypeScript (reemplaza React) | Menor bundle JS para dispositivos modestos, compilación directa al DOM real y control limpio de foco/accesibilidad manteniendo los mismos estilos D-16 y tests E2E Playwright + axe-core |
| D-18 | 14/12 | Promovido RF-05 (respaldo OCR multimodal con Bedrock Nova Lite) y documentada cuota Lambda en cuenta nueva | La prueba directa de `textract:DetectDocumentText` con el rol de prueba fue denegada por una SCP de AWS Organizations; no se verificó independientemente la ruta OCR de producción. La cuota Lambda es 10/10 sin reserva; el fallback multimodal está implementado y se usa `ReservedConcurrency=-1` |
| D-19 | 14/12 | Descartado RF-13 (retomar progreso); Fase 4 se limita a RF-11 + SEO (`meta-description`, `robots.txt`) | Retomar exige guardar en `localStorage` el plan derivado del documento real del usuario; en equipos compartidos (bibliotecas, familiares) eso deja contenido sensible expuesto y contradice el enfoque cero-PII. Solo se persisten preferencias de accesibilidad (idioma, contraste, tamaño, velocidad de voz) |
| D-20 | 14/12 | Datos mínimos y salidas limpias: nunca pedir datos personales; aviso veraz de adónde va cada dato; PDF propio sin controles ni respuestas; texto del modelo como texto plano (RNF-24 a RNF-28; modifica RF-03, RF-04, RF-07, RF-08, RF-12 y §9.1; el caso *Turno médico* deja de pedir la fecha) | En la demo, Bedrock generó un campo que pedía el DNI y mostró texto con `**`; el aviso decía "nada se envía" aunque la foto sí se envía; el PDF era una captura con botones y respuestas. La persona tiene que entender qué pasa con cada dato |
| D-21 | 14/12 | Flujo resultado-primero en 2 pantallas (`Inicio` -> `Resultado`), ayuda contextual local, unificación de alertas L18, limpieza de código muerto de 4 etapas y renombre `product.md` → `PRODUCT.md` | El recorrido de 4 etapas ocultaba lo urgente y mostraba campos innecesarios. La interfaz unifica `Peligro`/`Cuidado`/`Trámite habitual` con color + forma/ícono/borde (sin usar amarillo de botón en alertas HC), coloca velocidad de voz junto al audio y quita `ExplanationStage`/`ActionPlanStage`/`ProgressBar` e inputs heredados |
| D-22 | 14/12 | Evidencia determinista específica para fotos (`photoEvidence`) + pregunta opcional de catálogo cerrado (`expected-message`) útil solo en riesgo `medium` (*Cuidado*) + limpieza lineal de HTML en `awsClients.ts` | La foto necesitaba mostrar por qué se marcó el riesgo sin exponer OCR ni prosa libre del modelo (`signalCodes` + `flaggedDomains` sobrescritos desde `scamRules.ts`). La pregunta `"¿Esperabas este mensaje o aviso?"` se acotó a `medium` con 3 planes de pasos concretos (incluido `"No sé"`), vive únicamente en memoria y no entra en PDF, copia ni Polly |

---

## 13. Pendientes abiertos

| ID | Pendiente | Estado | Resolución |
|----|-----------|--------|------------|
| P-01 | Nombre definitivo del producto | **Cerrado** | **Clara** ([D-12](#12-registro-de-decisiones)) |
| P-02 | Hora límite oficial de entrega | **Cerrado** | 14/12 23:59 UTC-6 / 15/12 02:59 ARG (`reglas.aws.cero.docx` §3, [D-13](#12-registro-de-decisiones)) |
| P-03 | Qué conserva AWS de lo que se envía | **Parcialmente verificado** *(14/12)* | Verificado en solo lectura en `us-east-2`: registro de invocaciones de Bedrock **desactivado**, logs de acceso de API Gateway **desactivados** (`AccessLog: null`), logs de Lambda en CloudWatch con retención de **7 días** (solo metadatos, sin cuerpo ni texto). La política de organización `AISERVICES_OPT_OUT_POLICY` devolvió `AccessDeniedException` desde la cuenta miembro, por lo que **sigue vigente [RNF-28](#65-datos-y-contenido)** (sin promesas de retención ni borrado de AWS en la interfaz) |
