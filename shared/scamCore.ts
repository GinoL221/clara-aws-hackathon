export type RiskLevel = "low" | "medium" | "high";

export type CriticalRequest = "remote_control" | "pressured_transfer" | "credentials";

export type ScamSignalCode =
  | "URL_SHORTENER"
  | "SUSPICIOUS_URL"
  | "SENSITIVE_DATA_REQUEST"
  | "ARTIFICIAL_URGENCY"
  | "IMPERSONATION_OR_LURE";

export interface CoreSignal {
  code: ScamSignalCode;
  severity: "medium" | "high";
}

export interface CoreScamAnalysis {
  baselineRisk: RiskLevel;
  detectedDomains: string[];
  flaggedDomains: string[];
  shorteners: string[];
  suspiciousHosts: string[];
  hasHttpOnly: boolean;
  shortenerUrls: string[];
  otherUrls: string[];
  signals: CoreSignal[];
  criticalRequest?: CriticalRequest;
  sensitiveMatch?: {
    index: number;
    text: string;
    severity: "medium" | "high";
  };
  urgencyMatch?: string;
  impersonationMatch?: string;
}

const URL_SHORTENERS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "cutt.ly",
  "rb.gy",
  "shorturl.at",
  "ow.ly",
  "is.gd",
  "rebrand.ly",
  "tiny.cc"
]);

const HIGH_RISK_TLDS = new Set([
  "info",
  "xyz",
  "top",
  "click",
  "loan",
  "buzz",
  "gq",
  "tk",
  "ml",
  "cf",
  "work",
  "vip",
  "icu",
  "cc"
]);

const URL_EXTRACT_RE =
  /(?:https?:\/\/|www\.)[^\s<>"')]+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:ly|cc|com|net|org|info|xyz|top|click|loan|buzz|gq|tk|ml|cf|work|vip|icu)(?:\/[^\s<>"')]*)?/gi;

const IPV4_HOST_RE = /^(?:\d{1,3}\.){3}\d{1,3}$/;

const ARTIFICIAL_URGENCY_RE =
  /\b(en\s+\d+\s+horas?|cuenta\s+bloqueada|bloqueo\s+preventivo|ultimo\s+aviso|embargo|suspension\s+inmediata|cierre\s+definitivo|24\s+horas|pago\s+inmediato|hoy\s+mismo|account\s+suspended|account\s+locked|act\s+immediately|final\s+notice|avoid\s+penalty|within\s+\d+\s+hours?)\b/i;

const IMPERSONATION_OR_LURE_RE =
  /\b(cambie\s+de\s+numero|se\s+me\s+rompio\s+el\s+celular|nuevo\s+numero\s+de\s+whatsapp|got\s+a\s+new\s+number|new\s+phone\s+number|ganaste\s+un\s+premio|premio\s+ganado|you\s+won\s+a\s+prize|reintegro\s+pendiente|reembolso\s+pendiente|tax\s+refund|prestamo\s+preaprobado|pre-?approved\s+loan|tarjeta\s+de\s+regalo|gift\s+card|te\s+mande\s+un\s+codigo\s+por\s+error|sent\s+you\s+a\s+code\s+by\s+mistake)\b/i;

const RISK_ORDER: Record<RiskLevel, number> = {
  low: 0,
  medium: 1,
  high: 2
};

/**
 * Strips combining diacritics so Spanish/English accent variants match consistently.
 */
export function normalizeForMatching(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/**
 * Returns the stricter of two risk levels so AI output can never downgrade deterministic alerts.
 */
export function maxRiskLevel(a: RiskLevel, b: RiskLevel): RiskLevel {
  return RISK_ORDER[a] >= RISK_ORDER[b] ? a : b;
}

type IndirectRequest = { match: RegExpMatchArray; severity: "medium" | "high"; verbEnd: number };

function indirectRequests(text: string): IndirectRequest[] {
  const indirect = /\b(?:necesito\s+que\s+me\s+(?:hagas|mandes|pases|transfieras|deposites|envies)|me\s+(?:podes|podrias|puede|podria)\s+(?:pasar|mandar|transferir|prestar|depositar|girar|enviar))\b/gi;
  const objectPattern = /\b(?:transferencia|dinero|plata|ahorros|saldo|codigo|clave|contrasena|pin|token|datos|digitos)\b/i;
  const danger = /\b(?:urgente|urgencia|hoy|ahora|inmediato|ya|numero\s+nuevo|nuevo\s+numero|cambie\s+de\s+numero|(?:perdi|rompi|robaron|cayo|rompio)[^.!?;\n]{0,40}(?:telefono|celular)|no\s+(?:le\s+digas|digas|llames|avises)|cuenta\s+(?:de\s+(?:mi|un|una|otra|tercero)|ajena|tercero)|(?:y|ademas)\s+(?:tu|el|los)\s+(?:codigo|clave|contrasena|pin|token|datos|digitos))\b/i;
  const found: IndirectRequest[] = [];
  for (const match of text.matchAll(indirect)) {
    const previous = text.slice(0, match.index!).match(/[a-z]+(?:'[a-z]+)?/gi) ?? [];
    if (previous.slice(-3).some((word) => /^(?:no|nunca|jamas|never|don't|not)$/i.test(word))) continue;
    const verbEnd = match.index! + match[0].length;
    const tail = text.slice(verbEnd).split(/[.!?;\n]/, 1)[0] ?? "";
    const object = tail.match(objectPattern);
    if (!object) continue;
    match[0] += tail.slice(0, object.index! + object[0].length);
    const isData = /^(?:codigo|clave|contrasena|pin|token|datos|digitos)$/i.test(object[0]);
    const relativeInTrouble = /\b(?:hijo|hija|mama|papa|abu|abuelo|abuela|tia|tio)\b/i.test(text) && /\b(?:problemas|emergencia|accidente|peligro)\b/i.test(text);
    found.push({ match, verbEnd, severity: isData || danger.test(text) || relativeInTrouble ? "high" : "medium" });
  }
  return found;
}

// A warning about what support will never ask for is not an affirmative request.
function isPreventiveRemoteWarning(text: string, index: number): boolean {
  const prefix = text.slice(0, index).split(/[.!?;,:\n]/).at(-1) ?? "";
  return /\b(?:no|nunca|jamas)\s+(?:(?:te|le|les)\s+)?(?:va\s+a\s+pedir|pedira|pedimos|pediremos)\s+(?:que\s+)?(?:(?:des|da|dar|concedas|conceder)\s+)?(?:el\s+)?$/i.test(prefix);
}

// Scope negations, preventive policy statements, and conditional warnings to the current clause.
function isNegatedOrPreventive(text: string, index: number): boolean {
  const clausePrefix = text.slice(0, index).split(/[.!?;,:\n]/).at(-1) ?? "";
  if (
    /\b(?:no|nunca|jamas|never|don't|do\s+not|not|neither|nor|ni)\s+(?:(?:se|lo|la|le|les|te|me|nos|will|would|can|could|do|should|must|ever|vuelvas|hace|falta|tenes|tienes|debes|necesitas|hay|que|des|da|dar|concedas|conceder|aceptes|aceptar|a|to|for)\s+){0,5}$/i.test(
      clausePrefix
    )
  ) {
    return true;
  }
  if (
    /\b(?:no|nunca|jamas|nadie|ningun(?:o|a)?|never|nobody|no\s+one|don't|not)\b[^.!?;,:\n]{0,45}\b(?:pide|pedira|pedimos|pediremos|va\s+a\s+pedir|solicita|solicitara|necesita|needs|asks?|asked|asking|require[sd]?)\b[^.!?;,:\n]{0,25}$/i.test(
      clausePrefix
    )
  ) {
    return true;
  }
  return /\b(?:si\s+(?:alguien|una\s+persona)|if\s+(?:anyone|someone))\b[^.!?;,:\n]{0,40}\b(?:pide|solicita|intenta|asks?|tries?)\b/i.test(
    clausePrefix
  );
}

function isSenderToUserDelivery(clausePrefix: string, verb: string, tail: string): boolean {
  if (/(?:^|\s)(?:te|le)\s+$/i.test(clausePrefix) && /^(?:envia|manda|pasa|entrega|comparte)$/i.test(verb)) {
    return true;
  }
  if (/^(?:send|provide|give|tell)\s+you\b/i.test(tail)) {
    return true;
  }
  return (
    /\b(?:we|our\s+\w+|the\s+bank|the\s+system)\s+(?:will\s+|can\s+|may\s+)?$/i.test(clausePrefix) &&
    /^(?:send|provide|give)$/i.test(verb)
  );
}

function isSelfDeviceControl(clausePrefix: string, verb: string, tail: string): boolean {
  return (/(?:^|\s)te\s+$/i.test(clausePrefix) && /^permite$/i.test(verb)) || /^let\s+you\b/i.test(tail);
}

function isSelfAccountTransfer(clausePrefix: string, verb: string, context: string, tail: string): boolean {
  return (
    (/\bmis\s+(?:ahorros|fondos|cuentas)\b|\bmi\s+(?:saldo|plata|dinero)\b/i.test(context) && /\ba\s+(?:mi|otra)\s+cuenta\b/i.test(tail)) ||
    (/\bmy\s+(?:savings|funds|money)\b/i.test(context) && /\bto\s+(?:my|another)\s+account\b/i.test(tail)) ||
    (/\bi\s+(?:already\s+|just\s+)?$/i.test(clausePrefix) && /^(?:transferred|moved)$/i.test(verb))
  );
}

function isWifiPasswordMatch(tail: string, match: RegExpMatchArray): boolean {
  const start = Math.max(0, (match.index ?? 0) - 10);
  const end = Math.min(tail.length, (match.index ?? 0) + match[0].length + 20);
  return /\bwi-?fi\s+password\b|\bpassword\s+(?:for|of|to)\s+(?:the\s+)?wi-?fi\b/i.test(tail.slice(start, end));
}

function structuredCriticalRequest(text: string): { kind: CriticalRequest; match: RegExpMatchArray } | undefined {
  const verbs = /\b(?:pasa(?:me|nos|les|lo|la|los|las)?|pases|manda(?:me|nos|les|lo|la|los|las)?|mandes|envia(?:me|nos|les|lo|la|los|las)?|envies|reenviame|reenvia|deci(?:me|nos)?|digas|dicta(?:me)?|lee(?:me)?|comparte|comparti|compartir|compartas|entrega|escribi|escribe|anota|copia|give|send|share|tell|provide|disclose|forward|transferi(?:me|lo|los)?|transfiere|transfieras|transferir|mueve|muevas|move|transfer|transferred|dejame|permitas|permiti|permite|autoriza|let|permission)\b/gi;
  const credential = /\b(?:contrasena|password|passcode|pin(?!\s+de\s+(?:la\s+)?ubicacion)|clave(?!\s+(?:del?\s+)?(?:wifi|pan))|token|codigo\s+de\s+(?:verificacion|un\s+solo\s+uso|seguridad|ingreso)|(?:numeros|digitos)\s+de\s+verificacion|(?:one-time|sign-in|security|mfa)\s+code|verification\s+(?:code|digits)|login\s+pin|usuario\s+y\s+(?:la\s+)?(?:contrasena|clave|palabra\s+secreta))\b/i;
  const money = /\b(?:ahorros|saldo|fondos|plata|dinero|savings|funds)\b/i;
  const otherAccount = /\b(?:a\s+(?:la\s+)?cuenta\s+de\s+(?:un|una|mi|el|la)\s+(?:tercero|tercera|agente|amigo)|a\s+(?:mi|nuestra)\s+cuenta|to\s+(?:my|his|her|the\s+agent'?s)\s+account|to\s+a\s+third\s+party)\b/i;
  const pressure = /\b(?:ya|ahora|hoy|de\s+inmediato|urgente|antes\s+de|before|immediately|right\s+now|today)\b/i;
  const replyChannel = /\b(?:aca|aqui|en\s+(?:este|el)\s+chat|por\s+(?:chat|mensaje|whatsapp|este\s+medio)|en\s+(?:este|el)\s+(?:enlace|link|formulario))\b/i;
  const device = /\b(?:(?:manejar|maneje|controlar|controle|ver\s+y\s+usar|see\s+and\s+use|take\s+control\s+of|control)\s+(?:tu|su|your|the)?\s*(?:equipo(?!\s+de\b)|pantalla|computadora|celular|telefono|dispositivo|screen|computer|phone|device)|(?:acceso|control)\s+remoto\s+(?:al?|de(?:l)?|para)\s+(?:tu\s+|la\s+|el\s+)?(?:equipo|pantalla|computadora|celular|telefono|dispositivo|cuenta)|remote\s+control\s+of\s+(?:your\s+)?(?:screen|computer|phone|device))\b/i;
  for (const match of text.matchAll(verbs)) {
    const index = match.index!;
    const clausePrefix = text.slice(0, index).split(/[.!?;,:\n]/).at(-1) ?? "";
    const prefix = text.slice(0, index).split(/[.!?;\n]/).at(-1) ?? "";
    const tail = text.slice(index).split(/[.!?;\n]/, 1)[0] ?? "";
    const previous = text.slice(0, index).split(/[.!?\n]/).at(-1) ?? "";
    if (isNegatedOrPreventive(text, index)) continue;
    if (/\b(?:si\s+alguien|if\s+anyone)\b/i.test(prefix) && /\b(?:rechaza|decline)\b/i.test(tail)) continue;
    const priorClause = text.slice(0, index).split(/[.!?;\n]/).slice(-2).join(" ");
    const context = (/\b(?:them|it|los|lo|las|la)\b/i.test(tail) ? priorClause : previous) + " " + tail;
    let kind: CriticalRequest | undefined;
    const credentialMatch = tail.match(credential);
    const hasCredentialObject = Boolean(credentialMatch && !isWifiPasswordMatch(tail, credentialMatch));
    if (device.test(tail) && !isSelfDeviceControl(clausePrefix, match[0], tail)) {
      kind = "remote_control";
    } else if (
      (hasCredentialObject || (/\b(?:mandalos|mandalo|envi(?:alo|alos)|forward\s+(?:it|them))\b/i.test(tail) && credential.test(previous))) &&
      !isSenderToUserDelivery(clausePrefix, match[0], tail) &&
      (!/^(?:anota|escribi|escribe|copia)$/i.test(match[0]) || replyChannel.test(prefix + " " + tail))
    ) {
      kind = "credentials";
    } else if (
      /^(?:transfer|transferi|transfiere|transfieras|transferir|mueve|muevas|move|transferred|manda|envia)/i.test(match[0]) &&
      money.test(context) &&
      otherAccount.test(tail) &&
      pressure.test(context) &&
      !isSelfAccountTransfer(clausePrefix, match[0], context, tail)
    ) {
      kind = "pressured_transfer";
    }
    if (kind) {
      match[0] = kind === "credentials" && credentialMatch ? tail.slice(0, credentialMatch.index! + credentialMatch[0].length) : tail;
      return { kind, match };
    }
  }
}

function explicitCriticalRequest(text: string): { kind: CriticalRequest; match: RegExpMatchArray } | undefined {
  const structured = structuredCriticalRequest(text);
  if (structured) return structured;
  const patterns = {
    remote_control: /\b(?:(?:autoriza|permiti|permitime|dejame|permite(?=\s+que\s+(?:yo\s+)?(?:maneje|controle)\b))\s+(?:que\s+(?:yo\s+)?(?:maneje|controle)|(?:manejar|controlar))\s+(?:tu\s+)?(?:equipo(?!\s+de\b)|pantalla|computadora|celular|telefono|dispositivo)|(?:da|dame|danos|des|concede|concedeme|concedenos)\s+(?:el\s+)?(?:acceso\s+remoto|control\s+remoto\s+(?:(?:de\s+(?:tu|su|la|el)|del)\s+(?:equipo|pantalla|computadora|celular|telefono|dispositivo)|para\b[^.!?;\n]{0,65}\b(?:tu|su|la)\s+cuenta)))\b/gi,
    pressured_transfer: /\b(?:manda|envia|pasa|transfiere|transferi|mueve|move|deposita)\b[^.!?;\n]{0,55}\b(?:ahorros|saldo)\b[^.!?;\n]{0,45}\ba\s+(?:(?:mi|nuestra)\s+cuenta|una\s+cuenta\s+ajena)\b/gi,
    credentials: /\b(?:anota|escribi|escribe|copia|teclea)\b[^.!?;\n]{0,48}\b(?:(?:clave|contrasena|pin)\s+(?:de\s+(?:acceso|ingreso|(?:tu|la)\s+cuenta)|con\s+l[ao]\s+que\s+(?:entras|ingresas))|codigo\s+de\s+verificacion)\b[^.!?;\n]{0,40}/gi
  } satisfies Record<CriticalRequest, RegExp>;
  const pressure = /\b(?:urgente|ahora|ya|hoy|de\s+inmediato|antes\s+de\s+que\s+termine\s+la\s+llamada)\b/i;
  const reply = /\b(?:aca|aqui|en\s+(?:este|el)\s+chat|por\s+(?:chat|mensaje))\b/i;
  for (const kind of ["remote_control", "pressured_transfer", "credentials"] as const) {
    for (const match of text.matchAll(patterns[kind])) {
      const index = match.index!;
      if (isNegatedOrPreventive(text, index)) continue;
      const sentencePrefix = text.slice(0, index).split(/[.!?;\n]/).at(-1) ?? "";
      const sentenceTail = text.slice(index).split(/[.!?;\n]/, 1)[0] ?? "";
      if (kind === "remote_control" && isPreventiveRemoteWarning(text, index)) continue;
      if (
        kind === "pressured_transfer" &&
        (!pressure.test(sentencePrefix + sentenceTail) ||
          isSelfAccountTransfer(sentencePrefix, match[0], sentencePrefix + sentenceTail, sentenceTail))
      ) {
        continue;
      }
      if (kind === "credentials" && !reply.test(match[0])) continue;
      return { kind, match };
    }
  }
}

// Match affirmative requests independently; a nearby negation applies only to that occurrence.
function sensitiveRequest(text: string, indirect: IndirectRequest[]): RegExpMatchArray | null {
  const negated = (index: number): boolean => isNegatedOrPreventive(text, index);
  const control = /\b(?:dejame\s+(?:manejar|controlar|entrar)|que\s+(?:controle|maneje)\s+(?:tu|su)\s+(?:pantalla|computadora|celular|telefono|dispositivo)|(?:dar\s+)?acceso\s+remoto|remote\s+access|control\s+your\s+(?:screen|computer|phone|device)|let\s+me\s+(?:control|access)|(?:instala|instale|install)\s+(?:anydesk|teamviewer))\b/gi;
  for (const match of text.matchAll(control)) {
    const prefix = text.slice(0, match.index!);
    if (!negated(match.index!) && !isPreventiveRemoteWarning(text, match.index!) && !/(?:^|\s)(?:te\s+permite|let\s+you)\s+$/i.test(prefix)) {
      return match;
    }
  }

  const urgentIndirect = indirect.find((request) => request.severity === "high");
  if (urgentIndirect) return urgentIndirect.match;

  const enclitic = /\b(?:lee|pasa|manda|dicta|deci|envia|reenvia|comparte|entrega)(?:me|nos)(?:lo|la|los|las)\b/gi;
  const codeContext = /\b(?:pin|clave|contrasena|codigo|code|numeros|numeritos|digitos|digits|sms|token|datos)\b/i;
  for (const match of text.matchAll(enclitic)) {
    if (negated(match.index!)) continue;
    const before = text.slice(0, match.index!).split(/[.!?;\n]/).slice(-2).join(" ");
    const after = text.slice(match.index! + match[0].length).split(/[.!?;\n]/, 1)[0] ?? "";
    if (codeContext.test(before) || codeContext.test(after)) return match;
  }

  const screenNumber = /\b(?:pasame|pasanos|decime|dime|leeme|manda(?:me|nos)|envia(?:me|nos))\b[^.!?;\n]*\bnumero\b[^.!?;\n]*\b(?:que\s+(?:aparece|sale|te\s+aparece|te\s+llego)|en\s+(?:la\s+)?pantalla)\b/gi;
  if (/\b(?:instala|instale|descarga|descargue|install|download)\b[^.!?;\n]*\b(?:app|aplicacion|application)\b/i.test(text)) {
    for (const match of text.matchAll(screenNumber)) {
      if (!negated(match.index!)) return match;
    }
  }

  const safeTransfer = /\b(?:move|mueve|pasa|transferi|transferime|transfiere|deposita|deposite)\b[^.!?;\n]*\b(?:ahorros|plata|dinero|saldo)\b[^.!?;\n]*\bcuenta\s+(?:segura|de\s+resguardo|protegida|nueva\s+que\s+te\s+damos)\b/gi;
  for (const match of text.matchAll(safeTransfer)) {
    if (!negated(match.index!)) return match;
  }

  const request = /\b(?:mandame|mandanos|mandes|manda|mande|envia|enviame|envianos|envie|pasame|pasanos|pasa(?=\s+(?:tu|el|la|los|las)\b)|pasas|reenviame|reenvia|reenvie|dictame|dicta|dicte|leeme|decime|dime|dame|compartime|comparti|comparte|comparta|entrega|entregame|entregue|contesta|conteste|responde|responda|confirmame|confirma|confirme|ingresa|ingrese|transferi|transferime|transfiere|transfiera|gira|girame|girarme|gire|paga|pagame|pague|pagar|deposita|deposite|abona|abone|haceme|haces|send|give|tell|read|share|provide|pay|transfer)\b/gi;
  const sensitive = /\b(?:pin(?!\s+de\s+(?:la\s+)?ubicacion)|clave(?!\s+(?:del?\s+)?(?:wifi|pan))|contrasena|password|token|codigo|code|numeritos|digitos|digits|numbers|palabra\s+secreta|usuario|otp|cvv|cbu|cvu|alias\s+bancario|datos\s+(?:completos|de)|card\s+details)\b/i;
  const photo = /\b(?:foto|selfie|photo|picture|datos\s+completos|full\s+details)\b/i;
  const identity = /\b(?:tarjeta|documento|dni|card|id|identity)\b/i;
  const paymentVerb = /^(?:mandame|mandanos|mandes|manda|mande|envia|enviame|envianos|envie|transferi|transferime|transfiere|transfiera|gira|girame|girarme|gire|paga|pagame|pague|pagar|deposita|deposite|abona|abone|haceme|haces|send|pay|transfer)$/i;
  const money = /\b(?:dinero|plata|ahorros|savings|money|cuenta|account|sena|comision|gastos|fee|cash|giro|primero|adelantado|first|advance|transferencia)\b/i;
  const paymentContext = /\b(?:mama|papa|mom|dad|celular|telefono|phone|numero|number|premio|sorteo|sorteado|trabajo|empleo|sueldo|prize|job|work|primero|adelantado|first|resguardo|safe|ahorros|savings|saldo)\b/i;

  for (const match of text.matchAll(request)) {
    const index = match.index!;
    if (negated(index) || indirect.some((item) => index >= item.match.index! && index < item.verbEnd)) continue;
    const clausePrefix = text.slice(0, index).split(/[.!?;,:\n]/).at(-1) ?? "";
    const previous = text.slice(0, index).split(/[.!?\n]/).at(-1) ?? "";
    const tail = text.slice(index + match[0].length).split(/[.!?;\n]/, 1)[0] ?? "";
    const fullTail = match[0] + tail;
    if (isSenderToUserDelivery(clausePrefix, match[0], fullTail)) continue;
    const rawObject = tail.match(sensitive);
    const object = rawObject && !isWifiPasswordMatch(tail, rawObject) ? rawObject : null;
    const image = tail.match(photo);
    const identityMatch = tail.match(identity);
    const amount = tail.match(money);
    const isSelfTransfer =
      paymentVerb.test(match[0]) && isSelfAccountTransfer(clausePrefix, match[0], previous + " " + fullTail, fullTail);
    let end = -1;
    if (object) end = object.index! + object[0].length;
    else if (image && identityMatch) end = Math.max(image.index! + image[0].length, identityMatch.index! + identityMatch[0].length);
    else if (paymentVerb.test(match[0]) && paymentContext.test(text) && amount && !isSelfTransfer) end = amount.index! + amount[0].length;
    if (end >= 0) {
      match[0] = text.slice(index, index + match[0].length + end);
      return match;
    }
  }
  // Preserve the existing isolated-token check, including a long single-word prefix.
  return text.match(/^(?:[a-z]{100,}\s+)?pin\s*$/i);
}

function extractUrlsAndDomains(text: string): {
  detectedDomains: string[];
  httpHosts: string[];
  hasHttpOnly: boolean;
  shortenerUrls: string[];
  otherUrls: string[];
} {
  const matches = text.match(URL_EXTRACT_RE) ?? [];
  const domains = new Set<string>();
  const httpHosts = new Set<string>();
  const shortenerUrls: string[] = [];
  const otherUrls: string[] = [];
  let hasHttpOnly = false;

  for (const rawMatch of matches) {
    const cleaned = rawMatch.replace(/[.,;:!?)]+$/, "");
    const isHttp = /^http:\/\//i.test(cleaned);
    if (isHttp) {
      hasHttpOnly = true;
    }
    const candidate = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
    try {
      const host = new URL(candidate).hostname.toLowerCase().replace(/^www\./, "");
      if (host) {
        domains.add(host);
        if (isHttp) {
          httpHosts.add(host);
        }
        if (URL_SHORTENERS.has(host)) {
          shortenerUrls.push(cleaned);
        } else {
          otherUrls.push(cleaned);
        }
      }
    } catch {
      // Ignore malformed tokens that do not parse as hostnames
    }
  }

  return {
    detectedDomains: [...domains].slice(0, 8),
    httpHosts: [...httpHosts].slice(0, 8),
    hasHttpOnly,
    shortenerUrls,
    otherUrls
  };
}

/**
 * Runs Clara's deterministic anti-scam core identically across browser and backend runtimes.
 */
export function analyzeScamCore(text: string): CoreScamAnalysis {
  const { detectedDomains, httpHosts, hasHttpOnly, shortenerUrls, otherUrls } = extractUrlsAndDomains(text);
  const normalizedText = normalizeForMatching(text);
  const signals: CoreSignal[] = [];

  const shorteners = detectedDomains.filter((host) => URL_SHORTENERS.has(host));
  if (shorteners.length > 0) {
    signals.push({ code: "URL_SHORTENER", severity: "high" });
  }

  const suspiciousHosts = detectedDomains.filter((host) => {
    if (URL_SHORTENERS.has(host)) return false;
    if (IPV4_HOST_RE.test(host)) return true;
    const tld = host.split(".").pop() ?? "";
    return HIGH_RISK_TLDS.has(tld);
  });

  if (suspiciousHosts.length > 0 || (hasHttpOnly && detectedDomains.length > 0)) {
    signals.push({ code: "SUSPICIOUS_URL", severity: "high" });
  }

  const indirect = indirectRequests(normalizedText);
  const criticalRequest = explicitCriticalRequest(normalizedText);
  const highSensitiveMatch = criticalRequest?.match ?? sensitiveRequest(normalizedText, indirect);
  const mediumIndirectMatch = indirect.find((item) => item.severity === "medium")?.match;
  let sensitiveMatch: CoreScamAnalysis["sensitiveMatch"];
  if (highSensitiveMatch) {
    signals.push({ code: "SENSITIVE_DATA_REQUEST", severity: "high" });
    sensitiveMatch = {
      index: highSensitiveMatch.index ?? 0,
      text: highSensitiveMatch[0],
      severity: "high"
    };
  } else if (mediumIndirectMatch) {
    signals.push({ code: "SENSITIVE_DATA_REQUEST", severity: "medium" });
    sensitiveMatch = {
      index: mediumIndirectMatch.index ?? 0,
      text: mediumIndirectMatch[0],
      severity: "medium"
    };
  }

  const urgency = normalizedText.match(ARTIFICIAL_URGENCY_RE);
  if (urgency) {
    signals.push({ code: "ARTIFICIAL_URGENCY", severity: "medium" });
  }

  const impersonation = normalizedText.match(IMPERSONATION_OR_LURE_RE);
  if (impersonation) {
    signals.push({ code: "IMPERSONATION_OR_LURE", severity: "medium" });
  }

  const highCount = signals.filter((signal) => signal.severity === "high").length;
  const mediumCount = signals.filter((signal) => signal.severity === "medium").length;

  let baselineRisk: RiskLevel = "low";
  if (highCount > 0 || mediumCount >= 2) {
    baselineRisk = "high";
  } else if (mediumCount === 1) {
    baselineRisk = "medium";
  }

  const flaggedDomains = [...new Set([...shorteners, ...suspiciousHosts, ...httpHosts])].slice(0, 8);

  return {
    baselineRisk,
    detectedDomains,
    flaggedDomains,
    shorteners,
    suspiciousHosts,
    hasHttpOnly,
    shortenerUrls,
    otherUrls,
    signals,
    ...(criticalRequest ? { criticalRequest: criticalRequest.kind } : {}),
    ...(sensitiveMatch ? { sensitiveMatch } : {}),
    ...(urgency ? { urgencyMatch: urgency[0] } : {}),
    ...(impersonation ? { impersonationMatch: impersonation[0] } : {})
  };
}
