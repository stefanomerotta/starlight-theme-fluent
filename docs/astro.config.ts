import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";
import starlightFluent from "starlight-fluent";

export default defineConfig({
  integrations: [
    {
      name: "docs-base-path",
      hooks: {
        "astro:config:setup"({ config }) {
          const base = config.base.replace(/\/$/, "");
          if (!base) return;

          const { processor } = config.markdown;
          if (processor.name !== "satteri") {
            throw new Error("Docs base-path rewriting requires the Satteri Markdown processor.");
          }

          function prefixUrl<T extends { url: string }>(node: Readonly<T>) {
            const { url } = node;
            if (!url.startsWith("/") || url.startsWith("//") || url === base || url.startsWith(`${base}/`)) return;
            return { ...node, url: `${base}${url}` };
          }

          const options = processor.options as { mdastPlugins?: unknown[] };
          (options.mdastPlugins ??= []).push(() => ({
            name: "docs-base-path",
            link: prefixUrl,
            image: prefixUrl,
            definition: prefixUrl
          }));
        }
      }
    },
    starlight({
      editLink: {
        baseUrl: "https://github.com/stefanomerotta/starlight-theme-fluent/edit/main/docs/"
      },
      logo: {
        src: "./src/assets/fluent-logo.svg"
      },
      plugins: [starlightFluent()],
      sidebar: [
        {
          label: "Start Here",
          items: ["start-here/getting-started", "start-here/customization"]
        },
        {
          label: "Customizations",
          items: [
            "customizations/tables",
            "customizations/images",
            "customizations/code-blocks",
            "customizations/panel-resize",
            "customizations/sidebar-filter",
            "customizations/settings-panel",
            "customizations/configuration-options",
            "customizations/presets"
          ]
        },
        {
          label: "Extensions",
          items: ["extensions/toggle", "extensions/popover"]
        },
        { label: "Examples", items: [{ autogenerate: { directory: "examples" } }] }
      ],
      social: [{ href: "https://github.com/stefanomerotta/starlight-theme-fluent", icon: "github", label: "GitHub" }],
      title: "Starlight Fluent",
      favicon: "/favicon.svg"
    })
  ]
});
