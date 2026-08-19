# Glam AI — Virtual Try-On (PRD)

## Original Problem Statement
Landing page "Glam AI": Get Started → choose category (Makeup, Jewellery, Clothing) → upload user photo or live capture → upload 1–5 product photos → AI try-on result → AI recommended similar products with links & price comparison across Meesho / Nykaa / Amazon.

## User Choices
- Try-on engine: Gemini Nano Banana (gemini-3.1-flash-image-preview) via Emergent LLM key
- Recommendations: realistic MOCK product data with links & prices
- Categories: Makeup, Jewellery, Clothing
- Auth: none (open to everyone)
- Design: Bright & playful, Awwwards-level (framer-motion + lenis)

## Architecture
- Frontend: React (CRA/craco), framer-motion, lenis, react-fast-marquee, react-webcam, react-dropzone, sonner, tailwind.
  - `src/pages/Home.jsx` — landing (hero masked reveal, marquee, tetris category grid, 4-step manifesto, footer)
  - `src/components/TryOnFlow.jsx` — full-screen 3-step wizard (photo → products → result+recs)
- Backend: FastAPI + MongoDB (motor)
  - `POST /api/tryon` — takes category + user_image + 1–5 product_images (base64); calls Gemini Nano Banana; returns result image (data URL) + recommendations
  - `GET /api/recommendations/{category}` — mock catalog
  - Catalog with per-retailer prices/MRP/links (Meesho, Nykaa, Amazon)

## Implemented (2026-06)
- End-to-end virtual try-on with real Gemini image generation (verified: makeup applied to face)
- Category selection, photo upload + live webcam capture, 1–5 product upload with validation
- Result view with download + retry, AI recommendation grid with price comparison + "BEST" badge + external buy links
- Award-level bright/playful UI with smooth scroll, kinetic hero, marquee, micro-interactions

## Notes / Mocked
- Product recommendations, prices and retailer links are SAMPLE/MOCK data (search-result deep links), not live scraped prices.

## Backlog
- P1: Persist try-on history/gallery; share result
- P2: Real product matching via retailer APIs; more categories (footwear, hair)
- P2: Multiple result variations per generation
