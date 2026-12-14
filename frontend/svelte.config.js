import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";

export default {
  // Component styles are plain CSS; Svelte compiles them without a second Vite preprocessing pass.
  preprocess: vitePreprocess({ script: true, style: false })
};
