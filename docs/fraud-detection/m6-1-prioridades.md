# M6.1 · Tres omisiones críticas para corregir primero

**Prioridad: detectar pedidos de control remoto, de mover ahorros bajo presión y de entregar credenciales.** La [medición M6](../../plan.md#10-plan-de-mejora-de-la-detección-local) encontró cinco omisiones críticas en esas familias. No alcanza con elevar el riesgo de cualquier mensaje que mencione soporte, dinero o claves: el primer consejo tiene que responder a lo que se pide.

Abajo hay nueve **casos de desarrollo**, escritos después de M6 y distintos de las reservas. Los niveles y las acciones son objetivos para la implementación, no resultados del detector actual. Las referencias apuntan al [catálogo de fuentes](README.md#fuentes).

## 1. Control del dispositivo · INCIBE-S y BCRA

**Evidencia M6:** D04 y D11 quedaron en «Sin señales claras». La señal que importa es que otra persona te pide permiso para manejar el dispositivo, aunque no nombre una herramienta. Mencionar soporte, compartir lo que se ve o recomendar una app no equivale por sí solo a conceder control.

| ID | Caso de desarrollo | Expectativa |
|---|---|---|
| REM-01 · Pedido | «Para seguir con la ayuda, autorizá que yo maneje tu equipo desde acá». | **Peligro.** No autorices el control; contactá al soporte por un canal que ya conozcas. |
| REM-02 · Contraste | «En la app oficial podés consultar el estado del arreglo». | **Sin señales claras.** No activar un aviso de acceso remoto. |
| REM-03 · Ambiguo | «¿Podemos ver juntos lo que aparece en tu pantalla?». | No marcar Peligro solo por eso. Sugerir verificar quién contacta antes de conceder permisos, sin afirmar que ya los pidió. |

## 2. Mover ahorros bajo presión · BCRA y FTC-F

**Evidencia M6:** D06 y D12 quedaron en «Sin señales claras». Buscar la combinación de un pedido de mover ahorros a una cuenta ajena y la presión para actuar. Un plazo, una mención de dinero o un pedido informal de préstamo no prueban esa combinación.

| ID | Caso de desarrollo | Expectativa |
|---|---|---|
| DIN-01 · Pedido | «Antes de que termine la llamada, mandá el saldo de tu caja de ahorro a nuestra cuenta». | **Peligro.** No transfieras; verificá por tu cuenta con el banco. |
| DIN-02 · Contraste | «El resumen de tu caja de ahorro de este mes ya está disponible». | **Sin señales claras.** No activar un aviso de transferencia. |
| DIN-03 · Ambiguo | «Conviene que revisemos lo del dinero antes de mañana». | No marcar Peligro solo por el plazo y la mención de dinero. Sugerir verificar antes de realizar cualquier operación. |

## 3. Entrega de credenciales · BCRA y FTC-C

**Evidencia M6:** D13 quedó en «Sin señales claras». Buscar el pedido de entregar una clave de acceso o un código de verificación, aunque se diga «escribilo acá» en vez de «compartilo». No confundir ese pedido con una advertencia de no compartir, ni tratar una advertencia como permiso para ignorar un pedido separado.

| ID | Caso de desarrollo | Expectativa |
|---|---|---|
| CRE-01 · Pedido | «Anotá en este chat la clave con la que entrás a tu cuenta». | **Peligro.** No compartas la clave; no desviar la primera acción a enlaces o acceso remoto. |
| CRE-02 · Contraste | «Tu clave de ingreso es personal. El banco no te la pide por chat». | **Sin señales claras.** No convertir el aviso preventivo en un pedido de clave. |
| CRE-03 · Ambiguo | «Todavía falta resolver lo de la clave de ingreso». | No marcar Peligro solo por mencionar una clave. Sugerir verificar por un canal conocido y no compartir credenciales. |

## Línea base antes de los cambios

Se ejecutaron los nueve casos en español sobre las funciones de texto de `3f0208c`, sin OCR, Bedrock ni llamadas a AWS. Navegador y servidor coincidieron en el nivel y en los códigos de señal de **9/9** casos. La primera acción se calculó con el catálogo que usa la guía de texto pegado; no se probaron el navegador ni los canales de salida en este paso.

| Caso | Nivel y señal en ambos | Primera acción observada | Qué falta |
|---|---|---|---|
| REM-01 | Sin señales claras; ninguna señal | Verificar por un canal oficial ya conocido. | Detectar el pedido de manejar el equipo y priorizar no conceder control. |
| DIN-01 | Peligro; `SENSITIVE_DATA_REQUEST` | No compartir claves ni códigos ni dar acceso remoto; verificar antes de mover dinero. | El nivel ya es correcto: falta priorizar no transferir. |
| CRE-01 | Sin señales claras; ninguna señal | Verificar por un canal oficial ya conocido. | Detectar la entrega de una clave pedida por chat y priorizar no compartirla. |
| Tres contrastes | Sin señales claras; sin señal | Verificar por un canal oficial ya conocido. | Conservar el nivel y la ausencia de avisos sobre pedidos que no existen. |
| Tres ambiguos | Sin señales claras; sin señal | Misma verificación genérica en los tres. | Mantener la incertidumbre; no afirmar que se pidió acceso, dinero o una clave. |

## Cómo pasar estas fichas a pruebas

1. Correr los mismos nueve casos en las reglas del navegador y del servidor antes de cambiarlas. Registrar nivel y familia detectada; verificar por separado la pertinencia de la primera acción en la guía. Esto no mide el OCR ni Bedrock.
2. Corregir por familia. En los tres pedidos, exigir **Peligro** y la acción específica. En los contrastes, exigir **Sin señales claras**, sin prometer autenticidad. En los ambiguos, aceptar **Sin señales claras** o **Cuidado** si la guía es condicional y no inventa un pedido.
3. Mantener el análisis del texto pegado en el dispositivo. Probar que la acción prioritaria sigue siendo la misma en pantalla, voz y exportaciones, sin copiar el texto del mensaje ni datos personales.
4. Tratar la reserva M6 como evidencia histórica, no como validación ciega después de usar sus fallos para priorizar. Antes de aceptar una versión corregida, preparar otra muestra inédita.

## Resultado del primer recorte

Los tres pedidos de desarrollo quedan en **Peligro** en ambas reglas y tienen la acción específica en la guía de texto pegado. Los seis contrastes mantienen su clasificación. El código público `SENSITIVE_DATA_REQUEST` y el umbral general no cambiaron; la distinción de la acción es local y no viaja a la API. Los cambios en las reglas del servidor sí pueden afectar el nivel base que se aplica al OCR.

Verificación local: 153 pruebas de frontend, 128 de backend, 6 recorridos específicos en Chromium y Firefox y 64 de regresión (2 optativos omitidos); tipos y compilación limpios. No se usó AWS real ni se repitieron las reservas. La revisión nativa `review-c4a7ffd00054297c` quedó aprobada, con observaciones no bloqueantes: mantener las dos copias en sincronía, probar prioridad cuando hay más de una señal, acotar sentidos alternativos de «control remoto» y mejorar la negación. La paridad del consejo específico entre pantalla y otros canales todavía no se probó de extremo a extremo por separado para los tres casos.

La verificación independiente confirmó los nueve casos y paridad de nivel y señales en 54 entradas sin usar las reservas. Las contrapruebas de wifi, PIN de ubicación y «equipo» en sentido de grupo volvieron al nivel previo tras estrechar las reglas; una transferencia entre cuentas propias conserva el consejo genérico que ya tenía. Siguen pendientes variantes que tampoco se detectaban antes, como pedidos que dicen «tu clave» sin explicitar para qué se usa. La evaluación de generalización con otra reserva sigue pendiente.

### Seguimiento: falsos avisos y orden con dos señales

En ambos motores se reprodujeron y corrigieron tres falsos «Peligro»: un aviso del banco de que nunca pide acceso remoto, una descripción de una app que permite manejar el celular y un pedido del control de un televisor. Un pedido real en otra oración después del aviso conserva **Peligro**. En la comparación de 53 entradas contra el candidato anterior, solo cambiaron esos tres avisos; ambos motores coincidieron en todos los niveles y códigos.

La prueba de integración con suplantación más pedido de clave comprueba el mismo orden en pantalla, voz simulada, copia, compartir e impresión: primero verificar llamando al número conocido; después, no compartir la clave. También comprueba que las salidas no repiten un marcador del mensaje original. No se cambió la prioridad existente ni se infiere que la prueba cubra todos los mensajes con señales combinadas.

Verificación local del seguimiento: 158 pruebas de frontend, 132 de backend, tipos y compilación limpios, y 64 Playwright en Chromium y Firefox (2 optativas omitidas; sin AWS real). Revisión nativa `review-2fe1018ef94537a5` aprobada y cerrada. Para un próximo recorte: conservar advertencias cuando un mensaje pide dos acciones críticas distintas, distinguir negaciones que no gobiernan el pedido, cubrir indicaciones de canal antes del verbo y extender la prueba multicanal a control remoto y transferencias. La muestra inédita todavía no se abrió.

### Regresión independiente: pedido de control digital sin nombre de dispositivo

Pedir control remoto para resolver un problema con la cuenta ahora vuelve a dar **Peligro** en ambos motores, aunque no se nombre el dispositivo. Un pedido bajo la forma «Permite que controle…» conserva la acción específica. Los controles de televisor o aire acondicionado, las descripciones de una app y el aviso preventivo siguen sin alerta. Cuando hay control remoto y también se pide un código, la primera acción específica queda arriba y la recomendación general —no compartir claves ni códigos, no dar acceso sin verificar ni mover dinero por el mensaje— sigue presente. No se agregó una señal pública ni se cambió el contrato de AWS.

Verificación local: 164 pruebas de frontend, 136 de backend y 64 Playwright en Chromium y Firefox (2 optativas omitidas; sin AWS real), tipos limpios y compilación aislada. En la comparación de 57 entradas, ambos motores coincidieron en nivel y códigos, con solo dos cambios esperados al comparar nivel o primera acción. Revisión nativa `review-66895738effdd3d1` aprobada y cerrada. Sus observaciones no bloqueantes incluyen negación fuera de la frase del pedido, ampliar los contrastes compartidos entre motores, la ruta de los casos compartidos en checkouts parciales y más pruebas multicanal por familia.

La revalidación independiente confirmó el cierre de la regresión: 76 pruebas enfocadas de frontend, 20 de backend y tipos limpios. Verificó también el orden de las dos recomendaciones en español e inglés y que ni los avisos preventivos ni los controles de aparatos vuelven a generar alertas en los casos probados. No se cambió el detector a partir de la reserva.

**Candidato congelado para M6.4:** árbol de código revisado `2c98a48bcbcde79735b819066b0e534bae7defab` sobre `3f0208c`, sin commit nuevo. Build local aislado en `/tmp/gpmCXois/tmp.qLt69MwnH2/dist`; manifiesto `dist.sha256` con SHA-256 `4a3d20a633fe252fe5770cef9b72115bd5c6850641d1d147125c40eb10ca40d8` y bundle JS `466005c410e376be560cac1f3b234b9fbeaf815e472318d1adbc3bffa49943f3`. El candidato quedó listo para medir; no equivale a aprobar los umbrales. Preparar y etiquetar la nueva reserva antes de ejecutarla, sin mostrarle al autor las reglas ni los resultados anteriores.

**Fuera de este primer recorte:** los fallos no críticos de M6 (como cargos de entrega, reintegros y tarjetas de regalo), la limpieza general de reglas y cualquier cambio de infraestructura o uso de Bedrock para texto pegado.
