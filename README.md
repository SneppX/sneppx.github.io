# SneppX — Organization website

The canonical organization website for SneppX, published at <https://sneppx.github.io/>.

This repository is the central entry point for the public SneppX ecosystem. It provides a searchable directory of public organization repositories, evidence-based project and resource profiles, and links to project-owned documentation, releases, and contribution guidance. It is separate from individual project documentation.

## Content policy

- Include every public SneppX organization repository in the catalog, including this website repository itself.
- Never expose private repository names, metadata, source, or activity.
- Base project descriptions and usage guidance on public source repositories, READMEs, documentation, tests, and release records.
- Distinguish software projects from organization resources.
- Mark experimental or incomplete functionality accurately.
- Do not invent products, capabilities, people, customers, statistics, endorsements, or roadmap commitments.
- Treat each upstream repository as authoritative for its implementation, releases, license, and current status.
- Use only approved brand assets. The Brandings repository currently has no approved organization logo or favicon; this site therefore uses a text wordmark and no custom favicon.

## Architecture

The site is intentionally static and dependency-light:

- HTML pages provide the homepage, public directory, project profiles, resource profiles, and organization information.
- Custom CSS and small browser-side JavaScript provide the design system, theme selection, navigation, directory search, and filtering.
- `data/repositories.json` is the reviewed public repository catalog. CI compares it against the live public organization repository inventory and fails when a public repository is missing, stale, duplicated, or malformed.
- No database, backend service, framework runtime, or per-visitor GitHub API request.
- GitHub Pages provides public hosting.

The directory currently contains seven public organization repositories: three software projects and four organization resources. The inventory is reviewed against GitHub's public organization repository list and source documentation.

## Repository layout

```text
.
├── css/             # Site styles and design tokens
├── data/            # Reviewed public repository catalog
├── js/              # Small browser-side interactions
├── projects/        # Software project profiles
├── resources/       # Organization resource profiles
├── tests/           # Dependency-free Node.js validation
├── index.html       # Organization homepage
├── projects.html    # Searchable public repository directory
├── about.html       # Organization overview
├── documentation.html
├── contributing.html
├── contact.html
├── technology.html
└── updates.html
```

## Local preview

From the repository root:

```sh
python -m http.server 8000
```

Then open <http://localhost:8000/>.

## Validation

The root website uses dependency-free Node.js tests:

```sh
node --test tests/*.test.js
```

The Site validation workflow runs these tests and verifies public repository catalog coverage on pushes and pull requests to `main`. It uses Node.js built-ins and the GitHub REST API; no additional package dependency is required. GitHub Pages separately builds and deploys the static website.

## Publishing

The public site is hosted at <https://sneppx.github.io/> through GitHub Pages. The root website and each project's documentation deployment are independent; a failure in one project site should not change another project's release or documentation configuration.

## Brand assets

Use the official source of truth at [SneppX/Brandings](https://github.com/SneppX/Brandings). Follow its [brand guidelines](https://github.com/SneppX/Brandings/blob/main/BRAND_GUIDELINES.md) and check [ASSET_CATALOG.md](https://github.com/SneppX/Brandings/blob/main/ASSET_CATALOG.md) before treating an asset as approved.
