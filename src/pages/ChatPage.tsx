import { useState, useRef, useEffect, useCallback } from "react";
import { Send, User, Bot, Loader2, Image as ImageIcon, Mic, X, MessageSquare, Plus, Trash2, Menu, Volume2, Square, Zap } from "lucide-react";
import { GoogleGenAI } from "@google/genai";
import { cn } from "@/lib/utils";

const geminiApiKey = process.env.GEMINI_API_KEY || '';
const ai = new GoogleGenAI({ apiKey: geminiApiKey });

interface ChatMessage {
  role: 'user' | 'model';
  content: string;
  image?: { base64: string; mime: string };
}

interface ChatSession {
  id: string;
  title: string;
  updatedAt: number;
  messages: ChatMessage[];
}

export function ChatPage() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string>(() => `session-${Date.now()}`);
  const [messages, setMessages] = useState<ChatMessage[]>([]); // Start empty
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [selectedImage, setSelectedImage] = useState<{ base64: string, mime: string } | null>(null);
  const [showHistoryMobile, setShowHistoryMobile] = useState(false);
  const [playingIdx, setPlayingIdx] = useState<number | null>(null);
  
  const endOfMessagesRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  // Load Sessions
  useEffect(() => {
    try {
      const stored = localStorage.getItem('deshiai_chat_history');
      if (stored) {
        const parsed = JSON.parse(stored);
        setSessions(parsed);
      }
    } catch (e) {
      console.error("Failed to parse sessions", e);
    }
  }, []);

  // Save Sessions
  useEffect(() => {
    if (messages.length > 0) {
      setSessions(prev => {
        const existingIdx = prev.findIndex(s => s.id === currentSessionId);
        let title = prev[existingIdx]?.title || "New Chat";
        
        if (title === "New Chat" && messages.length > 0 && messages[0].role === 'user') {
            title = messages[0].content.slice(0, 30) + (messages[0].content.length > 30 ? "..." : "");
            if (!title && messages[0].image) title = "Image Query";
        }

        const newSession: ChatSession = {
          id: currentSessionId,
          title,
          updatedAt: Date.now(),
          messages
        };

        const newSessions = [...prev];
        if (existingIdx >= 0) {
          newSessions[existingIdx] = newSession;
        } else {
          newSessions.unshift(newSession);
        }

        newSessions.sort((a,b) => b.updatedAt - a.updatedAt);
        
        try {
          const limited = newSessions.slice(0, 50);
          localStorage.setItem('deshiai_chat_history', JSON.stringify(limited));
          return limited;
        } catch(e: any) {
          return newSessions;
        }
      });
    }
  }, [messages, currentSessionId]);

  const handleNewChat = () => {
    setCurrentSessionId(`session-${Date.now()}`);
    setMessages([]);
    setInput("");
    setSelectedImage(null);
    setShowHistoryMobile(false);
  };

  const loadChat = (sessionId: string) => {
    const session = sessions.find(s => s.id === sessionId);
    if (session) {
      setCurrentSessionId(session.id);
      setMessages(session.messages);
      setShowHistoryMobile(false);
    }
  };

  const deleteChat = (sessionId: string) => {
    setSessions(prev => {
      const filtered = prev.filter(s => s.id !== sessionId);
      localStorage.setItem('deshiai_chat_history', JSON.stringify(filtered));
      if (currentSessionId === sessionId) {
         handleNewChat();
      }
      return filtered;
    });
  };
  
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognition = window.SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = false;
        recognitionRef.current.interimResults = false;
        recognitionRef.current.lang = 'en-US';

        recognitionRef.current.onresult = (event: any) => {
          const text = event.results[0][0].transcript;
          setInput(prev => prev + (prev.length > 0 ? " " : "") + text);
          setIsRecording(false);
        };

        recognitionRef.current.onerror = (event: any) => {
          console.error("Speech recognition error", event.error);
          setIsRecording(false);
        };

        recognitionRef.current.onend = () => {
          setIsRecording(false);
        };
      }
    }
  }, []);

  const toggleRecording = useCallback(() => {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
    } else {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
          setIsRecording(true);
        } catch (e) {}
      } else {
        alert("Speech recognition isn't supported in this browser.");
      }
    }
  }, [isRecording]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const maxSize = 512;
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
           setSelectedImage({ base64: compressedBase64, mime: "image/jpeg" });
        }
      };
      if (event.target?.result) {
        img.src = event.target.result as string;
      }
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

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

  const handleSend = async (overrideInput?: string) => {
    const textToSend = overrideInput ?? input.trim();
    if (!textToSend && !selectedImage) return;

    setInput("");
    
    const imagePayload = selectedImage;
    if (fileInputRef.current) fileInputRef.current.value = "";
    setSelectedImage(null);
    
    setMessages(prev => [...prev, { role: 'user', content: textToSend, image: imagePayload || undefined }]);
    setIsLoading(true);

    try {
      const localAi = await getGeminiClient();

      const contents = messages.map(m => {
        const parts: any[] = [];
        if (m.content) parts.push({ text: m.content });
        if (m.image) {
           parts.push({
             inlineData: { data: m.image.base64.split(",")[1], mimeType: m.image.mime }
           });
        }
        return { role: m.role, parts };
      });
      
      const newParts: any[] = [];
      if (textToSend) newParts.push({ text: textToSend });
      if (imagePayload) {
        newParts.push({
          inlineData: { data: imagePayload.base64.split(",")[1], mimeType: imagePayload.mime }
        });
      }
      contents.push({ role: 'user', parts: newParts });

      const response = await localAi.models.generateContent({
        model: "gemini-3.1-pro-preview",
        contents,
        config: {
          systemInstruction: "You are DESHIAI, a highly intelligent AI assistant. You must understand and reply accurately in the language the user speaks to you (specifically Bengali or English). Keep your responses concise and well-formatted.",
        }
      });
      
      if (response.text) {
        setMessages(prev => [...prev, { role: 'model', content: response.text! }]);
      }
    } catch (error: any) {
      console.error(error);
      setMessages(prev => [...prev, { role: 'model', content: `[SYSTEM ERROR] ${error.message}` }]);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleTTS = (text: string, idx: number) => {
    if (playingIdx === idx) {
      window.speechSynthesis.cancel();
      setPlayingIdx(null);
    } else {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      const englishVoices = voices.filter(v => v.lang.startsWith('en'));
      if (englishVoices.length > 0) {
         const googleVoice = englishVoices.find(v => v.name.includes('Google'));
         if (googleVoice) utterance.voice = googleVoice;
      }
      utterance.rate = 1.05;
      utterance.onend = () => setPlayingIdx(null);
      window.speechSynthesis.speak(utterance);
      setPlayingIdx(idx);
    }
  };

  const starterPrompts = [
    { title: "Make an image of", text: "a futuristic cyberpunk city in Dhaka at night..." },
    { title: "Summarize this text", text: "into exactly 3 brief bullet points." },
    { title: "Write a Bengali poem", text: "about the beautiful monsoon rain." },
    { title: "Fix the grammar", text: "in the following paragraph:" }
  ];

  const handleTextareaInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 200)}px`;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
      e.currentTarget.style.height = 'auto';
    }
  };

  return (
    <div className="flex h-full w-full bg-[#0d1117]">
      {/* Sidebar - Minimal Desktop History */}
      <div className={cn(
        "shrink-0 flex flex-col bg-[#010409] border-r border-white/5 transition-all z-20 absolute md:relative h-full w-64",
        showHistoryMobile ? "left-0" : "-left-full md:left-0 md:flex hidden"
      )}>
        <div className="p-4 flex items-center justify-between mt-2">
           <button onClick={handleNewChat} className="flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-white text-sm font-medium transition-colors border border-white/10">
              <Plus className="w-4 h-4" /> New Chat
           </button>
           <button onClick={() => setShowHistoryMobile(false)} className="md:hidden ml-2 p-2 text-gray-400 hover:text-white">
             <X className="w-5 h-5" />
           </button>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
           {sessions.map(session => (
              <div key={session.id} className={cn("p-2 px-3 rounded-lg cursor-pointer group relative transition-colors flex items-center gap-3", currentSessionId === session.id ? "bg-white/10" : "hover:bg-white/5")} onClick={() => loadChat(session.id)}>
                <MessageSquare className="w-3.5 h-3.5 shrink-0 text-gray-500" />
                <div className="flex-1 overflow-hidden">
                   <p className="text-[13px] truncate font-medium text-gray-300 group-hover:text-white transition-colors">{session.title}</p>
                </div>
                <button onClick={(e) => { e.stopPropagation(); deleteChat(session.id); }} className="opacity-0 group-hover:opacity-100 p-1 text-gray-500 hover:text-red-400 transition-colors">
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
           ))}
        </div>
      </div>

      {/* Main Chat Interface */}
      <div className="flex-1 flex flex-col h-full relative">
        <div className="absolute top-4 left-4 md:hidden z-10">
          <button onClick={() => setShowHistoryMobile(true)} className="p-2 text-gray-400 hover:text-white bg-[#010409] rounded-xl border border-white/5 shadow-md">
            <Menu className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pb-48 pt-10 scroll-smooth px-4">
          <div className="max-w-3xl mx-auto flex flex-col space-y-8">
            
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center pt-20 pb-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
                <div className="w-16 h-16 rounded-2xl bg-neon-blue/10 border border-neon-blue/40 flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(0,217,255,0.2)]">
                  <Zap className="w-8 h-8 text-neon-blue" />
                </div>
                <h1 className="text-4xl font-bold tracking-tight text-white mb-2">
                  DESHI<span className="text-neon-blue">AI</span>
                </h1>
                <p className="text-gray-400 text-lg mb-12">How can I help you today?</p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
                  {starterPrompts.map((prompt, i) => (
                    <button 
                      key={i}
                      onClick={() => handleSend(`${prompt.title} ${prompt.text}`)}
                      className="text-left p-4 rounded-2xl border border-white/5 bg-white/5 hover:bg-white/10 transition-all group flex flex-col gap-1"
                    >
                      <span className="font-semibold text-gray-200 text-sm group-hover:text-neon-blue transition-colors">{prompt.title}</span>
                      <span className="text-gray-500 text-sm">{prompt.text}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, idx) => (
                <div key={idx} className={cn("flex gap-4", msg.role === 'user' ? "flex-row-reverse" : "flex-row")}>
                  <div className={cn("w-8 h-8 rounded-full shrink-0 flex items-center justify-center mt-1 border", 
                    msg.role === 'user' 
                      ? "bg-white/10 border-white/10 text-white" 
                      : "bg-neon-blue/10 border-neon-blue/30 text-neon-blue shadow-[0_0_10px_rgba(0,217,255,0.2)]")}>
                    {msg.role === 'user' ? <User className="w-4 h-4" /> : <Zap className="w-4 h-4" />}
                  </div>
                  
                  <div className="flex flex-col gap-2 max-w-[85%]">
                    {msg.image && (
                      <div className="max-w-[300px] rounded-2xl overflow-hidden border border-white/10 shadow-lg">
                         <img src={msg.image.base64} alt="User Upload" className="w-full h-auto object-cover" />
                      </div>
                    )}
                    {msg.content && (
                      <div className={cn("px-5 py-3.5 rounded-3xl text-[15px] leading-relaxed whitespace-pre-wrap font-sans break-words",
                        msg.role === 'user'
                          ? "bg-white/10 text-white rounded-tr-sm"
                          : "bg-transparent text-gray-200"
                      )}>
                        {msg.content}
                      </div>
                    )}
                    
                    {msg.role === 'model' && (
                      <div className="flex items-center mt-1 ml-4 justify-start">
                        <button 
                          onClick={() => toggleTTS(msg.content, idx)}
                          className="flex items-center gap-1.5 text-gray-500 hover:text-white transition-colors"
                          title="Read Aloud"
                        >
                          {playingIdx === idx ? <Square className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}

            {isLoading && (
              <div className="flex gap-4 flex-row">
                <div className="w-8 h-8 rounded-full border bg-neon-blue/10 border-neon-blue/30 text-neon-blue flex items-center justify-center mt-1 shadow-[0_0_10px_rgba(0,217,255,0.2)]">
                   <Loader2 className="w-4 h-4 animate-spin" />
                </div>
                <div className="px-5 py-3.5 flex items-center">
                  <div className="w-2 h-2 bg-neon-blue rounded-full animate-bounce mr-1"></div>
                  <div className="w-2 h-2 bg-neon-blue rounded-full animate-bounce mr-1 delay-100"></div>
                  <div className="w-2 h-2 bg-neon-blue rounded-full animate-bounce delay-200"></div>
                </div>
              </div>
            )}
            
            <div ref={endOfMessagesRef} />
          </div>
        </div>

        {/* Input Area (Centered & Floating inside Main View) */}
        <div className="absolute bottom-4 left-0 right-0 px-4 md:px-8">
          <div className="max-w-3xl mx-auto flex flex-col gap-2">
            
            {selectedImage && (
               <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-white/20 inline-block shrink-0 shadow-lg bg-black/50">
                 <img src={selectedImage.base64} alt="Selected" className="w-full h-full object-cover" />
                 <button 
                   onClick={() => { setSelectedImage(null); if (fileInputRef.current) fileInputRef.current.value = ""; }}
                   className="absolute top-1 right-1 bg-black/60 hover:bg-black text-white rounded-full p-1 transition-colors"
                 >
                   <X className="w-3 h-3" />
                 </button>
               </div>
            )}

            <form 
              onSubmit={(e) => { e.preventDefault(); handleSend(); }}
              className="relative w-full flex items-end bg-[#161b22] border border-white/10 rounded-3xl shadow-xl overflow-hidden transition-all focus-within:border-neon-blue/50 focus-within:ring-1 focus-within:ring-neon-blue/30"
            >
              <input 
                 type="file" 
                 ref={fileInputRef} 
                 onChange={handleImageUpload} 
                 className="hidden" 
                 accept="image/*" 
              />
              <button
                 type="button"
                 onClick={() => fileInputRef.current?.click()}
                 className="shrink-0 p-4 text-gray-500 hover:text-white transition-colors"
                 title="Upload Image"
              >
                 <ImageIcon className="w-5 h-5" />
              </button>
              
              <textarea 
                 value={input}
                 onChange={handleTextareaInput}
                 onKeyDown={handleKeyDown}
                 disabled={isLoading}
                 placeholder="Message DESHIAI"
                 rows={1}
                 className="flex-1 max-h-48 bg-transparent py-4 text-white text-[15px] resize-none focus:outline-none placeholder:text-gray-500 custom-scrollbar"
                 style={{ minHeight: '56px' }}
              />

              <button
                 type="button"
                 onClick={toggleRecording}
                 className={cn("shrink-0 p-4 transition-colors", isRecording ? "text-red-500 animate-pulse" : "text-gray-500 hover:text-white")}
                 title="Voice Input"
              >
                 <Mic className="w-5 h-5" />
              </button>

              <button 
                type="submit" 
                disabled={isLoading || (!input.trim() && !selectedImage)}
                className="shrink-0 m-2 p-2.5 rounded-full bg-white text-black hover:bg-gray-200 transition-colors disabled:opacity-40 disabled:pointer-events-none"
              >
                <div className={cn("transition-transform", isLoading ? "" : "group-hover:translate-x-0.5 group-hover:-translate-y-0.5")}>
                 <Send className="w-4 h-4 ml-[2px]" />
                </div>
              </button>
            </form>
            <div className="text-center">
              <span className="text-[11px] text-gray-500">DESHIAI can make mistakes. Check important info.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
