# Releasing to npm

## First release

npm requires the package to exist before a trusted publisher can be configured.
From a clean checkout of `main`, use an npm account with two-factor authentication
enabled to publish the first version manually:

```sh
pnpm install --frozen-lockfile
pnpm --filter starlight-theme-fluent test
cd packages/starlight-theme-fluent
pnpm pack --out starlight-theme-fluent.tgz
npm login --registry https://registry.npmjs.org
npm publish ./starlight-theme-fluent.tgz --access public --registry https://registry.npmjs.org
```

Remove the local tarball after publishing.

Once `publish-npm.yml` is on `main`, open the
[package settings on npm](https://www.npmjs.com/package/starlight-theme-fluent/access)
and add a [trusted publisher](https://docs.npmjs.com/trusted-publishers/):

| Field | Value |
| --- | --- |
| Provider | GitHub Actions |
| Organization or user | `stefanomerotta` |
| Repository | `starlight-theme-fluent` |
| Workflow filename | `publish-npm.yml` |
| Environment name | Leave blank |
| Allowed actions | Enable direct publishing (`npm publish`) |

Make the next release within two days of setting up the trusted publisher to
validate the connection. No npm token is needed in GitHub Actions.

## Subsequent releases

Bump `version` in `packages/starlight-theme-fluent/package.json` and merge the
change into `main`. If the version changed, the workflow runs the theme tests,
packs the theme, and creates a GitHub Release tagged `v<version>` at the triggering
commit, with generated release notes and the tarball attached. Only after the
GitHub Release succeeds does the workflow publish that same tarball to npm.
Each release needs a new version; npm does not allow overwriting a published one.

If GitHub publishing succeeds but npm publishing fails, fix the npm error and
select **Re-run failed jobs** in the workflow run to retry npm without recreating
the GitHub Release.
