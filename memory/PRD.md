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
- AI skin-tone analysis (label/undertone/description) + per-product skin-tone match % with reason
- AI auto-detects product subcategory (e.g. lipstick) shown as a chip
- LIVE prices via SerpApi Google Shopping: real retailer offers (Nykaa/Amazon/Myntra/Purplle…), cheapest tagged BEST, "Live price" badge; graceful fallback to estimated prices if key/lookup unavailable
- Retailer alias normalization + bogus-MRP filtering
- Award-level bright/playful UI with smooth scroll, kinetic hero, marquee, micro-interactions

## Integrations / Keys
- EMERGENT_LLM_KEY (Gemini image + vision)
- SERPAPI_KEY (live Google Shopping prices) — in backend/.env

## Notes
- SerpApi free tier is limited; each try-on consumes 1 search per uploaded product.
- Product links may be Google Shopping redirect URLs (aggregates all sellers).

## Backlog
- P1: Persist try-on history/gallery; share result
- P2: Real product matching via retailer APIs; more categories (footwear, hair)
- P2: Multiple result variations per generation
