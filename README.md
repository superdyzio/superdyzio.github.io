# superdyzio.dev

Personal website and blog built with Astro, Tailwind CSS, and Markdown content collections.

## Adding a blog post

Create a Markdown file in `src/content/blog/en/` or `src/content/blog/pl/` with this frontmatter:

```yaml
---
postSlug: my-new-post
lang: en
title: My New Post Title
description: Short summary for the index page
publishedAt: 2026-01-28
draft: false
---
```

Add the translated post in the other locale directory with the same `postSlug`. Drafts are included in development and excluded from production builds.

## Deployment

The site is automatically deployed to GitHub Pages via GitHub Actions whenever you push to the `main` branch.

## Tech Stack

- **Framework**: Astro 5 (static site generation)
- **Styling**: Tailwind CSS
- **Content**: Markdown + Astro Content Collections
- **Deployment**: GitHub Actions
