from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import base64
import uuid
import json
import re
import hashlib
import asyncio
import requests
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
from datetime import datetime, timezone

from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')
SERPAPI_KEY = os.environ.get('SERPAPI_KEY')
PREFERRED_RETAILERS = ["nykaa", "amazon", "meesho", "myntra", "purplle", "flipkart", "ajio", "tira", "nykaafashion"]

RETAILER_ALIASES = {
    "nykaa": "Nykaa", "amazon": "Amazon", "meesho": "Meesho", "myntra": "Myntra",
    "purplle": "Purplle", "flipkart": "Flipkart", "ajio": "AJIO", "tira": "Tira",
    "shoppers stop": "Shoppers Stop", "zepto": "Zepto", "blinkit": "Blinkit",
    "tata cliq": "Tata CLiQ", "sephora": "Sephora",
}


def _canonical_retailer(source: str) -> str:
    s = (source or "").lower()
    for key, name in RETAILER_ALIASES.items():
        if key in s:
            return name
    return source or "Store"

app = FastAPI()
api_router = APIRouter(prefix="/api")

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')


# ---------------- Recommendation catalog (mock) ----------------
CATALOG = {
    "makeup": [
        {"title": "Matte Velvet Lipstick — Rouge", "image": "https://images.unsplash.com/photo-1542452255191-c85a98f2c5d1?crop=entropy&cs=srgb&fm=jpg&q=85&w=600", "prices": [{"retailer": "Nykaa", "price": 799, "mrp": 1200, "url": "https://www.nykaa.com/search/result/?q=matte+velvet+lipstick"}, {"retailer": "Amazon", "price": 849, "mrp": 1200, "url": "https://www.amazon.in/s?k=matte+velvet+lipstick"}, {"retailer": "Meesho", "price": 649, "mrp": 999, "url": "https://www.meesho.com/search?q=matte%20lipstick"}], "rating": 4.5},
        {"title": "Liquid Lip Stain — Cherry", "image": "https://images.unsplash.com/photo-1626895872564-b691b6877b83?crop=entropy&cs=srgb&fm=jpg&q=85&w=600", "prices": [{"retailer": "Nykaa", "price": 599, "mrp": 899, "url": "https://www.nykaa.com/search/result/?q=liquid+lip+stain"}, {"retailer": "Amazon", "price": 629, "mrp": 899, "url": "https://www.amazon.in/s?k=liquid+lip+stain"}, {"retailer": "Meesho", "price": 449, "mrp": 799, "url": "https://www.meesho.com/search?q=lip%20stain"}], "rating": 4.3},
        {"title": "Creamy Bullet Lipstick — Coral", "image": "https://images.unsplash.com/photo-1586495777744-4413f21062fa?crop=entropy&cs=srgb&fm=jpg&q=85&w=600", "prices": [{"retailer": "Nykaa", "price": 950, "mrp": 1400, "url": "https://www.nykaa.com/search/result/?q=creamy+lipstick"}, {"retailer": "Amazon", "price": 899, "mrp": 1400, "url": "https://www.amazon.in/s?k=creamy+lipstick"}, {"retailer": "Meesho", "price": 720, "mrp": 1100, "url": "https://www.meesho.com/search?q=lipstick"}], "rating": 4.6},
        {"title": "Long-Wear Lip Color — Berry", "image": "https://images.unsplash.com/photo-1625093742435-6fa192b6fb10?crop=entropy&cs=srgb&fm=jpg&q=85&w=600", "prices": [{"retailer": "Nykaa", "price": 699, "mrp": 999, "url": "https://www.nykaa.com/search/result/?q=long+wear+lipstick"}, {"retailer": "Amazon", "price": 749, "mrp": 999, "url": "https://www.amazon.in/s?k=long+wear+lipstick"}, {"retailer": "Meesho", "price": 549, "mrp": 899, "url": "https://www.meesho.com/search?q=long%20wear%20lipstick"}], "rating": 4.2},
    ],
    "jewellery": [
        {"title": "Antique Gold Temple Necklace", "image": "https://images.unsplash.com/photo-1601121141418-c1caa10a2a0b?crop=entropy&cs=srgb&fm=jpg&q=85&w=600", "prices": [{"retailer": "Meesho", "price": 1299, "mrp": 2499, "url": "https://www.meesho.com/search?q=gold%20temple%20necklace"}, {"retailer": "Amazon", "price": 1699, "mrp": 2999, "url": "https://www.amazon.in/s?k=gold+temple+necklace"}, {"retailer": "Nykaa", "price": 1899, "mrp": 2999, "url": "https://www.nykaa.com/search/result/?q=gold+necklace"}], "rating": 4.4},
        {"title": "Kundan Choker Set", "image": "https://images.unsplash.com/photo-1601121141461-9d6647bca1ed?crop=entropy&cs=srgb&fm=jpg&q=85&w=600", "prices": [{"retailer": "Meesho", "price": 899, "mrp": 1999, "url": "https://www.meesho.com/search?q=kundan%20choker"}, {"retailer": "Amazon", "price": 1249, "mrp": 2199, "url": "https://www.amazon.in/s?k=kundan+choker+set"}, {"retailer": "Nykaa", "price": 1399, "mrp": 2199, "url": "https://www.nykaa.com/search/result/?q=kundan+choker"}], "rating": 4.5},
        {"title": "Gold Layered Chain", "image": "https://images.unsplash.com/photo-1651160670627-2896ddf7822f?crop=entropy&cs=srgb&fm=jpg&q=85&w=600", "prices": [{"retailer": "Meesho", "price": 649, "mrp": 1299, "url": "https://www.meesho.com/search?q=layered%20gold%20chain"}, {"retailer": "Amazon", "price": 799, "mrp": 1499, "url": "https://www.amazon.in/s?k=layered+gold+chain"}, {"retailer": "Nykaa", "price": 899, "mrp": 1499, "url": "https://www.nykaa.com/search/result/?q=gold+chain"}], "rating": 4.1},
        {"title": "Beaded Statement Necklace", "image": "https://images.pexels.com/photos/37485313/pexels-photo-37485313.jpeg?auto=compress&cs=tinysrgb&w=600", "prices": [{"retailer": "Meesho", "price": 499, "mrp": 999, "url": "https://www.meesho.com/search?q=beaded%20necklace"}, {"retailer": "Amazon", "price": 649, "mrp": 1199, "url": "https://www.amazon.in/s?k=beaded+statement+necklace"}, {"retailer": "Nykaa", "price": 749, "mrp": 1199, "url": "https://www.nykaa.com/search/result/?q=statement+necklace"}], "rating": 4.3},
    ],
    "clothing": [
        {"title": "Casual Layered Outfit Set", "image": "https://images.pexels.com/photos/8408556/pexels-photo-8408556.jpeg?auto=compress&cs=tinysrgb&w=600", "prices": [{"retailer": "Meesho", "price": 899, "mrp": 1999, "url": "https://www.meesho.com/search?q=casual%20outfit%20set"}, {"retailer": "Amazon", "price": 1199, "mrp": 2299, "url": "https://www.amazon.in/s?k=casual+outfit+set"}, {"retailer": "Nykaa", "price": 1399, "mrp": 2299, "url": "https://www.nykaafashion.com/search?q=outfit+set"}], "rating": 4.2},
        {"title": "Light Blue Striped Dress", "image": "https://images.pexels.com/photos/4428388/pexels-photo-4428388.jpeg?auto=compress&cs=tinysrgb&w=600", "prices": [{"retailer": "Meesho", "price": 749, "mrp": 1599, "url": "https://www.meesho.com/search?q=striped%20dress"}, {"retailer": "Amazon", "price": 999, "mrp": 1899, "url": "https://www.amazon.in/s?k=striped+dress"}, {"retailer": "Nykaa", "price": 1149, "mrp": 1899, "url": "https://www.nykaafashion.com/search?q=striped+dress"}], "rating": 4.4},
        {"title": "Knit Sweater & Trouser Combo", "image": "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?crop=entropy&cs=srgb&fm=jpg&q=85&w=600", "prices": [{"retailer": "Meesho", "price": 1099, "mrp": 2299, "url": "https://www.meesho.com/search?q=knit%20sweater%20combo"}, {"retailer": "Amazon", "price": 1499, "mrp": 2699, "url": "https://www.amazon.in/s?k=knit+sweater+combo"}, {"retailer": "Nykaa", "price": 1699, "mrp": 2699, "url": "https://www.nykaafashion.com/search?q=sweater"}], "rating": 4.5},
        {"title": "White Tee & Boots Look", "image": "https://images.unsplash.com/photo-1467043237213-65f2da53396f?crop=entropy&cs=srgb&fm=jpg&q=85&w=600", "prices": [{"retailer": "Meesho", "price": 599, "mrp": 1299, "url": "https://www.meesho.com/search?q=white%20tee%20outfit"}, {"retailer": "Amazon", "price": 849, "mrp": 1599, "url": "https://www.amazon.in/s?k=white+tee+outfit"}, {"retailer": "Nykaa", "price": 949, "mrp": 1599, "url": "https://www.nykaafashion.com/search?q=t-shirt"}], "rating": 4.0},
    ],
}

CATEGORY_PROMPTS = {
    "makeup": "You are a professional beauty retoucher. The FIRST image is a real photo of a person. The following image(s) are makeup products (lipstick, eyeshadow, etc.). Create a photorealistic result where the makeup shades from the product images are naturally applied to the person's face — keep their identity, facial features, skin texture, lighting and pose EXACTLY the same. Only change the makeup. Output a single high-resolution realistic image.",
    "jewellery": "You are a professional fashion retoucher. The FIRST image is a real photo of a person. The following image(s) are jewellery pieces (necklace, earrings, etc.). Create a photorealistic result where the jewellery is naturally worn by the person, matching their pose, neckline and lighting. Keep the person's identity, face and background EXACTLY the same. Output a single high-resolution realistic image.",
    "clothing": "You are a professional virtual fashion stylist. The FIRST image is a real photo of a person. The following image(s) are clothing items. Create a photorealistic result where the person is wearing the clothing from the product images, matching their body, pose and the scene's lighting. Keep the person's identity, face and background EXACTLY the same. Output a single high-resolution realistic image.",
}

ANALYSIS_PROMPT = """You are a professional beauty & fashion AI stylist. The FIRST image is a photo of a person. The remaining {n} image(s) are products the user wants to try on (category: {category}).

Analyse the person's skin tone and how well EACH product suits them.
Return ONLY compact valid JSON (no markdown, no code fences) with EXACTLY this schema:
{{
  "skin_tone": {{"label": "<one of: Fair, Light, Medium, Tan, Deep>", "undertone": "<warm|cool|neutral>", "description": "<one short friendly sentence about their complexion>"}},
  "products": [
    {{"name": "<specific searchable product name, 3-6 words, e.g. 'Matte Red Lipstick'>", "type": "<lipstick|eyeshadow|necklace|earrings|dress|top|...>", "color": "<dominant colour>", "match_percentage": <integer 55-99: how well this product's colour suits THIS person's skin tone/undertone>, "reason": "<one short sentence why it suits or not>"}}
  ]
}}
The "products" array MUST contain EXACTLY {n} item(s), in the SAME order as the product images."""


def _parse_json(text: str):
    if not text:
        raise ValueError("empty analysis text")
    t = text.strip()
    t = re.sub(r"^```(?:json)?", "", t).strip()
    t = re.sub(r"```$", "", t).strip()
    start, end = t.find("{"), t.rfind("}")
    if start != -1 and end != -1:
        t = t[start:end + 1]
    return json.loads(t)


def _build_prices(name: str, category: str):
    seed = int(hashlib.md5(f"{name}|{category}".encode()).hexdigest(), 16)
    base = 349 + (seed % 1651)  # ~349 - 2000
    q = name.replace(" ", "+")
    q_sp = name.replace(" ", "%20")
    nykaa = (
        f"https://www.nykaafashion.com/search?q={q}"
        if category in ("clothing", "jewellery")
        else f"https://www.nykaa.com/search/result/?q={q}"
    )
    urls = {
        "Meesho": f"https://www.meesho.com/search?q={q_sp}",
        "Nykaa": nykaa,
        "Amazon": f"https://www.amazon.in/s?k={q}",
    }
    prices = []
    for i, r in enumerate(["Meesho", "Nykaa", "Amazon"]):
        delta = ((seed >> (i * 5)) % 500) - 180  # -180 .. 319
        price = max(199, base + delta)
        mrp = int(price * (1.35 + ((seed >> (i * 3)) % 40) / 100))
        prices.append({"retailer": r, "price": price, "mrp": mrp, "url": urls[r]})
    return prices


def _serpapi_shopping(name: str, category: str):
    params = {
        "engine": "google_shopping",
        "q": name,
        "gl": "in",
        "hl": "en",
        "location": "India",
        "api_key": SERPAPI_KEY,
    }
    resp = requests.get("https://serpapi.com/search.json", params=params, timeout=25)
    resp.raise_for_status()
    data = resp.json()
    results = data.get("shopping_results") or []
    offers = []
    for r in results:
        price = r.get("extracted_price")
        if price is None:
            continue
        price = int(round(price))
        source = _canonical_retailer((r.get("source") or "").strip())
        url = r.get("product_link") or r.get("link") or ""
        mrp = None
        old = r.get("old_price")
        if old and ("₹" in str(old) or "rs" in str(old).lower()):
            m = re.search(r"[\d,]+", str(old))
            if m:
                val = int(m.group(0).replace(",", ""))
                if val > price and val > 100:
                    mrp = val
        offers.append({
            "retailer": source,
            "price": price,
            "mrp": mrp,
            "url": url,
            "title": r.get("title", ""),
        })
    return offers


def _rank_offers(offers: list):
    def pref_rank(o):
        s = o["retailer"].lower()
        for i, p in enumerate(PREFERRED_RETAILERS):
            if p in s:
                return i
        return len(PREFERRED_RETAILERS)

    best_by = {}
    for o in offers:
        key = o["retailer"].lower()
        if key not in best_by or o["price"] < best_by[key]["price"]:
            best_by[key] = o
    uniq = list(best_by.values())
    uniq.sort(key=lambda o: (pref_rank(o), o["price"]))
    return uniq[:5]


async def fetch_live_prices(name: str, category: str):
    """Return (offers, is_live). Falls back to estimated prices if SerpApi unavailable."""
    if SERPAPI_KEY:
        try:
            offers = await asyncio.to_thread(_serpapi_shopping, name, category)
            offers = _rank_offers(offers)
            if offers:
                return offers, True
        except Exception as e:
            logger.warning("SerpApi lookup failed for '%s': %s", name, str(e)[:200])
    return _build_prices(name, category), False


async def analyze_look(category: str, user_b64: str, product_b64: list):
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f"analyze-{uuid.uuid4()}",
        system_message="You are a precise beauty and fashion analysis assistant that outputs strict JSON only.",
    )
    chat.with_model("gemini", "gemini-3-flash-preview")
    prompt = ANALYSIS_PROMPT.format(n=len(product_b64), category=category)
    file_contents = [ImageContent(user_b64)] + [ImageContent(p) for p in product_b64]
    text = await chat.send_message(UserMessage(text=prompt, file_contents=file_contents))
    return _parse_json(text)


# ---------------- Models ----------------
class TryOnRequest(BaseModel):
    category: str
    user_image: str  # base64 (may include data URL prefix)
    product_images: List[str] = Field(default_factory=list)


class TryOnResponse(BaseModel):
    id: str
    result_image: str
    skin_tone: dict
    products: list


class StatusCheck(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class StatusCheckCreate(BaseModel):
    client_name: str


def _strip_data_url(b64: str) -> str:
    if "," in b64 and b64.strip().startswith("data:"):
        return b64.split(",", 1)[1]
    return b64


@api_router.get("/")
async def root():
    return {"message": "Glam AI API is live"}


@api_router.get("/recommendations/{category}")
async def get_recommendations(category: str):
    cat = category.lower()
    if cat not in CATALOG:
        raise HTTPException(status_code=404, detail="Unknown category")
    return {"category": cat, "products": CATALOG[cat]}


@api_router.post("/tryon", response_model=TryOnResponse)
async def try_on(req: TryOnRequest):
    cat = req.category.lower()
    if cat not in CATEGORY_PROMPTS:
        raise HTTPException(status_code=400, detail="Invalid category")
    if not req.product_images or len(req.product_images) < 1:
        raise HTTPException(status_code=400, detail="At least 1 product photo is required")
    if len(req.product_images) > 5:
        raise HTTPException(status_code=400, detail="Maximum 5 product photos allowed")

    try:
        user_b64 = _strip_data_url(req.user_image)
        product_b64 = [_strip_data_url(p) for p in req.product_images]

        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"tryon-{uuid.uuid4()}",
            system_message="You are an expert virtual try-on image generator.",
        )
        chat.with_model("gemini", "gemini-3.1-flash-image-preview").with_params(modalities=["image", "text"])

        file_contents = [ImageContent(user_b64)] + [ImageContent(p) for p in product_b64]
        msg = UserMessage(text=CATEGORY_PROMPTS[cat], file_contents=file_contents)

        text, images = await chat.send_message_multimodal_response(msg)

        if not images:
            logger.error("No image returned from model. Text: %s", (text or "")[:200])
            raise HTTPException(status_code=502, detail="AI could not generate a try-on image. Please try clearer photos.")

        img = images[0]
        result_data_url = f"data:{img['mime_type']};base64,{img['data']}"

        # Analyse skin tone + per-product suitability
        skin_tone = {"label": "Medium", "undertone": "neutral", "description": "A balanced complexion that pairs well with a wide shade range."}
        analysis_products = []
        try:
            analysis = await analyze_look(cat, user_b64, product_b64)
            if isinstance(analysis.get("skin_tone"), dict):
                skin_tone = analysis["skin_tone"]
            analysis_products = analysis.get("products") or []
        except Exception as ae:
            logger.warning("Analysis failed, using fallback: %s", str(ae)[:200])

        products = []
        for i, original in enumerate(req.product_images):
            ap = analysis_products[i] if i < len(analysis_products) else {}
            name = (ap.get("name") or f"{cat.capitalize()} item {i + 1}").strip()
            try:
                match = int(ap.get("match_percentage") or 82)
            except (TypeError, ValueError):
                match = 82
            match = max(40, min(99, match))
            prices, is_live = await fetch_live_prices(name, cat)
            products.append({
                "name": name,
                "type": ap.get("type", ""),
                "color": ap.get("color", ""),
                "match_percentage": match,
                "reason": ap.get("reason", ""),
                "image": original,  # the user's own uploaded product photo
                "prices": prices,
                "is_live": is_live,
            })

        result_id = str(uuid.uuid4())
        await db.tryon_sessions.insert_one({
            "id": result_id,
            "category": cat,
            "num_products": len(product_b64),
            "skin_tone": skin_tone.get("label"),
            "created_at": datetime.now(timezone.utc).isoformat(),
        })

        return TryOnResponse(id=result_id, result_image=result_data_url, skin_tone=skin_tone, products=products)
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Try-on failed")
        raise HTTPException(status_code=500, detail=f"Try-on failed: {str(e)}")


@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_obj = StatusCheck(**input.model_dump())
    doc = status_obj.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    await db.status_checks.insert_one(doc)
    return status_obj


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
