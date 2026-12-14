import { describe, expect, it } from "vitest";
import { buildPlanFromPastedText } from "./clientScamRules";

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
    const frontend = buildPlanFromPastedText(text, "es");
    expect(frontend.riskLevel).toBe(level);
    expect(frontend.detectedEvidence?.signalCodes.includes("SENSITIVE_DATA_REQUEST")).toBe(level !== "low");
  });
});

describe("sensitive evidence", () => {
  it("highlights the actual request and object", () => {
    const plan = buildPlanFromPastedText("Hola, mandame tu contraseña ahora", "es");
    expect(plan.sampleMessage?.highlights?.[0]?.phrase).toBe("mandame tu contraseña");
  });
});

describe("pasted text length", () => {
  it("analyzes a signal at the end of the 4000-character limit", () => {
    expect(buildPlanFromPastedText("a".repeat(3996) + " PIN", "es").riskLevel).toBe("high");
  });

  it("rejects oversized original input rather than returning a partial plan", () => {
    expect(() => buildPlanFromPastedText("a".repeat(4000) + " PIN", "en")).toThrow(RangeError);
    expect(() => buildPlanFromPastedText(" ".repeat(4001), "es")).toThrow(RangeError);
  });
});
