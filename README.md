# AI Meme Generator 

A modern, glassmorphism-styled **AI Meme Generator** built using **React + Vite** with a **Node.js backend**.
The application allows users to create memes using templates or AI-generated images powered by **Hugging Face (FLUX.1-dev)**.

---

## Features

- **AI Image Generation**  
  Generate meme images from text prompts using the **FLUX.1-dev** model via Hugging Face.

- **Meme Templates**  
  Choose from a collection of popular meme templates.

- **Advanced Text Editing**  
  Add, move, resize, and customize text layers with color controls.

- **Manual Image Upload**  
  Upload your own images and convert them into memes.

- **Download as PNG**  
  Export and save your memes in high-quality PNG format.

---

## Tech Stack

- **Frontend:** React, Vite, CSS
- **Backend:** Node.js, Express
- **APIs:**  
  - Imgflip (meme templates)  
  - Hugging Face (AI image generation)

---

## Setup

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Environment Setup**
   Ensure your `.env` file has a valid Hugging Face token:
   ```env
   HF_TOKEN=hf_...
   PORT=5000
   MODEL_ID=black-forest-labs/FLUX.1-dev
   ```

## Running the App

1. **Start the Backend** (Terminal 1)
   ```bash
   node server.js
   ```

2. **Start the Frontend** (Terminal 2)
   ```bash
   npm run dev
   ```

Open http://localhost:5173 to start creating!
