import { render, screen, waitFor, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { describe, expect, it, vi } from "vitest";
import App from "../App.svelte";

const speechMock = vi.hoisted(() => ({
  playText: vi.fn(async (_text: string, _language: string, callbacks: { onStart: (fallback: boolean) => void }) => { callbacks.onStart(false); }),
  stop: vi.fn()
}));
const analyzeMock = vi.hoisted(() =>
  vi.fn(async () => ({
    id: "synthetic-photo", sourceType: "upload" as const, language: "es" as const, title: "titulo-modelo-sintetico",
    summary: "", riskLevel: "high" as const, riskSummary: "", redFlags: [] as string[], detectedDomains: [] as string[],
    recommendedActions: [] as string[], checklistRequirements: [] as string[], steps: [],
    photoEvidence: undefined as undefined | { signalCodes: string[]; flaggedDomains: string[] }
  }))
);
const analyzeTextMock = vi.hoisted(() =>
  vi.fn(async () => ({
    riskLevel: "high" as const,
    signalCodes: ["SENSITIVE_DATA_REQUEST" as const],
    criticalRequest: "credentials" as const
  }))
);
vi.mock("../lib/speech", () => ({ createSpeechController: () => speechMock }));
vi.mock("../lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/api")>()),
  analyzeDocumentApi: analyzeMock,
  analyzeTextApi: analyzeTextMock
}));
vi.mock("../lib/imageResize", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/imageResize")>()),
  prepareImageForUpload: vi.fn(async () => ({ imageBase64: "cHJ1ZWJh", mimeType: "image/png" }))
}));

async function expectNoAxeViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    rules: {
      // jsdom does not compute visual layout colors reliably for color-contrast;
      // color-contrast is verified in Chromium and Firefox via Playwright + @axe-core/playwright.
      "color-contrast": { enabled: false }
    }
  });
  expect(results.violations).toEqual([]);
}

describe("Clara accessible end-to-end flows (Svelte 5)", () => {
  it.each(["preset", "paste", "photo"] as const)("shares the first safe action across %s consumers", async (source) => {
    const user = userEvent.setup();
    const clipboard = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", { value: share, configurable: true });
    speechMock.playText.mockClear();
    const { container } = render(App);
    if (source === "preset") {
      await user.click(screen.getByRole("button", { name: /SMS de cuenta bloqueada/i }));
    } else if (source === "paste") {
      await user.click(screen.getByRole("button", { name: "Pegar texto" }));
      await user.type(screen.getByLabelText(/Pega aquí el texto/i), "Pásame tu código de verificación urgente bit.ly/test");
      await user.click(screen.getByRole("button", { name: "Revisar este texto" }));
    } else {
      vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: vi.fn(() => "blob:synthetic"), revokeObjectURL: vi.fn() }));
      analyzeMock.mockResolvedValueOnce({ id: "PRIVATE_ID", sourceType: "upload", language: "es", title: "PRIVATE_TITLE", summary: "PRIVATE_RAW", riskLevel: "high", riskSummary: "", redFlags: [], detectedDomains: [], recommendedActions: [], checklistRequirements: [], steps: [], photoEvidence: { signalCodes: ["IMPERSONATION_OR_LURE", "SENSITIVE_DATA_REQUEST"], flaggedDomains: ["PERSONAL-ID.private-sentinel.example"] } });
      await user.upload(container.querySelector('input[type="file"]')!, new File(["test"], "test.png", { type: "image/png" }));
      await user.click(screen.getByRole("button", { name: /enviar foto/i }));
      await waitFor(() => expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Resultado de la foto"));
    }
    const first = container.querySelector(".plan-list .action-text")!.textContent!;
    expect(container.querySelector("article.print-guide section ol li")!.textContent).toBe(first);
    await user.click(screen.getByRole("button", { name: "Copiar pasos" }));
    expect(clipboard.mock.calls[0]![0]).toContain(first);
    await user.click(screen.getByRole("button", { name: "Compartir guía" }));
    expect(share.mock.calls[0]![0].text).toContain(first);
    await user.click(screen.getByRole("button", { name: "Escuchar la guía" }));
    expect(speechMock.playText.mock.calls[0]![0]).toContain(first);
    for (const output of [clipboard.mock.calls[0]![0], share.mock.calls[0]![0].text, speechMock.playText.mock.calls[0]![0], container.querySelector("article.print-guide")!.textContent!]) {
      expect(output).not.toMatch(/PRIVATE_ID|PRIVATE_TITLE|PRIVATE_RAW|PERSONAL-ID|private-sentinel|bit\.ly/i);
    }
    Reflect.deleteProperty(navigator, "share");
    clipboard.mockRestore();
    vi.unstubAllGlobals();
  });
  it("keeps critical credential advice first and known-number verification after it across all mixed-signal outputs", async () => {
    const user = userEvent.setup();
    const clipboard = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    const share = vi.fn().mockResolvedValue(undefined);
    const previousShare = Object.getOwnPropertyDescriptor(navigator, "share");
    Object.defineProperty(navigator, "share", { value: share, configurable: true });
    speechMock.playText.mockClear();
    try {
      const { container } = render(App);
      const first = "No compartas la clave ni el código. Verifica por un canal oficial que ya conozcas.";
      const second = "No compartas claves ni códigos ni des acceso remoto a tu dispositivo. Si te piden mover dinero, verifica primero por un canal conocido.";
      const third = "Si dicen ser un familiar o una entidad, llama primero a su número anterior de confianza.";
      const pasted = "Cambié de número. Anotá acá la clave de ingreso de tu cuenta. PRIVATE_SENTINEL";
      await user.click(screen.getByRole("button", { name: "Pegar texto" }));
      await user.type(screen.getByLabelText(/Pega aquí el texto/i), pasted);
      await user.click(screen.getByRole("button", { name: "Revisar este texto" }));
      const actions = (selector: string) => Array.from(container.querySelectorAll(selector), (item) => item.textContent);
      expect(actions(".plan-list .action-text").slice(0, 3)).toEqual([first, second, third]);
      expect(actions("article.print-guide section ol li").slice(0, 3)).toEqual([first, second, third]);
      await user.click(screen.getByRole("button", { name: "Copiar pasos" }));
      await user.click(screen.getByRole("button", { name: "Compartir guía" }));
      await user.click(screen.getByRole("button", { name: "Escuchar la guía" }));
      expect(clipboard).toHaveBeenCalledOnce();
      expect(share).toHaveBeenCalledOnce();
      expect(speechMock.playText).toHaveBeenCalledOnce();
      for (const output of [clipboard.mock.calls[0]![0], share.mock.calls[0]![0].text as string]) {
        expect(output.split("Qué hacer ahora\n")[1]?.split("\n").slice(0, 3)).toEqual([
          `- ${first}`,
          `- ${second}`,
          `- ${third}`
        ]);
      }
      const voice = speechMock.playText.mock.calls[0]![0];
      expect(voice.indexOf(first)).toBeGreaterThanOrEqual(0);
      expect(voice.indexOf(second)).toBeGreaterThan(voice.indexOf(first));
      expect(voice.indexOf(third)).toBeGreaterThan(voice.indexOf(second));
      for (const output of [voice, clipboard.mock.calls[0]![0], share.mock.calls[0]![0].text, container.querySelector("article.print-guide")!.textContent]) {
        expect(output).not.toContain("PRIVATE_SENTINEL");
      }
    } finally {
      if (previousShare) Object.defineProperty(navigator, "share", previousShare);
      else Reflect.deleteProperty(navigator, "share");
      clipboard.mockRestore();
      speechMock.playText.mockClear();
    }
  });

  it("uses a fixed localized document title for photo results", async () => {
    const user = userEvent.setup();
    const create = vi.fn(() => "blob:synthetic");
    const revoke = vi.fn();
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke }));
    const { container } = render(App);
    await user.upload(container.querySelector('input[type="file"]')!, new File(["test"], "synthetic.png", { type: "image/png" }));
    await user.click(screen.getByRole("button", { name: /enviar foto/i }));
    await waitFor(() => expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Resultado de la foto"));
    await waitFor(() => expect(document.title).toContain("Resultado de la foto"));
    expect(document.title).not.toContain("titulo-modelo-sintetico");
    await user.click(screen.getByRole("button", { name: /^EN · English$/i }));
    await waitFor(() => expect(document.title).toContain("Photo result"));
    expect(document.title).not.toContain("titulo-modelo-sintetico");
    vi.unstubAllGlobals();
  });

  it("shows deterministic photoEvidence without raw OCR or raw model prose and translates it across ES/EN", async () => {
    const user = userEvent.setup();
    const create = vi.fn(() => "blob:synthetic");
    const revoke = vi.fn();
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke }));
    analyzeMock.mockResolvedValueOnce({
      id: "synthetic-photo-evidence",
      sourceType: "upload",
      language: "es",
      title: "titulo-modelo-sintetico",
      summary: "RESUMEN_CRUDO_MODELO",
      riskLevel: "high",
      riskSummary: "DIAGNOSTICO_CRUDO_MODELO",
      redFlags: ["PROSA_CRUDA_MODELO"],
      detectedDomains: ["benign-leaked.example"],
      recommendedActions: ["ACCION_CRUDA_MODELO"],
      checklistRequirements: [],
      steps: [],
      photoEvidence: {
        signalCodes: ["URL_SHORTENER", "SENSITIVE_DATA_REQUEST"],
        flaggedDomains: ["bit.ly"]
      }
    });

    const { container } = render(App);
    await user.upload(container.querySelector('input[type="file"]')!, new File(["test"], "synthetic.png", { type: "image/png" }));
    await user.click(screen.getByRole("button", { name: /enviar foto/i }));
    await waitFor(() => expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Resultado de la foto"));

    const details = container.querySelector<HTMLElement>("details.result-details")!;
    const toggle = within(details).getByText("Ver señales encontradas");
    await user.click(toggle);
    expect(within(details).getByText(/Enlace acortado/i)).toBeVisible();
    expect(within(details).getByText(/Pedido de datos sensibles/i)).toBeVisible();
    expect(within(details).getByText("bit.ly")).toBeVisible();

    for (const leaked of ["titulo-modelo-sintetico", "RESUMEN_CRUDO_MODELO", "DIAGNOSTICO_CRUDO_MODELO", "PROSA_CRUDA_MODELO", "ACCION_CRUDA_MODELO", "benign-leaked.example"]) {
      expect(container.textContent).not.toContain(leaked);
    }

    await user.click(screen.getByRole("button", { name: /^EN · English$/i }));
    expect(within(details).getByText("See signals found")).toBeInTheDocument();
    expect(within(details).getByText(/Shortened link/i)).toBeVisible();
    expect(within(details).getByText(/Sensitive data request/i)).toBeVisible();
    expect(within(details).getByText("bit.ly")).toBeVisible();
    vi.unstubAllGlobals();
  });
  it("offers local contextual help and reads only fixed guidance with a Polly disclosure", async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    speechMock.playText.mockClear();
    speechMock.stop.mockClear();
    render(App);
    await user.click(screen.getByRole("button", { name: "Pegar texto" }));
    await user.type(screen.getByLabelText(/Pega aquí el texto/i), "clave secreto-sintetico bit.ly/prueba");
    await user.click(screen.getByRole("button", { name: "Revisar este texto" }));
    expect(screen.getByText(/Amazon Polly.*orientación general/i)).toBeInTheDocument();
    const speedGroup = screen.getByRole("group", { name: /Velocidad de voz/i });
    expect(speedGroup).toBeInTheDocument();
    expect(screen.getByRole("banner")).not.toContainElement(speedGroup);
    await user.click(screen.getByText("No entiendo esto"));
    expect(screen.getByText(/busca el teléfono en tu tarjeta o factura/i)).toBeVisible();
    expect(fetchSpy).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Escuchar la guía" }));
    expect(speechMock.playText).toHaveBeenCalledOnce();
    expect(speechMock.playText.mock.calls[0]![0]).toContain("Verifica el mensaje");
    expect(speechMock.playText.mock.calls[0]![0]).not.toContain("secreto-sintetico");
    expect(screen.getByRole("button", { name: "Detener audio" })).toHaveAttribute("aria-pressed", "true");
    speechMock.stop.mockClear();
    await user.click(screen.getByRole("button", { name: "Detener audio" }));
    expect(speechMock.stop).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: "Escuchar la guía" })).toHaveAttribute("aria-pressed", "false");
    fetchSpy.mockRestore();
  });
  it("exports fixed guidance without pasted private text and prints a separate guide", async () => {
    const user = userEvent.setup();
    const clipboard = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    const { container } = render(App);
    await user.click(screen.getByRole("button", { name: "Pegar texto" }));
    await user.type(screen.getByLabelText(/Pega aquí el texto/i), "Urgente: clave privada-sintetica bit.ly/prueba");
    await user.click(screen.getByRole("button", { name: "Revisar este texto" }));
    const article = container.querySelector("article.print-guide")!;
    expect(article).toBeTruthy();
    expect(article.textContent).toContain("Qué hacer ahora");
    expect(article.textContent).not.toContain("privada-sintetica");
    expect(article.querySelector("button, input, textarea")).toBeNull();
    expect(article.previousElementSibling?.classList.contains("interactive-app")).toBe(true);
    await user.click(screen.getByRole("button", { name: "Copiar pasos" }));
    expect(clipboard).toHaveBeenCalledOnce();
    expect(clipboard.mock.calls[0]![0]).toContain("Qué hacer ahora");
    expect(clipboard.mock.calls[0]![0]).not.toContain("privada-sintetica");
    await user.click(screen.getByRole("button", { name: "Guardar esta guía (PDF)" }));
    expect(print).toHaveBeenCalledOnce();
    print.mockRestore();
  });

  it("announces clipboard denial without claiming success", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
    render(App);
    await user.click(screen.getByRole("button", { name: /SMS de cuenta bloqueada/i }));
    await user.click(screen.getByRole("button", { name: "Copiar pasos" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent(/no se pudo copiar/i));
  });
  it("shows the verdict, recovery and practical actions immediately without asking for personal information", async () => {
    const user = userEvent.setup();
    render(App);
    await user.click(screen.getByRole("button", { name: /SMS de cuenta bloqueada/i }));
    expect(screen.getByText("Peligro", { selector: "strong" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /¿Ya entraste al enlace, diste datos o pagaste\?/i })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Qué hacer ahora/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Siguiente: explicación" })).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });
  it("shows the three preset results and supports changing language", async () => {
    const user = userEvent.setup();
    const { container } = render(App);
    await expectNoAxeViolations(container);
    await user.click(screen.getByRole("button", { name: /SMS de cuenta bloqueada/i }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("SMS de cuenta bloqueada");
    expect(screen.getByText("Peligro", { selector: "strong" })).toBeInTheDocument();
    await expectNoAxeViolations(container);
    await user.click(screen.getByRole("button", { name: "Revisar otro mensaje" }));
    await user.click(screen.getByRole("button", { name: /Aviso de paquete retenido/i }));
    expect(screen.getByText("Cuidado", { selector: "strong" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Revisar otro mensaje" }));
    await user.click(screen.getByRole("button", { name: /Turno médico de prueba/i }));
    expect(screen.getByText("Sin señales claras", { selector: "strong" })).toBeInTheDocument();
    expect(within(container.querySelector(".risk-band")!).getByText("Esto no confirma la autenticidad. Verifica por un canal oficial que ya conozcas, fuera del mensaje.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^EN · English$/i }));
    expect(screen.getByText("No clear warning signs", { selector: "strong" })).toBeInTheDocument();
    expect(within(container.querySelector(".risk-band")!).getByText("This does not confirm authenticity. Verify through an official channel you already know, independently of the message.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Listen to the guide" })).toBeInTheDocument();
    expect(screen.getByText(/general guidance.*Amazon Polly/i)).toBeInTheDocument();
    expect(screen.getByText("I don't understand this")).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Appointment date$/i)).not.toBeInTheDocument();
  });

  it("toggles and persists high contrast and 3-level A-/A+ font scaling", async () => {
    const user = userEvent.setup();
    render(App);

    const hcBtn = screen.getByRole("button", { name: /Alto contraste/i });
    const decBtn = screen.getByRole("button", { name: /A−/i });
    const incBtn = screen.getByRole("button", { name: /A\+/i });

    expect(decBtn).toHaveAttribute("aria-disabled", "true");
    expect(incBtn).toHaveAttribute("aria-disabled", "false");

    await user.click(hcBtn);
    expect(document.documentElement.getAttribute("data-theme")).toBe("high-contrast");
    expect(window.localStorage.getItem("clara:highContrast")).toBe("true");

    await user.click(incBtn);
    expect(document.documentElement.getAttribute("data-font-scale")).toBe("1");
    await user.click(incBtn);
    expect(document.documentElement.getAttribute("data-font-scale")).toBe("2");
    expect(incBtn).toHaveAttribute("aria-disabled", "true");
    expect(window.localStorage.getItem("clara:fontScale")).toBe("2");
  });

  it("selects and persists the voice speed 0.8x / 1x / 1.25x (RF-11) on the result screen", async () => {
    const user = userEvent.setup();
    const { container } = render(App);

    await user.click(screen.getByRole("button", { name: /SMS de cuenta bloqueada/i }));
    const group = screen.getByRole("group", { name: /Velocidad de voz/i });
    const slow = screen.getByRole("button", { name: /0,8×/ });
    const normal = screen.getByRole("button", { name: /^1×/ });
    const fast = screen.getByRole("button", { name: /1,25×/ });

    expect(group).toContainElement(fast);
    expect(normal).toHaveAttribute("aria-pressed", "true");
    expect(slow).toHaveAttribute("aria-pressed", "false");

    await user.click(fast);
    expect(fast).toHaveAttribute("aria-pressed", "true");
    expect(normal).toHaveAttribute("aria-pressed", "false");
    expect(window.localStorage.getItem("clara:speechRate")).toBe("1.25");

    await user.click(slow);
    expect(window.localStorage.getItem("clara:speechRate")).toBe("0.8");
    await expectNoAxeViolations(container);
  });

  it("renders calm editorial practice list without traffic-light circles, removes floating HC pill, shows specific medical preset actions & tailored help, discloses Textract+Bedrock, shows copy/audio feedback, re-translates pasted text, and returns via top back button", async () => {
    const user = userEvent.setup();
    const clipboard = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    let resolveSpeech!: () => void;
    speechMock.playText.mockImplementationOnce(
      async (_text: string, _lang: string, callbacks: { onStart: (fallback: boolean) => void }) =>
        new Promise<void>((resolve) => {
          resolveSpeech = () => {
            callbacks.onStart(false);
            resolve();
          };
        })
    );

    const { container } = render(App);

    // Calm single-column Home without decorative side notes, redundant dropzone, or traffic-light badges
    expect(container.querySelector(".desk-grid")).toBeNull();
    expect(container.querySelector(".margin-note")).toBeNull();
    expect(container.querySelector(".dropzone")).toBeNull();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Revísalo antes de actuar/i);
    expect(screen.getByText(/No se realiza ningún pago/i)).toBeInTheDocument();
    const samplesList = container.querySelector(".samples-list");
    expect(samplesList).not.toBeNull();
    expect(samplesList!.querySelectorAll("button.sample-row")).toHaveLength(3);
    expect(container.querySelector(".practice-pill")).toBeNull();
    expect(container.querySelector(".risk-label")).toBeNull();
    expect(screen.queryByText("Peligro")).not.toBeInTheDocument();
    expect(screen.queryByText("Cuidado")).not.toBeInTheDocument();
    expect(screen.queryByText("Sin señales claras")).not.toBeInTheDocument();

    // No floating .hc-status-pill in High Contrast (F2)
    await user.click(screen.getByRole("button", { name: /Alto contraste/i }));
    expect(container.querySelector(".hc-status-pill")).toBeNull();
    await user.click(screen.getByRole("button", { name: /Alto contraste/i }));

    // Photo disclosure mentions Textract and Bedrock (RNF-23 / RNF-25)
    const create = vi.fn(() => "blob:synthetic");
    const revoke = vi.fn();
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke }));
    await user.upload(container.querySelector('input[type="file"]')!, new File(["test"], "synthetic.png", { type: "image/png" }));
    expect(screen.getByText(/Amazon Textract/i)).toBeInTheDocument();
    expect(screen.getByText(/Amazon Bedrock/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Cancelar foto/i }));
    vi.unstubAllGlobals();

    // Routine medical preset renders case-specific actions, checklist, and tailored help (F1, F8)
    await user.click(screen.getByRole("button", { name: /Turno médico de prueba/i }));
    expect(screen.getByText(/Llega 15 minutos antes a Av\. Central 450/i)).toBeInTheDocument();
    expect(screen.getByText("Documento de identidad")).toBeInTheDocument();
    await user.click(screen.getByText("No entiendo esto"));
    expect(screen.queryByText(/No uses el enlace del mensaje/i)).not.toBeInTheDocument();

    // Visible copy feedback (F10)
    await user.click(screen.getByRole("button", { name: "Copiar pasos" }));
    expect(screen.getByText("Pasos copiados.")).toBeVisible();

    // Loading state while awaiting speech synthesis (F10)
    await user.click(screen.getByRole("button", { name: "Escuchar la guía" }));
    expect(screen.getByRole("button", { name: /Preparando audio/i })).toHaveAttribute("aria-busy", "true");
    resolveSpeech();
    await waitFor(() => expect(screen.getByRole("button", { name: "Detener audio" })).toBeInTheDocument());

    // Top back button returns to Home (F12)
    await user.click(screen.getByRole("button", { name: /^Volver al inicio$/i }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/Revísalo antes de actuar/i);

    // Pasted text re-translates signals when toggling language (F16)
    await user.click(screen.getByRole("button", { name: "Pegar texto" }));
    await user.type(screen.getByLabelText(/Pega aquí el texto/i), "Urgente: cuenta bloqueada bit.ly/test");
    await user.click(screen.getByRole("button", { name: "Revisar este texto" }));
    expect(screen.getByText("Peligro", { selector: "strong" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^EN · English$/i }));
    expect(screen.getByText("Danger", { selector: "strong" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "What to do now" })).toBeInTheDocument();
    expect(screen.getByText(/Shortened link hides the real destination/i)).toBeInTheDocument();
    clipboard.mockRestore();
  });

  it("shows the optional closed-catalog question only on medium risk with real steps for all 3 options, and never exports or stores the choice", async () => {
    const user = userEvent.setup();
    const clipboard = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", { value: share, configurable: true });
    const { container } = render(App);

    // Low risk: no optional question shown
    await user.click(screen.getByRole("button", { name: /Turno médico de prueba/i }));
    expect(screen.queryByText(/¿Esperabas este mensaje o aviso\?/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^Volver al inicio$/i }));

    // High risk: no optional question shown (guidance above already covers it)
    await user.click(screen.getByRole("button", { name: /SMS de cuenta bloqueada/i }));
    expect(screen.queryByText(/¿Esperabas este mensaje o aviso\?/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^Volver al inicio$/i }));

    // Medium risk: optional closed question shown with helper text and real steps for all 3 options
    await user.click(screen.getByRole("button", { name: /Aviso de paquete retenido/i }));
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.getByText(/¿Esperabas este mensaje o aviso\?/i)).toBeInTheDocument();
    expect(screen.getByText(/adaptar los pasos a tu situación/i)).toBeVisible();
    expect(screen.getByText("Opcional")).toBeInTheDocument();

    const noBtn = screen.getByRole("button", { name: "No esperaba este mensaje" });
    const yesBtn = screen.getByRole("button", { name: "Sí, esperaba un aviso o envío parecido" });
    const unsureBtn = screen.getByRole("button", { name: "No sé" });

    const firstAction = container.querySelector(".plan-list .action-text")!.textContent!;
    const assertLocalChoice = async (heading: string) => {
      expect(container.querySelector(".plan-list .action-text")!.textContent).toBe(firstAction);
      expect(container.querySelector("article.print-guide")!.textContent).not.toContain(heading);
      await user.click(screen.getByRole("button", { name: "Copiar pasos" }));
      expect(clipboard.mock.lastCall![0]).not.toContain(heading);
      await user.click(screen.getByRole("button", { name: "Compartir guía" }));
      expect(share.mock.lastCall![0].text).not.toContain(heading);
      speechMock.playText.mockClear();
      await user.click(screen.getByRole("button", { name: "Escuchar la guía" }));
      expect(speechMock.playText.mock.lastCall![0]).not.toContain(heading);
      await user.click(screen.getByRole("button", { name: "Detener audio" }));
    };
    await user.click(noBtn);
    await assertLocalChoice("Pasos si no lo esperabas");
    expect(noBtn).toHaveAttribute("aria-pressed", "true");
    const adjustedNo = container.querySelector<HTMLElement>(".adjusted-guidance")!;
    expect(within(adjustedNo).getByText(/Pasos si no lo esperabas/i)).toBeVisible();
    expect(within(adjustedNo).getByText(/Bloquea el número o remitente/i)).toBeVisible();

    await user.click(yesBtn);
    await assertLocalChoice("Pasos si sí esperabas algo parecido");
    expect(yesBtn).toHaveAttribute("aria-pressed", "true");
    const adjustedYes = container.querySelector<HTMLElement>(".adjusted-guidance")!;
    expect(within(adjustedYes).getByText(/Pasos si sí esperabas algo parecido/i)).toBeVisible();
    expect(within(adjustedYes).getByText(/app o el sitio oficial/i)).toBeVisible();

    // Choosing "No sé" now provides concrete cautious steps too
    await user.click(unsureBtn);
    await assertLocalChoice("Pasos si tienes dudas");
    expect(unsureBtn).toHaveAttribute("aria-pressed", "true");
    const adjustedUnsure = container.querySelector<HTMLElement>(".adjusted-guidance")!;
    expect(within(adjustedUnsure).getByText(/Pasos si tienes dudas/i)).toBeVisible();
    expect(within(adjustedUnsure).getByText(/persona de confianza/i)).toBeVisible();

    // PDF, clipboard, Polly, and localStorage must NEVER receive the user's choice
    const article = container.querySelector("article.print-guide")!;
    expect(article.textContent).not.toContain("Pasos si tienes dudas");
    expect(article.textContent).not.toContain("Pasos si sí esperabas algo parecido");
    await user.click(screen.getByRole("button", { name: "Copiar pasos" }));
    expect(clipboard.mock.lastCall![0]).not.toContain("Pasos si tienes dudas");
    speechMock.playText.mockClear();
    await user.click(screen.getByRole("button", { name: "Escuchar la guía" }));
    expect(speechMock.playText.mock.calls[0]![0]).not.toContain("Pasos si tienes dudas");
    expect(Object.keys(window.localStorage).filter((k) => k.includes("expected"))).toEqual([]);
    Reflect.deleteProperty(navigator, "share");
    clipboard.mockRestore();
  });

  it("analyzes pasted text locally and flows to action plan", async () => {
    const user = userEvent.setup();
    render(App);

    await user.click(screen.getByRole("button", { name: "Pegar texto" }));
    const textarea = screen.getByLabelText(/Pega aquí el texto/i);
    expect(textarea).toHaveAttribute("autocomplete", "off");
    await user.type(
      textarea,
      "Urgente: cuenta bloqueada en 2 horas. Ingrese su clave en bit.ly/test"
    );
    await user.click(screen.getByRole("button", { name: "Revisar este texto" }));

    expect(screen.getByText("Peligro", { selector: "strong" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Qué hacer ahora" })).toBeInTheDocument();
  });

  it("includes deterministic safe signal summaries and bare domains in export/share without leaking paths, raw text, or Polly evidence", async () => {
    const user = userEvent.setup();
    const clipboard = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    const shareSpy = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", { value: shareSpy, configurable: true });

    try {
      render(App);
      await user.click(screen.getByRole("button", { name: "Pegar texto" }));
      await user.type(
        screen.getByLabelText(/Pega aquí el texto/i),
        "Urgente: cuenta bloqueada. Ingresa clave en bit.ly/secret-token?dni=999"
      );
      await user.click(screen.getByRole("button", { name: "Revisar este texto" }));

      // High-risk pasted text should not clutter with optional question
      expect(screen.queryByText(/¿Esperabas este mensaje o aviso\?/i)).not.toBeInTheDocument();

      // Copy steps includes deterministic signal descriptions, tailored signal steps, + bare domain, never path/raw text
      await user.click(screen.getByRole("button", { name: "Copiar pasos" }));
      const copiedText = clipboard.mock.calls[0]![0];
      expect(copiedText).toContain("Señales detectadas");
      expect(copiedText).toContain("Enlace acortado");
      expect(copiedText).not.toContain("bit.ly");
      expect(copiedText).toMatch(/códigos/i);
      expect(copiedText).not.toContain("secret-token");
      expect(copiedText).not.toContain("dni=999");

      // Native Web Share button appears when navigator.share is supported
      await user.click(screen.getByRole("button", { name: "Compartir guía" }));
      expect(shareSpy).toHaveBeenCalledWith({
        title: "Guía para revisar un mensaje",
        text: copiedText
      });
      expect(screen.getByText("Guía lista para compartir.")).toBeVisible();

      // Polly stays strictly fixed without user-derived domains
      speechMock.playText.mockClear();
      await user.click(screen.getByRole("button", { name: "Escuchar la guía" }));
      expect(speechMock.playText.mock.calls[0]![0]).not.toContain("bit.ly");
      expect(speechMock.playText.mock.calls[0]![0]).not.toContain("Señales detectadas");
    } finally {
      Reflect.deleteProperty(navigator, "share");
      clipboard.mockRestore();
    }
  });

  it("includes photoEvidence safely in copy without model prose and hides share button when navigator.share is absent", async () => {
    const user = userEvent.setup();
    const clipboard = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    const create = vi.fn(() => "blob:synthetic");
    const revoke = vi.fn();
    vi.stubGlobal("URL", Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke }));
    Reflect.deleteProperty(navigator, "share");

    analyzeMock.mockResolvedValueOnce({
      id: "upload-share-mock",
      sourceType: "upload",
      language: "es",
      title: "TITULO_MODELO_PRIVADO",
      summary: "",
      riskLevel: "high",
      riskSummary: "",
      redFlags: ["PROSA_MODELO_PRIVADA"],
      detectedDomains: ["benign-leaked.example"],
      recommendedActions: ["ACCION_MODELO_PRIVADA"],
      checklistRequirements: [],
      steps: [],
      photoEvidence: {
        signalCodes: ["URL_SHORTENER"],
        flaggedDomains: ["bit.ly"]
      }
    });

    const { container } = render(App);
    await user.upload(container.querySelector('input[type="file"]')!, new File(["test"], "synthetic.png", { type: "image/png" }));
    await user.click(screen.getByRole("button", { name: /enviar foto/i }));
    await waitFor(() => expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Resultado de la foto"));

    expect(screen.queryByRole("button", { name: "Compartir guía" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Copiar pasos" }));
    const copiedText = clipboard.mock.calls[0]![0];
    expect(copiedText).toContain("Enlace acortado");
    expect(copiedText).not.toContain("bit.ly");
    expect(copiedText).not.toContain("PROSA_MODELO_PRIVADA");
    expect(copiedText).not.toContain("benign-leaked.example");
    clipboard.mockRestore();
    vi.unstubAllGlobals();
  });

  it("shows a visible notice when audio falls back to the browser voice and hides it when stopped", async () => {
    const user = userEvent.setup();
    speechMock.playText.mockImplementationOnce(
      async (_text: string, _lang: string, callbacks: { onStart: (fallback: boolean) => void }) => {
        callbacks.onStart(true);
      }
    );

    render(App);
    await user.click(screen.getByRole("button", { name: /Turno médico de prueba/i }));
    expect(screen.queryByText(/Usando la voz del navegador/i)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Escuchar la guía" }));
    expect(screen.getByText(/Usando la voz del navegador/i)).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Detener audio" }));
    expect(screen.queryByText(/Usando la voz del navegador/i)).not.toBeInTheDocument();
  });

  it("renders a sober accessible footer landmark with 3-step guide, honest privacy summary, and back-to-top link", async () => {
    const user = userEvent.setup();
    const { container } = render(App);

    const footer = screen.getByRole("contentinfo");
    expect(footer).toHaveTextContent("Clara señala señales de alerta, pero la decisión final es tuya.");
    expect(footer).toHaveTextContent(/el texto pegado se revisa en tu dispositivo/i);
    expect(footer.textContent).not.toMatch(/se borra en/i);

    const topLink = within(footer).getByRole("link", { name: "Volver arriba" });
    expect(topLink).toHaveAttribute("href", "#main-heading");

    await user.click(within(footer).getByText("Cómo usar Clara"));
    expect(within(footer).getAllByRole("listitem")).toHaveLength(3);

    const article = container.querySelector("article.print-guide");
    expect(article).toBeNull();

    await user.click(screen.getByRole("button", { name: /^EN · English$/i }));
    expect(within(footer).getByText("How to use Clara")).toBeInTheDocument();
    expect(within(footer).getByRole("link", { name: "Back to top" })).toHaveAttribute(
      "href",
      "#main-heading"
    );
  });

  it("offers opt-in AI second opinion only for pasted text, requires explicit consent after optional redaction, and preserves local guidance on failure", async () => {
    const user = userEvent.setup();
    const clipboard = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    analyzeTextMock.mockClear();

    const { container } = render(App);

    // Preset must NOT show the pasted-text opt-in section
    await user.click(screen.getByRole("button", { name: /Turno médico de prueba/i }));
    expect(screen.queryByRole("button", { name: /Pedir segunda opinión con IA/i })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^Volver al inicio$/i }));

    // Pasting text remains 100% local on initial check (0 API calls)
    await user.click(screen.getByRole("button", { name: "Pegar texto" }));
    await user.type(screen.getByLabelText(/Pega aquí el texto/i), "Reply with the password you use to sign in. Juan");
    await user.click(screen.getByRole("button", { name: "Revisar este texto" }));
    expect(analyzeTextMock).not.toHaveBeenCalled();
    expect(screen.getByText("Sin señales claras", { selector: "strong" })).toBeInTheDocument();

    // Opening opt-in reveals disclosure + editable autocomplete=off textarea without sending yet
    await user.click(screen.getByRole("button", { name: /Pedir segunda opinión con IA/i }));
    expect(analyzeTextMock).not.toHaveBeenCalled();
    expect(screen.getByText(/Amazon Bedrock/i)).toBeVisible();
    const redactBox = screen.getByLabelText(/Revisa o borra datos personales antes de enviar/i);
    expect(redactBox).toHaveAttribute("autocomplete", "off");
    expect(redactBox).toHaveValue("Reply with the password you use to sign in. Juan");

    // Simulate failure first: local verdict stays intact and error alert is shown
    analyzeTextMock.mockRejectedValueOnce(new Error("Service unavailable"));
    await user.click(screen.getByRole("button", { name: /Confirmar y enviar para segunda opinión/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/No pudimos obtener la segunda opinión/i);
    expect(screen.getByText("Sin señales claras", { selector: "strong" })).toBeInTheDocument();

    // Redact personal name before confirming and succeed
    await user.clear(redactBox);
    await user.type(redactBox, "Reply with the password you use to sign in.");
    await user.click(screen.getByRole("button", { name: /Confirmar y enviar para segunda opinión/i }));

    await waitFor(() => {
      expect(screen.getByText("Peligro", { selector: "strong" })).toBeInTheDocument();
    });
    expect(analyzeTextMock).toHaveBeenLastCalledWith({
      text: "Reply with the password you use to sign in.",
      language: "es"
    });
    expect(container.querySelector(".plan-list .action-text")!.textContent).toMatch(/No compartas la clave/i);
    expect(screen.getByText(/Segunda opinión con IA aplicada/i)).toBeVisible();
    expect(JSON.stringify(window.localStorage)).not.toContain("password");

    // Switching language translates the second-opinion result without another API call
    const callsBeforeLangSwitch = analyzeTextMock.mock.calls.length;
    await user.click(screen.getByRole("button", { name: /^EN · English$/i }));
    expect(screen.getByText("Danger", { selector: "strong" })).toBeInTheDocument();
    expect(container.querySelector(".plan-list .action-text")!.textContent).toMatch(/Do not share your password/i);
    expect(analyzeTextMock).toHaveBeenCalledTimes(callsBeforeLangSwitch);

    // Export never leaks raw pasted text
    await user.click(screen.getByRole("button", { name: "Copy steps" }));
    expect(clipboard.mock.lastCall![0]).not.toContain("Reply with the password");
    clipboard.mockRestore();
  });
});
