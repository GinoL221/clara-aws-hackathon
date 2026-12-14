import { render, screen, waitFor } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { describe, expect, it, vi } from "vitest";
import App from "../App.svelte";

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
  it("completes SMS de cuenta bloqueada respecting Comp Correction #1 (Step 2 -> Step 3)", async () => {
    const user = userEvent.setup();
    const { container } = render(App);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      /Sube una foto o pega un mensaje/i
    );
    await expectNoAxeViolations(container);

    // Step 1 -> Step 2
    await user.click(screen.getByRole("button", { name: /SMS de cuenta bloqueada/i }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("SMS de cuenta bloqueada");
    await expectNoAxeViolations(container);

    // Comp Correction #1: Step 2 button says "Siguiente: explicación" and goes to Step 3
    const nextToExplanation = screen.getByRole("button", { name: "Siguiente: explicación" });
    await user.click(nextToExplanation);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Qué significa este mensaje"
    );
    expect(screen.getByText(/Paso 3 de 4/i)).toBeInTheDocument();
    await expectNoAxeViolations(container);

    // Open "No entiendo esto" offline fallback when API is unreachable
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Offline"));
    await user.click(screen.getByRole("button", { name: "No entiendo esto" }));
    await waitFor(() => {
      expect(screen.getByText(/Explicado más simple/i)).toBeInTheDocument();
      expect(
        screen.getByText(/Tu banco nunca te pide el PIN por mensaje/i)
      ).toBeInTheDocument();
    });

    // Advance from info sub-step 1 to input sub-step 2
    await user.click(screen.getByRole("button", { name: "Siguiente paso" }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Cuéntanos si ya interactuaste con el mensaje"
    );

    // Required input blocks advance with human validation message
    await user.click(screen.getByRole("button", { name: "Siguiente: qué hacer ahora" }));
    expect(
      screen.getByText("Elige una opción para preparar tu plan de acción.")
    ).toBeInTheDocument();

    // Select an option and reach Step 4
    const select = screen.getByLabelText(/¿Llegaste a abrir el enlace/i);
    await user.selectOptions(select, "Todavía no abrí el enlace ni compartí mi PIN");
    await user.click(screen.getByRole("button", { name: "Siguiente: qué hacer ahora" }));

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Qué hacer ahora");
    expect(screen.getByText(/Guía de prueba/i)).toBeInTheDocument();
    expect(
      screen.getByText("Todavía no abrí el enlace ni compartí mi PIN")
    ).toBeInTheDocument();
    await expectNoAxeViolations(container);
  });

  it("completes Aviso de paquete retenido end-to-end", async () => {
    const user = userEvent.setup();
    render(App);

    await user.click(screen.getByRole("button", { name: /Aviso de paquete retenido/i }));
    expect(screen.getByText("Revisar con cuidado")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Siguiente: explicación" }));
    await user.click(screen.getByRole("button", { name: "Siguiente paso" }));

    const select = screen.getByLabelText(/¿Esperabas algún paquete esta semana\?/i);
    await user.selectOptions(select, "No esperaba ningún paquete");
    await user.click(screen.getByRole("button", { name: "Siguiente: qué hacer ahora" }));

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Qué hacer ahora");
    expect(screen.getByText("No esperaba ningún paquete")).toBeInTheDocument();
  });

  it("completes Turno médico de prueba with Comp Correction #2 nuance and bilingual EN toggle", async () => {
    const user = userEvent.setup();
    render(App);

    await user.click(screen.getByRole("button", { name: /Turno médico de prueba/i }));

    // Comp Correction #2: keeps Trámite habitual AND shows official-channel nuance
    expect(screen.getByText("Trámite habitual")).toBeInTheDocument();
    expect(
      screen.getByText(
        "No encontramos señales de alerta en este mensaje. Si tienes dudas, verifica por un canal oficial."
      )
    ).toBeInTheDocument();

    // Switch to EN mid-flow and verify Comp Corrections #1 & #2 in English
    await user.click(screen.getByRole("button", { name: /^EN · English$/i }));
    expect(screen.getByText("Routine procedure")).toBeInTheDocument();
    expect(
      screen.getByText(
        "We did not find warning signs in this message. If you have any doubts, verify through an official channel."
      )
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Next: explanation" }));
    await user.click(screen.getByRole("button", { name: "Next step" }));

    // Required date validation
    await user.click(screen.getByRole("button", { name: "Next step" }));
    expect(screen.getByText("Please choose a date to continue.")).toBeInTheDocument();

    const dateInput = screen.getByLabelText(/^Appointment date$/i);
    await user.type(dateInput, "2026-12-22");
    await user.click(screen.getByRole("button", { name: "Next step" }));

    // Optional note step
    const noteInput = screen.getByLabelText(/Personal reminder/i);
    await user.type(noteInput, "Bring glasses");
    await user.click(screen.getByRole("button", { name: "Next: what to do now" }));

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("What to do now");
    expect(screen.getByText("2026-12-22")).toBeInTheDocument();
    expect(screen.getByText("Bring glasses")).toBeInTheDocument();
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

  it("selects and persists the voice speed 0.8x / 1x / 1.25x (RF-11)", async () => {
    const user = userEvent.setup();
    const { container } = render(App);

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

  it("analyzes pasted text locally and flows to action plan", async () => {
    const user = userEvent.setup();
    render(App);

    await user.click(screen.getByRole("button", { name: "Pegar texto" }));
    const textarea = screen.getByLabelText(/Pega aquí el texto/i);
    await user.type(
      textarea,
      "Urgente: cuenta bloqueada en 2 horas. Ingrese su clave en bit.ly/test"
    );
    await user.click(screen.getByRole("button", { name: "Revisar este texto" }));

    expect(screen.getByText("Riesgo alto")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Siguiente: explicación" })).toBeInTheDocument();
  });
});
