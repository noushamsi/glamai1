import { useState, useRef, useCallback, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useDropzone } from "react-dropzone";
import Webcam from "react-webcam";
import axios from "axios";
import { toast } from "sonner";
import {
  X, Upload, Camera, RefreshCw, ArrowRight, ArrowLeft, Wand2, Sparkles,
  ImagePlus, Trash2, ExternalLink, Download,
} from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const CAT_META = {
  makeup: { label: "Makeup", color: "#FF2E63", verb: "shades" },
  jewellery: { label: "Jewellery", color: "#FDE047", verb: "pieces" },
  clothing: { label: "Clothing", color: "#6366F1", verb: "outfits" },
};

function retailerColor(source) {
  const s = (source || "").toLowerCase();
  if (s.includes("nykaa")) return "#FC2779";
  if (s.includes("amazon")) return "#FF9900";
  if (s.includes("meesho")) return "#F43397";
  if (s.includes("myntra")) return "#FF3F6C";
  if (s.includes("purplle")) return "#8B5CF6";
  if (s.includes("flipkart")) return "#2874F0";
  if (s.includes("ajio")) return "#2C4152";
  if (s.includes("tira")) return "#E0115F";
  return "#6366F1";
}

function matchColor(p) {
  if (p >= 85) return "#16A34A";
  if (p >= 70) return "#F59E0B";
  return "#EF4444";
}

const SKIN_SWATCH = {
  Fair: "#F4D9C6",
  Light: "#E8C1A0",
  Medium: "#D3A17A",
  Tan: "#B57C52",
  Deep: "#7A4B2B",
};
function skinToneSwatch(label) {
  return SKIN_SWATCH[label] || "#D3A17A";
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

const STEPS = ["Your photo", "Products", "Result"];

export default function TryOnFlow({ category, onClose }) {
  const open = !!category;
  const meta = category ? CAT_META[category] : CAT_META.makeup;

  const [step, setStep] = useState(0);
  const [userImage, setUserImage] = useState(null);
  const [useCamera, setUseCamera] = useState(false);
  const [productImages, setProductImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [products, setProducts] = useState([]);
  const [skinTone, setSkinTone] = useState(null);
  const webcamRef = useRef(null);

  useEffect(() => {
    if (open) {
      setStep(0);
      setUserImage(null);
      setUseCamera(false);
      setProductImages([]);
      setLoading(false);
      setResult(null);
      setProducts([]);
      setSkinTone(null);
      document.body.style.overflow = "hidden";
      if (window.__lenis) window.__lenis.stop();
    } else {
      document.body.style.overflow = "";
      if (window.__lenis) window.__lenis.start();
    }
    return () => {
      document.body.style.overflow = "";
      if (window.__lenis) window.__lenis.start();
    };
  }, [open]);

  const onUserDrop = useCallback(async (files) => {
    if (files[0]) {
      const url = await fileToDataUrl(files[0]);
      setUserImage(url);
      setUseCamera(false);
    }
  }, []);

  const userDz = useDropzone({
    onDrop: onUserDrop,
    accept: { "image/*": [] },
    maxFiles: 1,
    multiple: false,
  });

  const onProductDrop = useCallback(async (files) => {
    const remaining = 5 - productImages.length;
    if (remaining <= 0) {
      toast.error("Maximum 5 product photos allowed");
      return;
    }
    const chosen = files.slice(0, remaining);
    const urls = await Promise.all(chosen.map(fileToDataUrl));
    setProductImages((prev) => [...prev, ...urls]);
  }, [productImages.length]);

  const productDz = useDropzone({
    onDrop: onProductDrop,
    accept: { "image/*": [] },
    multiple: true,
  });

  const capture = () => {
    const shot = webcamRef.current?.getScreenshot();
    if (shot) {
      setUserImage(shot);
      setUseCamera(false);
    }
  };

  const runTryOn = async () => {
    if (!userImage) return toast.error("Add your photo first");
    if (productImages.length < 1) return toast.error("Add at least 1 product photo");
    setLoading(true);
    setStep(2);
    try {
      const { data } = await axios.post(`${API}/tryon`, {
        category,
        user_image: userImage,
        product_images: productImages,
      });
      setResult(data.result_image);
      setProducts(data.products || []);
      setSkinTone(data.skin_tone || null);
      toast.success("Your try-on is ready!");
    } catch (e) {
      const msg = e?.response?.data?.detail || "Something went wrong. Please try again.";
      toast.error(msg);
      setStep(1);
    } finally {
      setLoading(false);
    }
  };

  const removeProduct = (i) => setProductImages((prev) => prev.filter((_, idx) => idx !== i));

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          data-testid="tryon-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] bg-[#FDF8F5] overflow-y-auto"
        >
          {/* Top bar */}
          <div className="sticky top-0 z-20 backdrop-blur-xl bg-[#FDF8F5]/80 border-b border-black/10">
            <div className="max-w-6xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-full grid place-items-center" style={{ backgroundColor: meta.color }}>
                  <Wand2 className="w-4 h-4 text-black" />
                </span>
                <div>
                  <p className="font-display font-bold leading-tight text-lg">{meta.label} Try-On</p>
                  <p className="text-xs text-black/50 leading-tight">Step {Math.min(step + 1, 3)} of 3 · {STEPS[step]}</p>
                </div>
              </div>
              <button
                data-testid="tryon-close-btn"
                onClick={onClose}
                className="w-10 h-10 rounded-full border border-black/15 grid place-items-center hover:bg-black hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {/* progress */}
            <div className="max-w-6xl mx-auto px-5 md:px-8 pb-3 flex gap-2">
              {STEPS.map((s, i) => (
                <div key={s} className="flex-1 h-1.5 rounded-full bg-black/10 overflow-hidden">
                  <div className="h-full rounded-full transition-all duration-500" style={{ width: i <= step ? "100%" : "0%", backgroundColor: meta.color }} />
                </div>
              ))}
            </div>
          </div>

          <div className="max-w-6xl mx-auto px-5 md:px-8 py-8 md:py-12">
            {/* STEP 0 — user photo */}
            {step === 0 && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                <h2 className="font-display font-bold text-3xl md:text-5xl tracking-tight">Bring yourself in</h2>
                <p className="text-black/55 mt-2 md:text-lg max-w-lg">Upload a clear photo or capture live. We keep your identity intact.</p>

                <div className="grid md:grid-cols-2 gap-5 mt-8">
                  {/* Upload / preview */}
                  <div>
                    {userImage && !useCamera ? (
                      <div className="relative rounded-3xl overflow-hidden border-4 border-black aspect-[4/5]">
                        <img src={userImage} alt="you" className="w-full h-full object-cover" data-testid="user-image-preview" />
                        <button
                          data-testid="user-image-remove"
                          onClick={() => setUserImage(null)}
                          className="absolute top-3 right-3 bg-white/90 rounded-full p-2 hover:bg-white"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ) : useCamera ? (
                      <div className="rounded-3xl overflow-hidden border-4 border-black bg-black relative aspect-[4/5]">
                        <Webcam
                          ref={webcamRef}
                          screenshotFormat="image/jpeg"
                          mirrored
                          className="w-full h-full object-cover"
                          videoConstraints={{ facingMode: "user" }}
                        />
                        <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-3">
                          <button data-testid="capture-photo-btn" onClick={capture} className="px-6 py-3 rounded-full bg-[#FF2E63] text-white font-semibold flex items-center gap-2">
                            <Camera className="w-5 h-5" /> Capture
                          </button>
                          <button onClick={() => setUseCamera(false)} className="px-4 py-3 rounded-full bg-white text-black font-semibold">
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        {...userDz.getRootProps()}
                        data-testid="user-upload-zone"
                        className={`rounded-3xl border-4 border-dashed aspect-[4/5] grid place-items-center cursor-pointer transition-colors ${userDz.isDragActive ? "border-[#FF2E63] bg-[#FF2E63]/5" : "border-black/25 hover:border-black/50 bg-white"}`}
                      >
                        <input {...userDz.getInputProps()} aria-label="Upload your photo" />
                        <div className="text-center px-6">
                          <div className="w-16 h-16 rounded-full bg-[#FDE047] grid place-items-center mx-auto">
                            <Upload className="w-7 h-7 text-black" />
                          </div>
                          <p className="font-semibold mt-4 text-lg">Drop your photo here</p>
                          <p className="text-black/45 text-sm">or click to browse</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Options */}
                  <div className="flex flex-col gap-4">
                    <button
                      data-testid="use-camera-btn"
                      onClick={() => { setUseCamera(true); setUserImage(null); }}
                      className="text-left bg-white border-2 border-black rounded-3xl p-6 hover:shadow-hard transition-shadow"
                    >
                      <div className="w-12 h-12 rounded-2xl bg-[#6366F1] grid place-items-center">
                        <Camera className="w-6 h-6 text-white" />
                      </div>
                      <p className="font-display font-semibold text-xl mt-4">Live capture</p>
                      <p className="text-black/55 text-sm">Use your webcam to snap a fresh photo right now.</p>
                    </button>
                    <div className="bg-[#0A0A0A] text-white rounded-3xl p-6">
                      <p className="font-display font-semibold text-xl">Best results tips</p>
                      <ul className="text-white/70 text-sm mt-3 space-y-1.5">
                        <li>• Face the camera, good lighting</li>
                        <li>• One person in frame</li>
                        <li>• Plain background works great</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end mt-8">
                  <button
                    data-testid="step-user-next"
                    disabled={!userImage}
                    onClick={() => setStep(1)}
                    className="px-8 py-4 rounded-full bg-[#0A0A0A] text-white font-semibold flex items-center gap-2 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[#FF2E63] transition-colors"
                  >
                    Next: Products <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 1 — products */}
            {step === 1 && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                <h2 className="font-display font-bold text-3xl md:text-5xl tracking-tight">Add product photos</h2>
                <p className="text-black/55 mt-2 md:text-lg max-w-lg">Upload 1 to 5 {meta.verb} you want to try on. ({productImages.length}/5)</p>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-8">
                  {productImages.map((img, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="relative rounded-2xl overflow-hidden border-2 border-black aspect-square"
                    >
                      <img src={img} alt={`product ${i + 1}`} className="w-full h-full object-cover" />
                      <button
                        data-testid={`product-remove-${i}`}
                        onClick={() => removeProduct(i)}
                        className="absolute top-2 right-2 bg-white/90 rounded-full p-1.5 hover:bg-white"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </motion.div>
                  ))}

                  {productImages.length < 5 && (
                    <div
                      {...productDz.getRootProps()}
                      data-testid="product-upload-zone"
                      className={`rounded-2xl border-4 border-dashed aspect-square grid place-items-center cursor-pointer transition-colors ${productDz.isDragActive ? "border-[#FF2E63] bg-[#FF2E63]/5" : "border-black/25 hover:border-black/50 bg-white"}`}
                    >
                      <input {...productDz.getInputProps()} aria-label="Upload product photos" />
                      <div className="text-center">
                        <ImagePlus className="w-8 h-8 mx-auto text-black/40" />
                        <p className="text-sm font-medium mt-2 text-black/60">Add product</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex justify-between mt-8">
                  <button
                    data-testid="step-products-back"
                    onClick={() => setStep(0)}
                    className="px-6 py-4 rounded-full border-2 border-black font-semibold flex items-center gap-2 hover:bg-black hover:text-white transition-colors"
                  >
                    <ArrowLeft className="w-5 h-5" /> Back
                  </button>
                  <button
                    data-testid="run-tryon-btn"
                    disabled={productImages.length < 1}
                    onClick={runTryOn}
                    className="px-8 py-4 rounded-full bg-[#FF2E63] text-white font-semibold flex items-center gap-2 disabled:opacity-30 disabled:cursor-not-allowed shadow-hard hover:-translate-y-0.5 transition-transform"
                  >
                    <Wand2 className="w-5 h-5" /> Generate Try-On
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 2 — result */}
            {step === 2 && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                {loading ? (
                  <div className="min-h-[60vh] grid place-items-center text-center">
                    <div>
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 1.4, ease: "linear" }}
                        className="w-20 h-20 rounded-full border-4 border-black border-t-[#FF2E63] mx-auto"
                      />
                      <h3 className="font-display font-bold text-3xl md:text-4xl tracking-tight mt-8">Working the magic…</h3>
                      <p className="text-black/55 mt-2 max-w-sm mx-auto">Our AI is blending your {meta.verb} onto your photo. This takes a few seconds.</p>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2 text-[#FF2E63] font-semibold">
                      <Sparkles className="w-5 h-5" /> Your AI Try-On
                    </div>
                    <div className="grid md:grid-cols-2 gap-6 mt-4 items-start">
                      <div className="rounded-3xl overflow-hidden border-4 border-black bg-white">
                        {result && <img src={result} alt="try-on result" className="w-full object-cover" data-testid="tryon-result-image" />}
                      </div>
                      <div>
                        <h2 className="font-display font-bold text-3xl md:text-5xl tracking-tight">Looking good.</h2>
                        <p className="text-black/55 mt-2 md:text-lg">Here's your virtual try-on. Love it? Shop the exact look below at the best price.</p>
                        <div className="flex flex-wrap gap-3 mt-6">
                          <a
                            data-testid="download-result-btn"
                            href={result || "#"}
                            download="glam-ai-tryon.png"
                            className="px-6 py-3 rounded-full bg-[#0A0A0A] text-white font-semibold flex items-center gap-2 hover:bg-[#FF2E63] transition-colors"
                          >
                            <Download className="w-5 h-5" /> Save image
                          </a>
                          <button
                            data-testid="tryon-again-btn"
                            onClick={() => setStep(0)}
                            className="px-6 py-3 rounded-full border-2 border-black font-semibold flex items-center gap-2 hover:bg-black hover:text-white transition-colors"
                          >
                            <RefreshCw className="w-5 h-5" /> Try again
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Skin tone analysis */}
                    {skinTone && (
                      <div className="mt-12 bg-[#0A0A0A] text-white rounded-3xl p-6 md:p-8" data-testid="skin-tone-card">
                        <div className="flex items-center gap-2 text-[#FDE047] font-semibold text-sm uppercase tracking-widest">
                          <Sparkles className="w-4 h-4" /> AI Skin-Tone Analysis
                        </div>
                        <div className="flex flex-col md:flex-row md:items-center gap-5 mt-4">
                          <div className="flex items-center gap-4">
                            <span className="w-14 h-14 rounded-2xl border-2 border-white/20" style={{ backgroundColor: skinToneSwatch(skinTone.label) }} />
                            <div>
                              <p className="font-display font-bold text-2xl leading-none" data-testid="skin-tone-label">{skinTone.label}</p>
                              <p className="text-white/60 text-sm capitalize">{skinTone.undertone} undertone</p>
                            </div>
                          </div>
                          <p className="text-white/70 md:text-lg md:border-l md:border-white/15 md:pl-5 max-w-xl">{skinTone.description}</p>
                        </div>
                      </div>
                    )}

                    {/* Per-product comparison */}
                    <div className="mt-12">
                      <div className="flex items-center gap-2 text-[#6366F1] font-semibold">
                        <Sparkles className="w-5 h-5" /> Your products · matched & price-compared
                      </div>
                      <h3 className="font-display font-bold text-3xl md:text-4xl tracking-tight mt-2">Same product, best price</h3>
                      <p className="text-black/55 mt-1 md:text-lg">We found your uploaded item across major stores with live prices — plus a skin-tone match score.</p>

                      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6" data-testid="recommendations-grid">
                        {products.map((p, i) => {
                          const sorted = [...p.prices].sort((a, b) => a.price - b.price);
                          const best = sorted[0];
                          return (
                            <div key={i} data-testid={`rec-card-${i}`} className="bg-white border-2 border-black rounded-3xl overflow-hidden flex flex-col hover:shadow-hard transition-shadow">
                              <div className="relative aspect-square overflow-hidden bg-[#FDF8F5]">
                                <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                                <div className="absolute top-3 left-3 bg-white/90 backdrop-blur px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wide">Your upload</div>
                                <div className="absolute top-3 right-3 w-14 h-14 rounded-full grid place-items-center text-white font-display font-bold text-lg shadow-lg" style={{ backgroundColor: matchColor(p.match_percentage) }} data-testid={`match-badge-${i}`}>
                                  {p.match_percentage}%
                                </div>
                              </div>
                              <div className="p-4 flex flex-col flex-1">
                                <div className="flex items-center gap-2 flex-wrap mb-1.5">
                                  {p.type && (
                                    <span data-testid={`subcategory-${i}`} className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-[#6366F1]/10 text-[#6366F1]">{p.type}</span>
                                  )}
                                  <span data-testid={`price-source-${i}`} className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${p.is_live ? "bg-[#16A34A]/12 text-[#16A34A]" : "bg-black/8 text-black/50"}`}>
                                    {p.is_live ? "● Live price" : "Est. price"}
                                  </span>
                                </div>
                                <p className="font-semibold leading-tight line-clamp-2 min-h-[2.5rem]">{p.name}</p>
                                <div className="mt-2">
                                  <div className="flex items-center justify-between text-xs font-medium text-black/50">
                                    <span>Skin-tone match</span><span>{p.match_percentage}%</span>
                                  </div>
                                  <div className="h-2 rounded-full bg-black/10 mt-1 overflow-hidden">
                                    <div className="h-full rounded-full" style={{ width: `${p.match_percentage}%`, backgroundColor: matchColor(p.match_percentage) }} />
                                  </div>
                                  {p.reason && <p className="text-black/55 text-xs mt-2 leading-snug">{p.reason}</p>}
                                </div>
                                <div className="mt-3 space-y-1.5">
                                  {sorted.map((pr, j) => (
                                    <a
                                      key={j}
                                      href={pr.url || "#"}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      data-testid={`rec-${i}-retailer-${pr.retailer}`}
                                      className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm border transition-colors ${pr.retailer === best.retailer ? "border-[#FF2E63] bg-[#FF2E63]/5" : "border-black/10 hover:border-black/30"}`}
                                    >
                                      <span className="flex items-center gap-2 font-medium">
                                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: retailerColor(pr.retailer) }} />
                                        <span className="truncate max-w-[110px]">{pr.retailer}</span>
                                        {pr.retailer === best.retailer && <span className="text-[10px] font-bold text-[#FF2E63] uppercase">Best</span>}
                                      </span>
                                      <span className="flex items-center gap-1.5 shrink-0">
                                        {pr.mrp && pr.mrp > pr.price && <span className="text-black/35 line-through text-xs">₹{pr.mrp}</span>}
                                        <span className="font-bold">₹{pr.price}</span>
                                        <ExternalLink className="w-3.5 h-3.5 text-black/40" />
                                      </span>
                                    </a>
                                  ))}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}
              </motion.div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
