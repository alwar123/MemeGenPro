import express from "express";
import cors from "cors";
import fetch from "node-fetch";
import dotenv from "dotenv";
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

// ---- CONFIG ----
const HF_TOKEN = process.env.HF_TOKEN || "hf_your_token_here"; // put your token in .env ideally
const MODEL_ID = process.env.HF_MODEL || "black-forest-labs/FLUX.1-dev"; // you can change to CompVis/stable-diffusion-v1-4
const PORT = 5000;

// Quick health
app.get("/", (req, res) => res.json({ ok: true, model: MODEL_ID }));

// Core generation route (frontend should POST here with {prompt})
app.post("/generate", async (req, res) => {
  const { prompt } = req.body || {};
  if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
    return res.status(400).json({ error: "Missing prompt" });
  }
  if (!HF_TOKEN) {
    return res.status(500).json({ error: "HF_TOKEN missing on server" });
  }

  try {
    // ---- TRY 1: Router binary (png) ----
    let r = await fetch(
      `https://router.huggingface.co/hf-inference/models/${MODEL_ID}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${HF_TOKEN}`,
          "Content-Type": "application/json",
          Accept: "image/png"
        },
        body: JSON.stringify({
          inputs: prompt,
          parameters: {
            guidance_scale: 7.5,
            num_inference_steps: 28,
          },
        }),
      }
    );

    // Model warming up
    if (r.status === 202 || r.status === 503) {
      return res.json({ error: "⏳ Model warming up. Try again in a few seconds." });
    }

    const ct = r.headers.get("content-type") || "";

    // If we got an image directly
    if (r.ok && ct.includes("image")) {
      const buf = Buffer.from(await r.arrayBuffer());
      return res.json({ image: buf.toString("base64") });
    }

    // If we got JSON (error or base64 payload)
    let json;
    try {
      json = await r.json();
    } catch {
      // not JSON, fall through
    }

    if (json) {
      // some endpoints return { images: ["<base64>", ...] }
      if (json.images && Array.isArray(json.images) && json.images[0]) {
        return res.json({
          image: json.images[0].includes("base64,")
            ? json.images[0].split("base64,")[1]
            : json.images[0]
        });
      }
      // Return nice error if present
      if (json.error) {
        // fall through to try v1/generate_image as a second attempt
      }
    }

    // ---- TRY 2: v1/generate_image JSON (Router) ----
    r = await fetch("https://router.huggingface.co/v1/generate_image", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${HF_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL_ID,
        prompt,
      }),
    });

    if (r.status === 202 || r.status === 503) {
      return res.json({ error: "⏳ Model warming up. Try again in a few seconds." });
    }

    if (!r.ok) {
      const txt = await r.text();
      console.log("HF error:", r.status, txt.slice(0, 200));
      return res.json({ error: "⚠️ AI failed. Try different prompt." });
    }

    const data = await r.json();
    if (data?.images && data.images[0]) {
      return res.json({
        image: data.images[0].includes("base64,")
          ? data.images[0].split("base64,")[1]
          : data.images[0]
      });
    }

    return res.json({ error: "⚠️ AI failed. Try different prompt." });

  } catch (err) {
    console.error("Server /generate error:", err);
    return res.status(500).json({ error: "Server error" });
  }
});

// 🧠 AI Caption Route (Vision)
app.post("/caption", async (req, res) => {
  const { imageUrl } = req.body;
  if (!imageUrl) return res.status(400).json({ error: "No image URL" });

  // 1. Check if it's a base64 Data URL (BLIP API usually needs a real URL or raw bytes)
  if (imageUrl.startsWith("data:")) {
    return res.json({ error: "⚠️ Use a public URL (Imgflip). Local/AI-generated images (base64) are not supported by this model yet." });
  }

  try {
    const response = await fetch(
      "https://api-inference.huggingface.co/models/Salesforce/blip-image-captioning-base",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${HF_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ inputs: imageUrl }),
      }
    );

    if (!response.ok) {
      console.error("Caption Error Status:", response.status);
      return res.json({ error: "⚠️ AI Vision failed (Model busy or type unsupported)" });
    }

    const result = await response.json();
    if (Array.isArray(result) && result[0]?.generated_text) {
      return res.json({ caption: result[0].generated_text });
    }

    if (result.error && result.error.includes("loading")) {
      return res.json({ error: "⏳ Vision model warming up..." });
    }

    return res.json({ error: "Could not caption" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Backend running → http://localhost:${PORT}`);
  console.log(`🔑 HF token set    → ${HF_TOKEN ? "yes" : "no"}`);
  console.log(`🎨 Model           → ${MODEL_ID}`);
});
