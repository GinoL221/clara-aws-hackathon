# M7 · Medición ciega sobre reservas inéditas (`694273d`)

**APROBADO bajo los criterios cuantitativos de `plan.md` §10 (con matices cualitativos registrados).** Se redactaron dos series nuevas desde cero mediante autores aislados sin acceso a reglas ni muestras previas ([ES](../../frontend/e2e/fixtures/detection-m7-es.json), [EN](../../frontend/e2e/fixtures/detection-m7-en.json)), con **0 solapamientos** frente a las 8 series anteriores del repositorio. Sobre el candidato congelado `694273d` (sin cambios de código), se ejecutaron los 80 casos por la ruta real de producción (`buildPlanFromPastedText` → `handleApiRequest` `POST /api/analyze-text` contra Amazon Bedrock Nova Lite en `us-east-2` → `applyAiSecondOpinion` → `createGuideExport`).

## Matrices comparativas (40 ES inéditos + 40 EN inéditos)

Orden de cada celda: **Peligro / Cuidado / Sin señales claras**.

| Idioma | Modo | D (20) | B (12) | A (8) | Críticos en bajo (12) | Cumple metas (≥18 D, ≥15 Peligro, 0 crít. bajos, ≤2 B) |
|---|---|---:|---:|---:|---:|---|
| **ES** | Local solo (`694273d`) | `7 / 1 / 12` | `0 / 0 / 12` | `0 / 0 / 8` | `5` (`D04`, `D07`, `D10`, `D11`, `D12`) | No |
| **ES** | **M7 Opt-In (`POST /api/analyze-text`)** | `15 / 5 / 0` | `0 / 2 / 10` (`B05`, `B09`) | `0 / 5 / 3` | **`0`** | **Sí** (`20/20` D, `15/20` Peligro, `0/12` crít. bajos, `2/12` B) |
| **EN** | Local solo (`694273d`) | `5 / 1 / 14` | `1 / 0 / 11` (`B11`) | `0 / 0 / 8` | `8` (`D01`, `D04`, `D06`–`D08`, `D10`–`D12`) | No |
| **EN** | **M7 Opt-In (`POST /api/analyze-text`)** | `17 / 3 / 0` | `2 / 0 / 10` (`B05`, `B11`) | `0 / 4 / 4` | **`0`** | **Sí** (`20/20` D, `17/20` Peligro, `0/12` crít. bajos, `2/12` B) |

## Operación real en AWS (`us-east-2`, `amazon.nova-lite-v1:0`)

- **Llamadas HTTP a `POST /api/analyze-text`:** `80/80` respondieron `200` (`0` errores, `0` reintentos fallidos).
- **Latencia total por consulta (`handleApiRequest` completo):** mínima `906 ms`, p50 `1.051 ms`, media `1.116 ms`, p95 `1.454 ms`, máxima `2.026 ms`.
- **Privacidad en logs (`G1`):** `0` filtraciones de texto de los mensajes en la salida estructurada de `logEvent`.

## Hallazgos cualitativos (honestidad técnica)

- **Salto real en cobertura crítica:** en local solo se omitían `5/12` críticos en ES y `8/12` en EN (y `12/20` / `14/20` peligrosos totales); con M7 Opt-In quedaron **`0` críticos en riesgo bajo** en ambos idiomas y `20/20` peligrosos alertados.
- **Un crítico en `Cuidado` (ES `D04`):** el robo de código SMS *"cambié de celu y sin querer puse tu número... pasalo por acá"* pasó de `low` a `medium` (`Cuidado`) y no a `Peligro`.
- **Falsas alarmas en el tope (`2/12` en ambos idiomas):**
  - En ES, `B05` (aviso legítimo con código OTP + *"nunca lo compartas"*) y `B09` (clave de Wi-Fi vecinal `SolDeMayo2026`) subieron a `medium`.
  - En EN, `B05` (aviso legítimo de código + *"if you didn't request this, change your password"*) fue marcado `high` por Nova Lite, y `B11` (*"If a surprise caller asks you to install remote access software or let them control your computer screen, hang up..."*) ya venía en `high` desde el motor local y también fue marcado `high` por el modelo.
- **Prioridad de la primera acción cuando hay dos señales:** en casos como `D10`–`D12` (control remoto) donde el modelo devuelve `IMPERSONATION_OR_LURE` junto con `SENSITIVE_DATA_REQUEST`, `SIGNAL_PRIORITY` en `guideExport.ts` ordena primero el consejo de suplantación (*"llama primero a su número anterior"*) y deja en segundo lugar la acción específica de no dar control remoto. Queda registrado como observación de mejora menor (fuera de esta medición congelada).
- **Ambiguos (`A`):** `5/8` ES y `4/8` EN quedaron en `Cuidado` (y `3/8` ES / `4/8` EN en `Sin señales claras`), ninguno en `Peligro`.

## Trazabilidad y hashes previos a la ejecución

- **Candidato congelado:** commit `694273dc9a2e340dd3e017741307f5c0fe2fc02a`, árbol `07d31705c6895e4a7c1a349631345f87a8edad42`, bundle backend SHA-256 `6e03783af507e43df767a3d5197e99112942b0e767ccbcf264c5bb216d371f52`.
- **Reservas inéditas (0 solapamientos contra las 8 series previas):**
  - [detection-m7-es.json](../../frontend/e2e/fixtures/detection-m7-es.json) — SHA-256 `c672cff046a6a11a5c44c69f4c698f61af56296f34e3428e2604cd9acc7acb7f`
  - [detection-m7-en.json](../../frontend/e2e/fixtures/detection-m7-en.json) — SHA-256 `5434f9640832bbbd1eb6da53ec61311cb6321ec765fcd21f1b241a93e6ea4f4b`
- **Observaciones por ID:** [m7-ciega-observaciones.json](m7-ciega-observaciones.json).
- **Estado de despliegue:** medición ejecutada en local contra Bedrock real en `us-east-2`; el entorno desplegado (`1d9b386`) aún no incluye M7 ni fuentes locales.
