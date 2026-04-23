import { useState, useRef } from "react";
import { Monitor, Loader2, Download, Wand2, Upload, X, Image as ImageIcon, Sparkles, Crop as CropIcon, RotateCw, RotateCcw, Palette, SlidersHorizontal, Save } from "lucide-react";
import { AIButton } from "@/components/ui/AIButton";
import { translateToEnglishIfNeeded } from "@/lib/gemini-translate";
import ReactCrop, { type Crop, type PercentCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';

import { GoogleGenAI } from "@google/genai";

const geminiApiKey = process.env.GEMINI_API_KEY || '';
const ai = new GoogleGenAI({ apiKey: geminiApiKey });

export function ImageGenPage() {
  const [prompt, setPrompt] = useState("");
  const [referenceImage, setReferenceImage] = useState<string | null>(null);
  const [referenceImageMime, setReferenceImageMime] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isUpscaling, setIsUpscaling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aspectRatio, setAspectRatio] = useState<"1:1" | "16:9" | "9:16" | "3:4" | "4:3">("1:1");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Edit State
  const [isEditing, setIsEditing] = useState(false);
  const [crop, setCrop] = useState<Crop>();
  const [rotate, setRotate] = useState(0);
  const [activeFilter, setActiveFilter] = useState<string>('');
  const imgRef = useRef<HTMLImageElement>(null);

  const FILTERS = [
    { name: 'Normal', value: '' },
    { name: 'Cyberpunk', value: 'contrast(1.4) saturate(1.8) hue-rotate(15deg)' },
    { name: 'Neon Noir', value: 'grayscale(0.8) contrast(1.5) blur(0.5px)' },
    { name: 'Sepia Dream', value: 'sepia(1) contrast(0.9) hue-rotate(330deg)' },
  ];

  const handleReferenceUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setReferenceImage(base64);
      setReferenceImageMime(file.type);
    };
    reader.readAsDataURL(file);
  };

  const resetEdits = () => {
    setCrop(undefined);
    setRotate(0);
    setActiveFilter('');
  };

  const getGeminiClient = async () => {
    let apiKey = geminiApiKey;
    if (typeof window !== 'undefined' && (window as any).aistudio) {
      const aistudio = (window as any).aistudio;
      try {
        if (await aistudio.hasSelectedApiKey()) {
           apiKey = await aistudio.getApiKey();
        } else {
           await aistudio.openSelectKey();
           apiKey = await aistudio.getApiKey();
        }
      } catch(e) {
        console.warn("Could not get aistudio api key", e);
      }
    }
    return new GoogleGenAI({ apiKey });
  };

  const generateImage = async () => {
    if (!prompt.trim() || isLoading) return;
    
    setIsLoading(true);
    setError(null);
    setImageUrl(null);
    setIsEditing(false);
    resetEdits();

    try {
      const localAi = await getGeminiClient();

      const translatedPrompt = await translateToEnglishIfNeeded(prompt.trim());

      const parts: any[] = [{ text: translatedPrompt }];
      if (referenceImage && referenceImageMime) {
        const base64Data = referenceImage.split(',')[1];
        parts.push({
          inlineData: { data: base64Data, mimeType: referenceImageMime }
        });
      }

      const response = await localAi.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: parts },
        config: { imageConfig: { aspectRatio: aspectRatio } }
      });

      let generatedImageUrl = null;
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          generatedImageUrl = `data:image/jpeg;base64,${part.inlineData.data}`;
          break;
        }
      }

      if (!generatedImageUrl) throw new Error("No image was returned by the model.");
      setImageUrl(generatedImageUrl);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unknown error occurred during generation.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpscale = async () => {
    if (!imageUrl || isUpscaling) return;
    setIsUpscaling(true);
    setError(null);

    // Save crops and filters to the image base before upscaling to retain edits 
    // Or normally we would just upscale the base. Let's upscale the base and reset edits.
    resetEdits();
    setIsEditing(false);

    try {
      const upscaleAi = await getGeminiClient();
      const translatedPrompt = await translateToEnglishIfNeeded(prompt.trim());
      const upscalePrompt = `Enhance and upscale this image to 4K resolution, maximizing crispness and detail. Keep the exact concept of the image: ${translatedPrompt}`;

      const base64Data = imageUrl.split(',')[1];
      const mimeType = imageUrl.split(';')[0].split(':')[1];

      const parts: any[] = [
        { inlineData: { data: base64Data, mimeType } },
        { text: upscalePrompt }
      ];

      const response = await upscaleAi.models.generateContent({
        model: 'gemini-3.1-flash-image-preview',
        contents: { parts },
        config: {
          imageConfig: { imageSize: "4K", aspectRatio: "1:1" }
        }
      });

      let upscaledImageUrl = null;
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          upscaledImageUrl = `data:image/jpeg;base64,${part.inlineData.data}`;
          break;
        }
      }

      if (!upscaledImageUrl) throw new Error("No image was returned by the upscaler.");
      setImageUrl(upscaledImageUrl);
    } catch (err: any) {
      console.error(err);
      if (err.message?.includes("Requested entity was not found")) {
        const aistudio = (window as any).aistudio;
        if (aistudio && aistudio.openSelectKey) {
          await aistudio.openSelectKey();
          setError("Please select a valid paid Cloud project API key to use the 4K model.");
        } else {
          setError("Model not accessible. It may require a paid API key.");
        }
      } else {
        setError(err.message || "An error occurred during upscaling.");
      }
    } finally {
      setIsUpscaling(false);
    }
  };

  const handleDownload = () => {
    if (!imageUrl || !imgRef.current) return;
    
    // Draw edited canvas to capture crop, rotate, filter
    try {
      const image = imgRef.current;
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error("Could not get 2D context");

      const scaleX = image.naturalWidth / image.width;
      const scaleY = image.naturalHeight / image.height;

      const isCropping = crop && crop.width > 0 && crop.height > 0;
      
      const cropX = isCropping ? crop.x * scaleX : 0;
      const cropY = isCropping ? crop.y * scaleY : 0;
      const cropWidth = isCropping ? crop.width * scaleX : image.naturalWidth;
      const cropHeight = isCropping ? crop.height * scaleY : image.naturalHeight;

      // Handle rotate size swap
      const needsSwap = (rotate / 90) % 2 !== 0;
      canvas.width = needsSwap ? cropHeight : cropWidth;
      canvas.height = needsSwap ? cropWidth : cropHeight;

      if (activeFilter) {
        ctx.filter = activeFilter;
      }

      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((rotate * Math.PI) / 180);
      ctx.translate(-cropWidth / 2, -cropHeight / 2);

      ctx.drawImage(
        image,
        cropX,
        cropY,
        cropWidth,
        cropHeight,
        0,
        0,
        cropWidth,
        cropHeight
      );

      const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `deshiai_${Date.now()}.jpg`;
      a.click();
    } catch (e) {
      console.error("Advanced download failed, using raw image", e);
      // Fallback
      const a = document.createElement("a");
      a.href = imageUrl;
      a.download = `deshiai_${Date.now()}.jpg`;
      a.click();
    }
  };

  return (
    <div className="grid grid-cols-12 gap-6 w-full h-full max-h-[800px]">
      
      {/* Sidebar Controls */}
      <div className="col-span-12 md:col-span-4 flex flex-col gap-6 shrink-0 h-full overflow-y-auto custom-scrollbar pr-2">
         <div className="bg-dark-panel border border-white/5 rounded-3xl p-6 shadow-2xl flex flex-col shrink-0">
           <h2 className="text-sm font-bold text-neon-blue mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-neon-blue animate-pulse"></span>
              IMAGE GENERATOR
           </h2>

           <textarea 
             value={prompt}
             onChange={(e) => setPrompt(e.target.value)}
             placeholder="Enter a descriptive prompt for AI image generation..."
             className="w-full h-32 md:flex-1 shrink-0 bg-black/40 border border-white/10 rounded-2xl p-4 text-sm text-gray-300 resize-none focus:outline-none focus:border-neon-blue/50 transition-colors"
           />

           <div className="mt-4">
             <label className="text-[10px] uppercase tracking-widest text-gray-500 block mb-2 font-bold">Aspect Ratio</label>
             <div className="flex flex-wrap gap-2">
               {(["1:1", "16:9", "9:16", "3:4", "4:3"] as const).map(ratio => (
                 <button
                   key={ratio}
                   onClick={() => setAspectRatio(ratio)}
                   className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${aspectRatio === ratio ? 'bg-neon-blue/20 text-neon-blue border-neon-blue' : 'bg-transparent text-gray-400 border-white/10 hover:border-white/30'}`}
                 >
                   {ratio}
                 </button>
               ))}
             </div>
           </div>

           <div className="mt-4">
             {referenceImage ? (
               <div className="relative w-full h-24 rounded-2xl overflow-hidden border border-neon-blue/30 group">
                 <img src={referenceImage} alt="Reference" className="w-full h-full object-cover opacity-60" />
                 <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />
                 <button 
                   onClick={() => { setReferenceImage(null); setReferenceImageMime(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}
                   className="absolute top-2 right-2 bg-red-500/80 hover:bg-red-500 text-white rounded-full p-1.5 opacity-0 group-hover:opacity-100 transition-opacity z-10"
                 >
                   <X className="w-3 h-3" />
                 </button>
                 <div className="absolute bottom-2 left-3 flex items-center gap-2 text-[10px] uppercase tracking-widest text-neon-blue font-bold">
                   <ImageIcon className="w-3 h-3" />
                   Image-to-Image Active
                 </div>
               </div>
             ) : (
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full h-24 rounded-2xl border border-dashed border-white/20 bg-white/5 hover:bg-white/10 transition-colors flex flex-col items-center justify-center cursor-pointer group"
                >
                  <Upload className="w-5 h-5 mb-2 text-gray-500 group-hover:text-neon-blue transition-colors" />
                  <span className="text-[10px] uppercase tracking-widest text-gray-400 font-bold group-hover:text-neon-blue transition-colors">
                    Upload Reference Image
                  </span>
                </div>
             )}
             <input type="file" ref={fileInputRef} onChange={handleReferenceUpload} className="hidden" accept="image/*" />
           </div>

           <div className="mt-4 flex flex-col gap-4">
              <AIButton 
                variant="primary" 
                className="w-full py-3"
                onClick={generateImage}
                disabled={isLoading || !prompt.trim()}
              >
                {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                {isLoading ? "SYNTHESIZING..." : "GENERATE"}
              </AIButton>
           </div>
           
           {error && (
             <div className="mt-4 p-3 border border-red-500/30 bg-red-500/10 text-red-400 text-sm rounded-xl">
               {error}
             </div>
           )}
         </div>

         {/* Extended Editing Toolkit Sidebar Block */}
         {imageUrl && (
           <div className="bg-dark-sidebar border border-white/5 rounded-3xl p-6 shadow-2xl flex flex-col shrink-0 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="flex justify-between items-center">
                 <h3 className="text-sm font-bold text-white flex items-center gap-2">
                   <SlidersHorizontal className="w-4 h-4 text-neon-blue" />
                   Editor Toolkit
                 </h3>
                 <button 
                    onClick={() => setIsEditing(!isEditing)}
                    className={`text-[10px] uppercase tracking-widest font-bold px-3 py-1.5 rounded-full border transition-all ${isEditing ? 'bg-neon-blue text-white border-neon-blue' : 'bg-transparent text-gray-400 border-white/20 hover:border-white/50'}`}
                 >
                    {isEditing ? "Done Editing" : "Enter Edit Mode"}
                 </button>
              </div>

              {isEditing && (
                 <>
                    <div className="space-y-3">
                       <p className="text-xs text-gray-400 font-medium flex items-center gap-2">
                         <RotateCw className="w-3 h-3" /> Transform
                       </p>
                       <div className="flex gap-2">
                          <button onClick={() => setRotate(r => r - 90)} className="flex-1 bg-dark-bg border border-white/10 hover:border-neon-blue/50 text-gray-300 rounded-xl py-2 flex items-center justify-center transition-colors">
                             <RotateCcw className="w-4 h-4" />
                          </button>
                          <button onClick={() => setRotate(r => r + 90)} className="flex-1 bg-dark-bg border border-white/10 hover:border-neon-blue/50 text-gray-300 rounded-xl py-2 flex items-center justify-center transition-colors">
                             <RotateCw className="w-4 h-4" />
                          </button>
                          <button onClick={() => { setIsEditing(true); setCrop(undefined); }} className="flex-1 bg-dark-bg border border-white/10 hover:border-neon-blue/50 text-gray-300 rounded-xl py-2 flex items-center justify-center transition-colors" title="Select area on image to crop">
                             <CropIcon className="w-4 h-4" />
                          </button>
                       </div>
                    </div>

                    <div className="space-y-3">
                       <p className="text-xs text-gray-400 font-medium flex items-center gap-2">
                         <Palette className="w-3 h-3" /> Neural Filters
                       </p>
                       <div className="grid grid-cols-2 gap-2">
                          {FILTERS.map(f => (
                             <button
                               key={f.name}
                               onClick={() => setActiveFilter(f.value)}
                               className={`text-xs py-2 rounded-xl border transition-all ${
                                 activeFilter === f.value 
                                 ? 'bg-neon-blue/20 text-neon-blue border-neon-blue shadow-[0_0_10px_rgba(0,217,255,0.2)]' 
                                 : 'bg-dark-bg/50 border-white/10 text-gray-400 hover:border-white/30'
                               }`}
                             >
                               {f.name}
                             </button>
                          ))}
                       </div>
                    </div>
                 </>
              )}
           </div>
         )}
      </div>

      {/* Main Canvas */}
      <div className={`col-span-12 md:col-span-8 border ${isEditing ? 'border-neon-blue/50 shadow-[0_0_30px_rgba(0,217,255,0.1)]' : 'border-white/5'} bg-dark-panel rounded-3xl flex items-center justify-center relative overflow-hidden group min-h-[400px] transition-all`}>
        {isLoading || isUpscaling ? (
          <div className="flex flex-col items-center gap-4 text-gray-400">
             <div className="relative">
                <div className="w-16 h-16 border-4 border-dark-bg border-t-neon-blue rounded-full animate-spin" />
             </div>
             <p className="text-[10px] tracking-widest uppercase animate-pulse text-neon-blue">
               {isUpscaling ? "Upscaling to 4K Resolution..." : "Generating Image"}
             </p>
          </div>
        ) : imageUrl ? (
          <div className="relative w-full h-full p-6 flex flex-col items-center justify-center bg-black/50 overflow-auto">
            
            <div className="max-w-full max-h-full flex items-center justify-center">
              {isEditing ? (
                 <ReactCrop crop={crop} onChange={c => setCrop(c)} className="max-w-full max-h-full shadow-[0_0_30px_rgba(0,217,255,0.15)]">
                   <img 
                     ref={imgRef}
                     src={imageUrl} 
                     alt="Edit Target" 
                     className="max-w-full max-h-[600px] object-contain transition-transform duration-300"
                     style={{ transform: `rotate(${rotate}deg)`, filter: activeFilter }}
                   />
                 </ReactCrop>
              ) : (
                 <img 
                   ref={imgRef}
                   src={imageUrl} 
                   alt="Generated Concept" 
                   className="max-w-full max-h-full rounded-2xl shadow-[0_0_30px_rgba(0,217,255,0.15)] object-contain transition-transform"
                   style={{ transform: `rotate(${rotate}deg)`, filter: activeFilter }}
                 />
              )}
            </div>
            
            {/* Actions Panel Floating */}
            <div className={`absolute bottom-8 right-8 ${isEditing ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'} transition-opacity flex flex-wrap items-center gap-3 backdrop-blur-md bg-black/40 p-2 border border-white/10 rounded-2xl`}>
              {!isEditing && (
                <AIButton variant="primary" size="sm" onClick={handleUpscale} disabled={isUpscaling} className="flex items-center gap-2 px-4 whitespace-nowrap">
                  <Sparkles className="w-4 h-4" /> Upscale to 4K
                </AIButton>
              )}
              {isEditing ? (
                 <AIButton variant="primary" size="sm" onClick={() => setIsEditing(false)} className="flex items-center gap-2 px-4 shadow-[0_0_15px_rgba(0,217,255,0.3)]">
                   <Save className="w-4 h-4" /> Apply Edits
                 </AIButton>
              ) : null}
              <AIButton variant="secondary" size="sm" onClick={handleDownload} className="flex items-center gap-2 px-4">
                <Download className="w-4 h-4" /> Download
              </AIButton>
            </div>
          </div>
        ) : (
          <div className="text-center text-gray-500 text-[10px] tracking-widest uppercase flex flex-col items-center gap-3">
             <Monitor className="w-12 h-12 opacity-20" />
             <p>Awaiting Input Sequence</p>
          </div>
        )}
      </div>

    </div>
  );
}
