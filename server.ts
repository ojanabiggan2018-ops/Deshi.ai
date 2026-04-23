import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import * as dotenv from 'dotenv';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API endpoints
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Hugging Face Image Gen Proxy
  app.post("/api/image", async (req, res) => {
    try {
      const { prompt } = req.body;
      const apiKey = process.env.HUGGINGFACE_API_KEY;
      
      if (!apiKey) {
        return res.status(500).json({ error: "HUGGINGFACE_API_KEY not set" });
      }

      if (!prompt) {
        return res.status(400).json({ error: "Prompt is required" });
      }

      // Using Stable Diffusion v1.5 or another HuggingFace model
      const response = await fetch(
        "https://api-inference.huggingface.co/models/stabilityai/stable-diffusion-3.5-large",
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          method: "POST",
          body: JSON.stringify({ inputs: prompt }),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error("HF API Error:", errorText);
        return res.status(response.status).json({ error: "Image generation failed" });
      }

      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const base64 = buffer.toString("base64");
      
      res.json({ image: `data:image/jpeg;base64,${base64}` });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Removed Video API Proxy as per instructions

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production serving
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
