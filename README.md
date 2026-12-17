# SneppX — Organization website

The canonical organization website for SneppX, published at [sneppx.github.io](https://sneppx.github.io/).

This repository is the root-domain site. It is separate from individual project documentation, including [SneppX-ALG documentation](https://sneppx.github.io/sneppx-alg/latest/).

## Project principles

- Publish only information that can be verified from public source repositories or approved organization material.
- Do not invent products, capabilities, people, customers, statistics, endorsements, or roadmap commitments.
- Treat each upstream repository as the source of truth for its implementation, releases, license, and current status.
- Keep the site static, fast, accessible, and maintainable.
- Prefer native browser capabilities and small scripts over unnecessary frameworks or runtime services.
- Never expose private repository names, metadata, source, or activity.

## Repository structure

The site is being built incrementally. The intended structure is:

```text
.
├── assets/          # Approved brand assets and site imagery
├── css/             # Site styles and design tokens
├── data/            # Reviewed public project catalog
├── js/              # Small browser-side interactions
├── projects/        # Project-specific overview pages
├── tests/           # Automated validation
├── index.html       # Organization homepage
└── README.md
```

Directories will be added when their contents are needed.

## Local preview

The site is static. Once the initial site files are present, serve the repository root with:

```sh
python -m http.server 8000
```

Then open <http://localhost:8000/>.

## Publishing

The intended host is GitHub Pages at the organization root domain. The repository currently remains private during development. GitHub Pages publication requires the repository and Pages configuration to support public access under the organization's GitHub plan and policy.

Deployment automation will be introduced only after the site has a validated build and test process.

## Content and contribution policy

Project content must be checked against the upstream README, source, documentation, releases, and license. Unverified details must be omitted or explicitly marked as unavailable. Changes should be small, reviewable, and accompanied by relevant tests.

## Brand assets

Use the official assets from [SneppX/Brandings](https://github.com/SneppX/Brandings). Follow its [brand guidelines](https://github.com/SneppX/Brandings/blob/main/BRAND_GUIDELINES.md) and check asset approval status before treating an asset as an approved mark.
