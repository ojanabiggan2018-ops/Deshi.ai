import { useState, useRef, useEffect } from "react";
import { Upload, User, Settings as SettingsIcon, Save } from "lucide-react";
import { AIButton } from "@/components/ui/AIButton";

export function SettingsPage() {
  const [profilePic, setProfilePic] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const savedPic = localStorage.getItem("userProfilePic");
    if (savedPic) {
      setProfilePic(savedPic);
    }
  }, []);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      // Resize large images before storing to base64 localStorage to prevent thread blocking & quota limits
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const maxSize = 256;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > maxSize) {
              height = Math.round((height * maxSize) / width);
              width = maxSize;
            }
          } else {
            if (height > maxSize) {
              width = Math.round((width * maxSize) / height);
              height = maxSize;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (ctx) {
             ctx.drawImage(img, 0, 0, width, height);
             const compressedBase64 = canvas.toDataURL("image/jpeg", 0.7);
             setProfilePic(compressedBase64);
          }
        };
        if (event.target?.result) {
          img.src = event.target.result as string;
        }
      };
      reader.readAsDataURL(file);
    } catch (e) {
      console.error("Failed to process image", e);
    }
  };

  const handleSave = () => {
    if (profilePic) {
      localStorage.setItem("userProfilePic", profilePic);
      // Dispatch an event to update the layout profile avatar in real-time
      window.dispatchEvent(new Event("profilePicUpdated"));
    }
    alert("Settings Saved successfully!");
  };

  return (
    <div className="max-w-4xl w-full mx-auto animate-in fade-in zoom-in-95 duration-500">
      <div className="mb-10 text-center sm:text-left">
        <h1 className="text-4xl md:text-5xl font-black uppercase tracking-tight flex items-center justify-center sm:justify-start gap-4">
          <SettingsIcon className="w-10 h-10 text-neon-blue" />
          SYSTEM <span className="text-neon-blue">SETTINGS</span>
        </h1>
        <p className="text-gray-400 mt-2 tracking-wide">
          Configure your user identity and system preferences.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Profile Settings Panel */}
        <div className="md:col-span-2 bg-dark-panel border border-white/5 rounded-3xl p-8 shadow-2xl flex flex-col gap-6">
          <h2 className="text-xl font-bold border-b border-white/10 pb-4">Profile Configuration</h2>
          
          <div className="flex flex-col sm:flex-row gap-8 items-center sm:items-start">
            <div className="relative group">
              <div className="w-32 h-32 rounded-full border-2 border-neon-blue/40 p-1 shadow-[0_0_20px_rgba(0,217,255,0.2)] bg-dark-bg flex items-center justify-center overflow-hidden">
                {profilePic ? (
                  <img src={profilePic} alt="Profile" className="w-full h-full object-cover rounded-full" />
                ) : (
                  <User className="w-16 h-16 text-gray-600" />
                )}
              </div>
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="absolute inset-0 bg-black/60 rounded-full flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-xl"
              >
                <Upload className="w-6 h-6 text-neon-blue mb-1" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-white">Upload</span>
              </button>
            </div>

            <div className="flex-1 w-full space-y-4">
              <div>
                <label className="block text-[10px] uppercase tracking-widest text-gray-400 mb-2">Display Name</label>
                <input 
                  type="text" 
                  defaultValue="User"
                  className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-sm text-white focus:outline-none focus:border-neon-blue/50 transition-colors" 
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-widest text-gray-400 mb-2">Email Address</label>
                <input 
                  type="email" 
                  defaultValue="user@deshiai.com"
                  disabled
                  className="w-full bg-black/40 border border-white/5 rounded-xl p-4 text-sm text-gray-500 cursor-not-allowed" 
                />
              </div>
              <div className="pt-2 flex gap-4">
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleImageUpload} 
                  accept="image/*" 
                  className="hidden" 
                />
                <AIButton variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                  Change Avatar
                </AIButton>
              </div>
            </div>
          </div>
        </div>

        {/* Action Panel */}
        <div className="bg-dark-panel border border-white/5 rounded-3xl p-8 shadow-2xl flex flex-col gap-6 h-fit">
          <h2 className="text-xl font-bold border-b border-white/10 pb-4">Actions</h2>
          <p className="text-xs text-gray-400 leading-relaxed">
            Ensure you save any changes made to your profile configuration so they reflect across the AI Control Center.
          </p>
          <AIButton variant="primary" className="w-full flex items-center justify-center gap-2" onClick={handleSave}>
            <Save className="w-4 h-4" /> Save Changes
          </AIButton>
        </div>
      </div>
    </div>
  );
}
