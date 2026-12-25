# Basicrum WordPress Plugin

![Basicrum](wordpress-org-assets/banner-1544x500.png)

Basicrum is a privacy-first Real User Monitoring integration for WordPress. It loads the bundled Boomerang library, tags WordPress and WooCommerce page types, and sends performance beacons to a configured hosted or self-hosted Basicrum collector.

## Plugin preview

| Monitoring and privacy settings | Automatic consent tool connection |
| --- | --- |
| [![Basicrum monitoring and privacy settings](wordpress-org-assets/screenshot-1.png)](wordpress-org-assets/screenshot-1.png) | [![Basicrum automatic consent tool connection](wordpress-org-assets/screenshot-2.png)](wordpress-org-assets/screenshot-2.png) |

The plugin source lives in [`plugins/basicrum/`](plugins/basicrum/). Release tooling packages it under the assigned WordPress.org directory slug `basicrum-real-user-monitoring`; do not zip the source directory directly.

## Privacy

- New installations require an external consent decision before monitoring by default.
- Immediate monitoring remains an explicit administrator choice.
- Query-string redaction is available but disabled by default.
- When monitoring runs, Boomerang requests User-Agent Client Hints by default. Supported browsers may supply CPU architecture (`ua.arch`), device model (`ua.model`), and operating system version (`ua.pltv`).
- Basicrum contributes editable disclosure text to the WordPress Privacy Policy Guide.
- Basicrum does not display a consent popup, choose a legal basis, or make a site compliant by itself.

The complete webmaster-facing behavior and consent instructions live in the [WordPress plugin readme](plugins/basicrum/readme.txt). Privacy review evidence and unresolved decisions are tracked under [`docs/audits/`](docs/audits/).

## Repository layout

| Path | Purpose |
| --- | --- |
| [`plugins/basicrum/`](plugins/basicrum/) | Plugin source packaged under the WordPress.org slug |
| [`tools/`](tools/) | Setup, test, and release scripts |
| [`docker/`](docker/) | Local WordPress and WooCommerce environments |
| [`tests/javascript/`](tests/javascript/) | Browser tests for loaders, consent adapters, and settings |
| [`examples/integrations/`](examples/integrations/) | Consent-tool integration examples |
| [`docs/audits/`](docs/audits/) | Privacy and operator-experience audit records |
| [`docs/acknowledgments.md`](docs/acknowledgments.md) | External ideas and references that informed the implementation |
| [`wordpress-org-assets/`](wordpress-org-assets/) | WordPress.org directory artwork |
| [`.agents/skills/`](.agents/skills/) | Repeatable Basicrum development workflows for coding agents |

## Quick start

Docker, Docker Compose, and Make are required. From the repository root:

```bash
cp .env.example .env
make up
```

WordPress is available at <http://localhost:9080/>. The local administrator credentials are `admin` / `basicrum-dev-password`. Use `make down` to stop the stack without deleting its data, or `make clean` to reset it.

Run `make help` for every available command. Common checks are:

```bash
make lint
make analyse
make unit
make js-test
make package-smoke
```

See [AGENTS.md](AGENTS.md) for repository invariants, the complete check suite, and the project-specific skills used to change privacy, settings, consent, page-type detection, CI, and releases.

## Boomerang and shared loaders

WordPress bundles Boomerang `1.850.60+basicrum.4` and adapts both v16 loaders from
[Basicrum Magento 2 0.1.3](https://github.com/basicrum/basicrum-magento-2/releases/tag/0.1.3).
The plugin sets `window.basicrumBoomerangConfig` before the loader runs.
Custom scripts must use the same lowercase `basicrum` prefix. Purge cached
HTML and scripts together after upgrading.

The consent wrapper contains the standard loader unchanged. When a visitor
withdraws consent after loading starts, the wrapper sets
`window.basicrumConsentWithdrawn` to prevent a pending iframe fallback or
delayed beacon from running.

Make shared changes in Magento 2. Copy both readable loaders from the same
release under `view/frontend/web/js/loaders/`, check the withdrawal flag
against the inline configuration in `Assets.php` and run `npm run minify:loaders`
here. Run `make js-test` to verify that the wrapped loader matches the
standard loader byte for byte, check minification and test both readable
and minified variants.

## Releases

Write the GitHub release body in `docs/releases/vX.Y.Z.md` alongside the version change. See [v0.0.10](docs/releases/v0.0.10.md) for an example. Keep the shorter WordPress.org changelog and any upgrade notice in [the plugin readme](plugins/basicrum/readme.txt). Run `make conventions` to check the version and confirm the matching notes exist.

`make package` creates `release/basicrum-real-user-monitoring.zip` and its SHA-256 checksum from a temporary production Composer install. `make package-smoke` installs that ZIP into clean WordPress and checks activation, the administration page, frontend loading, and PHP logs.

The plugin header version, `BASICRUM_VERSION`, WordPress `Stable tag`, top changelog version, and `v<version>` release tag must match.

To publish a stable release, push its version tag after the required checks pass:

```bash
git tag -a vX.Y.Z -m "Basicrum vX.Y.Z"
git push origin vX.Y.Z
```

The tag workflow verifies the version, runs the release tests, builds and smoke-tests the installable ZIP, then creates the GitHub release. It uses the matching Markdown file, adds the release commit and verified ZIP checksum, and attaches `basicrum-real-user-monitoring.zip` and `basicrum-real-user-monitoring.zip.sha256`. Do not create the GitHub release or upload the ZIP manually.

## Contributing and security

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Report suspected vulnerabilities privately according to [SECURITY.md](SECURITY.md), not through a public issue.

Basicrum-owned code is available under the [GNU General Public License version 2 or later](LICENSE). Bundled third-party software retains its upstream license; see the plugin's [third-party notices](plugins/basicrum/THIRD-PARTY-NOTICES.txt).

## Contributors

Thank you to everyone who contributes to Basicrum. This grid is generated from GitHub's contributor data.

[![Basicrum contributors](https://contrib.rocks/image?repo=basicrum/basicrum-wordpress)](https://github.com/basicrum/basicrum-wordpress/graphs/contributors)
