import starlight from '@astrojs/starlight'
import { defineConfig } from 'astro/config'
import starlightFluent from 'starlight-fluent'

export default defineConfig({
  integrations: [
    starlight({
      editLink: {
        baseUrl: 'https://github.com/stefanomerotta/starlight-fluent/edit/main/docs/',
      },
      plugins: [starlightFluent()],
      sidebar: [
        {
          label: 'Start Here',
          items: ['getting-started', 'customization'],
        },
        { label: 'Examples', items: [{ autogenerate: { directory: 'examples' } }] },
      ],
      social: [
        { href: 'https://github.com/stefanomerotta/starlight-fluent', icon: 'github', label: 'GitHub' },
      ],
      title: 'starlight-fluent',
    }),
  ],
})
