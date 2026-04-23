import { GoogleGenAI } from "@google/genai";

const getGeminiClient = async () => {
  let apiKey = process.env.GEMINI_API_KEY || '';
  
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

/**
 * Detects if the prompt is in Bengali (or other non-English language) 
 * and automatically translates it to English using a fast Gemini model.
 */
export async function translateToEnglishIfNeeded(text: string): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) return trimmed;

  try {
    const ai = await getGeminiClient();
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-preview", // Use 3.1 flash model for fast translation
      contents: `You are an automatic translation engine for a system pipeline.
Your task:
1. Detect the language of the following text.
2. If it is in Bengali (or any non-English language), output its exact English translation.
3. If it is already completely in English, output the exact same text without modifications.
4. DO NOT add explanations, quotation marks, conversational text, or prefixes like "Translation:". Output ONLY the final English string.

Text:
${trimmed}`,
      config: {
        temperature: 0.1, // Low temperature for deterministic translation
      }
    });

    const translated = response.text?.trim();
    return translated || trimmed;
  } catch (error) {
    console.error("Translation to English failed. Proceeding with original text.", error);
    return trimmed;
  }
}
