import type { Language, RiskLevel, ScamSignalCode } from "../types/guide";

export interface UiCopy {
  skipToContent: string;
  brandTagline: string;
  brandHomeAria: string;
  toolbarLabel: string;
  languageLabel: string;
  highContrastLabel: string;
  decreaseFontLabel: string;
  increaseFontLabel: string;
  speechRateLabel: string;
  speechRateOptions: Record<"0.8" | "1" | "1.25", { short: string; description: string }>;
  riskLabels: Record<RiskLevel, string>;
  lowRiskNuance: string;
  footerDisclaimer: string;
  home: {
    pageTitle: string;
    heading: string;
    lead: string;
    choosePhoto: string;
    pasteText: string;
    analyzingPhoto: string;
    photoPreview: string;
    photoDisclosure: string;
    sendPhoto: string;
    cancelPhoto: string;
    replacePhoto: string;
    uploadErrorFallback: string;
    pasteLabel: string;
    pasteHint: string;
    pastePlaceholder: string;
    pasteSubmit: string;
    pasteCancel: string;
    pasteEmptyError: string;
    pasteLimitError: (excess: number) => string;
    noticeStrong: string;
    noticeBody: string;
    samplesHeading: string;
    samplesSubheading: string;
    openSampleCta: string;
  };
  signals: {
    pageTitle: (title: string) => string;
    sampleMessageHeader: string;
    pastedMessageHeader: string;
  };
  plan: {
    copiedAnnouncement: string;
    copyFailedAnnouncement: string;
    sharedAnnouncement: string;
    shareFailedAnnouncement: string;
    restartButton: string;
  };
  result: {
    photoTitle: string;
    backToHome: string;
    checklistHeading: string;
    seeSignalsAndMessage: string;
    seePhotoSignals: string;
    photoDomainsLabel: string;
    photoEvidencePrivacyNote: string;
    photoSignals: Record<ScamSignalCode, { title: string; detail: string }>;
    dontUnderstand: string;
    helpByRisk: Record<RiskLevel, string>;
    listenGuide: string;
    stopAudio: string;
    loadingAudio: string;
    pollyDisclosure: string;
    savePdf: string;
    copySteps: string;
    shareGuide: string;
    copiedVisible: string;
    copyFailedVisible: string;
    sharedVisible: string;
    shareFailedVisible: string;
    shareFamilyHint: string;
    secondOpinion: {
      heading: string;
      intro: string;
      openButton: string;
      disclosure: string;
      textareaLabel: string;
      confirmButton: string;
      loadingButton: string;
      cancelButton: string;
      appliedNotice: string;
      errorNotice: string;
      emptyError: string;
      limitError: (excess: number) => string;
    };
    footerNote: string;
  };
  errors: {
    invalidFileType: string;
    imageResizeFailed: string;
    apiUnavailable: string;
  };
  speech: {
    playingAnnouncement: string;
    stoppedAnnouncement: string;
    fallbackAnnouncement: string;
    fallbackVisible: string;
  };
  footer: {
    howToTitle: string;
    howToSteps: readonly [string, string, string];
    privacySummary: string;
    backToTop: string;
  };
}

export const COPY: Record<Language, UiCopy> = {
  es: {
    skipToContent: "Saltar al contenido principal",
    brandTagline: "Entiende antes de actuar",
    brandHomeAria: "Clara, volver al inicio",
    toolbarLabel: "Controles de accesibilidad e idioma",
    languageLabel: "Idioma",
    highContrastLabel: "Alto contraste",
    decreaseFontLabel: "Reducir tamaño de letra",
    increaseFontLabel: "Aumentar tamaño de letra",
    speechRateLabel: "Velocidad de voz",
    speechRateOptions: {
      "0.8": { short: "0,8×", description: "Más lenta" },
      "1": { short: "1×", description: "Normal" },
      "1.25": { short: "1,25×", description: "Más rápida" }
    },
    riskLabels: {
      high: "Peligro",
      medium: "Cuidado",
      low: "Sin señales claras"
    },
    lowRiskNuance:
      "Esto no confirma la autenticidad. Verifica por un canal oficial que ya conozcas, fuera del mensaje.",
    footerDisclaimer: "Clara señala señales de alerta, pero la decisión final es tuya.",
    home: {
      pageTitle: "Clara — Entiende antes de actuar",
      heading: "¿Recibiste un mensaje o aviso dudoso? Revísalo antes de actuar",
      lead: "Sube o arrastra una foto (JPG o PNG), o pega el texto. Clara marca señales de alerta, te explica qué hacer y puedes escucharlo en voz alta.",
      choosePhoto: "Elegir foto",
      pasteText: "Pegar texto",
      analyzingPhoto: "Leyendo la imagen y revisando señales de alerta...",
      photoPreview: "Vista previa de la foto seleccionada",
      photoDisclosure: "Antes de enviar, tapa los datos personales, números de tarjeta o cuenta y claves. La foto se enviará a AWS (Amazon Textract y Amazon Bedrock) para leer el texto.",
      sendPhoto: "Enviar foto para revisar",
      cancelPhoto: "Cancelar foto",
      replacePhoto: "Elegir otra foto",
      uploadErrorFallback:
        "No pudimos analizar la imagen en este momento. Puedes intentarlo de nuevo o practicar con uno de los ejemplos de abajo.",
      pasteLabel: "Pega aquí el texto del mensaje o aviso",
      pasteHint: "El texto pegado se revisa en este dispositivo. No pegues contraseñas, números de documento ni datos bancarios reales.",
      pastePlaceholder: "Ejemplo: Su cuenta fue bloqueada. Ingrese a bit.ly/... antes de 2 horas.",
      pasteSubmit: "Revisar este texto",
      pasteCancel: "Cerrar cuadro de texto",
      pasteEmptyError: "Falta pegar o escribir un mensaje para poder revisarlo.",
      pasteLimitError: (excess) => `El límite es de 4.000 caracteres. ${excess === 1 ? "Sobra 1 carácter" : `Sobran ${excess} caracteres`}. Revisa el texto por partes.`,
      noticeStrong: "No se realiza ningún pago desde aquí y no subas datos personales reales.",
      noticeBody:
        "Clara detecta señales de alerta y orienta; no reemplaza el canal oficial de tu banco u organismo ni el asesoramiento legal o médico.",
      samplesHeading: "Ejemplos para practicar",
      samplesSubheading: "Funcionan sin conexión y con datos ficticios.",
      openSampleCta: "Abrir ejemplo"
    },
    signals: {
      pageTitle: (title) => `Señales de alerta: ${title} — Clara`,
      sampleMessageHeader: "Mensaje de ejemplo",
      pastedMessageHeader: "Mensaje que pegaste"
    },
    plan: {
      copiedAnnouncement: "Plan copiado al portapapeles para compartir.",
      copyFailedAnnouncement:
        "No se pudo copiar automáticamente. Puedes usar Imprimir o guardar el PDF.",
      sharedAnnouncement: "Guía lista para compartir.",
      shareFailedAnnouncement: "No se pudo abrir el menú de compartir. Puedes usar Copiar pasos.",
      restartButton: "Revisar otro mensaje"
    },
    result: {
      photoTitle: "Resultado de la foto",
      backToHome: "Volver al inicio",
      checklistHeading: "Qué llevar o tener a mano",
      seeSignalsAndMessage: "Ver señales y mensaje",
      seePhotoSignals: "Ver señales encontradas",
      photoDomainsLabel: "Dominios o enlaces señalados",
      photoEvidencePrivacyNote:
        "Mostramos solo señales automáticas detectadas en la imagen, sin reproducir el texto completo de tu foto.",
      photoSignals: {
        URL_SHORTENER: {
          title: "Enlace acortado",
          detail: "Oculta la dirección real adonde te lleva el mensaje."
        },
        SUSPICIOUS_URL: {
          title: "Enlace o dominio sospechoso",
          detail: "La dirección web no coincide con un canal oficial habitual."
        },
        SENSITIVE_DATA_REQUEST: {
          title: "Pedido de datos sensibles",
          detail: "Menciona claves, códigos SMS, datos de tarjeta o un pago urgente."
        },
        ARTIFICIAL_URGENCY: {
          title: "Apuro o amenaza",
          detail: "Presiona con plazos cortos o advertencias de bloqueo inmediato."
        },
        IMPERSONATION_OR_LURE: {
          title: "Suplantación o engaño frecuente",
          detail:
            "Usa un pretexto común en estafas, como cambio de número, premio, reintegro o código por error."
        }
      },
      dontUnderstand: "No entiendo esto",
      helpByRisk: {
        high: "Para verificar, busca el teléfono en tu tarjeta o factura, o entra al sitio oficial que ya conoces. No uses el enlace del mensaje.",
        medium: "Para verificar, busca el teléfono en tu tarjeta o factura, o entra al sitio oficial que ya conoces. No uses el enlace del mensaje.",
        low: "Esto no confirma la autenticidad. Verifica por un canal oficial que ya conozcas, fuera del mensaje."
      },
      listenGuide: "Escuchar la guía",
      stopAudio: "Detener audio",
      loadingAudio: "Preparando audio...",
      pollyDisclosure: "Para generar la voz, se envía a Amazon Polly solo esta orientación general; no se envía tu mensaje. Si no está disponible, se usa la voz del navegador cuando sea posible.",
      savePdf: "Guardar esta guía (PDF)",
      copySteps: "Copiar pasos",
      shareGuide: "Compartir guía",
      copiedVisible: "Pasos copiados.",
      copyFailedVisible: "No se pudo copiar automáticamente. Usa Guardar esta guía (PDF).",
      sharedVisible: "Guía lista para compartir.",
      shareFailedVisible: "No pudimos abrir el menú de compartir. Puedes usar «Copiar pasos».",
      shareFamilyHint:
        "Puedes copiar, guardar o compartir esta guía sin datos personales para enviarla a un familiar.",
      secondOpinion: {
        heading: "¿Tienes dudas sobre este mensaje?",
        intro: "Si el análisis en tu dispositivo no encontró señales claras o quieres otra mirada, puedes pedir una segunda opinión opcional con IA.",
        openButton: "Pedir segunda opinión con IA (AWS)",
        disclosure: "Solo si confirmas, este texto se enviará a Amazon Bedrock (AWS) para evaluar señales de estafa; Clara no lo guarda en una base de datos ni en tu navegador. Borra antes nombres, DNI, claves o números de cuenta.",
        textareaLabel: "Revisa o borra datos personales antes de enviar",
        confirmButton: "Confirmar y enviar para segunda opinión",
        loadingButton: "Consultando segunda opinión...",
        cancelButton: "Cancelar envío",
        appliedNotice: "Segunda opinión con IA aplicada. Se mantienen las señales y la orientación segura.",
        errorNotice: "No pudimos obtener la segunda opinión en este momento. Se mantiene el resultado local.",
        emptyError: "Falta texto para poder consultar la segunda opinión.",
        limitError: (excess) => `El límite es de 4.000 caracteres. ${excess === 1 ? "Sobra 1 carácter" : `Sobran ${excess} caracteres`}.`
      },
      footerNote: "Clara te ayuda a detectar señales. Confirma por un canal oficial antes de actuar."
    },
    errors: {
      invalidFileType: "Solo se aceptan fotos en formato JPG o PNG.",
      imageResizeFailed:
        "No pudimos preparar esta imagen. Prueba con otra foto JPG o PNG, o usa un ejemplo.",
      apiUnavailable:
        "El servicio en línea no respondió en este momento. Puedes seguir usando los ejemplos de práctica."
    },
    speech: {
      playingAnnouncement: "Leyendo en voz alta.",
      stoppedAnnouncement: "Lectura pausada.",
      fallbackAnnouncement: "Leyendo con la voz del navegador.",
      fallbackVisible:
        "Usando la voz del navegador porque Amazon Polly no está disponible en este momento."
    },
    footer: {
      howToTitle: "Cómo usar Clara",
      howToSteps: [
        "Sube una foto o pega el texto del mensaje, aviso o boleta que quieras revisar.",
        "Mira primero el nivel de alerta y los pasos sugeridos antes de responder, tocar enlaces o pagar.",
        "Si te sirve, escucha la guía en voz alta o guárdala para compartirla con un familiar."
      ],
      privacySummary:
        "Privacidad: el texto pegado se revisa en tu dispositivo; las fotos solo se envían a AWS si lo confirmas; Clara no guarda tus mensajes en una base de datos ni en el navegador.",
      backToTop: "Volver arriba"
    }
  },
  en: {
    skipToContent: "Skip to main content",
    brandTagline: "Understand before you act",
    brandHomeAria: "Clara, back to start",
    toolbarLabel: "Accessibility and language controls",
    languageLabel: "Language",
    highContrastLabel: "High contrast",
    decreaseFontLabel: "Decrease text size",
    increaseFontLabel: "Increase text size",
    speechRateLabel: "Voice speed",
    speechRateOptions: {
      "0.8": { short: "0.8×", description: "Slower" },
      "1": { short: "1×", description: "Normal" },
      "1.25": { short: "1.25×", description: "Faster" }
    },
    riskLabels: {
      high: "Danger",
      medium: "Caution",
      low: "No clear warning signs"
    },
    lowRiskNuance:
      "This does not confirm authenticity. Verify through an official channel you already know, independently of the message.",
    footerDisclaimer: "Clara points out warning signs, but the final decision is yours.",
    home: {
      pageTitle: "Clara — Understand before you act",
      heading: "Received a suspicious message or notice? Check it before you act",
      lead: "Upload or drop a photo (JPG or PNG), or paste the text. Clara highlights warning signs, explains what to do, and reads the guide out loud.",
      choosePhoto: "Choose photo",
      pasteText: "Paste text",
      analyzingPhoto: "Reading the image and checking for warning signs...",
      photoPreview: "Preview of the selected photo",
      photoDisclosure: "Before sending, cover personal information, card or account numbers, and passwords. The photo will be sent to AWS (Amazon Textract and Amazon Bedrock) to read the text.",
      sendPhoto: "Send photo for review",
      cancelPhoto: "Cancel photo",
      replacePhoto: "Choose another photo",
      uploadErrorFallback:
        "We could not analyze this image right now. You can try again or practice with one of the examples below.",
      pasteLabel: "Paste the message or notice text here",
      pasteHint: "Pasted text is checked on this device. Do not paste real passwords, ID numbers, or bank details.",
      pastePlaceholder: "Example: Your account was locked. Visit bit.ly/... within 2 hours.",
      pasteSubmit: "Check this text",
      pasteCancel: "Close text box",
      pasteEmptyError: "Please paste or type a message first.",
      pasteLimitError: (excess) => `The limit is 4,000 characters. ${excess} ${excess === 1 ? "character" : "characters"} over the limit. Check the text in sections.`,
      noticeStrong: "No payment is made here, and do not upload real personal data.",
      noticeBody:
        "Clara detects warning signs and guides you; it does not replace your bank's or agency's official channel, nor legal or medical advice.",
      samplesHeading: "Examples to practice",
      samplesSubheading: "Work offline with fictional sample data.",
      openSampleCta: "Open example"
    },
    signals: {
      pageTitle: (title) => `Warning signs: ${title} — Clara`,
      sampleMessageHeader: "Sample message",
      pastedMessageHeader: "Message you pasted"
    },
    plan: {
      copiedAnnouncement: "Plan copied to clipboard for sharing.",
      copyFailedAnnouncement:
        "Could not copy automatically. You can use Print or Save PDF instead.",
      sharedAnnouncement: "Guide ready to share.",
      shareFailedAnnouncement: "Could not open the share sheet. You can use Copy steps.",
      restartButton: "Check another message"
    },
    result: {
      photoTitle: "Photo result",
      backToHome: "Back to start",
      checklistHeading: "What to bring or keep handy",
      seeSignalsAndMessage: "See signals and message",
      seePhotoSignals: "See signals found",
      photoDomainsLabel: "Flagged domains or links",
      photoEvidencePrivacyNote:
        "We only show automatic warning signs detected in the image without reproducing your photo's full text.",
      photoSignals: {
        URL_SHORTENER: {
          title: "Shortened link",
          detail: "Hides the real website address the link leads to."
        },
        SUSPICIOUS_URL: {
          title: "Suspicious link or domain",
          detail: "The web address does not match a typical official channel."
        },
        SENSITIVE_DATA_REQUEST: {
          title: "Sensitive data request",
          detail: "Mentions passwords, SMS codes, card details, or an urgent payment."
        },
        ARTIFICIAL_URGENCY: {
          title: "Urgency pressure",
          detail: "Pressures you with short deadlines or immediate lock threats."
        },
        IMPERSONATION_OR_LURE: {
          title: "Common impersonation or lure",
          detail:
            "Uses a frequent scam pretext such as a new phone number, prize, refund, or code sent by mistake."
        }
      },
      dontUnderstand: "I don't understand this",
      helpByRisk: {
        high: "To verify, look for the phone number on your card or bill, or visit the official website you already know. Do not use the link in the message.",
        medium: "To verify, look for the phone number on your card or bill, or visit the official website you already know. Do not use the link in the message.",
        low: "This does not confirm authenticity. Verify through an official channel you already know, independently of the message."
      },
      listenGuide: "Listen to the guide",
      stopAudio: "Stop audio",
      loadingAudio: "Preparing audio...",
      pollyDisclosure: "To generate speech, only this general guidance is sent to Amazon Polly; your message is not sent. If unavailable, your browser's voice is used when possible.",
      savePdf: "Save this guide (PDF)",
      copySteps: "Copy steps",
      shareGuide: "Share guide",
      copiedVisible: "Steps copied.",
      copyFailedVisible: "Could not copy automatically. Use Save this guide (PDF) instead.",
      sharedVisible: "Guide shared.",
      shareFailedVisible: "We could not open the share sheet. You can use 'Copy steps'.",
      shareFamilyHint:
        "You can copy, save, or share this guide without personal data to send to a family member.",
      secondOpinion: {
        heading: "Still unsure about this message?",
        intro: "If the on-device check found no clear signs or you want another check, you can request an optional AI second opinion.",
        openButton: "Request AI second opinion (AWS)",
        disclosure: "Only if you confirm, this text will be sent to Amazon Bedrock (AWS) to check for scam signals; Clara does not store it in a database or in your browser. Remove names, ID numbers, passwords, or account numbers first.",
        textareaLabel: "Review or remove personal details before sending",
        confirmButton: "Confirm and send for second opinion",
        loadingButton: "Checking second opinion...",
        cancelButton: "Cancel sending",
        appliedNotice: "AI second opinion applied. Warning signs and safe guidance have been updated.",
        errorNotice: "We could not get the second opinion right now. Your on-device result remains intact.",
        emptyError: "Please keep some text before requesting a second opinion.",
        limitError: (excess) => `The limit is 4,000 characters. ${excess} ${excess === 1 ? "character" : "characters"} over the limit.`
      },
      footerNote: "Clara points out warning signs. Confirm through an official channel before acting."
    },
    errors: {
      invalidFileType: "Only JPG or PNG photos are supported.",
      imageResizeFailed:
        "We could not prepare this image. Try another JPG or PNG photo, or open a sample guide.",
      apiUnavailable:
        "The online service did not respond right now. You can keep using the practice examples."
    },
    speech: {
      playingAnnouncement: "Reading out loud.",
      stoppedAnnouncement: "Playback paused.",
      fallbackAnnouncement: "Reading with your browser voice.",
      fallbackVisible:
        "Using your browser voice because Amazon Polly is unavailable right now."
    },
    footer: {
      howToTitle: "How to use Clara",
      howToSteps: [
        "Upload a photo or paste the text of the message, notice, or bill you want to check.",
        "Check the warning level and suggested steps first before replying, tapping links, or paying.",
        "If helpful, listen to the guide out loud or save it to share with a family member."
      ],
      privacySummary:
        "Privacy: pasted text is checked on your device; photos are sent to AWS only after you confirm; Clara does not store your messages in a database or in your browser.",
      backToTop: "Back to top"
    }
  }
};
