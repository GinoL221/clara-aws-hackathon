import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  document.documentElement.removeAttribute("data-theme");
  document.documentElement.setAttribute("data-font-scale", "0");
  document.documentElement.lang = "es";
  vi.restoreAllMocks();
});
