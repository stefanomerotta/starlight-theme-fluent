import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";
import starlightFluent from "starlight-fluent";

export default defineConfig({
  integrations: [
    starlight({
      editLink: {
        baseUrl: "https://github.com/stefanomerotta/starlight-theme-fluent/edit/main/docs/"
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
      title: "Starlight Fluent"
    })
  ]
});
