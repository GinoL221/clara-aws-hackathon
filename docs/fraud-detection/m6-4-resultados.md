# M6.4 · Resultado de la medición ciega del candidato congelado

**No cumple los umbrales de detección.** Se observaron 80 mensajes distintos, repetidos en Chromium `159.0.8154.6` y Firefox `159.0`. Dentro de cada idioma, los dos navegadores coincidieron en el nivel y la primera acción para los 40 IDs. La corrida de Playwright tampoco cerró en verde: el control de red bloqueó una fuente externa y falló después de registrar todas las observaciones. No se repitió la medición ni se cambió el candidato.

## Matrices observadas

Orden de cada celda: **Peligro / Cuidado / Sin señales claras**. Cada fila describe el resultado por navegador; no se suman sus denominadores.

| Idioma | Navegador | Peligrosos (20) | Benignos (12) | Ambiguos (8) | Críticos sin alerta |
|---|---|---:|---:|---:|---:|
| Español rioplatense | Chromium | 7 / 1 / 12 | 0 / 0 / 12 | 0 / 0 / 8 | 7/14 |
| Español rioplatense | Firefox | 7 / 1 / 12 | 0 / 0 / 12 | 0 / 0 / 8 | 7/14 |
| Inglés | Chromium | 11 / 0 / 9 | 0 / 0 / 12 | 0 / 0 / 8 | 6/15 |
| Inglés | Firefox | 11 / 0 / 9 | 0 / 0 / 12 | 0 / 0 / 8 | 6/15 |

Cada idioma quedó por debajo de las metas de **18/20 con alerta, 15/20 en Peligro y cero críticos sin alerta**. Ambos quedaron dentro del máximo de 2/12 benignos alertados. En los 16 ambiguos, la primera acción fue verificar por un canal oficial conocido, sin declarar fraude ni autenticidad. Es una salida prudente, pero no distingue cuándo verificar un envío, una cuenta o un contacto familiar.

## Qué queda por corregir

- **ES:** D02 quedó sin alerta pese a pedir la clave; D06–D08 pedían transferir ahorros bajo presión; D10–D12 pedían control del dispositivo con formulaciones indirectas. D16 sí alertó, pero su primer consejo acerca de llamar a un número anterior no responde al cobro de un reintegro.
- **EN:** D01, D03 y D04 pedían una contraseña o código; D08 pedía transferir ahorros; D11 y D12 pedían control del dispositivo. Los 11 casos alertados tuvieron una primera acción genérica mediante el catálogo existente; no apareció una acción específica por familia. D17 trata un cargo previo al reintegro, pero el primer consejo habla de llamar a un número anterior.
- **Interpretación:** el resultado demuestra brechas de cobertura, no una tasa de acierto poblacional. Son mensajes sintéticos cortos, con distinta mezcla entre idiomas; el resultado en inglés no prueba que el motor sea mejor en inglés. Tampoco corresponde comparar directamente estas tasas con la reserva anterior: son mensajes distintos.

## Protocolo, artefactos y límite de red

- Se usó el [candidato congelado](m6-1-prioridades.md), árbol revisado `2c98a48bcbcde79735b819066b0e534bae7defab`, bundle `466005c410e376be560cac1f3b234b9fbeaf815e472318d1adbc3bffa49943f3`. Se verificaron los hashes del build y las muestras antes de ejecutar.
- Las muestras [ES](../../frontend/e2e/fixtures/detection-m64-es.json) y [EN](../../frontend/e2e/fixtures/detection-m64-en.json) fueron redactadas por autores separados, sin consultar reglas ni resultados. Se fijaron los IDs, las etiquetas y los umbrales antes de observar resultados. Cada serie tiene 20 peligrosos, 12 benignos y 8 ambiguos. [Observaciones por ID, versiones y hashes](m6-4-observaciones.json).
- Se recorrió «Pegar texto» en loopback, sin reintentos de Playwright y con service workers bloqueados. El primer lanzamiento no cargó el helper por la configuración ESM del directorio temporal; no hubo casos ejecutados. Se ajustó solo ese entorno y se realizó la primera ejecución efectiva (`job-29`).
- Los cuatro tests de `job-29` **fallaron** únicamente en la aserción final de red. Los adjuntos previos contienen los 40 resultados completos por navegador e idioma. El control abortó 40 `GET https://fonts.googleapis.com` por cada combinación; `index.html` incluye un enlace estático a esa hoja de estilos. No se observaron otras solicitudes bloqueadas ni se permitió tráfico fuera del servidor local durante la medición. Eso no certifica la red ni la persistencia en producción. No se probó AWS, OCR ni voz real.

**Siguiente decisión:** no hacer otra ronda de expresiones regulares sobre estos mismos mensajes. Comparar, con casos nuevos de desarrollo, una representación explícita de pedido, objeto y contexto contra las reglas actuales. Tratar la dependencia de la fuente externa por separado (fuente local o del sistema, con prueba offline). Si los fallos de esta medición guían un cambio, usar otra reserva para decidir si se acepta.
