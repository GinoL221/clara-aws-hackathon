import type { Language, RiskLevel } from "../types/guide";

export interface UiCopy {
  skipToContent: string;
  brandTagline: string;
  brandHomeAria: string;
  toolbarLabel: string;
  languageLabel: string;
  highContrastLabel: string;
  highContrastBadge: string;
  decreaseFontLabel: string;
  increaseFontLabel: string;
  speechRateLabel: string;
  speechRateOptions: Record<"0.8" | "1" | "1.25", { short: string; description: string }>;
  progressLabel: string;
  stages: [string, string, string, string];
  stepOfFour: (n: 1 | 2 | 3 | 4) => string;
  subStepProgress: (current: number, total: number) => string;
  riskLabels: Record<RiskLevel, string>;
  lowRiskNuance: string;
  noSignalsHeading: string;
  footerDisclaimer: string;
  home: {
    pageTitle: string;
    marginStepKicker: string;
    marginStepText: string;
    marginListenKicker: string;
    marginListenText: string;
    heading: string;
    lead: string;
    choosePhoto: string;
    pasteText: string;
    uploadHint: string;
    dropzoneHint: string;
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
    noticeStrong: string;
    noticeBody: string;
    samplesHeading: string;
    samplesSubheading: string;
    openSampleCta: string;
  };
  signals: {
    pageTitle: (title: string) => string;
    signalsHeading: string;
    domainsLabel: string;
    checklistHeading: string;
    sampleMessageHeader: string;
    pastedMessageHeader: string;
    listenQuestion: string;
    listenButton: string;
    pauseButton: string;
    notUnderstandButton: string;
    backButton: string;
    nextButton: string;
  };
  explanation: {
    pageTitle: (title: string) => string;
    whatItSaysLabel: string;
    watchOutLabel: string;
    yourAnswerLabel: string;
    selectPlaceholder: string;
    requiredBadge: string;
    helpPanelTitle: string;
    helpExampleLabel: string;
    helpFallbackNote: string;
    freeQuestionLabel: string;
    freeQuestionHint: string;
    freeQuestionPlaceholder: string;
    askAnotherButton: string;
    loadingHelp: string;
    listenButton: string;
    pauseButton: string;
    notUnderstandButton: string;
    hideHelpButton: string;
    backButton: string;
    nextStepButton: string;
    nextToPlanButton: string;
    validationFallback: string;
  };
  plan: {
    pageTitle: (title: string) => string;
    heading: string;
    testGuideLabel: string;
    answersHeading: string;
    noAnswersNote: string;
    paperCardKicker: string;
    printButton: string;
    listenPlanButton: string;
    pausePlanButton: string;
    copyFamilyButton: string;
    copiedAnnouncement: string;
    copyFailedAnnouncement: string;
    paperHelperNote: string;
    backButton: string;
    restartButton: string;
    familyShareHeader: (title: string, risk: string) => string;
  };
  result: {
    photoTitle: string;
    backToHome: string;
    checklistHeading: string;
    seeSignalsAndMessage: string;
    dontUnderstand: string;
    helpByRisk: Record<RiskLevel, string>;
    listenGuide: string;
    stopAudio: string;
    loadingAudio: string;
    pollyDisclosure: string;
    savePdf: string;
    copySteps: string;
    copiedVisible: string;
    copyFailedVisible: string;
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
    highContrastBadge: "Alto contraste activado · negro / amarillo",
    decreaseFontLabel: "Reducir tamaño de letra",
    increaseFontLabel: "Aumentar tamaño de letra",
    speechRateLabel: "Velocidad de voz",
    speechRateOptions: {
      "0.8": { short: "0,8×", description: "Más lenta" },
      "1": { short: "1×", description: "Normal" },
      "1.25": { short: "1,25×", description: "Más rápida" }
    },
    progressLabel: "Progreso de la guía",
    stages: [
      "1 · Sube o pega",
      "2 · Señales de alerta",
      "3 · Explicación",
      "4 · Qué hacer ahora"
    ],
    stepOfFour: (n) => `Paso ${n} de 4`,
    subStepProgress: (current, total) => `Paso ${current} de ${total}`,
    riskLabels: {
      high: "Peligro",
      medium: "Cuidado",
      low: "Trámite habitual"
    },
    lowRiskNuance:
      "No encontramos señales de alerta en este mensaje. Si tienes dudas, verifica por un canal oficial.",
    noSignalsHeading: "No se detectaron señales de alerta automáticas",
    footerDisclaimer: "Clara señala señales de alerta, pero la decisión final es tuya.",
    home: {
      pageTitle: "Clara — Entiende antes de actuar",
      marginStepKicker: "Revisar mensaje",
      marginStepText: "Primero revisamos el mensaje juntos. No se realiza ningún pago desde aquí.",
      marginListenKicker: "Escuchar",
      marginListenText: "En el resultado puedes escuchar la orientación en voz alta.",
      heading: "Sube una foto o pega un mensaje, aviso o boleta",
      lead: "Clara marca las señales de alerta y te explica, con palabras simples, qué dice y qué puedes hacer.",
      choosePhoto: "Elegir foto",
      pasteText: "Pegar texto",
      uploadHint: "Sirve una foto del papel, una captura del celular o el texto copiado (JPG o PNG).",
      dropzoneHint: "También puedes arrastrar una foto JPG o PNG hasta aquí.",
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
      noticeStrong: "No subas documentos con datos personales reales.",
      noticeBody:
        "Clara detecta señales de alerta y orienta; no reemplaza el canal oficial de tu banco u organismo ni el asesoramiento legal o médico.",
      samplesHeading: "Ejemplos para practicar",
      samplesSubheading: "Funcionan sin conexión y con datos ficticios.",
      openSampleCta: "Abrir ejemplo"
    },
    signals: {
      pageTitle: (title) => `Señales de alerta: ${title} — Clara`,
      signalsHeading: "Señales encontradas",
      domainsLabel: "Enlaces o dominios detectados",
      checklistHeading: "Qué vas a necesitar para revisarlo",
      sampleMessageHeader: "Mensaje de ejemplo",
      pastedMessageHeader: "Mensaje que pegaste",
      listenQuestion: "¿Prefieres oírlo o necesitas otra explicación?",
      listenButton: "Escuchar explicación",
      pauseButton: "Pausar audio",
      notUnderstandButton: "No entiendo esto",
      backButton: "Volver",
      nextButton: "Siguiente: explicación"
    },
    explanation: {
      pageTitle: (title) => `Explicación: ${title} — Clara`,
      whatItSaysLabel: "Qué dice",
      watchOutLabel: "Ten en cuenta",
      yourAnswerLabel: "Tu respuesta",
      selectPlaceholder: "Elige una opción...",
      requiredBadge: "Obligatorio",
      helpPanelTitle: "Explicado más simple",
      helpExampleLabel: "Ejemplo cotidiano",
      helpFallbackNote: "Explicación en modo sin conexión.",
      freeQuestionLabel: "¿Tienes otra duda sobre este paso? (opcional)",
      freeQuestionHint: "Escribe tu duda con palabras simples y Clara la aclara.",
      freeQuestionPlaceholder: "Ej.: ¿Qué pasa si ya abrí el enlace?",
      askAnotherButton: "Pedir otra explicación",
      loadingHelp: "Buscando una explicación más simple...",
      listenButton: "Escuchar explicación",
      pauseButton: "Pausar audio",
      notUnderstandButton: "No entiendo esto",
      hideHelpButton: "Ocultar ayuda",
      backButton: "Volver",
      nextStepButton: "Siguiente paso",
      nextToPlanButton: "Siguiente: qué hacer ahora",
      validationFallback: "Falta completar este dato para continuar."
    },
    plan: {
      pageTitle: (title) => `Qué hacer ahora: ${title} — Clara`,
      heading: "Qué hacer ahora",
      testGuideLabel: "Guía de prueba · Revisa con un canal oficial antes de actuar.",
      answersHeading: "Lo que anotaste en la guía",
      noAnswersNote: "No hizo falta anotar datos adicionales en esta guía.",
      paperCardKicker: "Tu plan en papel",
      printButton: "Imprimir / Guardar PDF",
      listenPlanButton: "Escuchar el plan",
      pausePlanButton: "Pausar audio",
      copyFamilyButton: "Copiar mensaje para avisar a un familiar",
      copiedAnnouncement: "Plan copiado al portapapeles para compartir.",
      copyFailedAnnouncement:
        "No se pudo copiar automáticamente. Puedes usar Imprimir o guardar el PDF.",
      paperHelperNote: "Puedes llevarlo al banco, a la clínica o mostrárselo a alguien de confianza.",
      backButton: "Volver",
      restartButton: "Revisar otro mensaje",
      familyShareHeader: (title, risk) =>
        `Resumen de Clara (guía de prueba)\nCaso: ${title}\nNivel de alerta: ${risk}\nQué hacer ahora:`
    },
    result: {
      photoTitle: "Resultado de la foto",
      backToHome: "Volver al inicio",
      checklistHeading: "Qué llevar o tener a mano",
      seeSignalsAndMessage: "Ver señales y mensaje",
      dontUnderstand: "No entiendo esto",
      helpByRisk: {
        high: "Para verificar, busca el teléfono en tu tarjeta o factura, o entra al sitio oficial que ya conoces. No uses el enlace del mensaje.",
        medium: "Para verificar, busca el teléfono en tu tarjeta o factura, o entra al sitio oficial que ya conoces. No uses el enlace del mensaje.",
        low: "No encontramos señales de alerta importantes. Si quieres confirmar el horario o el trámite, usa el teléfono o sitio oficial que ya conoces."
      },
      listenGuide: "Escuchar la guía",
      stopAudio: "Detener audio",
      loadingAudio: "Preparando audio...",
      pollyDisclosure: "Para generar la voz, se envía a Amazon Polly solo esta orientación general; no se envía tu mensaje. Si no está disponible, se usa la voz del navegador cuando sea posible.",
      savePdf: "Guardar esta guía (PDF)",
      copySteps: "Copiar pasos",
      copiedVisible: "Pasos copiados.",
      copyFailedVisible: "No se pudo copiar automáticamente. Usa Guardar esta guía (PDF).",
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
      fallbackAnnouncement: "Leyendo con la voz del navegador."
    }
  },
  en: {
    skipToContent: "Skip to main content",
    brandTagline: "Understand before you act",
    brandHomeAria: "Clara, back to start",
    toolbarLabel: "Accessibility and language controls",
    languageLabel: "Language",
    highContrastLabel: "High contrast",
    highContrastBadge: "High contrast active · black / yellow",
    decreaseFontLabel: "Decrease text size",
    increaseFontLabel: "Increase text size",
    speechRateLabel: "Voice speed",
    speechRateOptions: {
      "0.8": { short: "0.8×", description: "Slower" },
      "1": { short: "1×", description: "Normal" },
      "1.25": { short: "1.25×", description: "Faster" }
    },
    progressLabel: "Guide progress",
    stages: [
      "1 · Upload or paste",
      "2 · Warning signs",
      "3 · Explanation",
      "4 · What to do now"
    ],
    stepOfFour: (n) => `Step ${n} of 4`,
    subStepProgress: (current, total) => `Part ${current} of ${total}`,
    riskLabels: {
      high: "Danger",
      medium: "Caution",
      low: "Routine matter"
    },
    lowRiskNuance:
      "We did not find warning signs in this message. If you have any doubts, verify through an official channel.",
    noSignalsHeading: "No automatic warning signs were found",
    footerDisclaimer: "Clara points out warning signs, but the final decision is yours.",
    home: {
      pageTitle: "Clara — Understand before you act",
      marginStepKicker: "Check a message",
      marginStepText: "First we check the message together. No payment is made here.",
      marginListenKicker: "Listen",
      marginListenText: "On the result, you can listen to the guidance out loud.",
      heading: "Upload a photo or paste a message, notice, or bill",
      lead: "Clara highlights warning signs and explains, in plain words, what it says and what you can do.",
      choosePhoto: "Choose photo",
      pasteText: "Paste text",
      uploadHint: "A photo of a paper letter, a phone screenshot, or copied text works (JPG or PNG).",
      dropzoneHint: "You can also drag and drop a JPG or PNG photo here.",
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
      noticeStrong: "Do not upload documents with real personal data.",
      noticeBody:
        "Clara detects warning signs and guides you; it does not replace your bank's or agency's official channel, nor legal or medical advice.",
      samplesHeading: "Examples to practice",
      samplesSubheading: "Work offline with fictional sample data.",
      openSampleCta: "Open example"
    },
    signals: {
      pageTitle: (title) => `Warning signs: ${title} — Clara`,
      signalsHeading: "Signs found",
      domainsLabel: "Detected links or domains",
      checklistHeading: "What you will need to check this",
      sampleMessageHeader: "Sample message",
      pastedMessageHeader: "Message you pasted",
      listenQuestion: "Prefer to listen or need another explanation?",
      listenButton: "Listen to explanation",
      pauseButton: "Pause audio",
      notUnderstandButton: "I don't understand this",
      backButton: "Back",
      nextButton: "Next: explanation"
    },
    explanation: {
      pageTitle: (title) => `Explanation: ${title} — Clara`,
      whatItSaysLabel: "What it says",
      watchOutLabel: "Keep in mind",
      yourAnswerLabel: "Your answer",
      selectPlaceholder: "Choose an option...",
      requiredBadge: "Required",
      helpPanelTitle: "Explained more simply",
      helpExampleLabel: "Everyday example",
      helpFallbackNote: "Offline simple explanation.",
      freeQuestionLabel: "Have another question about this step? (optional)",
      freeQuestionHint: "Ask in simple words and Clara will clarify it.",
      freeQuestionPlaceholder: "Example: What if I already tapped the link?",
      askAnotherButton: "Ask for another explanation",
      loadingHelp: "Preparing a simpler explanation...",
      listenButton: "Listen to explanation",
      pauseButton: "Pause audio",
      notUnderstandButton: "I don't understand this",
      hideHelpButton: "Hide help",
      backButton: "Back",
      nextStepButton: "Next step",
      nextToPlanButton: "Next: what to do now",
      validationFallback: "Please complete this field to continue."
    },
    plan: {
      pageTitle: (title) => `What to do now: ${title} — Clara`,
      heading: "What to do now",
      testGuideLabel: "Sample test guide · Verify through an official channel before acting.",
      answersHeading: "What you noted in this guide",
      noAnswersNote: "No extra notes were needed for this guide.",
      paperCardKicker: "Your plan on paper",
      printButton: "Print / Save PDF",
      listenPlanButton: "Listen to the plan",
      pausePlanButton: "Pause audio",
      copyFamilyButton: "Copy message to tell a family member",
      copiedAnnouncement: "Plan copied to clipboard for sharing.",
      copyFailedAnnouncement:
        "Could not copy automatically. You can use Print or Save PDF instead.",
      paperHelperNote: "You can take this to your bank, clinic, or show it to someone you trust.",
      backButton: "Back",
      restartButton: "Check another message",
      familyShareHeader: (title, risk) =>
        `Clara Summary (test guide)\nCase: ${title}\nAlert level: ${risk}\nWhat to do now:`
    },
    result: {
      photoTitle: "Photo result",
      backToHome: "Back to start",
      checklistHeading: "What to bring or keep handy",
      seeSignalsAndMessage: "See signals and message",
      dontUnderstand: "I don't understand this",
      helpByRisk: {
        high: "To verify, look for the phone number on your card or bill, or visit the official website you already know. Do not use the link in the message.",
        medium: "To verify, look for the phone number on your card or bill, or visit the official website you already know. Do not use the link in the message.",
        low: "No major warning signs were found. If you want to confirm the time or details, use the official phone number or website you already know."
      },
      listenGuide: "Listen to the guide",
      stopAudio: "Stop audio",
      loadingAudio: "Preparing audio...",
      pollyDisclosure: "To generate speech, only this general guidance is sent to Amazon Polly; your message is not sent. If unavailable, your browser's voice is used when possible.",
      savePdf: "Save this guide (PDF)",
      copySteps: "Copy steps",
      copiedVisible: "Steps copied.",
      copyFailedVisible: "Could not copy automatically. Use Save this guide (PDF) instead.",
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
      fallbackAnnouncement: "Reading with your browser voice."
    }
  }
};
