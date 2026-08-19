import { useState, useRef, useCallback, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useDropzone } from "react-dropzone";
import Webcam from "react-webcam";
import axios from "axios";
import { toast } from "sonner";
import {
  X, Upload, Camera, RefreshCw, ArrowRight, ArrowLeft, Wand2, Sparkles,
  ImagePlus, Trash2, Star, ExternalLink, Download, Loader2,
} from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const CAT_META = {
  makeup: { label: "Makeup", color: "#FF2E63", verb: "shades" },
  jewellery: { label: "Jewellery", color: "#FDE047", verb: "pieces" },
  clothing: { label: "Clothing", color: "#6366F1", verb: "outfits" },
};

const RETAILER_COLOR = {
  Meesho: "#F43397",
  Nykaa: "#FC2779",
  Amazon: "#FF9900",
};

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
  const [recs, setRecs] = useState([]);
  const webcamRef = useRef(null);

  useEffect(() => {
    if (open) {
      setStep(0);
      setUserImage(null);
      setUseCamera(false);
      setProductImages([]);
      setLoading(false);
      setResult(null);
      setRecs([]);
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
      setRecs(data.recommendations || []);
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

                    {/* Recommendations */}
                    <div className="mt-14">
                      <div className="flex items-center gap-2 text-[#6366F1] font-semibold">
                        <Sparkles className="w-5 h-5" /> AI Recommended · Price compared
                      </div>
                      <h3 className="font-display font-bold text-3xl md:text-4xl tracking-tight mt-2">Shop the look for less</h3>

                      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6" data-testid="recommendations-grid">
                        {recs.map((p, i) => {
                          const best = [...p.prices].sort((a, b) => a.price - b.price)[0];
                          return (
                            <div key={i} data-testid={`rec-card-${i}`} className="bg-white border-2 border-black rounded-3xl overflow-hidden flex flex-col hover:shadow-hard transition-shadow">
                              <div className="aspect-square overflow-hidden bg-[#FDF8F5]">
                                <img src={p.image} alt={p.title} className="w-full h-full object-cover" />
                              </div>
                              <div className="p-4 flex flex-col flex-1">
                                <p className="font-semibold leading-tight line-clamp-2 min-h-[2.5rem]">{p.title}</p>
                                <div className="flex items-center gap-1 mt-1 text-sm">
                                  <Star className="w-4 h-4 fill-[#FDE047] text-[#FDE047]" /> {p.rating}
                                </div>
                                <div className="mt-3 space-y-1.5">
                                  {[...p.prices].sort((a, b) => a.price - b.price).map((pr, j) => (
                                    <a
                                      key={j}
                                      href={pr.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      data-testid={`rec-${i}-retailer-${pr.retailer}`}
                                      className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm border transition-colors ${pr.retailer === best.retailer ? "border-[#FF2E63] bg-[#FF2E63]/5" : "border-black/10 hover:border-black/30"}`}
                                    >
                                      <span className="flex items-center gap-2 font-medium">
                                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: RETAILER_COLOR[pr.retailer] }} />
                                        {pr.retailer}
                                        {pr.retailer === best.retailer && <span className="text-[10px] font-bold text-[#FF2E63] uppercase">Best</span>}
                                      </span>
                                      <span className="flex items-center gap-1">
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
