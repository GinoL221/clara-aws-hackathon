import { render, within } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import PrintGuide from "../components/PrintGuide.svelte";
import { createGuideExport, formatGuideExport } from "./guideExport";

const cases = [
  ["high", "es", "Peligro", "Solo abrí el enlace", "Compartí una contraseña", "Pagué o compartí datos de tarjeta", "Qué hacer ahora"],
  ["medium", "es", "Cuidado", "Solo abrí el enlace", "Compartí una contraseña", "Pagué o compartí datos de tarjeta", "Qué hacer ahora"],
  ["low", "es", "Sin señales claras", null, null, null, "Qué hacer ahora"],
  ["high", "en", "Danger", "I only opened the link", "I shared a password", "I paid or shared card details", "What to do now"],
  ["medium", "en", "Caution", "I only opened the link", "I shared a password", "I paid or shared card details", "What to do now"],
  ["low", "en", "No clear warning signs", null, null, null, "What to do now"]
] as const;

describe("safe guide export", () => {
  it.each([["es", /acceso remoto/i], ["en", /remote access/i]] as const)(
    "retains precaution against giving remote access in %s",
    (language, precaution) => {
      const guide = createGuideExport("high", language, "14/12/2026", {
        source: "paste", evidence: { signalCodes: ["SENSITIVE_DATA_REQUEST"] }
      });
      expect(guide.steps.items[0]).toMatch(precaution);
      expect(formatGuideExport(guide)).toMatch(precaution);
      const result = render(PrintGuide, { data: guide });
      expect(within(result.container).getByText(precaution)).toBeInTheDocument();
    }
  );
  it("prioritizes validated signals independently of ordering and never exports host or free title", () => {
    const make = (signalCodes: any[]) => createGuideExport("medium", "es", "14/12/2026", {
      source: "preset", presetTitle: "PRIVATE_TITLE", evidence: {
        signalCodes, flaggedDomains: ["https://PERSONAL-ID.private-sentinel.example/path?token=secret"]
      }
    });
    const first = make(["SENSITIVE_DATA_REQUEST", "IMPERSONATION_OR_LURE", "SUSPICIOUS_URL", "SENSITIVE_DATA_REQUEST"]);
    const second = make(["SUSPICIOUS_URL", "IMPERSONATION_OR_LURE", "SENSITIVE_DATA_REQUEST"]);
    expect(first.steps.items).toEqual(second.steps.items);
    expect(first.steps.items[0]).toMatch(/llama.*número/i);
    expect(first.steps.items.join(" ")).toMatch(/códigos/i);
    expect(first.steps.items.join(" ")).toMatch(/dinero/i);
    expect(formatGuideExport(first)).not.toMatch(/PRIVATE_TITLE|PERSONAL-ID|private-sentinel|token=secret/i);
    const noLink = make(["SENSITIVE_DATA_REQUEST"]);
    expect(noLink.steps.items.join(" ")).not.toMatch(/enlace/i);
  });
  it.each([
    ["es", "Sin señales claras", "Esto no confirma la autenticidad. Verifica por un canal oficial que ya conozcas, fuera del mensaje."],
    ["en", "No clear warning signs", "This does not confirm authenticity. Verify through an official channel you already know, independently of the message."]
  ] as const)("aligns low-risk copy and print in %s for every source", (language, label, reason) => {
    for (const source of ["preset", "paste", "upload"] as const) {
      const data = createGuideExport("low", language, "14/12/2026", { source });
      const text = formatGuideExport(data);
      const { container, unmount } = render(PrintGuide, { data });
      expect(text).toContain(label);
      expect(text).toContain(reason);
      expect(container.textContent).toContain(reason);
      expect(data.steps.items[0]).not.toMatch(/fecha|horario|date|time|place/i);
      unmount();
    }
  });
  it.each(cases)("shares fixed %s content in %s between text and semantic print", (level, language, risk, opened, password, card, steps) => {
    const data = createGuideExport(level, language, "14/12/2026");
    const text = formatGuideExport(data);
    const { container } = render(PrintGuide, { data });
    const article = container.querySelector("article")!;
    const printed = article.textContent!.replace(/\s+/g, " ");
    expect(text).toContain(risk);
    expect(text).toContain("14/12/2026");
    expect(printed).toContain(risk);
    expect(printed).toContain("14/12/2026");
    expect(within(article).getByRole("heading", { level: 1, hidden: true })).toBeTruthy();
    expect(within(article).getAllByRole("list", { hidden: true }).length).toBeGreaterThanOrEqual(2);
    expect(article.querySelector("button, input, select, textarea, a, [tabindex]")).toBeNull();
    expect(text).toContain(steps);
    for (const recovery of [opened, password, card]) {
      if (recovery) {
        expect(text).toContain(recovery);
        expect(printed).toContain(recovery);
        expect(text.indexOf(recovery)).toBeLessThan(text.indexOf(steps));
        expect(printed.indexOf(recovery)).toBeLessThan(printed.indexOf(steps));
      }
    }
    if (!opened) expect(text).not.toContain("Solo abrí el enlace");
    for (const sentinel of ["PRIVATE MODEL TITLE", "PRIVATE ANSWER", "secret.example", "PRIVATE SOURCE"]) {
      expect(text).not.toContain(sentinel);
      expect(printed).not.toContain(sentinel);
    }
    for (const line of text.split("\n").map(line => line.replace(/^[-\d. ]+/, "").trim()).filter(Boolean)) {
      expect(printed).toContain(line);
    }
  });

  it("uses accurate titles per source, keeps routine low-risk wording, and includes brand & risk SVGs in PrintGuide", () => {
    const preset = createGuideExport("high", "es", "14/12/2026", { source: "preset", presetTitle: "SMS de cuenta bloqueada" });
    expect(preset.title).toBe("Guía de prueba");
    expect(preset.isSample).toBe(true);
    expect(preset.level).toBe("high");

    const pasted = createGuideExport("medium", "es", "14/12/2026", { source: "paste" });
    expect(pasted.title).toBe("Guía para revisar un mensaje");
    expect(pasted.isSample).toBe(false);
    expect(formatGuideExport(pasted)).not.toContain("Guía de prueba");

    const uploaded = createGuideExport("low", "en", "14/12/2026", { source: "upload" });
    expect(uploaded.title).toBe("Photo check guide");
    expect(uploaded.isSample).toBe(false);
    expect(uploaded.avoid.items.join(" ")).not.toMatch(/passwords, codes or card details/i);

    const { container } = render(PrintGuide, { data: pasted });
    const article = container.querySelector("article")!;
    expect(article.querySelector("header svg")).not.toBeNull();
    expect(article.querySelector(".risk svg[aria-hidden='true']")).not.toBeNull();
    const printed = article.textContent!.replace(/\s+/g, " ");
    expect(printed.indexOf(pasted.recovery!.heading)).toBeLessThan(printed.indexOf(pasted.steps.heading));
    expect(printed.indexOf(pasted.steps.heading)).toBeLessThan(printed.indexOf(pasted.avoid.heading));
  });

  it("includes deterministic signal summaries and sanitized bare domains without URL paths, query strings, or raw prose", () => {
    const withEvidence = createGuideExport("high", "es", "14/12/2026", {
      source: "paste",
      evidence: {
        signalCodes: ["URL_SHORTENER", "SENSITIVE_DATA_REQUEST", "UNKNOWN_CODE" as never],
        flaggedDomains: ["bit.ly", "https://evil.xyz/phish?dni=123&token=abc", "not a domain!!"]
      }
    });

    expect(withEvidence.signals?.heading).toBe("Señales detectadas");
    expect(withEvidence.signals?.items).toEqual([
      "Enlace acortado: Oculta la dirección real adonde te lleva el mensaje.",
      "Pedido de datos sensibles: Menciona claves, códigos SMS, datos de tarjeta o un pago urgente."
    ]);

    const text = formatGuideExport(withEvidence);
    expect(text).toContain("Señales detectadas");
    expect(text).not.toMatch(/bit\.ly|evil\.xyz/);
    expect(text).not.toContain("phish");
    expect(text).not.toContain("dni=123");
    expect(text).not.toContain("UNKNOWN_CODE");

    const { container } = render(PrintGuide, { data: withEvidence });
    const printed = container.querySelector("article")!.textContent!.replace(/\s+/g, " ");
    expect(printed).toContain("Señales detectadas");
    expect(printed).not.toMatch(/bit\.ly|evil\.xyz/);
    expect(printed.indexOf(withEvidence.signals!.heading)).toBeLessThan(
      printed.indexOf(withEvidence.recovery!.heading)
    );
    expect(printed.indexOf(withEvidence.recovery!.heading)).toBeLessThan(
      printed.indexOf(withEvidence.steps.heading)
    );

    const emptyEvidence = createGuideExport("low", "en", "14/12/2026", {
      source: "preset",
      presetTitle: "Sample",
      evidence: { signalCodes: [], flaggedDomains: [] }
    });
    expect(emptyEvidence.signals).toBeNull();
    expect(emptyEvidence.steps.items).toHaveLength(2);
  });

  it("prepends up to 2 concrete closed-catalog steps matching detected signalCodes for family sharing", () => {
    const data = createGuideExport("high", "es", "14/12/2026", {
      source: "paste",
      evidence: {
        signalCodes: ["SENSITIVE_DATA_REQUEST", "IMPERSONATION_OR_LURE", "URL_SHORTENER"],
        flaggedDomains: ["bit.ly"]
      }
    });

    expect(data.steps.items.length).toBe(5);
    expect(data.steps.items[0]).toMatch(/familiar|entidad|número anterior/i);
    expect(data.steps.items[1]).toMatch(/códigos/i);

    const text = formatGuideExport(data);
    expect(text).toContain(data.steps.items[0]!);
    expect(text).toContain(data.steps.items[1]!);

    const { container } = render(PrintGuide, { data });
    const printed = container.querySelector("article")!.textContent!.replace(/\s+/g, " ");
    expect(printed).toContain(data.steps.items[0]!);
    expect(printed.indexOf(data.recovery!.heading)).toBeLessThan(
      printed.indexOf(data.steps.heading)
    );
  });

  it.each([
    [
      "es",
      "remote_control",
      "No des control remoto de tu dispositivo. Contacta al soporte por un canal conocido.",
      /no compartas claves ni códigos/i,
      /llama primero a su número anterior/i
    ],
    [
      "es",
      "pressured_transfer",
      "No transfieras dinero por este mensaje. Verifica con tu banco por un canal conocido.",
      /no compartas claves ni códigos/i,
      /llama primero a su número anterior/i
    ],
    [
      "es",
      "credentials",
      "No compartas la clave ni el código. Verifica por un canal oficial que ya conozcas.",
      /no compartas claves ni códigos/i,
      /llama primero a su número anterior/i
    ],
    [
      "en",
      "remote_control",
      "Do not give anyone remote control of your device. Contact support through a known channel.",
      /do not share passwords or codes/i,
      /call their previous trusted number first/i
    ],
    [
      "en",
      "pressured_transfer",
      "Do not transfer money based on this message. Check with your bank through a known channel.",
      /do not share passwords or codes/i,
      /call their previous trusted number first/i
    ],
    [
      "en",
      "credentials",
      "Do not share your password or code. Verify through an official channel you already know.",
      /do not share passwords or codes/i,
      /call their previous trusted number first/i
    ]
  ] as const)(
    "prioritizes SENSITIVE_DATA_REQUEST and %s %s criticalRequest action before IMPERSONATION_OR_LURE",
    (language, criticalRequest, expectedFirst, generalSensitiveRe, impersonationRe) => {
      for (const signalCodes of [
        ["IMPERSONATION_OR_LURE", "SENSITIVE_DATA_REQUEST"] as const,
        ["SENSITIVE_DATA_REQUEST", "IMPERSONATION_OR_LURE"] as const
      ]) {
        const data = createGuideExport("high", language, "14/12/2026", {
          source: "paste",
          criticalRequest,
          evidence: { signalCodes: [...signalCodes] }
        });

        expect(data.steps.items[0]).toBe(expectedFirst);
        expect(data.steps.items[1]).toMatch(generalSensitiveRe);
        expect(data.steps.items[2]).toMatch(impersonationRe);
        expect(formatGuideExport(data)).toContain(`- ${expectedFirst}`);
      }
    }
  );

  it("places specific criticalRequest step first even if SENSITIVE_DATA_REQUEST is absent from signalCodes", () => {
    const data = createGuideExport("high", "es", "14/12/2026", {
      source: "paste",
      criticalRequest: "remote_control",
      evidence: { signalCodes: ["IMPERSONATION_OR_LURE"] }
    });

    expect(data.steps.items[0]).toBe(
      "No des control remoto de tu dispositivo. Contacta al soporte por un canal conocido."
    );
    expect(data.steps.items[1]).toMatch(/llama primero a su número anterior/i);
  });
});
