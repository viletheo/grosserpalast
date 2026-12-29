import { defineConfig, type Plugin } from "vite";

const styledPage = (): Plugin => ({
  name: "styled-page",
  enforce: "post",
  transformIndexHtml: {
    order: "post",
    handler: (html, { bundle }) =>
      Object.values(bundle ?? {}).reduce((page, own) => {
        if (own.type !== "asset" || !own.fileName.endsWith(".css")) return page;
        const link = new RegExp(`\\s*<link rel="stylesheet"[^>]*href="[^"]*${own.fileName}"[^>]*>`);
        if (!link.test(page)) return page;
        delete bundle?.[own.fileName];
        return page.replace(link, () => `\n    <style>${String(own.source)}</style>`);
      }, html),
  },
});

export default defineConfig({
  plugins: [styledPage()],
  build: {
    rolldownOptions: {
      onwarn(warning, defaultHandler) {
        if (warning.code === "MODULE_LEVEL_DIRECTIVE") return;
        defaultHandler(warning);
      },
    },
  },
});
