import { useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import Marquee from "react-fast-marquee";
import { Sparkles, ArrowUpRight, Wand2, Camera, ShoppingBag, Gem, Shirt, Palette } from "lucide-react";
import TryOnFlow from "@/components/TryOnFlow";

const HERO_IMG =
  "https://images.pexels.com/photos/7866485/pexels-photo-7866485.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=900&w=700";

const CATEGORIES = [
  {
    id: "makeup",
    name: "Makeup",
    tag: "Lips • Eyes • Glow",
    icon: Palette,
    color: "#FF2E63",
    image:
      "https://images.unsplash.com/photo-1603775020644-eb8decd79994?crop=entropy&cs=srgb&fm=jpg&q=85&w=900",
    span: "md:col-span-3 md:row-span-2",
  },
  {
    id: "jewellery",
    name: "Jewellery",
    tag: "Necklaces • Chokers",
    icon: Gem,
    color: "#FDE047",
    image:
      "https://images.pexels.com/photos/9293538/pexels-photo-9293538.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
    span: "md:col-span-3 md:row-span-1",
  },
  {
    id: "clothing",
    name: "Clothing",
    tag: "Dresses • Fits",
    icon: Shirt,
    color: "#6366F1",
    image:
      "https://images.pexels.com/photos/30590675/pexels-photo-30590675.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
    span: "md:col-span-3 md:row-span-1",
  },
];

const CHAPTERS = [
  {
    n: "01",
    title: "Pick your vibe",
    body: "Choose Makeup, Jewellery or Clothing. Each track is tuned for a hyper-real try-on.",
    icon: ShoppingBag,
  },
  {
    n: "02",
    title: "Bring yourself in",
    body: "Upload a photo or snap a live shot. We keep your face, your light, your pose — untouched.",
    icon: Camera,
  },
  {
    n: "03",
    title: "Drop up to 5 products",
    body: "Add 1 to 5 product photos. Our AI blends them onto you in seconds.",
    icon: Wand2,
  },
  {
    n: "04",
    title: "Shop the best price",
    body: "Get the look plus real product matches across Meesho, Nykaa & Amazon — compared.",
    icon: Sparkles,
  },
];

const line = {
  hidden: { y: "110%" },
  show: (i) => ({
    y: "0%",
    transition: { duration: 0.9, delay: 0.15 * i, ease: [0.16, 1, 0.3, 1] },
  }),
};

function scrollToId(id) {
  const el = document.getElementById(id);
  if (!el) return;
  if (window.__lenis) window.__lenis.scrollTo(el, { offset: -40 });
  else el.scrollIntoView({ behavior: "smooth" });
}

export default function Home() {
  const [activeCategory, setActiveCategory] = useState(null);
  const heroRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], [0, 180]);
  const imgScale = useTransform(scrollYProgress, [0, 1], [1, 1.15]);

  return (
    <div className="relative z-[2] min-h-screen">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 backdrop-blur-xl bg-[#FDF8F5]/70 border-b border-black/5">
        <div className="max-w-7xl mx-auto px-6 md:px-10 h-16 md:h-20 flex items-center justify-between">
          <div className="flex items-center gap-2" data-testid="brand-logo">
            <div className="w-8 h-8 rounded-full bg-[#FF2E63] grid place-items-center rotate-6">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="font-display font-semibold text-xl tracking-tight">GLAM<span className="text-[#FF2E63]">AI</span></span>
          </div>
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium">
            <button data-testid="nav-categories" onClick={() => scrollToId("categories")} className="hover:text-[#FF2E63] transition-colors">Categories</button>
            <button data-testid="nav-how" onClick={() => scrollToId("how")} className="hover:text-[#FF2E63] transition-colors">How it works</button>
          </nav>
          <button
            data-testid="header-tryon-btn"
            onClick={() => scrollToId("categories")}
            className="px-5 py-2.5 rounded-full bg-[#0A0A0A] text-white text-sm font-semibold hover:bg-[#FF2E63] transition-colors"
          >
            Try it on
          </button>
        </div>
      </header>

      {/* Hero */}
      <section ref={heroRef} className="relative pt-28 md:pt-36 pb-16 px-6 md:px-10 max-w-7xl mx-auto">
        <div className="grid md:grid-cols-12 gap-8 items-end">
          <div className="md:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-black/10 bg-white text-xs font-semibold uppercase tracking-widest mb-6"
            >
              <span className="w-2 h-2 rounded-full bg-[#FF2E63] animate-pulse" /> AI Virtual Try-On Studio
            </motion.div>

            <h1 className="font-display font-bold leading-[0.92] tracking-tight text-[15vw] md:text-[8.5rem]">
              {["Wear it", "before you", "buy it."].map((t, i) => (
                <span key={i} className="block overflow-hidden">
                  <motion.span
                    className="block"
                    variants={line}
                    initial="hidden"
                    animate="show"
                    custom={i}
                  >
                    {i === 2 ? (
                      <span>
                        buy it<span className="text-[#FF2E63]">.</span>
                      </span>
                    ) : (
                      t
                    )}
                  </motion.span>
                </span>
              ))}
            </h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.9 }}
              className="mt-6 max-w-md text-base md:text-lg text-black/60"
            >
              Try on makeup, jewellery and outfits on your own photo with AI — then shop the exact look at the best price across Meesho, Nykaa & Amazon.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.05 }}
              className="mt-8 flex flex-wrap items-center gap-4"
            >
              <button
                data-testid="get-started-btn"
                onClick={() => scrollToId("categories")}
                className="group px-8 py-4 rounded-full bg-[#FF2E63] text-white font-semibold text-lg shadow-hard hover:-translate-x-0.5 hover:-translate-y-0.5 transition-transform flex items-center gap-2"
              >
                Get Started
                <ArrowUpRight className="w-5 h-5 group-hover:rotate-45 transition-transform" />
              </button>
              <div className="flex items-center gap-2 text-sm font-medium text-black/50">
                <span className="w-2 h-2 rounded-full bg-[#6366F1]" /> No login needed
              </div>
            </motion.div>
          </div>

          <div className="md:col-span-5">
            <motion.div
              initial={{ opacity: 0, scale: 0.94, rotate: -3 }}
              animate={{ opacity: 1, scale: 1, rotate: -2 }}
              transition={{ delay: 0.5, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              className="relative"
            >
              <div className="relative rounded-[2rem] overflow-hidden border-4 border-black shadow-hard-pink aspect-[4/5]">
                <motion.img
                  src={HERO_IMG}
                  alt="Glam AI hero"
                  style={{ y: imgY, scale: imgScale }}
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-4 left-4 right-4 backdrop-blur-md bg-white/80 rounded-2xl px-4 py-3 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#FDE047] grid place-items-center">
                    <Wand2 className="w-4 h-4 text-black" />
                  </div>
                  <div className="text-xs">
                    <p className="font-bold leading-tight">AI Try-On applied</p>
                    <p className="text-black/50 leading-tight">Real photo · real you</p>
                  </div>
                </div>
              </div>
              <div className="absolute -top-5 -right-4 rotate-6 bg-[#6366F1] text-white text-xs font-bold px-3 py-2 rounded-xl shadow-lg">
                ✦ Powered by Nano Banana
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Marquee */}
      <div className="border-y-2 border-black bg-[#FDE047] py-4 rotate-[-1.2deg] scale-105">
        <Marquee speed={60} gradient={false}>
          {Array.from({ length: 6 }).map((_, i) => (
            <span key={i} className="font-display font-bold text-3xl md:text-5xl mx-6 flex items-center gap-6">
              GLAM AI <span className="text-[#FF2E63]">✦</span> VIRTUAL TRY ON <span className="marquee-outline">BEST PRICE</span>
            </span>
          ))}
        </Marquee>
      </div>

      {/* Categories */}
      <section id="categories" className="py-20 md:py-28 px-6 md:px-10 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <span className="text-sm font-semibold uppercase tracking-widest text-[#FF2E63]">Step 01 — Choose</span>
            <h2 className="font-display font-bold text-4xl sm:text-5xl lg:text-6xl tracking-tight mt-2">
              Pick a category
            </h2>
          </div>
          <p className="max-w-sm text-black/55 md:text-lg">Tap any block to launch the try-on studio. Bring your photo, add products, get the look.</p>
        </div>

        <div className="grid md:grid-cols-6 md:grid-rows-2 gap-4 md:gap-5 md:h-[560px]">
          {CATEGORIES.map((cat, idx) => {
            const Icon = cat.icon;
            return (
              <motion.button
                key={cat.id}
                data-testid={`category-${cat.id}`}
                onClick={() => setActiveCategory(cat.id)}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 0.6, delay: idx * 0.08 }}
                whileHover={{ y: -6 }}
                className={`group relative overflow-hidden rounded-3xl border-4 border-black text-left ${cat.span} min-h-[240px]`}
              >
                <img
                  src={cat.image}
                  alt={cat.name}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                <div className="absolute top-4 left-4 w-12 h-12 rounded-full grid place-items-center" style={{ backgroundColor: cat.color }}>
                  <Icon className="w-6 h-6 text-black" />
                </div>
                <div className="absolute bottom-5 left-5 right-5 text-white">
                  <p className="text-xs uppercase tracking-widest opacity-80">{cat.tag}</p>
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-3xl md:text-4xl tracking-tight">{cat.name}</h3>
                    <span className="w-11 h-11 rounded-full bg-white grid place-items-center text-black -rotate-45 group-hover:rotate-0 transition-transform">
                      <ArrowUpRight className="w-5 h-5" />
                    </span>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* How it works — manifesto */}
      <section id="how" className="py-20 md:py-28 px-6 md:px-10 max-w-7xl mx-auto">
        <div className="mb-12">
          <span className="text-sm font-semibold uppercase tracking-widest text-[#6366F1]">The method</span>
          <h2 className="font-display font-bold text-4xl sm:text-5xl lg:text-6xl tracking-tight mt-2 max-w-2xl">
            Four steps to your new look.
          </h2>
        </div>
        <div className="grid md:grid-cols-2 gap-4 md:gap-6">
          {CHAPTERS.map((c, i) => {
            const Icon = c.icon;
            return (
              <motion.div
                key={c.n}
                data-testid={`chapter-${c.n}`}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.6, delay: i * 0.06 }}
                className="group relative bg-white border-2 border-black rounded-3xl p-8 md:p-10 hover:shadow-hard transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <span className="font-display font-bold text-6xl md:text-7xl text-black/10 group-hover:text-[#FF2E63]/20 transition-colors">{c.n}</span>
                  <div className="w-12 h-12 rounded-2xl bg-[#FDF8F5] border border-black/10 grid place-items-center">
                    <Icon className="w-6 h-6 text-[#FF2E63]" />
                  </div>
                </div>
                <h3 className="font-display font-semibold text-2xl mt-4 tracking-tight">{c.title}</h3>
                <p className="text-black/55 mt-2 md:text-lg">{c.body}</p>
              </motion.div>
            );
          })}
        </div>

        <div className="mt-14 text-center">
          <button
            data-testid="cta-start-bottom"
            onClick={() => scrollToId("categories")}
            className="px-10 py-5 rounded-full bg-[#0A0A0A] text-white font-semibold text-lg hover:bg-[#FF2E63] transition-colors inline-flex items-center gap-2"
          >
            Start your try-on <Sparkles className="w-5 h-5" />
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t-2 border-black bg-[#0A0A0A] text-white py-14 px-6 md:px-10">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between gap-8">
          <div>
            <span className="font-display font-bold text-4xl tracking-tight">GLAM<span className="text-[#FF2E63]">AI</span></span>
            <p className="text-white/50 mt-3 max-w-xs">Virtual try-on for makeup, jewellery & fashion. Shop smarter, look bolder.</p>
          </div>
          <div className="text-sm text-white/50 flex flex-wrap gap-8">
            <div>
              <p className="text-white font-semibold mb-2">Compare on</p>
              <p>Meesho</p><p>Nykaa</p><p>Amazon</p>
            </div>
            <div>
              <p className="text-white font-semibold mb-2">Note</p>
              <p className="max-w-[220px]">Product prices & links are sample data for demo.</p>
            </div>
          </div>
        </div>
        <p className="max-w-7xl mx-auto mt-10 text-white/30 text-xs">© 2026 Glam AI. Made with AI virtual try-on.</p>
      </footer>

      <TryOnFlow
        category={activeCategory}
        onClose={() => setActiveCategory(null)}
      />
    </div>
  );
}
