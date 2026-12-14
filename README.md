# Amanpreet Singh (`@amanpreet6656`) | Engineering Portfolio

Official portfolio of **Amanpreet Singh** (`amanpreet6656`), a software developer based in Sirsa, Haryana, India, and prospective applicant to the University of Aizu ICT Global Program. Built with semantic HTML5, modern CSS3 (Custom Properties, Grid, and Flexbox), and Vanilla ES6+ JavaScript without heavy SPA frameworks or bundler pipelines.

Live Site: https://amanpreet-singh.vercel.app/
GitHub: https://github.com/Amanpreet6656

---

## Architectural Highlights

### 1. Framework-Free Multi-Page Architecture
- Clean static multi-page structure (`index.html`, `work.html`, `system.html`, `contact.html`, `privacy.html`, `terms.html`) with zero virtual DOM or hydration overhead.
- Dark and light themes persisted locally via `localStorage` (`ThemeController`).
- Indian IT Act 2000 and DPDP Act 2023 compliant zero-collection legal pages (`privacy.html`, `terms.html`).

### 2. Custom Canvas Terrain & Motion Choreography
- **`KineticTerrainEngine` (`main.js`)**: Custom 3D parametric ribbon terrain projection rendered on HTML5 Canvas 2D with pointer ripple physics, theme-reactive palettes, and `IntersectionObserver` / `visibilitychange` lifecycle pausing.
- **`IntroPrologueEngine`, `SectionRevealEngine` & `PageLoadChoreography`**: Scroll-linked reveal choreography powered by GSAP, ScrollTrigger, and Anime.js with full `prefers-reduced-motion: reduce` support.

### 3. SEO, AEO & GEO Architecture
- **Knowledge Graph JSON-LD (`@graph`)**: Linked `Person` (`#person`), `Organization` (`#organization`), `WebSite` (`#website`), `ProfilePage`/`CollectionPage`/`TechArticle`/`ContactPage`, `SoftwareSourceCode`, `FAQPage`, `HowTo`, and `BreadcrumbList` schemas.
- **Geographic & Identity Metadata**: `geo.*` tags for Sirsa, Haryana, India, `rel="me"` verification to `https://github.com/Amanpreet6656`, Open Graph dimensions, and `SpeakableSpecification` selectors.
- **AI Discovery (`llmstxt.org`)**: Dedicated `llms.txt` and `llms-full.txt` context files alongside `sitemap.xml` (with image sitemap extension) and `robots.txt` explicitly welcoming major search and AI retrieval crawlers.

---

## Featured Public Repositories

- **[Infer-C](https://github.com/Amanpreet6656/Infer-C)**: Header-only ISO C++17 neural network inference library (`i-k-j` GEMM with 4-way K-unrolling, validated `INFC` binary weights, ASan/UBSan CI).
- **[Nihongo Syntax Matrix](https://github.com/Amanpreet6656/Nihongo-syntax-matrix)**: Rule-based Japanese verb conjugation, *onbin* phonology, Hepburn romaji, and calendar grammar explorer.
- **[Smart Kanji Analyzer](https://github.com/Amanpreet6656/smart-kanji-analyzer)**: Client-side Unicode kanji extractor backed by `kanjiapi.dev`, local caching, and JLPT flashcards.
- **[Japan Seismic & Weather Dashboard](https://github.com/Amanpreet6656/Japan-seismic-weather-dashboard)**: Real-time USGS GeoJSON, Open-Meteo `jma_seamless`, Wolfx EEW, Midorikawa (1999) Shindo, MOE WBGT, and Leaflet GIS mapping.
- **[BuildLedger Pro](https://github.com/Amanpreet6656/BuildLedger-Pro)**: Bilingual (English/Hindi) offline-capable construction payroll tracker persisted in `localStorage` with RFC 4180 CSV export.

---

## Local Development

```bash
git clone https://github.com/Amanpreet6656/My-Portfolio.git
cd My-Portfolio
python -m http.server 8000
```

---

## License

Copyright (c) 2026 Amanpreet Singh. All rights reserved. Source code is provided for portfolio, demonstration, and academic/technical review purposes only. See [LICENSE](LICENSE) and [terms.html](terms.html) for details.
