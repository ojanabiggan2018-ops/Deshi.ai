import { useState } from "react";
import { Check, Info } from "lucide-react";
import { AIButton } from "@/components/ui/AIButton";

export function PricingPage() {
  const [showModal, setShowModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);

  const handleSubscribe = (plan: string) => {
    setSelectedPlan(plan);
    setShowModal(true);
  };

  return (
    <div className="flex flex-col items-center w-full relative h-full">
      <div className="text-center mb-16 mt-8">
        <h1 className="text-4xl md:text-5xl font-bold uppercase">
          Upgrade <span className="text-neon-blue">Status</span>
        </h1>
        <p className="text-gray-400 mt-4 max-w-lg mx-auto">
          Unlock higher generation limits and advanced inference models.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl">
        {/* Basic Tier */}
        <div className="p-8 rounded-3xl bg-white/5 border border-white/10 relative hover:border-white/20 transition-all flex flex-col h-full shadow-2xl">
          <h3 className="text-2xl font-bold text-white">Basic</h3>
          <p className="text-[10px] text-gray-400 uppercase tracking-widest mt-1">Perfect for starters</p>

          <div className="mt-8 mb-6">
            <span className="text-5xl font-black text-white">149</span>
            <span className="text-gray-400 ml-2 font-bold uppercase tracking-widest">BDT</span>
            <span className="text-gray-500 text-[10px] ml-1 uppercase">/ month</span>
          </div>
          
          <ul className="space-y-4 mb-8 flex-1">
            {['100 Image Generations / mo', 'Standard Gemini API Access', 'Community Support', 'Access to DMs'].map(ft => (
              <li key={ft} className="flex items-center gap-3 text-gray-300 text-sm font-medium">
                <div className="bg-white/10 p-1 rounded-lg"><Check className="w-3 h-3 text-gray-300" /></div>
                {ft}
              </li>
            ))}
          </ul>
          
          <button 
            className="w-full py-4 rounded-xl bg-white/10 text-xs font-bold hover:bg-white/20 transition-colors text-white uppercase tracking-widest"
            onClick={() => handleSubscribe('Basic - 149 BDT')}
          >
            Select Basic
          </button>
        </div>

        {/* Pro Tier - Highlighted */}
        <div className="p-8 rounded-3xl bg-neon-blue/10 border border-neon-blue/40 relative shadow-[0_0_30px_rgba(0,217,255,0.15)] flex flex-col h-full overflow-hidden">
          <div className="absolute -top-10 -right-10 w-32 h-32 bg-neon-blue/20 rounded-full blur-3xl"></div>
          <div className="absolute top-0 right-6 bg-neon-blue text-black text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-b-lg">
            Recommended
          </div>
          
          <h3 className="text-2xl font-bold text-neon-blue">Pro</h3>
          <p className="text-[10px] text-neon-blue/70 uppercase tracking-widest mt-1">Unlimited generation</p>

          <div className="mt-8 mb-6">
            <span className="text-5xl font-black text-neon-blue">299</span>
            <span className="text-neon-blue/70 ml-2 font-bold uppercase tracking-widest">BDT</span>
            <span className="text-gray-500 text-[10px] ml-1 uppercase">/ month</span>
          </div>
          
          <ul className="space-y-4 mb-8 flex-1">
            {['Unlimited Image Generations', 'Priority Gemini API Access', 'Early access to new features', '24/7 Priority Support'].map(ft => (
              <li key={ft} className="flex items-center gap-3 text-gray-300 text-sm font-medium">
                <div className="bg-neon-blue/20 p-1 rounded-lg"><Check className="w-3 h-3 text-neon-blue" /></div>
                {ft}
              </li>
            ))}
          </ul>
          
          <button 
            className="w-full py-4 rounded-xl bg-neon-blue text-black font-bold shadow-[0_0_20px_rgba(0,217,255,0.4)] hover:scale-[1.02] transition-transform text-xs uppercase tracking-widest"
            onClick={() => handleSubscribe('Pro - 299 BDT')}
          >
            Select Pro
          </button>
        </div>
      </div>

      {/* Mock BKash Modal */}
      {showModal && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-dark-panel border border-white/10 max-w-md w-full rounded-3xl overflow-hidden shadow-2xl relative">
             <div className="absolute inset-0 bg-gradient-to-t from-[#e2136e]/10 to-transparent pointer-events-none" />
             <div className="p-8 text-white text-center relative z-10">
                <div className="flex justify-center mb-6">
                   <div className="flex items-center gap-3 bg-[#e2136e]/10 border border-[#e2136e]/30 p-3 rounded-2xl">
                     <div className="w-10 h-10 bg-[#e2136e] rounded-lg flex items-center justify-center font-black text-white text-xs">
                       bK
                     </div>
                     <span className="text-lg font-bold">bKash Gateway</span>
                   </div>
                </div>
                
                <h3 className="text-xl mb-2 font-semibold">Payment Mockup</h3>
                <p className="opacity-70 mb-6 text-sm">You are subscribing to: <span className="text-neon-blue">{selectedPlan}</span></p>
                
                <div className="bg-white/5 p-4 rounded-xl border border-white/10 text-left mb-6 flex items-start gap-3">
                  <Info className="w-5 h-5 mt-0.5 shrink-0 text-gray-400" />
                  <p className="text-[10px] uppercase tracking-widest text-gray-400 leading-relaxed">This is a mock implementation. No real transaction will occur. Enter any mock phone number and PIN to proceed.</p>
                </div>

                <div className="space-y-4 text-left">
                  <div>
                    <label className="block text-[10px] uppercase tracking-widest text-gray-400 mb-2">bKash Account Number</label>
                    <input type="text" placeholder="01XXXXXXXXX" className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-sm text-white focus:outline-none focus:border-[#e2136e]/50 transition-colors" />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-widest text-gray-400 mb-2">PIN</label>
                    <input type="password" placeholder="•••••" className="w-full bg-black/40 border border-white/10 rounded-xl p-4 text-sm text-white focus:outline-none focus:border-[#e2136e]/50 transition-colors" />
                  </div>
                </div>

                <div className="flex items-center gap-4 mt-8">
                  <button 
                    onClick={() => setShowModal(false)}
                    className="flex-1 p-4 rounded-xl bg-white/5 border border-white/10 text-xs font-bold uppercase tracking-widest hover:bg-white/10 transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={() => {
                      alert("Mock Payment Successful!");
                      setShowModal(false);
                    }}
                    className="flex-1 p-4 bg-[#e2136e] text-white rounded-xl text-xs font-bold uppercase tracking-widest shadow-[0_0_20px_rgba(226,19,110,0.4)] hover:scale-[1.02] transition-transform"
                  >
                    Confirm
                  </button>
                </div>
             </div>
          </div>
        </div>
      )}
    </div>
  );
}
