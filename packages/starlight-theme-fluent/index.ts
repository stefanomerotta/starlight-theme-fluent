import type { StarlightPlugin } from "@astrojs/starlight/types";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createPanelWidthsHeadScript } from "./components/sash/sash.ts";
import { sashProperties } from "./components/sash/sashProperties.ts";
import { createFluentTablePlugin } from "./plugins/tablePlugin.ts";
import { createFluentImagePlugin } from "./plugins/imagePlugin.ts";
import { createSassEntrypoint, resolveThemeOptions, type ThemeOptions } from "./pluginConfig.ts";
import { defaultTranslate, translations, type Translate } from "./translations.ts";

export default function starlightFluent(options: ThemeOptions = {}): StarlightPlugin {
  return {
    name: "starlight-fluent",
    hooks: {
      "i18n:setup"({ injectTranslations }) {
        injectTranslations(translations);
      },
      "config:setup"({ config, updateConfig, addIntegration, useTranslations, absolutePathToLang }) {
        const themeOptions = resolveThemeOptions(options);

        const translate = ({ fileURL }: { fileURL?: URL }): Translate =>
          fileURL
            ? (useTranslations(absolutePathToLang(fileURLToPath(fileURL))) as unknown as Translate)
            : defaultTranslate;

        addIntegration({
          name: "starlight-fluent-styles",
          hooks: {
            "astro:config:setup"({ createCodegenDir, addMiddleware }) {
              const codegenDir = createCodegenDir();
              const entrypoint = fileURLToPath(new URL("fluent.scss", codegenDir));
              const middleware = fileURLToPath(new URL("plugin-config.middleware.mjs", codegenDir));
              writeFileSync(entrypoint, createSassEntrypoint(entrypoint, themeOptions), "utf8");
              writeFileSync(
                middleware,
                `const config = ${JSON.stringify(themeOptions)};\nexport function onRequest(context, next) {\n  context.locals.starlightFluent = config;\n  return next();\n}\n`,
                "utf8"
              );
              addMiddleware({ entrypoint: middleware, order: "pre" });
            }
          }
        });

        const markdownPlugins = [
          themeOptions.features.enhancedTables &&
            ((context: { fileURL?: URL }) => createFluentTablePlugin(translate(context))),
          themeOptions.features.enhancedImages &&
            ((context: { fileURL?: URL }) => createFluentImagePlugin(translate(context)))
        ].filter((plugin) => plugin !== false);

        if (markdownPlugins.length > 0) {
          addIntegration({
            name: "starlight-fluent-tables",
            hooks: {
              "astro:config:setup"({ config: astroConfig, logger }) {
                const processor = astroConfig.markdown.processor;

                if (processor.name !== "satteri") {
                  const enhancements = [
                    themeOptions.features.enhancedTables && "table",
                    themeOptions.features.enhancedImages && "image"
                  ]
                    .filter(Boolean)
                    .join(" and ");
                  logger.warn(
                    `Fluent ${enhancements} enhancements require Astro’s Sätteri Markdown processor; skipping Markdown plugins.`
                  );
                  return;
                }

                const options = processor.options as { hastPlugins?: unknown[] };
                options.hastPlugins ??= [];

                for (const plugin of markdownPlugins) {
                  if (!options.hastPlugins.includes(plugin)) options.hastPlugins.push(plugin);
                }
              }
            }
          });
        }

        const components = {
          PageFrame: fileURLToPath(new URL("./components/PageFrame.astro", import.meta.url)),
          Header: fileURLToPath(new URL("./components/header/Header.astro", import.meta.url)),
          Sidebar: fileURLToPath(new URL("./components/Sidebar.astro", import.meta.url)),
          ThemeSelect: fileURLToPath(new URL("./components/ThemeSelect.astro", import.meta.url)),
          ...config.components
        };

        if (themeOptions.features.resizablePanels && !config.components?.PageFrame) {
          addIntegration({
            name: "starlight-fluent-panel-widths",
            hooks: {
              "astro:config:setup"({ injectScript }) {
                injectScript("head-inline", createPanelWidthsHeadScript(Object.values(sashProperties)));
              }
            }
          });
        }

        const userExpressiveCode = typeof config.expressiveCode === "object" ? config.expressiveCode : {};
        const expressiveCode =
          config.expressiveCode === false
            ? false
            : {
                ...userExpressiveCode,
                themes: userExpressiveCode.themes ?? ["github-dark", "github-light"],
                styleOverrides: {
                  ...userExpressiveCode.styleOverrides,
                  frames: {
                    terminalIcon: `url("data:image/svg+xml,${encodeURIComponent(
                      readFileSync(new URL("./assets/terminal-icon.svg", import.meta.url), "utf8")
                    )}")`,
                    ...userExpressiveCode.styleOverrides?.frames
                  }
                }
              };

        updateConfig({
          components,
          expressiveCode,
          customCss: [...(config.customCss ?? []), "./.astro/integrations/starlight-fluent-styles/fluent.scss"]
        });
      }
    }
  };
}
