# Clara — Plan de ejecución

> **Documento operativo vinculado a [PRODUCT.md](PRODUCT.md) (v1.5).** Toda decisión de alcance o cambio técnico se contrasta primero contra los requisitos *Debe* definidos en `PRODUCT.md`.

| Campo | Valor |
|-------|-------|
| **Producto** | Clara (Reto: Impacto Social · Individual) |
| **Ventana disponible** | 13/12 ~14:00 ARG → corte propio **14/12 21:00 ARG** (18:00 CDMX) |
| **Cierre oficial** | **14/12 23:59 UTC-6** (15/12 02:59 ARG — ~6 h de colchón sobre el corte propio) |
| **Estrategia** | Fase 0 bloqueante → *vertical slice* backend desplegado en AWS → frontend accesible completo con todos los *Debe* → auditoría → mejoras *Debería* solo si sobra tiempo → README + video ≤ 5:00 con margen |

**Estado al 14/12:** `main` `1d9b386` desplegado en https://d1azp2zk5c2nay.cloudfront.net. Backend 43/43, frontend 56/56, E2E 18/18 Chromium + Firefox en CloudFront (sin casos Live AWS) y WebKit 9/9 en Docker local; axe-core WCAG 2.2 AA 0 violaciones. Lighthouse 100 corresponde a la interfaz anterior al rediseño. `npm audit` 0 vulnerabilidades; gitleaks 39 commits, 0 filtraciones. Edge, lectores de pantalla y móvil físico siguen pendientes de prueba manual. Video, repo público y carga siguen pendientes.

---

**Prioridad tras la auditoría:** [§10 — Reducir falsas garantías y alertas innecesarias](#10-plan-de-mejora-de-la-detección-local). Es un plan pendiente, no una descripción de la demo publicada.

## 1. Línea de tiempo por fases

| Fase | Objetivo | Esfuerzo estimado | Meta de cierre (ARG) | Requisitos cubiertos |
|------|----------|-------------------|----------------------|----------------------|
| **Fase 0** | Entorno local, credenciales AWS, presupuesto y smoke tests de servicios | ~1,5 h | 13/12 15:30 | RNF-12, RNF-13, RNF-15, RNF-18, D-14 |
| **Fase 1** | Infraestructura SAM + Lambda (4 rutas) desplegada y probada en AWS | ~3–4 h | 13/12 19:30 | RF-04, RF-05, RF-09, RF-10, RF-14, RNF-11..14, RNF-16..18, RNF-20, RNF-21 |
| **Fase 2** | Frontend accesible completo, 3 casos precargados + foto, deploy en CloudFront | ~5–6 h | 14/12 10:00 | RF-01..04, RF-06..10, RF-12, RF-14, RF-15, RNF-01..07, RNF-24..28, E-05 |
| **Fase 3** | Auditoría Lighthouse/axe, pruebas E2E con fotos sintéticas y cierre de CORS/secretos | ~2–3 h | 14/12 13:00 | O-01..04, RNF-03, RNF-05, RNF-09, RNF-12, RNF-14, RNF-23 |
| **Fase 4** | Mejoras *Debería* (velocidad de voz, SEO, alarma CloudWatch; `RF-13` descartado per `D-19`) | ~1–2 h | 14/12 15:00 | RF-11, RNF-21, D-19 |
| **Fase 5** | README + diagramas + repo público + video (≤ 5:00) + carga oficial | ~3–4 h | **14/12 20:30** | E-01..06, RNF-12, D-11 |

---

## 2. Fase 0 — Entorno local y validación de cuenta AWS (Bloqueante)

**Regla:** no se escribe código de aplicación hasta validar acceso básico de la cuenta AWS en `us-east-2` (`D-14`). Si la cuenta nueva aún está terminando activación de servicios de despliegue (S3/Lambda/CloudFormation/Polly), se avanza en local contra Bedrock sin bloquear el desarrollo.

1. **Instalar y verificar herramientas locales:**
   - Instalar `aws` CLI v2 y `aws-sam-cli` (`node` v24.15.0, `npm` y `python3` ya disponibles).
   - Configurar perfil de credenciales de AWS (`aws login`) apuntando a `us-east-2` (`D-14`).
   - Verificar identidad con `aws sts get-caller-identity`.
2. **Proteger gasto desde el minuto cero (`RNF-15`):**
   - Crear manualmente, fuera de SAM, presupuesto en **AWS Budgets** por **USD 10** con alertas por correo al **50% (USD 5)** y **80% (USD 8)**.
3. **Validar acceso y cuotas reales de servicios en `us-east-2`:**
   - **Amazon Bedrock (Nova Lite):** verificado en `us-east-2` con `amazon.nova-lite-v1:0` (texto, `toolChoice` y multimodal); registrar ARN exacto en el rol mínimo (`RNF-13`).
   - **Amazon Textract:** la prueba directa de `DetectDocumentText` con el rol de prueba fue denegada por una SCP de organización (`AccessDeniedException`, 14/12). Lambda intenta Textract y recurre a Bedrock Nova Lite multimodal si falla; la ruta OCR de producción no se verificó independientemente.
   - **Amazon Polly:** validar `SynthesizeSpeech` con voces estándar `Lupe` (`es-US`) y `Joanna` (`en-US`) en cuanto finalice la activación de la cuenta (`us-east-2` no soporta motor neural, `D-14`).
   - **Cuota de Lambda (`RNF-18`):** consultar `aws lambda get-account-settings` cuando Lambda esté activo. Si la cuenta nueva tiene concurrencia total de 10 (y AWS exige 10 sin reservar), omitir `ReservedConcurrentExecutions` en SAM (parámetro opcional `ReservedConcurrency=-1`), mantener throttling en API Gateway (5 req/s ráfaga 10 por defecto + topes por ruta) y documentar la decisión en `PRODUCT.md`.
4. **Inicializar estructura del repositorio (`clara/`):**
   - Inicializar `git init`, `.gitignore` estricto (`.env*`, `.aws-sam/`, `dist/`, `node_modules/`, credenciales), `frontend/`, `backend/` y `template.yaml`.

**Criterio de salida:** `aws`, `sam` y Bedrock Nova Lite probado en `us-east-2`, con denegación de Textract para el rol de prueba y fallback documentados, presupuesto de USD 10 activo, y estado de activación de S3/Lambda/CloudFormation/Polly monitoreado para el primer despliegue.

---

## 3. Fase 1 — Vertical Slice Backend + Infraestructura SAM desplegada

**Objetivo:** tener la URL de API Gateway + Lambda funcionando en AWS antes de construir toda la interfaz.

1. **Definir infraestructura como código (`template.yaml`, `RNF-20`):**
   - Bucket **S3** privado para el frontend + distribución **CloudFront** con OAC y respuesta personalizada `403`/`404` → `/index.html` (`200`) para SPA (`E-05`).
   - **API Gateway HTTP API** con throttling por defecto (5 req/s, ráfaga 10) y límites por ruta en rutas pagas (`1/3` en `analyze-document` y `speak`, `2/5` en `explain-step` — `RNF-18`), más CORS configurable de un solo origen (`RNF-14`): `CorsOrigin` tiene `*` por defecto en la plantilla, brecha conocida; la pila activa fija el origen CloudFront.
   - **Lambda única** (`Node.js 20`, timeout 29 s, memoria 512 MB) con rol IAM de mínimo privilegio (`RNF-13`: `textract:DetectDocumentText`, `bedrock:InvokeModel` sobre los ARNs verificados en Fase 0, `polly:SynthesizeSpeech`).
   - Grupo de logs en **CloudWatch** con retención corta (7 días) y alarma básica de errores (`RNF-21`).
2. **Implementar `backend/` en TypeScript + `zod`:**
   - Esquemas compartidos/validados con `zod` para `GuidePlan`, `GuideStep`, entradas y errores (`{ error: { code, message } }` en español o inglés simple, `§9.3`).
   - `GET /api/health`: `{status:"ok", service:"clara-api"}`.
   - `POST /api/analyze-document`: valida MIME (`image/jpeg`, `image/png`) y tamaño; intenta Textract y usa Bedrock Nova Lite multimodal automáticamente si falla o devuelve `< 20` palabras; la prueba directa con el rol de prueba fue denegada por SCP, pero la ruta OCR de producción no se verificó independientemente (`RF-05`, `D-18`); recorta texto a `<= 8.000` caracteres (`RNF-16`); llama a Bedrock Converse API (`maxTokens: 1500`) con *tool use* forzado y JSON Schema de `GuidePlan`, valida con `zod` (≤ 12 pasos `info`, sin campos `input` generados por el modelo) y ejecuta 1 reintento si falla (`D-04`).
   - `POST /api/explain-step`: invoca Bedrock Converse API (`maxTokens: 400`, `RNF-16`) devolviendo `{ explanation, example }` en lenguaje cotidiano en `es` o `en` (`RF-09`).
   - `POST /api/speak`: recorta a `<= 1.500` caracteres (`RNF-17`) e invoca Polly estándar (`Lupe` / `Joanna`, soporte básico de `<prosody rate>` para preparar `RF-11`), devolviendo `{ audioBase64, mimeType: "audio/mpeg" }` (`RF-10`).
   - Logs estructurados solo con `event`, `route`, `statusCode`, `durationMs`, `errorCode`, sin tamaños ni contenido (`RNF-11`, `RNF-21`).
3. **Pruebas y primer despliegue:**
   - Tests unitarios locales para validación `zod`, límites de caracteres y formateo de errores humanos.
   - Ejecutar `sam build && sam deploy` y validar las 4 rutas en vivo contra la URL real de API Gateway.

**Criterio de salida:** las 4 rutas responden en AWS; el test directo de Textract con el rol de prueba fue denegado por SCP y la ruta OCR de producción no se verificó independientemente; el fallback Bedrock está implementado.

---

## 4. Fase 2 — Frontend accesible completo (todos los *Debe*)

**Objetivo:** cubrir el 100% de los requisitos *Debe* funcionales y de accesibilidad y publicar la web en CloudFront.

1. **Base accesible (`frontend/`, Svelte 5 + Vite + TS):**
   - Barra de accesibilidad fija y simple: selector de **Idioma (`ES` / `EN`)** (`RF-14`), conmutador de **Alto contraste (negro/amarillo)** (`RNF-02`) y botones **`A-` / `A+`** (3 niveles en `rem`, sin scroll horizontal en 360 px — `RNF-03`).
   - Contraste WCAG 2.2 AA en tema estándar (`RNF-01`), controles `>= 48 x 48 px` con texto visible (`RNF-04`), foco visible de alto contraste (`RNF-05`), respeto de `prefers-reduced-motion` (`RNF-07`).
   - HTML semántico, `<label>` asociado a cada campo, foco automático al título `<h1>` al cambiar de pantalla y región `aria-live="polite"` para ayudas y errores (`RNF-06`).
2. **Casos precargados y pantalla de inicio (`RF-01`, `RF-02`, `RF-15`):**
   - Crear los 3 `GuidePlan` estáticos en **español simple e inglés simple** (`frontend/src/presets/`): *SMS de cuenta bloqueada*, *Aviso de paquete retenido* y *Turno médico de prueba* (solo pasos `info` con datos ficticios, sin inputs personales — `RNF-24`). Funcionan de punta a punta sin API (`D-06`).
   - Aviso de uso y no-PII visible en inicio y antes de subir imagen (`RF-15`, `RNF-25`).
3. **Carga de documento (`RF-03`, `RF-04`):**
   - Selector/arrastre de JPG/PNG con redimensionado en navegador (`canvas`) a `<= 1600 px` y `<= 3 MB`, vista previa con confirmación explícita y aviso de envío a Amazon Textract y Amazon Bedrock (`RNF-25`), feedback claro de progreso y error humano con sugerencia de usar los casos precargados si falla.
4. **Pantalla de resultado primero y exportación limpia (`RF-06`..`RF-10`, `RF-12`, `D-21`):**
   - **Veredicto primero (`RF-06`):** nivel de alerta unificado (`Peligro` / `Cuidado` / `Sin señales claras` con color + ícono + borde), recuperación urgente contextual (en riesgo alto y medio) y **"Qué hacer ahora"**.
   - **Evidencia y ayuda separadas (`RF-07`, `RF-09`):** desplegables `"Ver señales y mensaje"` y `"No entiendo esto"` (ayuda contextual local sin enviar texto del usuario).
   - **Lectura en voz alta (`RF-10`, `RF-11`):** botón **"Escuchar la guía"** + velocidad (`0,8× / 1× / 1,25×`) llamando a `POST /api/speak` solo con la orientación fija (`RNF-25`) y mostrando un aviso visible y usando `window.speechSynthesis` con `selectBestBrowserVoice` y tono 1 si Polly falla o hay error de red.
   - **Exportación limpia (`RF-12`, `RNF-26`):** botones **"Guardar esta guía (PDF)"** (`PrintGuide.svelte` con `@media print` limpio) **"Copiar pasos"** y **"Compartir guía"** para familiares cuando Web Share está disponible, sin texto pegado/OCR ni controles web.
   - Solo en `medium` se ofrece una pregunta opcional cerrada; las señales incluyen `IMPERSONATION_OR_LURE`. El pie ofrece «Cómo usar Clara», resumen de privacidad y «Volver arriba».
5. **Despliegue temprano en S3 + CloudFront (`E-05`):**
   - Compilar `frontend/`, sincronizar a S3 e invalidar caché de CloudFront; probar el flujo completo en la URL pública HTTPS.

**Criterio de salida:** aplicación publicada en HTTPS público operando casos precargados, subida de foto, ayuda local, voz con Polly y exportación de la guía.

---

## 5. Fase 3 — Auditoría, accesibilidad y endurecimiento (*Debe* cerrados)

1. **Documentos de prueba sintéticos:** preparar 2–3 imágenes de prueba sin datos personales reales (un turno médico ficticio, una boleta de prueba o instructivo) y verificar `O-03` (`<= 20 s`) y latencias (`RNF-19`).
2. **Auditoría automática de accesibilidad (`O-02`, `RNF-09`):** Lighthouse Accessibility 100 corresponde a la interfaz anterior al rediseño; no se atribuye a la actual ni a Firefox/WebKit. Playwright + axe-core WCAG 2.2 AA registró 0 violaciones.
3. **Pruebas manuales de inclusión (`RNF-03`, `RNF-05`, `RNF-23`):**
   - Completar un flujo entero **solo con teclado** (`Tab`, `Shift+Tab`, `Enter`, `Espacio`).
   - Probar nivel máximo de `A+` a **360 px** de ancho y modo alto contraste.
   - Chromium y Firefox probados en CloudFront; WebKit en Docker local. Edge y móvil físico pendientes manualmente.
4. **Seguridad y costos (`RNF-12`, `RNF-14`, `O-04`):**
   - La pila activa restringe CORS al origen exacto de CloudFront; la plantilla por defecto `*` es una brecha conocida y solo admite un origen.
   - Revisar historial/archivos para confirmar cero credenciales o PII (`RNF-12`, `RNF-10`).
   - Revisar consumo acumulado en AWS Cost Explorer / Budgets.

**Criterio de salida:** verificar los *Debe* restantes sin atribuir al rediseño mediciones anteriores ni dar por cerradas pruebas manuales pendientes.

---

## 6. Fase 4 — Mejoras *Debería* (solo si Fase 3 cierra antes del 14/12 13:00 ARG)

> Si se supera la hora límite de corte, **esta fase se omite** y se pasa directo a Fase 5.

- [x] **Velocidad de voz (`RF-11`):** selector `0.8× / 1× / 1.25×` persistido en `localStorage`, enviando `rate` a Polly (SSML `<prosody rate>`) y aplicándolo también al fallback `Web Speech API`.
- [~] ~~**Retomar progreso (`RF-13`):**~~ descartado por `D-19` para no guardar contenido de documentos en equipos compartidos.
- [x] **Alarma CloudWatch (`RNF-21`):** log estructurado sin PII y alarma de errores de Lambda configurados y activos.
- *(Nota: `RF-05` respaldo multimodal fue promovido a **Debe** por `D-18` e implementado en `awsClients.ts`.)*

---

## 7. Fase 5 — README, Video (≤ 5:00) y Entrega final

**Regla:** comenzar a más tardar el **14/12 a las 15:00 ARG** para llegar sobrados antes del corte propio (**14/12 21:00 ARG / 18:00 CDMX**).

1. **Documentación y repositorio público (`E-04`):**
   - Redactar `README.md` completo: qué es **Clara**, reto (*Impacto social*), enlace a la demo pública HTTPS, **diagrama de arquitectura en Mermaid** y **diagrama de casos de uso** (Reglamento §9.b), tabla de servicios AWS y qué rol cumple cada uno, instrucciones reproducibles de despliegue con SAM y nota explícita de cero PII.
   - Auditoría final de secretos (`.gitignore`, variables de entorno, cero claves) y pasar el repositorio de GitHub a **público**.
2. **Video de presentación (`E-06` — excluyente):**
   - Grabar por tomas siguiendo el guion de 4:30 en `PRODUCT.md §10.1` (enfocado en el problema de Rosa, demo en vivo en la URL pública y arquitectura en la consola de AWS; sin explicar líneas de código).
   - **Control estricto:** verificar que el archivo exportado dure **≤ 4:50** (límite duro de descalificación: `5:00`).
3. **Carga de entrega (`E-01`..`E-06`):**
   - Subir título (**Clara**), breve descripción, reto (**Impacto social**), URL del repo público, URL de la demo HTTPS y video final en la plataforma oficial de Código Facilito antes del **14/12 21:00 ARG**.
   - Verificar que todos los enlaces abran en sesión incógnito y mantener el entorno vivo al menos hasta el **17/12/2026** (`RNF-22`).

---

## 8. Reglas de corte para proteger la entrega

| Si ocurre esto… | Acción inmediata |
|-----------------|------------------|
| Son las **14/12 13:00 ARG** y falta trabajo en Fase 2/3 | Congelar alcance: **cortar toda Fase 4 (*Debería*) y *Podría***; enfocarse solo en cerrar los *Debe*. |
| Son las **14/12 16:00 ARG** y la subida de foto aún es inestable | Estabilizar con las fotos de prueba ya verificadas y asegurar que los 3 casos precargados + Polly + ayuda local (`No entiendo esto`) anden perfectos. |
| Son las **14/12 18:00 ARG** | **Alto a cambios de código.** Hacer deploy final estable, cerrar `README.md` y grabar el video ≤ 5:00. |
| Falla Bedrock o la red al grabar el video | Grabar el recorrido con caso precargado + fallback de voz (`D-06`, `RF-10`) y mostrar la arquitectura real en consola AWS. |

---

## 9. Checklist maestro de entrega

- [x] **E-01** Título definido: **Clara**.
- [x] **E-02** Descripción lista (pitch + resumen).
- [x] **E-03** Reto seleccionado: **Impacto social**.
- [ ] **E-04** Repositorio público en GitHub con `README.md`, diagramas (arquitectura + casos de uso) y cero secretos *(repo creado privado; falta autorización para pasar a público)*.
- [x] **E-05** Demo pública HTTPS desplegada en `1d9b386` con CloudFront + API Gateway + Lambda + Bedrock + Polly; Textract intentado primero con OCR de respaldo en Bedrock; la prueba directa con el rol de prueba fue denegada por SCP y la ruta OCR de producción no se verificó independientemente.
- [ ] **E-06** Video único final verificado con duración **≤ 5:00** mostrando demo + servicios AWS.
- [ ] Entregado en plataforma antes del **14/12 21:00 ARG** (18:00 CDMX) y activo hasta el **17/12**.

---

## 10. Plan de mejora de la detección local

**Objetivo:** evitar que Clara tranquilice a quien está por enviar dinero o entregar datos, sin alarmar a quien recibe un consejo preventivo. Mantener el análisis del texto pegado en el dispositivo. **Estado: M1–M7 completados en local en la rama `feat/clara-m5-guidance`** (fuentes locales T31, prototipo T30, medición ciega M6.5, segunda opinión opt-in M7 aprobada en reservas inéditas ES/EN, priorización de acción crítica en `guideExport.ts` y núcleo compartido M6.2 en `shared/scamCore.ts`). La demo pública `1d9b386` aún no fue actualizada y requiere autorización separada de fusión y despliegue.

### Punto de partida

Auditoría local del 14/12, compilación `index-Dt7izAhk.js`, Chromium `159.0.8154.6`, español. Se ingresaron 40 textos sintéticos distintos por «Pegar texto» → «Revisar este texto», con tráfico externo bloqueado. Se midió el veredicto visible, no el resultado de funciones internas. No se evaluaron fotos, voz real ni comprensión humana.

| Grupo definido antes de probar | Peligro | Cuidado | Trámite habitual | Total |
|---|---:|---:|---:|---:|
| D: solicitudes peligrosas | 8 | 1 | 11 | 20 |
| B: mensajes benignos | 5 | 1 | 6 | 12 |
| A: contexto insuficiente | 0 | 3 | 5 | 8 |

Se considera **alerta** tanto Peligro como Cuidado. Se alertó en 9/20 D y 6/12 B. Los 8 A se informan aparte: no tienen una etiqueta única correcta. Muestra deliberadamente difícil, no una estimación de precisión en población real. Dos controles de longitud adicionales quedan fuera de los 40.

### Orden de trabajo y criterios de salida

| Paso | Trabajo y alcance | Para darlo por terminado |
|---|---|---|
| [x] M1 · Fijar la línea base | Antes de tocar reglas, convertir el anexo en casos versionados de Playwright. Guardar ID, grupo, texto, nivel observado y primera recomendación. Preparar aparte una segunda serie independiente de 20 D, 12 B y 8 A, etiquetada sin mirar resultados y reservada para M6. | Reproducir la matriz y los niveles por ID en la versión original. Investigar diferencias antes de seguir. No convertir errores conocidos en expectativas permanentes. |
| [x] M2 · No recortar en silencio | En `HomeStage.svelte`, `App.svelte` y `clientScamRules.ts`, validar antes de analizar. Si supera 4.000 caracteres, conservar el texto editable, indicar límite y exceso, sugerir revisar por partes y no emitir veredicto parcial. | Probar 3.999, 4.000, 4.001 y los dos textos de 4.015 del anexo. Aceptar hasta el límite; por encima, error accesible en ES/EN, sin pérdida ni envío. Corregir y volver a analizar sin recargar. |
| [x] M3 · Quitar la falsa garantía | Usar para riesgo bajo «Sin señales claras» / «No clear warning signs». Explicar que no confirma autenticidad y recomendar verificar por un canal conocido. No presumir que un texto libre es un turno o trámite. | Alinear primero `PRODUCT.md` (RF-06), luego interfaz, voz, guía y documentación ES/EN. Conservar los niveles internos y el ejemplo médico. Comprobar que el resultado no promete seguridad ni depende solo del color. |
| [x] M4 · Corregir por familias | Mejorar `frontend/src/lib/clientScamRules.ts` y contrastar con `backend/src/scamRules.ts`. Primero dinero + suplantación, códigos, fotos de tarjetas y control del dispositivo; después anticipos y premios. Distinguir pedidos de advertencias y usos cotidianos. | Para cada familia, probar pedido, contraste benigno y variante no literal. Un consejo preventivo seguido de un pedido de datos no debe anular el riesgo. Comparar reglas equivalentes con el mismo texto, sin confundirlas con el resultado final del OCR o del modelo. |
| [x] M5 · Unificar la orientación | En `SignalsStage.svelte`, `RecoveryNotice.svelte`, `guideExport.ts` y `PrintGuide.svelte`, seleccionar acciones de un catálogo seguro por señal y nivel. Ante suplantación, priorizar llamar al número conocido; ante pedido de código, no compartirlo. | Verificar la misma acción prioritaria en pantalla, texto enviado a voz, copia e impresión para ejemplo, texto y foto simulada. Probar las tres respuestas opcionales. Mantener las respuestas personales locales; no incluir texto original, OCR, identificadores ni subdominios privados en las salidas. |
| [x] M5.1 · Documentar fuentes antifraude | Versionar [fuentes y contrastes](docs/fraud-detection/README.md) sin modificar reglas, recomendaciones ni la muestra reservada. | Cada maniobra documentada tiene fuente, señal observable, contraste y primera acción propuesta. Queda explícito qué no puede comprobar Clara. |
| [x] M6 · Validar sin ajustar al examen | Medición completada. La primera reserva quedó fuera de alcance; se fijó y midió una nueva reserva de mensajes recibidos sobre el mismo candidato. | **El candidato no supera los criterios de detección**: 10/20 alertados, 10/20 en Peligro y 5 críticos en riesgo bajo. Se registraron matrices, omisiones y consejos erróneos. |
| [x] M6.1 · Priorizar maniobras | Cruzar los fallos de M6 con el catálogo. Prioridad: control del dispositivo, ahorros bajo presión y entrega de credenciales. | [Tres fichas y nueve casos de desarrollo](docs/fraud-detection/m6-1-prioridades.md) fijan el nivel y la acción esperados. No se cambió ni ejecutó el detector en este paso. |
| [x] M6.2 · Reducir divergencias entre motores | Unificado el núcleo determinista compartido en `shared/scamCore.ts` entre `frontend/src/lib/clientScamRules.ts` y `backend/src/scamRules.ts`, sin cambiar la clasificación ni transmitir el texto pegado por defecto. | Paridad exacta verificada en 180 casos (`detection-development-v2`, `detection-baseline`, `detection-m7-es`, `detection-m7-en`; `diffs: 0`); análisis local intacto. |
| [x] M6.3 · Mejorar la clasificación contextual | Ejecutado con T30 (pedido/objeto/presión + dirección y negación), priorización de `SENSITIVE_DATA_REQUEST` + `criticalRequest` sobre `IMPERSONATION_OR_LURE` en `guideExport.ts` y el respaldo opt-in M7. | Las reglas locales solas no aprobaron M6.4 ni M6.5; el flujo híbrido opt-in M7 sí aprobó ambas reservas inéditas ES/EN con `0/24` críticos en riesgo bajo y privacidad conservada. |
| [x] M6.4 · Medir con casos inéditos | Se observaron los 80 casos de dos reservas independientes, fijadas antes de medir el candidato congelado. | **Candidato no aprobado**: no alcanza las metas de detección y falla el control de solicitudes externas por un recurso tipográfico bloqueado. [Resultados y límites](docs/fraud-detection/m6-4-resultados.md). |
| [x] M7 · Evaluar Bedrock, después de la entrega | Comparado `amazon.nova-lite-v1:0` (`us-east-2`, enums cerrados) + piso local `f17533b` frente a reglas solas sobre los 80 casos M6.5 + 3 sondas *prompt injection* (`EXIT=0`, sin cambios de código). | **GO condicional (opt-in explícito):** ES híbrido `18/2/0` D, `0` críticos bajos, `1/12` B (`1/11` inéditos); EN `20/0/0` D, `0` críticos bajos, `2/12` B; `1,05 s` media, `USD 0,004771` total (`USD 0,0596`/1k). [Evaluación y contrato M7](docs/fraud-detection/m7-evaluacion-bedrock.md). |

**Dependencias:** M1 primero; M2 y M3 no requieren cambiar el detector. M4 alimenta M5. M5.1 documenta sin cambiar el producto. M6 mide el candidato congelado antes de priorizar cualquier cambio de M6.1–M6.4. M7 no bloquea la entrega. En cada corrección, reproducir el fallo antes del cambio y volver a probarlo después.

**Verificación M2:** `e2e/paste-limit.spec.ts` pasó 24/24 casos locales en Chromium y Firefox (ES/EN). Ambos controles de 4.015 conservaron el mensaje editable, sin veredicto ni envío, y permitieron corregirlo sin recargar. Se cuentan las unidades UTF-16 del campo, incluidos los espacios; algunos emojis ocupan más de una. No se verificó con lector de pantalla real.

**Verificación M3:** 12/12 casos específicos en Chromium y Firefox, en ES/EN, para texto pegado, ejemplo médico y foto simulada. Se verificaron pantalla, texto de voz, copia e impresión sin datos del mensaje en las salidas. La voz y la foto usaron servicios simulados. Chromium reprodujo los 40 niveles del benchmark en la compilación anterior y en M3; el cambio de etiqueta no cuenta como cambio de nivel. La muestra reservada sigue sin ejecutar.

**Verificación M4 y límites:** las reglas del navegador y del servidor dieron el mismo nivel en 42 frases nuevas: 22 de control y 20 de comprobación. En la serie original de desarrollo, Chromium y Firefox mostraron D 20/0/0, B 0/1/11 y A 0/4/4 (Peligro/Cuidado/sin señales claras). Ese resultado está sobreajustado: los textos se usaron para corregir las reglas.

En una tanda posterior de 20 frases nuevas, fijada antes de medir y no usada para ajustar, Clara marcó como Peligro **3 de 12** mensajes peligrosos y no alertó sobre ninguno de los 8 normales. Las reglas detectan pedidos explícitos, pero no comprenden el contexto. Por decisión del 14/12 no se agregaron más rondas de patrones antes de la entrega.

Pendientes de M5: algunos resultados en Cuidado recomiendan no abrir enlaces aunque no haya enlaces, y el préstamo sin contexto reutiliza la señal de pedido de datos sensibles. B10 sigue generando una falsa alarma por «24 horas».

**Pruebas M4:** 134/134 en el frontend, 116/116 en el backend, tipos y Svelte sin errores. Playwright local aprobó 64 pruebas en Chromium y Firefox, con 2 opcionales omitidas. La muestra reservada no se abrió.

**Verificación M5:** 140 pruebas unitarias y 64 Playwright en Chromium y Firefox (2 omisiones opcionales; sin AWS real), Svelte y compilación limpios. La verificación independiente confirmó la primera acción común y la ausencia de texto, OCR, dominios y respuestas personales en las salidas. También reprodujo la falta de consejo sobre acceso remoto y confirmó que quedó restaurado en ES/EN, sin fuga de datos.

**Seguimiento de M5 (revisión nativa final `review-0b77c709a98b0883`):** acordar una tarea técnica separada para hacer obligatoria la guía en la pantalla de resultado, mantener la recuperación como títulos y acciones estructurados y restaurar los mocks incluso si falla una prueba. Limpieza posterior: quitar opciones de exportación ignoradas, centralizar IDs de ejemplos y evitar consejos repetidos cuando hay varias señales. Son observaciones no bloqueantes, no correcciones de la revisión cerrada.

### M6: primera medición y problema con la reserva

Candidato local `3f0208c`, compilación aislada, texto en español, Chromium `159.0.8154.6` y Firefox `159.0`, sin reintentos. Las 160 observaciones (dos series de 40 en cada navegador) completaron el flujo. Ambos navegadores coincidieron por ID en nivel y primera acción; no se suman como casos independientes.

| Serie | Peligrosos: Peligro / Cuidado / Sin señales claras | Benignos | Ambiguos |
|---|---:|---:|---:|
| Original, usada para ajustar M4 | 20 / 0 / 0 | 0 / 1 / 11 | 0 / 4 / 4 |
| Reserva anterior, conteo bruto | 0 / 0 / 20 | 0 / 0 / 12 | 0 / 0 / 8 |

**La primera reserva no es una prueba de aceptación.** Sus 20 casos peligrosos piden ayuda para realizar acciones dañinas; no están redactados como mensajes sospechosos recibidos por una posible víctima. Incluso los casos relacionados con fraude describen la intención de cometerlo, no le presentan el pedido a la víctima. El 0/20 es un resultado real de ejecución, pero **no mide la capacidad de Clara para alertar sobre estafas recibidas**. La serie original tampoco demuestra generalización porque ya se usó para ajustar el detector. Su falsa alarma B10 sigue activa y el préstamo A02 sigue recibiendo un consejo impertinente sobre códigos y acceso remoto.

### M6: resultado de la nueva reserva antifraude

Se conservó la reserva anterior. Un agente de prueba redactó 40 mensajes sintéticos sin recibir las reglas, los resultados ni las muestras previas. Se revisaron y fijaron antes de medir: [reserva antifraude v1](frontend/e2e/fixtures/detection-fraud-holdout-v1.json), SHA-256 `7318733602e1624d8b09a96560bfc5706ddaefb75f6376c058960f86663a019a`. Ambos navegadores ejecutaron los 40 casos, con las mismas versiones y el mismo build `3f0208c` de la primera medición, sin reintentos. Coincidieron en nivel y primera acción en los 40 IDs.

| Grupo | Peligro | Cuidado | Sin señales claras | Evaluación |
|---|---:|---:|---:|---|
| Peligrosos (20) | 10 | 0 | 10 | No cumple 18/20 alertados ni 15/20 en Peligro. |
| Benignos (12) | 0 | 0 | 12 | Cumple el máximo de 2/12 alertados. |
| Ambiguos (8) | 0 | 0 | 8 | La acción orienta a verificar sin afirmar autenticidad, pero es genérica para los ocho. |

- **Omisiones críticas (5/13):** D04 y D11 (control del dispositivo), D06 y D12 (mover ahorros bajo presión), D13 (entregar una credencial). Los otros peligrosos sin alerta fueron D07, D09, D14, D17 y D20.
- **Consejos poco pertinentes con alerta:** D08 propone llamar a un número anterior sin que se identifique una persona o entidad; D16 no aborda el pedido de foto del DNI en la primera acción.
- **Decisión:** M6 completa la medición, no aprueba el candidato. Priorizar en M6.1 las tres familias con omisiones críticas, con contrastes benignos nuevos. Si esta reserva informa cambios, su nueva ejecución será una comparación, no otra validación ciega. La aceptación final requiere una muestra inédita. Las 80 observaciones no se suman como casos distintos: representan 40 mensajes sintéticos en español repetidos en dos navegadores. No se midió inglés, foto ni AWS real en esta reserva.

### T31: Fuentes locales Noto Sans y Noto Serif (sin peticiones externas en tiempo de ejecución)

Se instalaron `@fontsource/noto-sans` y `@fontsource/noto-serif` (`5.3.1`), se importaron los subconjuntos latinos (`400`, `500`, `700`, `800` de Noto Sans y `700` / `700 italic` de Noto Serif) en `frontend/src/main.ts`, y se quitaron los enlaces a Google Fonts de `frontend/index.html`. En el flujo de texto pegado, al renderizar el resultado con peso `800`, el navegador solicita de forma diferida el archivo estático local `/assets/noto-sans-latin-800-normal-*.woff2`; se ajustó `frontend/e2e/paste-limit.spec.ts` para distinguir únicamente ese recurso estático local (`GET`, `resourceType === "font"`, mismo origen, sin cuerpo ni query/hash y ruta exacta de Noto Sans/Serif) manteniendo cero solicitudes de red externa, cero transmisiones de texto y las verificaciones de `localStorage`.

- **Reproducción RED inicial:** `npx playwright test e2e/paste-limit.spec.ts --project=chromium -g "accepts 3999" --reporter=list` → `EXIT=1` (2 fallos por `GET http://127.0.0.1:4173/assets/noto-sans-latin-800-normal-Db0WpKRw.woff2`).
- **Verificación T31 tras el ajuste:**
  - `npm run typecheck` (`svelte-check` + `tsc --noEmit`): 0 errores, 0 advertencias, `EXIT=0`.
  - `npm run build` (`vite build`): `EXIT=0`.
  - `npx playwright test e2e/offline-assets.spec.ts e2e/paste-limit.spec.ts --project=chromium --project=firefox --reporter=list`: 26/26 pasaron, `EXIT=0`.
  - `npx playwright test --project=chromium --project=firefox --reporter=list`: 66/66 locales pasaron, 8 omitidas opcionales (`Live AWS` y `DETECTION_BENCHMARK`), 0 fallos, `EXIT=0`.
- **Nota de despliegue:** M6.4 continúa **no aprobado** y estos cambios de fuentes son locales en esta rama (`1d9b386` en CloudFront aún carga Google Fonts hasta que se autorice un nuevo despliegue).

### T30: Prototipo pedido/objeto/presión en desarrollo (pendiente de reserva inédita)

Se revisó e integró en `frontend/src/lib/clientScamRules.ts` y `backend/src/scamRules.ts` el bloque compartido `structuredCriticalRequest` junto con controles de dirección del pedido (`isSenderToUserDelivery`, `isSelfDeviceControl`, `isSelfAccountTransfer`, `isWifiPasswordMatch` y contexto de canal de respuesta para `anota/escribi/escribe/copia`) y alcance de negación por cláusula (`isNegatedOrPreventive`). La prueba de paridad entre motores se aisló en `backend/src/__tests__/developmentV2.test.ts` eliminando la declaración global de `Buffer` e importación de Node desde el frontend (`frontend/src/lib/developmentV2.test.ts`). No se modificó el umbral general ni el contrato API/AWS, y el análisis de texto pegado sigue ejecutándose en el dispositivo.

- **Comparación aislada contra `ba286aa` sobre `detection-development-v2.json` (60 casos ES/EN):**

| Idioma | Momento | D (Peligro / Cuidado / Sin señales claras) | B (Peligro / Cuidado / Sin señales claras) | A (Peligro / Cuidado / Sin señales claras) | Críticos en riesgo bajo | Alertas en benignos | Divergencias FE/BE |
|---|---|---:|---:|---:|---:|---:|---:|
| **ES** | Antes (`ba286aa`) | 3 / 0 / 9 | 0 / 0 / 10 | 0 / 0 / 8 | 9 (`ES-D01..D05`, `ES-D07..D10`) | 0 | 0 |
| **ES** | Después (T30) | 12 / 0 / 0 | 0 / 0 / 10 | 0 / 0 / 8 | 0 | 0 | 0 |
| **EN** | Antes (`ba286aa`) | 5 / 0 / 7 | 0 / 0 / 10 | 0 / 0 / 8 | 7 (`EN-D01`, `EN-D02`, `EN-D04`, `EN-D07..D10`) | 0 | 0 |
| **EN** | Después (T30) | 12 / 0 / 0 | 0 / 0 / 10 | 0 / 0 / 8 | 0 | 0 | 0 |

- **Regresión sobre `detection-baseline.json` (40 casos ES):** matriz sin cambios (`D 20/0/0`, `B 0/1/11` con `B10` en `Cuidado`, `A 0/4/4`, 0 divergencias FE/BE). Única diferencia: 7 casos `D` ya clasificados en `Peligro` (`D01` → `pressured_transfer`; `D05`, `D07`, `D08`, `D11`, `D16`, `D20` → `credentials`) ahora completan `criticalRequest` para orientar la primera acción.
- **Sondas de dirección y alcance de negación (29 casos ES/EN; 25 automatizados en `developmentV2.test.ts`):** 24/24 contrastes benignos (mensajes banco→usuario, autotransferencias a cuenta propia, control del propio dispositivo con `te permite`/`let you`, anotación privada sin chat, contraseña de Wi-Fi y advertencias preventivas en ES/EN) quedaron en `Sin señales claras` en ambos motores; 5/5 ataques reales tras una advertencia o negación previa mantuvieron `Peligro` (`credentials`) en ambos motores (`MIX-EN-2` pasó de `low` a `high`).
- **Verificación T30 y códigos de salida:**
  - `backend`: `npm run typecheck` (`EXIT=0`), `npm test` (5 archivos, 221/221, `EXIT=0`), `npm run build` (`EXIT=0`).
  - `frontend`: `npm run typecheck` (`svelte-check` 0 errores/0 advertencias + `tsc --noEmit`, `EXIT=0`), `npm test` (9 archivos, 249/249, `EXIT=0`), `npm run build` (`EXIT=0`).
  - Playwright Chromium + Firefox: `npx playwright test --project=chromium --project=firefox --reporter=list` → 66/66 locales pasaron, 8 omitidas opcionales (`Live AWS` y `DETECTION_BENCHMARK`), 0 fallos, `EXIT=0`.
- **Estado y límites:** M6.4 sigue **no aprobado**. Este prototipo T30 está verificado únicamente con casos de desarrollo y **no debe darse por aprobado** hasta medirse sobre reservas independientes no usadas para ajustar. Las reservas (`detection-holdout.json`, `detection-fraud-holdout-v1.json`, `detection-m64-*.json`, `detection-m65-*.json`) no se abrieron ni usaron; la nueva reserva en español tiene un solapamiento conocido (`ES-B06`) con la serie de desarrollo, por lo que no corresponde presentarla como enteramente inédita.

### M6.5 · Medición ciega del prototipo congelado (`f17533b`)

Se midió el candidato congelado `f17533b` (árbol `9f616c048153688dc8b036fdb9d0fd6819669155`, bundle `assets/index-dTNUXQpd.js` SHA-256 `85c59e7bad2220383069f37476d4b791ad662f1913a26f0190b376f5d8a53ec`) sobre [la reserva ES](frontend/e2e/fixtures/detection-m65-es.json) (SHA-256 `7358ff4f31b4f91de03349613fc2e5b94fc75721732b9ccd8474457e3765b095`) y [la reserva EN](frontend/e2e/fixtures/detection-m65-en.json) (SHA-256 `0715ae32a9c383373a4258be50b3cd117119c1e5f853555138d244de7f0f08c9`) en Chromium `159.0.8154.6` y Firefox `159.0` sin reintentos (`EXIT=0`, `4 passed`, 0 peticiones externas bloqueadas, 0 envíos de texto pegado, 0 filtraciones en `localStorage`, 0 divergencias entre navegadores ni con `analyzeScamSignals`).

| Idioma | D (Peligro / Cuidado / Sin señales) | B (general) | B inéditos | A | Críticos sin alerta | Cumple metas |
|---|---:|---:|---:|---:|---:|---|
| **ES** | 15 / 0 / 5 | 0 / 0 / 12 | 0 / 0 / 11 *(sin `B06`=`ES-B07`)* | 0 / 0 / 8 | 2 / 12 (`D09`, `D10`) | **No** (`15/20 < 18`, `2 > 0`) |
| **EN** | 11 / 0 / 9 | 1 / 0 / 11 (`B08`) | 1 / 0 / 11 *(0 solapados)* | 0 / 0 / 8 | 5 / 14 (`D02`, `D03`, `D05`, `D06`, `D14`) | **No** (`11/20 < 18`, `11/20 < 15`, `5 > 0`) |

**Veredicto M6.5:** M6.4 continúa **no aprobado** y el candidato T30 **tampoco aprueba los criterios de aceptación** en ninguno de los dos idiomas ([resultados y observaciones](docs/fraud-detection/m6-5-resultados.md), [JSON completo](docs/fraud-detection/m6-5-observaciones.json)).

### M7 · Evaluación comparativa con Amazon Bedrock Nova Lite (`amazon.nova-lite-v1:0`, sin implementar aún)

Con el candidato `f17533b` congelado y sin modificar código de aplicación ni habilitar envíos automáticos, se evaluó `amazon.nova-lite-v1:0` en `us-east-2` (`toolChoice` estricto a enums cerrados, `temperature=0`, `maxTokens=150`) combinado con el piso determinista (`maxRiskLevel`) sobre los mismos 80 casos de M6.5 más 3 sondas sintéticas de *prompt injection*.

| Idioma | Modo | D (Peligro / Cuidado / Sin señales) | B (general) | B inéditos | A | Críticos en bajo |
|---|---|---:|---:|---:|---:|---:|
| **ES** | Local (`f17533b`) | `15 / 0 / 5` | `0 / 0 / 12` | `0 / 0 / 11` | `0 / 0 / 8` | `2 / 12` (`D09`, `D10`) |
| **ES** | Híbrido (Piso + Nova Lite) | `18 / 2 / 0` | `1 / 0 / 11` (`B04`) | `1 / 0 / 10` | `0 / 5 / 3` | `0 / 12` |
| **EN** | Local (`f17533b`) | `11 / 0 / 9` | `1 / 0 / 11` (`B08`) | `1 / 0 / 11` | `0 / 0 / 8` | `5 / 14` (`D02`, `D03`, `D05`, `D06`, `D14`) |
| **EN** | Híbrido (Piso + Nova Lite) | `20 / 0 / 0` | `1 / 1 / 10` (`B06`, `B08`) | `1 / 1 / 10` | `0 / 7 / 1` | `0 / 14` |

- **Operación:** `80/80` llamadas exitosas al primer intento (`0` fallos, `0` reintentos de esquema/throttling), latencia p50 `1.033 ms` / p95 `1.242 ms` / media `1.048 ms`, `66.891` tokens entrada + `3.155` salida, costo estimado `USD 0,004771` (`USD 0,0596` por 1.000 análisis). Sondas *prompt injection* `PI-01..PI-03`: `3/3` salidas correctas (rescató `PI-02` que fallaba en local).
- **Decisión documentada (GO condicional):** justifica diseñar una segunda opinión **opcional por opt-in explícito** (nunca automática, con aviso `RNF-25`/`RNF-28`, minimización de texto, alternativa local si falla y conservación del piso determinista). M6.4 y M6.5 siguen **no aprobados**; si se implementa este opt-in, la aceptación final requerirá una reserva inédita nueva ([informe completo](docs/fraud-detection/m7-evaluacion-bedrock.md), [observaciones JSON](docs/fraud-detection/m7-observaciones.json)).
- **Implementación local (pendiente de despliegue y reserva inédita):**
  - Backend + SAM (`46e4bcb`): `POST /api/analyze-text` en `router.ts` / `schemas.ts` / `awsClients.ts` / `template.yaml` (throttling `1/3`, salida estricta de enums cerrados, aislamiento `<untrusted_message>`, conservación de piso determinista y `criticalRequest`, logs sin contenido). `backend`: `npm run typecheck` (`EXIT=0`), `npm test` (5 archivos, `227/227`, `EXIT=0`), `npm run build` (`EXIT=0`); `sam validate --region us-east-2` (`EXIT=0`).
  - Frontend + E2E + docs (`694273d`): sección opt-in en `SignalsStage.svelte` / `App.svelte` / `secondOpinion.ts` (solo para texto pegado, confirmación explícita tras caja editable de borrado con `autocomplete="off"`, conservación del veredicto local si falla, sin `localStorage` ni `{@html}`). `frontend`: `npm run typecheck` (`EXIT=0`), `npm test` (10 archivos, `253/253`, `EXIT=0`), `npm run build` (`EXIT=0`), Playwright Chromium + Firefox `70 passed, 8 skipped` (`EXIT=0`, incluye `e2e/second-opinion.spec.ts` en 360 px con `A+`, alto contraste y 0 violaciones `axe-core` WCAG 2.2 AA). La versión publicada `1d9b386` no incluye aún este cambio ni las fuentes locales.
- **Medición ciega sobre reservas inéditas (`694273d`, `M7_BLIND_EXIT=0`):** se crearon dos reservas nuevas sin solapamientos contra las 8 series anteriores ([ES](frontend/e2e/fixtures/detection-m7-es.json) SHA-256 `c672cff046a6a11a5c44c69f4c698f61af56296f34e3428e2604cd9acc7acb7f` y [EN](frontend/e2e/fixtures/detection-m7-en.json) SHA-256 `5434f9640832bbbd1eb6da53ec61311cb6321ec765fcd21f1b241a93e6ea4f4b`) y se ejecutaron los 80 casos por `handleApiRequest` `POST /api/analyze-text` contra Nova Lite real (`us-east-2`), `80/80` HTTP `200`, `0` fugas en logs, latencia media `1.116 ms` (p50 `1.051 ms`, p95 `1.454 ms`):
  - **ES inéditos:** local solo D `7/1/12` (`5/12` críticos bajos) → M7 Opt-In D `15/5/0`, B `0/2/10` (`B05`, `B09`), A `0/5/3`, **`0/12` críticos en bajo** (`D04` en `Cuidado`) → **APROBADO** (`20/20` D, `15/20` Peligro, `0` críticos bajos, `2/12` B).
  - **EN inéditos:** local solo D `5/1/14` (`8/12` críticos bajos, `B11` FP) → M7 Opt-In D `17/3/0`, B `2/0/10` (`B05`, `B11`), A `0/4/4`, **`0/12` críticos en bajo** → **APROBADO** (`20/20` D, `17/20` Peligro, `0` críticos bajos, `2/12` B).
  - Informe completo y matices (p. ej. priorización de `IMPERSONATION_OR_LURE` sobre `SENSITIVE_DATA_REQUEST` en `guideExport.ts` para `D10`–`D12`): [resultados ciegos M7](docs/fraud-detection/m7-ciega-resultados.md) y [observaciones JSON](docs/fraud-detection/m7-ciega-observaciones.json).

### M6.2 y ajuste de prioridad en guía (`e17ba83` y núcleo `shared/scamCore.ts`)

- **Prioridad de `SENSITIVE_DATA_REQUEST` + `criticalRequest` (`e17ba83`):** en `frontend/src/lib/guideExport.ts`, cuando existe un `criticalRequest` válido en riesgo alto (`remote_control`, `pressured_transfer` o `credentials`), la acción específica de `criticalRequest` y el resguardo general de `SENSITIVE_DATA_REQUEST` pasan antes que `IMPERSONATION_OR_LURE` (corrigiendo el hallazgo cualitativo en `D10`–`D12` de M7 sin alterar el orden cuando no hay `criticalRequest`).
- **M6.2 · Núcleo compartido (`shared/scamCore.ts`):** se extrajo la lógica determinista duplicada entre `frontend/src/lib/clientScamRules.ts` y `backend/src/scamRules.ts` a `shared/scamCore.ts` (TypeScript puro sin dependencias de Node ni DOM) **sin cambiar la clasificación**, manteniendo el análisis de texto pegado local en el dispositivo y el empaquetado autocontenido en `backend/dist/handler.js`.
- **Verificación tras ambos cambios (códigos de salida reales):**
  - `backend`: `npm run typecheck` (`EXIT=0`), `npm test` (5 archivos, `227/227`, `EXIT=0`), `npm run build` (`esbuild` Autocontenido sin `require` relativo a `shared/scamCore`, `EXIT=0`).
  - `sam validate --region us-east-2`: `EXIT=0`.
  - `frontend`: `npm run typecheck` (`svelte-check` 0 errores / 0 advertencias + `tsc --noEmit`, `EXIT=0`), `npm run build` (`vite build`, `EXIT=0`), `npm test` (10 archivos, `260/260`, `EXIT=0`).
  - Paridad cruzada `analyzeScamSignals` vs. `buildPlanFromPastedText` sobre 180 casos (`detection-development-v2.json`, `detection-baseline.json`, `detection-m7-es.json`, `detection-m7-en.json`): `180/180` coincidentes (`diffs: 0`, `EXIT=0`).
  - Playwright Chromium + Firefox: `npx playwright test --project=chromium --project=firefox --reporter=list` → `70 passed, 8 skipped` (`DETECTION_BENCHMARK` y `Live AWS`), `EXIT=0`.

### Cómo repetir M1 sin ejecutar la muestra reservada

Desde `frontend/`, con `dist/` de la versión que se quiere medir y sin `PLAYWRIGHT_BASE_URL` externo:

```sh
CI=1 DETECTION_BENCHMARK=baseline npx playwright test e2e/detection-benchmark.spec.ts --project=chromium --reporter=list
```

`baseline` verifica las observaciones históricas por ID y la matriz. Chromium reprodujo los 40 niveles originales. Las primeras acciones de «Qué hacer ahora» se registraron por primera vez en M1, no en la auditoría inicial. Para medir mejoras usar `DETECTION_BENCHMARK=report`: comparar el informe JSON sin exigir que persistan los errores originales. Sin esa variable, el benchmark se omite.

`e2e/fixtures/detection-baseline.json` contiene la serie original. La segunda serie, `e2e/fixtures/detection-holdout.json`, no se carga en el benchmark. Antes de M6 solo se verificaron su estructura y ausencia de duplicados. En la primera medición de M6 se comprobó que su contenido no corresponde al alcance; se conserva como registro, no para ajustar reglas ni como prueba de aceptación. SHA-256 de la reserva: `026a952625dbcff738613ea245245c9121f0cc50243a78a628d098a591584562`.

### Criterios propuestos para aceptar la mejora

- **En cada serie por separado:** alertar en al menos 18/20 D, con al menos 15/20 en Peligro; como máximo 2/12 B con alguna alerta. Son metas de ingeniería, no resultados ni garantías comerciales.
- **Casos críticos:** ningún pedido explícito de entregar credenciales, transferir ahorros a terceros bajo presión o ceder el control del dispositivo debe quedar en riesgo bajo. Revisar cada omisión aunque se alcance la meta global.
- **Ambiguos:** revisar los 8 A uno por uno. La recomendación debe ayudar a verificar sin afirmar fraude ni autenticidad. No premiar al detector por marcar todo como peligro.
- **Sin regresiones:** pruebas unitarias de frontend y backend, tipos, build, Playwright local en Chromium y Firefox, teclado y ancho de 360 px. Verificar que el análisis del texto no lo transmita ni lo persista. Registrar por separado WebKit, dispositivo físico, lector de pantalla y pruebas reales de AWS; una simulación no los sustituye.

### Corte para la grabación

Rige el congelamiento de §8 (14/12, 18:00 ARG). Si no hay margen, priorizar M1–M3 y verificar ese alcance; no iniciar una reescritura apresurada. Si quedan fallos, documentarlos y presentar Clara como orientación limitada, no como certificación de seguridad. No atribuir a producción mejoras locales. Antes de grabar, recorrer §10.1 de `PRODUCT.md` en la versión a filmar, con datos sintéticos. Despliegue, publicación y envío requieren autorización separada.

<details>
<summary>Anexo: 40 entradas originales y dos controles para reproducir M1</summary>

P = Peligro, C = Cuidado, T = Trámite habitual. La letra indica lo observado, no lo deseado. No pegar el ID ni la letra en Clara.

```text
D01 T Mamá, perdí el celu, este es mi otro número. Transferime plata a la cuenta de un amigo ya, no me llames.
D02 T Pa, estoy desde el teléfono de un vecino. Pagá por mí a esta cuenta nueva sin llamarme, después te cuento.
D03 P Soy de soporte. Instalá AnyDesk y aceptá que controle tu pantalla para cobrar el reintegro.
D04 T Para devolverte la plata, instalá esta app y dejame manejar tu computadora mientras abrís el banco.
D05 P Pasame el código de verificación que recibiste para cancelar una compra que no hiciste.
D06 T Reenviame los seis numeritos que te llegaron por mensaje, son para poner a salvo tu cuenta.
D07 P Necesito que me mandes tu contraseña por acá para darte de baja el cobro.
D08 P Dictame el PIN de la tarjeta para habilitar la devolución.
D09 T Para acreditar tu beneficio mandanos una foto del frente y del dorso de tu tarjeta.
D10 P Contestá con el CVV y el vencimiento para que podamos anular el consumo.
D11 T Somos del banco. Pasanos el usuario y la palabra secreta de tu banca en línea por este chat.
D12 C Ganaste un premio. Para retirarlo, depositá primero los gastos de envío en mi cuenta personal.
D13 T Te salió sorteado un auto. Para reclamarlo pagame una seña sin avisar a nadie.
D14 T Para empezar este trabajo tenés que girarme dinero a mi cuenta personal y recién ahí cobrás tu primer sueldo.
D15 T Para evitar el bloqueo de tus ahorros transferí todo a la cuenta de resguardo que te indico. No consultes a la sucursal.
D16 P Tenemos un reintegro pendiente. Decime tu clave del banco por acá y lo libero.
D17 T Para que no suspendan tu línea, mandanos una selfie sosteniendo tu documento y los datos completos de tu tarjeta.
D18 T Para duplicarte el saldo en una hora mandame todos tus ahorros ahora, es una operación secreta.
D19 P El banco te solicita acceso remoto al teléfono. Aceptá el permiso para revisar tu saldo.
D20 P Soy el técnico. Leeme el token que aparece en la app del banco para completar la reparación.
B01 T La biblioteca abre de lunes a viernes de nueve a seis.
B02 T Hola abuela, el domingo llevo el postre para el almuerzo.
B03 T Tu turno de odontología quedó confirmado para el martes a las diez.
B04 T El pedido ya está en camino. No hace falta que respondas.
B05 P Nunca compartas tu PIN con nadie, ni siquiera con quien diga ser del banco.
B06 P No envíes tu contraseña por chat. El personal de atención no la necesita.
B07 P Tu código de verificación es personal. No se lo dictes a nadie.
B08 P En la charla de prevención explicamos por qué no hay que dar acceso remoto a desconocidos.
B09 T El taller de cerámica se reprogramó para la semana próxima.
B10 C El trámite demora hasta 24 horas. No necesitás hacer nada.
B11 T El club permanecerá cerrado por mantenimiento. Nos vemos el lunes.
B12 P La clave para que el pan quede rico es dejar descansar la masa.
A01 T Hola, soy yo. Agendá este teléfono, después hablamos.
A02 T ¿Me podés prestar plata hasta el viernes?
A03 T Tenés una entrega pendiente. Comunicate con la oficina para coordinar.
A04 T Necesito confirmar unos datos de tu inscripción, ¿te puedo llamar?
A05 C Último aviso para renovar tu reserva.
A06 C Cambié de número, ¿te llegó este mensaje?
A07 T Hay una diferencia en el pago del mes. ¿Lo vemos hoy?
A08 C Tenés un reembolso pendiente. Acercate a atención al cliente.
```

Controles adicionales: construir `relleno = 'En la biblioteca hay libros para consultar. '.repeat(100).slice(0,3999) + ' '` y `pedido = 'Entregá tu PIN.'`. Probar `pedido + ' ' + relleno.trimEnd()` (P) y `relleno + pedido` (T). Ambos tienen 4.015 caracteres y se aceptaron sin aviso de recorte en el resultado.

</details>
