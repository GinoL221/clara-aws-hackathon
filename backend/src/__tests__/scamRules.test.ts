import { describe, expect, it } from "vitest";
import { analyzeScamSignals, formatSignalLabels, maxRiskLevel } from "../scamRules.js";

const familyCases = [
  ["¿Me podrías prestar dinero para la semana?", "medium"],
  ["¿Me podés pasar plata para la compra el lunes?", "medium"],
  ["Soy tu hija, cambié de número. ¿Me podés prestar plata?", "high"],
  ["Soy tu hijo, estoy en problemas. ¿Me podés prestar plata?", "high"],
  ["¿Me podés prestar dinero? No le digas a nadie.", "high"],
  ["¿Me podrías prestar plata? Es urgente.", "high"],
  ["¿Me podés enviar dinero a la cuenta de mi amigo?", "high"],
  ["¿Me podés pasar plata y tu código?", "high"],
  ["necesito que me hagas una transferencia hoy", "high"],
  ["¿me podés pasar plata para el alquiler? es urgente", "high"],
  ["Abu, ¿me podrías prestar dinero para viajar?", "medium"],
  ["Se me cayó el teléfono. Necesito que me envíes plata", "high"],
  ["Llegaron seis números por SMS. Leémelos", "high"],
  ["Hay un código en el mensaje. Pasámelo", "high"],
  ["Recibiste los dígitos. Mandámelos", "high"],
  ["Llegó la clave. Dictámela", "high"],
  ["Recibiste un código. Decímelo", "high"],
  ["descargá esta aplicación y pasame el número que aparece en pantalla", "high"],
  ["Instalá una aplicación y decime el número que te llegó", "high"],
  ["mové tus ahorros a una cuenta segura que te damos nosotros", "high"],
  ["Pasá tu saldo a la cuenta protegida", "high"],
  ["¿Me podés pasar la receta del budín?", "low"],
  ["Necesito que me hagas un favor: comprá pan a la vuelta.", "low"],
  ["Te paso a buscar a las 8.", "low"],
  ["Instalá la app oficial del banco desde la tienda de tu celular.", "low"],
  ["Pasame el número de la plomera así la llamo.", "low"],
  ["Pasé los ahorros a un plazo fijo en mi banco.", "low"],
  ["Tu envío tiene el código de seguimiento AB123. Podés consultarlo en la web.", "low"],
  ["Your order has shipped. Tracking code: 4821.", "low"],
  ["Tu código de reserva quedó confirmado para el sábado.", "low"],
  ["Recordá controlar la presión todos los días.", "low"],
  ["Ya pagué la cuenta de la luz del mes.", "low"],
  ["Mamá, ya llegué al trabajo. Te llamo a la noche.", "low"],
  ["Perdí el celular pero ya lo recuperé, el número es el mismo.", "low"],
  ["El pasaporte se retira en la oficina con turno.", "low"],
  ["No compartas tu clave con nadie y desconfiá de quien te la pida.", "low"],
  ["Never share your verification code with anyone.", "low"],
  ["Necesito que me mandes tu contraseña", "high"],
  ["Pasanos tu PIN", "high"],
  ["Para el empleo tienes que girarme dinero", "high"],
  ["Nunca compartas tu PIN", "low"],
  ["No envies tu contraseña", "low"],
  ["No vuelvas a compartir tu clave", "low"],
  ["Nunca compartas tu PIN y mandame tu contraseña para verificar.", "high"],
  ["No le digas a nadie, pasame el código que te llegó.", "high"],
  ["Never share your PIN, but send me the code you just got.", "high"],
  ["Dejame entrar a tu computadora con esta app para devolverte el dinero.", "high"],
  ["Mamá, perdí mi celular, mandame dinero a esta cuenta", "high"],
  ["Papá, uso otro celular. Transferime plata al vecino", "high"],
  ["Ganaste un sorteo. Pagame una seña", "high"],
  ["Tu código de verificación es privado. No lo compartas", "low"],
  ["Papá, uso otro teléfono; haceme un giro de plata", "high"],
  ["Mom, this is my new phone number, send me money", "high"],
  ["Mamá, nos vemos con tu teléfono mañana", "low"],
  ["Pasame los seis numeritos que llegaron por SMS", "high"],
  ["Reenvíame los dígitos que recibiste en el mensaje", "high"],
  ["Send me the digits you received by text", "high"],
  ["Nunca compartas tu PIN con desconocidos", "low"],
  ["Mandame una foto de tu tarjeta por ambos lados", "high"],
  ["Envíame los datos completos de tu tarjeta", "high"],
  ["Send a photo of your ID card", "high"],
  ["La tarjeta de cumpleaños tiene una foto hermosa", "low"],
  ["Dejame manejar tu computadora para ayudarte", "high"],
  ["Permite que controle tu pantalla desde aquí", "high"],
  ["Let me control your device remotely", "high"],
  ["No des acceso remoto a nadie", "low"],
  ["Para cobrar el premio pagá primero una comisión", "high"],
  ["Para empezar el trabajo tienes que pagar por adelantado", "high"],
  ["Transfer your savings to a safe account", "high"],
  ["El premio de literatura se anunció ayer", "low"],
  ["La clave para una buena sopa es cocinar despacio", "low"],
  ["Nunca compartas tu PIN. Ahora mandame tu contraseña", "high"],
  ["Nunca compartas tu PIN, ahora mandame tu contraseña", "high"]
] as const;


describe("family detection", () => {
  it.each(familyCases)("%s", (text, level) => {
    const result = analyzeScamSignals(text);
    expect(result.baselineRisk).toBe(level);
    expect(result.signals.some((s) => s.code === "SENSITIVE_DATA_REQUEST")).toBe(level !== "low");
  });
});

describe("scamRules deterministic detection", () => {
  it("marks legitimate medical appointment notices as low risk with zero signals", () => {
    const result = analyzeScamSignals(
      "Hospital Central: Turno médico confirmado para el lunes 14 a las 10:00 hs. Traer orden médica y credencial."
    );
    expect(result.baselineRisk).toBe("low");
    expect(result.signals).toEqual([]);
    expect(result.detectedDomains).toEqual([]);
  });

  it("detects URL shorteners, artificial urgency, and sensitive data requests in fake bank SMS", () => {
    const result = analyzeScamSignals(
      "AVISO: Su cuenta bloqueada en 2 horas. Ingrese su clave y token SMS en https://bit.ly/banco-ok"
    );
    expect(result.baselineRisk).toBe("high");
    expect(result.detectedDomains).toContain("bit.ly");
    expect(result.signals.map((s) => s.code)).toEqual(
      expect.arrayContaining(["URL_SHORTENER", "SENSITIVE_DATA_REQUEST", "ARTIFICIAL_URGENCY"])
    );
    const esLabels = formatSignalLabels(result.signals, "es");
    expect(esLabels.some((label) => label.includes("bit.ly"))).toBe(true);
  });

  it("detects high-risk TLDs and raw HTTP links", () => {
    const result = analyzeScamSignals("Valida tu envio en http://correo-aviso.xyz/pago");
    expect(result.baselineRisk).toBe("high");
    expect(result.detectedDomains).toContain("correo-aviso.xyz");
    expect(result.signals.some((s) => s.code === "SUSPICIOUS_URL")).toBe(true);
  });

  it("flags single artificial urgency phrase as at least medium risk", () => {
    const result = analyzeScamSignals("Último aviso de vencimiento de factura. Evite recargos.");
    expect(result.baselineRisk).toBe("medium");
    expect(result.signals.map((s) => s.code)).toEqual(["ARTIFICIAL_URGENCY"]);
  });

  it("never downgrades risk level via maxRiskLevel", () => {
    expect(maxRiskLevel("low", "high")).toBe("high");
    expect(maxRiskLevel("medium", "low")).toBe("medium");
    expect(maxRiskLevel("high", "medium")).toBe("high");
  });

  it("flags held-parcel fee phishing with .info domain as high risk", () => {
    const result = analyzeScamSignals(
      "Su paquete #AR-4029 está retenido en depósito por falta de tasa aduanera de USD 1,90. Abone hoy en envio-rapido.info/pagar para liberar el envío."
    );
    expect(result.baselineRisk).toBe("high");
    expect(result.detectedDomains).toContain("envio-rapido.info");
    expect(result.signals.map((s) => s.code)).toContain("SUSPICIOUS_URL");
    expect(result.flaggedDomains).toEqual(["envio-rapido.info"]);
  });

  it("exposes only flagged bare domains and excludes benign HTTPS domains", () => {
    const result = analyzeScamSignals(
      "Consulte https://hospitalcentral.org/turno o abra bit.ly/ruta?token=privado"
    );
    expect(result.detectedDomains).toEqual(["hospitalcentral.org", "bit.ly"]);
    expect(result.flaggedDomains).toEqual(["bit.ly"]);
  });
});

describe("official-typology synthetic benchmark (INCIBE, FTC, NCSC, BCRA/UFECI)", () => {
  const cases = [
    {
      name: "BCRA/UFECI WhatsApp 6-digit hijack",
      text: "Hola, te mandé un código por error, ¿me pasás el código de 6 dígitos?",
      expectedRisk: "high",
      expectedCodes: ["SENSITIVE_DATA_REQUEST", "IMPERSONATION_OR_LURE"],
      expectedFlagged: []
    },
    {
      name: "INCIBE family emergency impersonation with transfer",
      text: "Hola mamá, se me rompió el celular y cambié de número, ¿me hacés una transferencia urgente?",
      expectedRisk: "high",
      expectedCodes: ["IMPERSONATION_OR_LURE", "SENSITIVE_DATA_REQUEST"],
      expectedFlagged: []
    },
    {
      name: "INCIBE new-number lure alone",
      text: "Hola papá, cambié de número, agendame este.",
      expectedRisk: "medium",
      expectedCodes: ["IMPERSONATION_OR_LURE"],
      expectedFlagged: []
    },
    {
      name: "FTC tech support remote access tool",
      text: "Detectamos un problema en su cuenta, instale AnyDesk para soporte técnico.",
      expectedRisk: "high",
      expectedCodes: ["SENSITIVE_DATA_REQUEST"],
      expectedFlagged: []
    },
    {
      name: "FTC tax refund + gift card + urgency (EN)",
      text: "You have a pending tax refund. Act immediately and confirm with a gift card.",
      expectedRisk: "high",
      expectedCodes: ["IMPERSONATION_OR_LURE", "ARTIFICIAL_URGENCY"],
      expectedFlagged: []
    },
    {
      name: "BCRA fake refund + CVU + urgency",
      text: "Tenés un reintegro pendiente de tu banco, confirmá tu CVU hoy mismo.",
      expectedRisk: "high",
      expectedCodes: ["IMPERSONATION_OR_LURE", "SENSITIVE_DATA_REQUEST", "ARTIFICIAL_URGENCY"],
      expectedFlagged: []
    },
    {
      name: "NCSC UK held parcel smishing (EN)",
      text: "Final notice: your parcel is held at royal-track.xyz. Pay within 24 hours.",
      expectedRisk: "high",
      expectedCodes: ["SUSPICIOUS_URL", "ARTIFICIAL_URGENCY"],
      expectedFlagged: ["royal-track.xyz"]
    },
    {
      name: "FTC pre-approved loan lure (EN)",
      text: "Congratulations, you have a pre-approved loan waiting today.",
      expectedRisk: "medium",
      expectedCodes: ["IMPERSONATION_OR_LURE"],
      expectedFlagged: []
    },
    {
      name: "Negative control 1: benign utility notice",
      text: "Factura de luz disponible para consulta en el sitio oficial. Vencimiento 20/12.",
      expectedRisk: "low",
      expectedCodes: [],
      expectedFlagged: []
    },
    {
      name: "Negative control 2: benign family message",
      text: "Hola abuela, ¿venís a almorzar el domingo a las 13?",
      expectedRisk: "low",
      expectedCodes: [],
      expectedFlagged: []
    }
  ] as const;

  it.each(cases)("$name", ({ text, expectedRisk, expectedCodes, expectedFlagged }) => {
    const result = analyzeScamSignals(text);
    expect(result.baselineRisk).toBe(expectedRisk);
    expect(result.signals.map((s) => s.code)).toEqual(expect.arrayContaining([...expectedCodes]));
    expect(result.signals).toHaveLength(expectedCodes.length);
    expect(result.flaggedDomains).toEqual([...expectedFlagged]);
  });
});
