import { useState, useEffect } from "react";
import html2canvas from "html2canvas";
import confetti from "canvas-confetti";

const FONTS = [
  { name: "Impact", val: "Impact" },
  { name: "Poppins", val: "'Poppins', sans-serif" },
  { name: "Oswald", val: "'Oswald', sans-serif" },
  { name: "Anton", val: "'Anton', sans-serif" },
  { name: "Creepster", val: "'Creepster', cursive" },
];

const STICKERS = [
  "😎", "😂", "🔥", "💯", "🤡", "🚀", "💀", "💩"
];

export default function Meme() {
  const [imageUrl, setImageUrl] = useState("https://i.imgflip.com/1bij.jpg");
  const [allMemes, setAllMemes] = useState([]);
  const [customImageUrl, setCustomImageUrl] = useState("");

  // AI State
  const [aiPrompt, setAiPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isCaptioning, setIsCaptioning] = useState(false);

  // UX State
  const [imgScale, setImgScale] = useState(1);
  const [isResizing, setIsResizing] = useState(false);

  // 📝 Text Layers
  const [texts, setTexts] = useState([
    { id: 1, text: "Top Text", x: 50, y: 10, size: 36, color: "#ffffff", outline: true, font: "Impact" }
  ]);

  // 🧩 Stickers Layer
  const [stickers, setStickers] = useState([]);

  useEffect(() => {
    fetch("https://api.imgflip.com/get_memes")
      .then(res => res.json())
      .then(data => setAllMemes(data.data.memes.map(m => ({ url: m.url }))));

    // Parallax Effect
    const handleMouseMove = (e) => {
      const x = (window.innerWidth - e.pageX * 2) / 100;
      const y = (window.innerHeight - e.pageY * 2) / 100;
      document.body.style.backgroundPosition = `${50 + x}% ${50 + y}%`;
    };
    document.addEventListener("mousemove", handleMouseMove);
    return () => document.removeEventListener("mousemove", handleMouseMove);
  }, []);

  //  Random Meme
  function getMemeImage() {
    const randomIndex = Math.floor(Math.random() * allMemes.length);
    setImageUrl(allMemes[randomIndex].url);
  }

  //  AI Generate
  async function generateAIMeme() {
    if (!aiPrompt.trim()) return alert("Please enter a prompt");
    setIsGenerating(true);
    try {
      const res = await fetch("http://localhost:5000/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: aiPrompt })
      });
      const data = await res.json();
      if (data.image) {
        const prefix = data.image.startsWith("http") ? "" : "data:image/png;base64,";
        setImageUrl(`${prefix}${data.image}`);
      } else if (data.error) alert(data.error);
    } catch (err) {
      alert("Backend Error");
    } finally {
      setIsGenerating(false);
    }
  }

  //  AI Magic Caption
  async function magicCaption() {
    if (!imageUrl) return;
    setIsCaptioning(true);
    try {
      const res = await fetch("http://localhost:5000/caption", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl: imageUrl })
      });

      const data = await res.json();
      if (data.caption) {
        // Add a new text layer with the caption
        setTexts(prev => [
          ...prev,
          { id: Date.now(), text: data.caption, x: 50, y: 80, size: 28, color: "#ffffff", outline: true, font: "Poppins" }
        ]);
      } else {
        alert(data.error || "Could not caption");
      }
    } catch (err) {
      console.error(err);
      alert("Caption failed: " + (err.message || "Network Error. Is server running?"));
    } finally {
      setIsCaptioning(false);
    }
  }

  //  Updates
  function updateText(id, key, value) {
    setTexts(prev => prev.map(t => t.id === id ? { ...t, [key]: value } : t));
  }

  function addSticker(emoji) {
    setStickers(prev => [...prev, { id: Date.now(), emoji, x: 50, y: 50, size: 40 }]);
  }

  //  Drag Logic (Generic)
  function handleDrag(e, id, type) {
    const rect = e.target.parentElement.getBoundingClientRect();
    e.preventDefault(); // Stop text selection

    const onMove = (move) => {
      let newX = ((move.clientX - rect.left) / rect.width) * 100;
      let newY = ((move.clientY - rect.top) / rect.height) * 100;
      newX = Math.max(0, Math.min(100, newX));
      newY = Math.max(0, Math.min(100, newY));

      if (type === 'text') {
        setTexts(prev => prev.map(t => t.id === id ? { ...t, x: newX, y: newY } : t));
      } else {
        setStickers(prev => prev.map(s => s.id === id ? { ...s, x: newX, y: newY } : s));
      }
    };

    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", () => document.removeEventListener("mousemove", onMove), { once: true });
  }

  //  Load Image From URL
  function applyImageUrl() {
    if (!customImageUrl.trim()) return;
    setImageUrl(customImageUrl);
    setCustomImageUrl("");
  }

  //  Local Upload
  function uploadLocalImage(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setImageUrl(reader.result);
    reader.readAsDataURL(file);
  }

  //  Download
  async function downloadMeme() {
    confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });

    const memeArea = document.querySelector(".meme-area");
    // Ideally use proxy for cross-origin, standard usage here:
    const canvas = await html2canvas(memeArea, { useCORS: true, scale: 2 });
    const link = document.createElement("a");
    link.download = `memegen_${Date.now()}.png`;
    link.href = canvas.toDataURL();
    link.click();
  }

  // Share
  async function shareMeme() {
    const memeArea = document.querySelector(".meme-area");
    const canvas = await html2canvas(memeArea, { useCORS: true });
    canvas.toBlob(async (blob) => {
      const file = new File([blob], "meme.png", { type: "image/png" });
      if (navigator.share) {
        try {
          await navigator.share({
            title: 'MemeGen Pro',
            text: 'Check out this meme I made!',
            files: [file]
          });
        } catch (err) { console.error(err); }
      } else {
        alert("Sharing not supported on this browser/device.");
      }
    });
  }

  // ➕ Add Text Layer
  function addText() {
    setTexts(prev => [...prev, { id: Date.now(), text: "New Text", x: 50, y: 50, size: 36, color: "#ffffff", outline: true, font: "Impact" }]);
  }

  return (
    <main className="studio">
      <div id="confetti-canvas"></div>

      {/* LEFT: Templates */}
      <div className="template-grid" id="template-grid" style={{ position: 'relative' }}>
        <h3>Templates</h3>
        {allMemes.map((m, i) => (
          <img key={i} src={m.url} className="template-thumb" onClick={() => setImageUrl(m.url)} alt="Meme Template" />
        ))}
        {/* Scroll Top Button */}
        <button
          onClick={() => document.getElementById('template-grid').scrollTo({ top: 0, behavior: 'smooth' })}
          style={{
            position: 'sticky', bottom: 10, left: '50%', transform: 'translateX(-50%)',
            background: 'transparent', border: 'none',
            fontSize: 32,
            zIndex: 10, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
            filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))'
          }}
          title="Scroll to Top"
        >
          ⬆️
        </button>
      </div>

      {/* MIDDLE: Editor */}
      <div className="editor">

        {/* AI TOOLS */}
        {/* AI TOOLS */}
        <h3>AI Magic </h3>
        <div className="text-control-panel">
          <div style={{ position: 'relative' }}>
            <input className="text-input" placeholder="Prompt..." value={aiPrompt} onChange={e => setAiPrompt(e.target.value)} />
            <button
              onClick={() => {
                const prompts = [
                  "A cat specifically trained to do taxes, wearing a tie",
                  "Elon Musk riding a raptor on Mars",
                  "Batman eating a hotdog in Times Square",
                  "A programmer realizing he deleted the production database",
                  "Shrek as a medieval painting",
                  "A futuristic cyberpunk city made of candy"
                ];
                setAiPrompt(prompts[Math.floor(Math.random() * prompts.length)]);
              }}
              style={{ position: 'absolute', right: 5, top: 5, padding: '5px 10px', fontSize: 10, background: 'rgba(255,255,255,0.1)', border: 'none', borderRadius: 4, cursor: 'pointer', color: '#ccc' }}
            >
              🎲 Surprise Me
            </button>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
            <button className="add-btn primary" onClick={generateAIMeme} disabled={isGenerating} style={{ flex: 1 }}>
              {isGenerating ? " Painting..." : "Generate Img"}
            </button>
          </div>
        </div>

        {/* TEXT LAYERS */}
        <h3>Layers</h3>
        {texts.map(t => (
          <div key={t.id} className="text-control-panel" style={{ borderLeft: `4px solid ${t.color}` }}>
            <input className="text-input" value={t.text} onChange={e => updateText(t.id, "text", e.target.value)} style={{ marginBottom: 8 }} />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <select className="font-select" value={t.font} onChange={e => updateText(t.id, "font", e.target.value)}>
                {FONTS.map(f => <option key={f.name} value={f.val}>{f.name}</option>)}
              </select>
              <div style={{ position: 'relative', height: 42, background: t.color, borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid rgba(255,255,255,0.2)' }}>
                <span style={{ fontSize: 12, color: '#fff', textShadow: '0 1px 3px rgba(0,0,0,0.9)', pointerEvents: 'none', fontWeight: 600, textTransform: 'uppercase' }}>Text Color</span>
                <input type="color" value={t.color} onChange={e => updateText(t.id, "color", e.target.value)} style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }} />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 5 }}>
              <span style={{ fontSize: 12 }}>Size</span>
              <input type="range" min="10" max="100" value={t.size} className="range-slider" onChange={e => updateText(t.id, "size", e.target.value)} />
              <button className="add-btn" style={{ padding: 4 }} onClick={() => setTexts(p => p.filter(x => x.id !== t.id))}>❌</button>
            </div>
          </div>
        ))}

        <button className="add-btn" onClick={() => setTexts(p => [...p, { id: Date.now(), text: "Text", x: 50, y: 50, size: 40, color: "white", outline: true, font: "Impact" }])}>➕ Add Text</button>

        {/* STICKERS */}
        <h3>Stickers</h3>
        <div className="sticker-grid">
          {STICKERS.map(s => (
            <div key={s} className="sticker-item" style={{ fontSize: '2rem', textAlign: 'center' }} onClick={() => addSticker(s)}>
              {s}
            </div>
          ))}
        </div>

        {/* EXTRAS - Removed */}

        {/* UPLOAD */}
        <h3>Upload</h3>
        <div className="text-control-panel">

          <input
            className="text-input"
            placeholder="Image URL"
            value={customImageUrl}
            onChange={e => setCustomImageUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (customImageUrl.trim()) {
                  setImageUrl(customImageUrl.trim());
                  setCustomImageUrl("");
                }
              }
            }}
          />

          <button className="add-btn" onClick={() => {
            if (customImageUrl.trim()) {
              // Append timestamp to avoid CORS cache issues
              const url = customImageUrl.trim();
              const freshUrl = url.includes("?") ? `${url}&t=${Date.now()}` : `${url}?t=${Date.now()}`;
              setImageUrl(freshUrl);
              setCustomImageUrl("");
            }
          }} style={{ marginTop: 5, width: '100%' }}>Load URL</button>

          <div style={{ height: '10px' }}></div>

          <input type="file" accept="image/*" onChange={uploadLocalImage} style={{ color: 'white', fontSize: '0.8rem' }} />
        </div>

      </div>

      {/* RIGHT: Canvas */}
      <div className="canvas">
        <div className="meme-area" style={{ transform: `scale(${imgScale})`, transformOrigin: 'top center', transition: isResizing ? 'none' : 'transform 0.1s', marginTop: '20px', marginBottom: '40px' }}>
          <img
            src={imageUrl}
            className="meme-img"
            crossOrigin="anonymous"
            alt="Meme"
            onError={() => alert("Image failed to load! Check URL.")}
          />

          {/* Resize Handles - Simple Bottom Right for Zoom */}
          <div
            style={{
              position: 'absolute', bottom: -10, right: -10,
              width: 20, height: 20, background: '#ff00cc',
              borderRadius: '50%', cursor: 'nwse-resize',
              zIndex: 20, boxShadow: '0 0 10px rgba(0,0,0,0.5)'
            }}
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const startY = e.clientY;
              const startScale = imgScale;

              const onMove = (moveEvent) => {
                const delta = (moveEvent.clientY - startY) * 0.005; // Sensitivity
                const newScale = Math.max(0.5, Math.min(3, startScale + delta));
                setImgScale(newScale);
                setIsResizing(true);
              };

              const onUp = () => {
                document.removeEventListener('mousemove', onMove);
                document.removeEventListener('mouseup', onUp);
                setIsResizing(false);
              };

              document.addEventListener('mousemove', onMove);
              document.addEventListener('mouseup', onUp);
            }}
          />

          {/* Texts */}
          {texts.map(t => (
            <span key={t.id}
              className="meme-text"
              style={{
                top: `${t.y}%`, left: `${t.x}%`,
                transform: "translate(-50%, -50%)",
                fontSize: `${t.size}px`,
                color: t.color,
                fontFamily: t.font ? t.font : "Impact",
                textShadow: t.outline ? "2px 2px 0 #000, -2px -2px 0 #000, 2px -2px 0 #000, -2px 2px 0 #000" : "none"
              }}
              onMouseDown={(e) => handleDrag(e, t.id, 'text')}
            >
              {t.text}
            </span>
          ))}

          {/* Stickers */}
          {stickers.map(s => (
            <span key={s.id}
              className="sticker-container"
              style={{
                position: 'absolute',
                top: `${s.y}%`, left: `${s.x}%`,
                transform: "translate(-50%, -50%)",
                fontSize: `${s.size}px`,
                cursor: 'move',
                userSelect: 'none'
              }}
              onMouseDown={(e) => handleDrag(e, s.id, 'sticker')}
            >
              {s.emoji}
              <button
                className="sticker-delete-btn"
                onClick={(e) => { e.stopPropagation(); setStickers(p => p.filter(x => x.id !== s.id)); }}
                style={{ position: 'absolute', top: -10, right: -10, fontSize: 10, background: 'red', borderRadius: '50%', width: 15, height: 15, border: 'none', color: 'white', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
              >x</button>
            </span>
          ))}


        </div>

        <div className="canvas-toolbar" style={{ alignItems: 'center' }}>
          {/* Zoom Controls inside Toolbar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginRight: 15, borderRight: '1px solid rgba(255,255,255,0.2)', paddingRight: 15 }}>
            <span style={{ fontSize: 12 }}>🔍 {Math.round(imgScale * 100)}%</span>
            <input type="range" min="0.5" max="2" step="0.1" value={imgScale} className="range-slider" style={{ width: 80 }} onChange={e => setImgScale(parseFloat(e.target.value))} />
            <span onClick={() => setImgScale(1)} style={{ cursor: 'pointer', fontSize: 12 }} title="Reset Zoom">↺</span>
          </div>

          <button onClick={getMemeImage} className="add-btn">Random</button>
          <button onClick={downloadMeme} className="add-btn primary">Download</button>
          <button onClick={shareMeme} className="add-btn" style={{ background: '#007aff', borderColor: '#007aff' }}>Share</button>
        </div>
      </div>
    </main >
  );
}
