# Referencias para la detección de estafas

Este catálogo vincula guías públicas con señales observables, contrastes normales y acciones de prevención. **Es documentación de diseño y pruebas**: Clara no consulta estas páginas al analizar un mensaje y este documento no cambia sus reglas.

## Fuentes

Referencias consultadas el 14 de diciembre de 2026. Los ejemplos de abajo son sintéticos, no citas ni mensajes de la muestra reservada.

| ID | Fuente | Uso en Clara |
|---|---|---|
| BCRA | [Cómo prevenir estafas virtuales](https://www.bcra.gob.ar/como-prevenir-estafas-virtuales/) | Suplantación bancaria, claves y códigos, préstamos falsos, reintegros, transferencias por error y falso soporte en Argentina. |
| FTC-C | [Pedidos de códigos de verificación](https://consumer.ftc.gov/consumer-alerts/2024/03/whats-verification-code-why-would-someone-ask-me-it) | Distinguir un pedido para compartir un código de un aviso preventivo. |
| FTC-F | [Falsas emergencias familiares](https://consumer.ftc.gov/articles/scammers-use-fake-emergencies-steal-your-money) | Urgencia y pedido de dinero en nombre de alguien conocido; confirmar por un canal propio. |
| INCIBE-S | [Falso soporte técnico (PDF)](https://www.incibe.es/sites/default/files/docs/guia_fraudes/guia-fraudes-online-falso-soporte-online.pdf) | Pedidos de instalar software o conceder control remoto bajo pretexto de asistencia. |
| INCIBE-M | [Suplantación de empresas de mensajería (PDF)](https://www.incibe.es/sites/default/files/docs/triptico-smishing-suplantacion-empresas-mensajeria.pdf) | Supuestas incidencias de envío, enlaces de entrega y cargos inesperados. |
| CF | [Cómo Cloudflare previene el phishing por correo](https://developers.cloudflare.com/learning-paths/secure-your-email/concepts/prevent-phishing-attack/) | Referencia sobre phishing por correo. Las señales de infraestructura que describe no están disponibles en texto pegado. |
| CISCO | [Qué es el phishing](https://www.cisco.com/site/us/en/learn/topics/security/what-is-phishing.html) | Ingeniería social, suplantación y pedidos de información. |
| NCSC | [Cómo reconocer y reportar mensajes fraudulentos](https://www.ncsc.gov.uk/collection/phishing-scams/spot-scams) | Señales de presión y verificación independiente. No trasladar canales de denuncia del Reino Unido a Argentina. |
| NIST | [Phish Scale User Guide](https://www.nist.gov/news-events/news/2023/11/nist-phish-scale-user-guide-now-available) | Diseñar pruebas que varíen las señales y el contexto. Mide dificultad humana para reconocer phishing por correo; no fija niveles de riesgo para Clara. |

## De la fuente a una prueba

Las acciones son propuestas de orientación, no un inventario de lo que el detector ya reconoce. El contraste indica qué **no alcanza por sí solo** para elevar el riesgo.

| Maniobra | Pedido o combinación observable | Contraste | Primera acción propuesta |
|---|---|---|---|
| Código de verificación (BCRA, FTC-C) | «Pasame el código que acaba de llegarte para validar tu cuenta». | «No compartas el código con nadie». | No compartas el código. |
| Suplantación familiar (FTC-F) | «Soy tu hija, este es mi número nuevo. Necesito que transfieras hoy». | «Cambié de número, guardalo»; un pedido de préstamo sin ese pretexto no prueba suplantación. | Llamá al número que ya tenías guardado. |
| Falso soporte (INCIBE-S, BCRA) | «Instalá la aplicación y permitime manejar tu pantalla para arreglar la cuenta». | «Instalá la app oficial para sacar turno», sin pedido de control. | No cedas acceso; contactá al soporte por un canal conocido. |
| Aviso de cuenta (BCRA, CISCO, NCSC) | «Se bloquea tu cuenta hoy. Entrá al enlace y validá tu clave». | Un recordatorio con plazo, sin pedido de credenciales. | No abras el enlace; verificá desde la app o el sitio oficial que ya conocés. |
| Paquete retenido (INCIBE-M) | «Retuvimos tu envío. Pagá un cargo desde este enlace para liberarlo». | Seguimiento informativo sin pedido de pago ni datos. | Revisá el envío desde el canal oficial de la empresa. |
| Préstamo, premio o reintegro (BCRA) | «Para acreditar el reintegro, enviá un anticipo»; la oferta se usa para inducir una operación. | Una oferta informativa sin pedido de dinero ni datos. | No transfieras por el aviso; verificá con la entidad por tu cuenta. |
| Transferencia supuestamente errónea (BCRA) | «Te transferí por error. Devolvelo ya a este alias». | Una consulta sin pedido de mover dinero. | Comprobá en tu propia cuenta que la operación exista antes de hacer nada. |

## Límites y siguiente paso

- El texto pegado no confirma identidad, remitente, autenticidad, encabezados del correo ni el destino final de un enlace. «Sin señales claras» no significa seguro.
- Una señal orienta; no prueba una estafa. Separá lo que el mensaje **menciona** de lo que **pide**. No uses urgencia, errores ortográficos ni palabras sueltas como confirmación.
- Primero medí el candidato congelado en [M6](../../plan.md#10-plan-de-mejora-de-la-detección-local). Después, convertí los fallos priorizados en casos sintéticos de desarrollo: pedido, contraste y variante ambigua. No traslades la reserva de M6 a esos casos si querés seguir tratándola como independiente.
- Cualquier cambio posterior debe preservar el análisis local de texto y la privacidad de las salidas. No se agregan consultas a estas fuentes durante el análisis.
