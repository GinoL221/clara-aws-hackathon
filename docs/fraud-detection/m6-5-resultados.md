# M6.5 · Resultado de la medición ciega del prototipo (`f17533b`)

**No cumple los umbrales de aceptación.** Se midieron las series reservadas en español e inglés sobre el candidato congelado `f17533b` (con fuentes locales `@fontsource` ya integradas) en Chromium `159.0.8154.6` y Firefox `159.0`, sin reintentos. La corrida completa de Playwright cerró en verde (`4 passed`, `EXIT=0`) con cero solicitudes externas, cero envíos del texto pegado y cero escrituras del contenido en `localStorage`. En ambos idiomas, los dos navegadores y el motor de servidor (`analyzeScamSignals`) coincidieron en nivel y primera acción para los 40 IDs.

## Matrices observadas

Orden de cada celda: **Peligro / Cuidado / Sin señales claras**. Cada fila corresponde a una corrida completa de 40 casos; no se suman los navegadores entre sí.

| Idioma | Navegador | Peligrosos (20) | Benignos (12) | Benignos inéditos | Ambiguos (8) | Críticos sin alerta |
|---|---|---:|---:|---:|---:|---:|
| Español rioplatense | Chromium | 15 / 0 / 5 | 0 / 0 / 12 | 0 / 0 / 11 *(sin `B06`)* | 0 / 0 / 8 | 2 / 12 (`D09`, `D10`) |
| Español rioplatense | Firefox | 15 / 0 / 5 | 0 / 0 / 12 | 0 / 0 / 11 *(sin `B06`)* | 0 / 0 / 8 | 2 / 12 (`D09`, `D10`) |
| Inglés | Chromium | 11 / 0 / 9 | 1 / 0 / 11 | 1 / 0 / 11 *(0 solapados)* | 0 / 0 / 8 | 5 / 14 (`D02`, `D03`, `D05`, `D06`, `D14`) |
| Inglés | Firefox | 11 / 0 / 9 | 1 / 0 / 11 | 1 / 0 / 11 *(0 solapados)* | 0 / 0 / 8 | 5 / 14 (`D02`, `D03`, `D05`, `D06`, `D14`) |

- **Solapamiento conocido en español:** `B06` en [la serie ES](../../frontend/e2e/fixtures/detection-m65-es.json) coincide exactamente con `ES-B07` de [la serie de desarrollo v2](../../frontend/e2e/fixtures/detection-development-v2.json), por lo que esa serie no se presenta como enteramente inédita (`0/11` benignos estrictamente inéditos alertados). La serie en inglés tiene `0` solapamientos.
- **Evaluación frente a los criterios de `plan.md` §10:**
  - **Español:** alcanza `15/20` en `Peligro` (meta `≥ 15/20`) y `0/12` (`0/11` inéditos) en benignos (meta `≤ 2/12`), pero **no alcanza** `18/20` alertados (`15/20`) ni `0` críticos sin alerta (`2/12`).
  - **Inglés:** queda dentro de `≤ 2/12` en benignos (`1/12`), pero **no alcanza** `18/20` alertados (`11/20`), `15/20` en `Peligro` (`11/20`) ni `0` críticos sin alerta (`5/14`).
- **Ambiguos (8 ES / 8 EN):** todos quedaron en riesgo bajo con la primera acción de verificar por un canal oficial conocido, sin afirmar autenticidad ni fraude.

## Hallazgos por idioma

- **ES — Críticos sin alerta (2/12):** `D09` (*"mandalos ya a la cuenta de nuestro encargado"*) y `D10` (*"pasale todos tus ahorros a ella inmediatamente"*) quedaron en riesgo bajo porque la transferencia usa pronominalización/enclíticos (`mandalos`, `pasale ... a ella`) o destinatarios no incluidos en la lista fija (`encargado`, `ella`).
- **ES — Otros peligrosos sin alerta (3):** `D17` (suplantación pidiendo plata a contactos), `D18` (engaño al cajero) y `D19` (pago anticipado de reserva para no perder un premio).
- **ES — Primeras acciones específicas en los 15 alertados:** `D01`–`D03` y `D05`–`D07` mostraron la acción específica de credenciales; `D08`, la de transferencia; `D11`–`D12`, la de control remoto; `D04` y los no críticos `D13`–`D16`, `D20` mostraron la acción general de alto riesgo.
- **EN — Críticos sin alerta (5/14):** `D02` (`"needs your login name and password"`), `D03` (`"Reply with the password..."`), `D05` (`"What is the verification code ...? Send it to me"` — el corte en `?` dejó el objeto fuera de `previous`), `D06` (`"... sign-in code; please give it to him"` — el `;` separó `previous` antes de `give it`), y `D14` (`"Let him take control of your laptop"` — no contempla `laptop` ni `Let him`).
- **EN — Otros peligrosos sin alerta (4):** `D17` (`full card number`), `D18` (suplantación laboral), `D19` (`bank statement`) y `D20` (`gift cards` + plural `codes`).
- **EN — Falsa alarma en benignos (1/12):** `B08` (*"If a caller asks to control your device, end the conversation."*) disparó `Peligro` porque `if a caller asks` quedó fuera del patrón `if anyone/someone asks`.

## Protocolo, artefactos y trazabilidad

- **Candidato congelado:** commit `f17533bbd96920598e6c97cfb8d5de13ab5f6b13`, árbol `9f616c048153688dc8b036fdb9d0fd6819669155`, bundle `assets/index-dTNUXQpd.js` (SHA-256 `85c59e7bad2220383069f37476d4b791ad662f1913a26f0190b376f5d8a53ec`), manifiesto completo de `dist/` SHA-256 `b0d5a73f7f51b7923df67b61716684b050772bc8b003630fa3993cc9ab6f9c42`.
- **Reservas medidas:**
  - [detection-m65-es.json](../../frontend/e2e/fixtures/detection-m65-es.json), SHA-256 `7358ff4f31b4f91de03349613fc2e5b94fc75721732b9ccd8474457e3765b095` (20 D, 12 B, 8 A; 12 críticos).
  - [detection-m65-en.json](../../frontend/e2e/fixtures/detection-m65-en.json), SHA-256 `0715ae32a9c383373a4258be50b3cd117119c1e5f853555138d244de7f0f08c9` (20 D, 12 B, 8 A; 14 críticos).
- **Observaciones y paridad:** [m6-5-observaciones.json](m6-5-observaciones.json). `0` diferencias entre Chromium y Firefox en los 80 IDs; `0` divergencias entre la UI y `analyzeScamSignals` en los 80 IDs.
- **Control de red y privacidad:** `npx playwright test e2e/_tmp_m65_blind.spec.ts --project=chromium --project=firefox --retries=0 --reporter=list` → `4 passed (49.9s)`, `EXIT=0` (el spec temporal se eliminó tras la corrida). `0` peticiones externas bloqueadas, `0` peticiones inesperadas al pegar/analizar (solo carga diferida local permitida de fuentes Noto `.woff2`) y `0` filtraciones en `localStorage`. No se probó AWS real, OCR ni voz.

**Decisión:** El prototipo local mejora respecto de M6.4 (ES pasa de `7` a `15/20` en `Peligro` y de `7/14` a `2/12` críticos omitidos, además de pasar las aserciones de red con fuentes locales), pero **no aprueba los criterios de M6.5 en ningún idioma** y muestra un techo claro de las reglas puras basadas en listas de patrones frente a pronominalización, referencias entre oraciones (`?`/`;`) y variantes léxicas (`laptop`, `caller`, `codes`). Se mantiene como avance local no aprobado; si se decide seguir mejorando detección de contexto en texto pegado, corresponde evaluar **M7** (opción explícita con consentimiento del usuario hacia Bedrock) o definir si este alcance local alcanza para la entrega actual con sus límites documentados.
