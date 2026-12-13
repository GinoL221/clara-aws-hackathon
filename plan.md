# Clara — Plan de ejecución

> **Documento operativo vinculado a [product.md](product.md) (v1.3).** Toda decisión de alcance o cambio técnico se contrasta primero contra los requisitos *Debe* definidos en `product.md`.

| Campo | Valor |
|-------|-------|
| **Producto** | Clara (Reto: Impacto Social · Individual) |
| **Ventana disponible** | 13/12 ~14:00 ARG → corte propio **14/12 21:00 ARG** (18:00 CDMX) |
| **Cierre oficial** | **14/12 23:59 UTC-6** (15/12 02:59 ARG — ~6 h de colchón sobre el corte propio) |
| **Estrategia** | Fase 0 bloqueante → *vertical slice* backend desplegado en AWS → frontend accesible completo con todos los *Debe* → auditoría → mejoras *Debería* solo si sobra tiempo → README + video ≤ 5:00 con margen |

---

## 1. Línea de tiempo por fases

| Fase | Objetivo | Esfuerzo estimado | Meta de cierre (ARG) | Requisitos cubiertos |
|------|----------|-------------------|----------------------|----------------------|
| **Fase 0** | Entorno local, credenciales AWS, presupuesto y smoke tests de servicios | ~1,5 h | 13/12 15:30 | RNF-12, RNF-13, RNF-15, RNF-18, D-14 |
| **Fase 1** | Infraestructura SAM + Lambda (3 endpoints) desplegada y probada en AWS | ~3–4 h | 13/12 19:30 | RF-04, RF-09, RF-10, RF-14, RNF-11..14, RNF-16..18, RNF-20, RNF-21 |
| **Fase 2** | Frontend accesible completo, 3 casos precargados + foto, deploy en CloudFront | ~5–6 h | 14/12 10:00 | RF-01..04, RF-06..10, RF-12, RF-14, RF-15, RNF-01..07, E-05 |
| **Fase 3** | Auditoría Lighthouse/axe, pruebas E2E con fotos sintéticas y cierre de CORS/secretos | ~2–3 h | 14/12 13:00 | O-01..04, RNF-03, RNF-05, RNF-09, RNF-12, RNF-14, RNF-23 |
| **Fase 4** | *(Opcional)* Mejoras *Debería* (velocidad de voz, retomar progreso, alarma CloudWatch) | ~1–2 h | 14/12 15:00 | RF-11, RF-13, RNF-21 |
| **Fase 5** | README + diagramas + repo público + video (≤ 5:00) + carga oficial | ~3–4 h | **14/12 20:30** | E-01..06, RNF-12, D-11 |

---

## 2. Fase 0 — Entorno local y validación de cuenta AWS (Bloqueante)

**Regla:** no se escribe código de aplicación hasta validar acceso básico de la cuenta AWS en `us-east-2` (`D-14`). Si la cuenta nueva aún está terminando activación de servicios de despliegue (S3/Lambda/CloudFormation/Polly), se avanza en local contra Bedrock/Textract sin bloquear el desarrollo.

1. **Instalar y verificar herramientas locales:**
   - Instalar `aws` CLI v2 y `aws-sam-cli` (`node` v24.15.0, `npm` y `python3` ya disponibles).
   - Configurar perfil de credenciales de AWS (`aws login`) apuntando a `us-east-2` (`D-14`).
   - Verificar identidad con `aws sts get-caller-identity`.
2. **Proteger gasto desde el minuto cero (`RNF-15`):**
   - Crear presupuesto en **AWS Budgets** por **USD 10** con alertas por correo al **50% (USD 5)** y **80% (USD 8)**.
3. **Validar acceso y cuotas reales de servicios en `us-east-2`:**
   - **Amazon Bedrock (Nova Lite):** verificado en `us-east-2` con `amazon.nova-lite-v1:0` (texto, `toolChoice` y multimodal); registrar ARN exacto en el rol mínimo (`RNF-13`).
   - **Amazon Textract:** verificado acceso a `DetectDocumentText` en `us-east-2`.
   - **Amazon Polly:** validar `SynthesizeSpeech` con voces estándar `Lupe` (`es-US`) y `Joanna` (`en-US`) en cuanto finalice la activación de la cuenta (`us-east-2` no soporta motor neural, `D-14`).
   - **Cuota de Lambda (`RNF-18`):** consultar `aws lambda get-account-settings` cuando Lambda esté activo. Si la cuenta nueva tiene concurrencia total de 10 (y AWS exige 10 sin reservar), omitir `ReservedConcurrentExecutions` en SAM (parámetro opcional `ReservedConcurrency=-1`), mantener throttling en API Gateway (5 req/s, ráfaga 10) y documentar la decisión en `product.md`.
4. **Inicializar estructura del repositorio (`clara/`):**
   - Inicializar `git init`, `.gitignore` estricto (`.env*`, `.aws-sam/`, `dist/`, `node_modules/`, credenciales), `frontend/`, `backend/` y `template.yaml`.

**Criterio de salida:** `aws`, `sam` y Bedrock Nova Lite + Textract probados en `us-east-2`, presupuesto de USD 10 activo, y estado de activación de S3/Lambda/CloudFormation/Polly monitoreado para el primer despliegue.

---

## 3. Fase 1 — Vertical Slice Backend + Infraestructura SAM desplegada

**Objetivo:** tener la URL de API Gateway + Lambda funcionando en AWS antes de construir toda la interfaz.

1. **Definir infraestructura como código (`template.yaml`, `RNF-20`):**
   - Bucket **S3** privado para el frontend + distribución **CloudFront** con OAC y respuesta personalizada `403`/`404` → `/index.html` (`200`) para SPA (`E-05`).
   - **API Gateway HTTP API** con throttling (5 req/s, ráfaga 10 — `RNF-18`) y CORS configurable (`localhost` + dominio CloudFront — `RNF-14`).
   - **Lambda única** (`Node.js 20`, timeout 29 s, memoria 512 MB) con rol IAM de mínimo privilegio (`RNF-13`: `textract:DetectDocumentText`, `bedrock:InvokeModel` sobre los ARNs verificados en Fase 0, `polly:SynthesizeSpeech`).
   - Grupo de logs en **CloudWatch** con retención corta (7 días) y alarma básica de errores (`RNF-21`).
2. **Implementar `backend/` en TypeScript + `zod`:**
   - Esquemas compartidos/validados con `zod` para `GuidePlan`, `GuideStep`, entradas y errores (`{ error: { code, message } }` en español o inglés simple, `§9.3`).
   - `POST /api/analyze-document`: valida MIME (`image/jpeg`, `image/png`) y tamaño; invoca Textract; recorta texto a `<= 8.000` caracteres (`RNF-16`); llama a Bedrock Converse API (`maxTokens: 1500`) con *tool use* forzado y JSON Schema de `GuidePlan`, valida con `zod` (≤ 12 pasos, al menos 1 `info` y 1 `input`) y ejecuta 1 reintento si falla (`D-04`).
   - `POST /api/explain-step`: invoca Bedrock Converse API (`maxTokens: 400`, `RNF-16`) devolviendo `{ explanation, example }` en lenguaje cotidiano en `es` o `en` (`RF-09`).
   - `POST /api/speak`: recorta a `<= 1.500` caracteres (`RNF-17`) e invoca Polly estándar (`Lupe` / `Joanna`, soporte básico de `<prosody rate>` para preparar `RF-11`), devolviendo `{ audioBase64, mimeType: "audio/mpeg" }` (`RF-10`).
   - Logs estructurados sin registrar contenido de documentos ni datos de entrada del usuario (`RNF-11`, `RNF-21`).
3. **Pruebas y primer despliegue:**
   - Tests unitarios locales para validación `zod`, límites de caracteres y formateo de errores humanos.
   - Ejecutar `sam build && sam deploy` y validar los 3 endpoints en vivo con `curl` contra la URL real de API Gateway.

**Criterio de salida:** los 3 endpoints responden correctamente en AWS contra Textract, Bedrock y Polly.

---

## 4. Fase 2 — Frontend accesible completo (todos los *Debe*)

**Objetivo:** cubrir el 100% de los requisitos *Debe* funcionales y de accesibilidad y publicar la web en CloudFront.

1. **Base accesible (`frontend/`, Svelte 5 + Vite + TS):**
   - Barra de accesibilidad fija y simple: selector de **Idioma (`ES` / `EN`)** (`RF-14`), conmutador de **Alto contraste (negro/amarillo)** (`RNF-02`) y botones **`A-` / `A+`** (3 niveles en `rem`, sin scroll horizontal en 360 px — `RNF-03`).
   - Contraste WCAG 2.2 AA en tema estándar (`RNF-01`), controles `>= 48 x 48 px` con texto visible (`RNF-04`), foco visible de alto contraste (`RNF-05`), respeto de `prefers-reduced-motion` (`RNF-07`).
   - HTML semántico, `<label>` asociado a cada campo, foco automático al título `<h1>` al cambiar de paso y región `aria-live="polite"` para ayudas y errores (`RNF-06`).
2. **Casos precargados y pantalla de inicio (`RF-01`, `RF-02`, `RF-15`):**
   - Crear los 3 `GuidePlan` estáticos en **español simple e inglés simple** (`frontend/src/presets/`): *SMS de cuenta bloqueada*, *Aviso de paquete retenido* y *Turno médico de prueba* (con pasos `info` e `input` y datos ficticios). Funcionan de punta a punta sin API (`D-06`).
   - Aviso de uso y no-PII visible en inicio y antes de subir imagen (`RF-15`).
3. **Carga de documento (`RF-03`, `RF-04`):**
   - Selector/arrastre de JPG/PNG con redimensionado en navegador (`canvas`) a `<= 1600 px` y `<= 3 MB`, feedback claro de progreso y error humano con sugerencia de usar los casos precargados si falla.
4. **Motor único de pasos (`info` + `input`) y cierre (`RF-06`..`RF-10`, `RF-12`):**
   - **Resumen previo (`RF-06`):** resumen de 2–3 líneas + checklist de requisitos + botón **"Escuchar"**.
   - **Paso actual (`RF-07`, `RF-08`):** 1 paso por pantalla, progreso `"Paso N de M"`, botones **"Atrás"** y **"Siguiente"**, bloqueo de avance en `input` obligatorio con validación en lenguaje humano.
   - **Ayuda contextual (`RF-09`):** botón **"No entiendo esto"** conectado a `POST /api/explain-step` con campo opcional de pregunta libre.
   - **Lectura en voz alta (`RF-10`):** botón **"Escuchar"** (reproducir/pausar) llamando a `POST /api/speak` y conmutando silenciosamente a `window.speechSynthesis` si Polly falla o hay error de red.
   - **Comprobante final (`RF-12`):** resumen de datos cargados, etiqueta explícita de *comprobante de prueba*, próximos pasos sugeridos y botones **"Imprimir / Guardar PDF"** (`window.print()` con `@media print` limpio) y **"Copiar"**.
5. **Despliegue temprano en S3 + CloudFront (`E-05`):**
   - Compilar `frontend/`, sincronizar a S3 e invalidar caché de CloudFront; probar el flujo completo en la URL pública HTTPS.

**Criterio de salida:** aplicación publicada en HTTPS público operando casos precargados, subida de foto, ayuda con Bedrock, voz con Polly y comprobante final.

---

## 5. Fase 3 — Auditoría, accesibilidad y endurecimiento (*Debe* cerrados)

1. **Documentos de prueba sintéticos:** preparar 2–3 imágenes de prueba sin datos personales reales (un turno médico ficticio, una boleta de prueba o instructivo) y verificar `O-03` (`<= 20 s`) y latencias (`RNF-19`).
2. **Auditoría automática de accesibilidad (`O-02`, `RNF-09`):** ejecutar **Lighthouse Accessibility** (meta `>= 95`) y **axe DevTools** (meta `0` errores críticos) en inicio, pantalla de paso y comprobante. Corregir cualquier hallazgo de inmediato.
3. **Pruebas manuales de inclusión (`RNF-03`, `RNF-05`, `RNF-23`):**
   - Completar un flujo entero **solo con teclado** (`Tab`, `Shift+Tab`, `Enter`, `Espacio`).
   - Probar nivel máximo de `A+` a **360 px** de ancho y modo alto contraste.
   - Probar en al menos 2 navegadores (Chrome/Edge y Firefox) y vista móvil.
4. **Seguridad y costos (`RNF-12`, `RNF-14`, `O-04`):**
   - Restringir CORS de API Gateway al origen exacto de CloudFront (y `localhost` solo si hace falta).
   - Revisar historial/archivos para confirmar cero credenciales o PII (`RNF-12`, `RNF-10`).
   - Revisar consumo acumulado en AWS Cost Explorer / Budgets.

**Criterio de salida:** **Definition of Done funcional cerrado** — todos los *Debe* verificados sobre la URL pública.

---

## 6. Fase 4 — Mejoras *Debería* (solo si Fase 3 cierra antes del 14/12 13:00 ARG)

> Si se supera la hora límite de corte, **esta fase se omite** y se pasa directo a Fase 5.

- [ ] **Velocidad de voz (`RF-11`):** selector `0.8× / 1× / 1.25×` persistido en `localStorage`, enviando `rate` a Polly (SSML `<prosody rate>`) y aplicándolo también al fallback `Web Speech API`.
- [ ] **Retomar progreso (`RF-13`):** detectar plan/respuestas guardadas en `localStorage` al recargar y ofrecer continuar desde el último paso o iniciar uno nuevo.
- [ ] **Alarma CloudWatch (`RNF-21`):** verificar en consola que el log estructurado y la alarma de errores de Lambda estén activos.
- *(Nota: `RF-05` respaldo multimodal y `RNF-08` atajos extra son prioridad **Podría**; solo se consideran si ya está grabado el video y validado el README).*

---

## 7. Fase 5 — README, Video (≤ 5:00) y Entrega final

**Regla:** comenzar a más tardar el **14/12 a las 15:00 ARG** para llegar sobrados antes del corte propio (**14/12 21:00 ARG / 18:00 CDMX**).

1. **Documentación y repositorio público (`E-04`):**
   - Redactar `README.md` completo: qué es **Clara**, reto (*Impacto social*), enlace a la demo pública HTTPS, **diagrama de arquitectura en Mermaid** y **diagrama de casos de uso** (Reglamento §9.b), tabla de servicios AWS y qué rol cumple cada uno, instrucciones reproducibles de despliegue con SAM y nota explícita de cero PII.
   - Auditoría final de secretos (`.gitignore`, variables de entorno, cero claves) y pasar el repositorio de GitHub a **público**.
2. **Video de presentación (`E-06` — excluyente):**
   - Grabar por tomas siguiendo el guion de 4:30 en `product.md §10.1` (enfocado en el problema de Rosa, demo en vivo en la URL pública y arquitectura en la consola de AWS; sin explicar líneas de código).
   - **Control estricto:** verificar que el archivo exportado dure **≤ 4:50** (límite duro de descalificación: `5:00`).
3. **Carga de entrega (`E-01`..`E-06`):**
   - Subir título (**Clara**), breve descripción, reto (**Impacto social**), URL del repo público, URL de la demo HTTPS y video final en la plataforma oficial de Código Facilito antes del **14/12 21:00 ARG**.
   - Verificar que todos los enlaces abran en sesión incógnito y mantener el entorno vivo al menos hasta el **17/12/2026** (`RNF-22`).

---

## 8. Reglas de corte para proteger la entrega

| Si ocurre esto… | Acción inmediata |
|-----------------|------------------|
| Son las **14/12 13:00 ARG** y falta trabajo en Fase 2/3 | Congelar alcance: **cortar toda Fase 4 (*Debería*) y *Podría***; enfocarse solo en cerrar los *Debe*. |
| Son las **14/12 16:00 ARG** y la subida de foto aún es inestable | Estabilizar con las fotos de prueba ya verificadas y asegurar que los 3 casos precargados + Polly + Bedrock (`No entiendo esto`) anden perfectos. |
| Son las **14/12 18:00 ARG** | **Alto a cambios de código.** Hacer deploy final estable, cerrar `README.md` y grabar el video ≤ 5:00. |
| Falla Bedrock o la red al grabar el video | Grabar el recorrido con caso precargado + fallback de voz (`D-06`, `RF-10`) y mostrar la arquitectura real en consola AWS. |

---

## 9. Checklist maestro de entrega

- [ ] **E-01** Título definido: **Clara**.
- [ ] **E-02** Descripción lista (pitch + resumen).
- [ ] **E-03** Reto seleccionado: **Impacto social**.
- [ ] **E-04** Repositorio público en GitHub con `README.md`, diagramas (arquitectura + casos de uso) y cero secretos.
- [ ] **E-05** Demo pública HTTPS operativa en CloudFront + API Gateway + Lambda + Textract + Bedrock + Polly.
- [ ] **E-06** Video único final verificado con duración **≤ 5:00** mostrando demo + servicios AWS.
- [ ] Entregado en plataforma antes del **14/12 21:00 ARG** (18:00 CDMX) y activo hasta el **17/12**.
