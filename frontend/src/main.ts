import { mount } from "svelte";
// Self-hosted Latin subsets: no third-party font requests at runtime.
import "@fontsource/noto-sans/latin-400.css";
import "@fontsource/noto-sans/latin-500.css";
import "@fontsource/noto-sans/latin-700.css";
import "@fontsource/noto-sans/latin-800.css";
import "@fontsource/noto-serif/latin-700.css";
import "@fontsource/noto-serif/latin-700-italic.css";
import "./styles/tokens.css";
import "./styles/global.css";
import "./styles/print.css";
import App from "./App.svelte";

const target = document.getElementById("root");
if (!target) {
  throw new Error("Root element #root not found");
}

mount(App, { target });
