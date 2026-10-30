import { useState, useEffect, useRef } from "react";
import axios from "axios";
import "./App.css";

const API_BASE = "http://127.0.0.1:8000";

const DEFAULT_FABRICS = [
  { id: "silk", name: "Silk", gsm: 80, safeLoad: "0.45 g/cm²", desc: "Medium tensile, elegant luster" },
  { id: "chiffon", name: "Chiffon", gsm: 40, safeLoad: "0.25 g/cm²", desc: "Sheer, lightweight, delicate" },
  { id: "organza", name: "Organza", gsm: 50, safeLoad: "0.30 g/cm²", desc: "Crisp, sheer, moderate hold" },
  { id: "velvet", name: "Velvet", gsm: 180, safeLoad: "0.80 g/cm²", desc: "Heavyweight, high load support" },
  { id: "net", name: "Net", gsm: 30, safeLoad: "0.15 g/cm²", desc: "Open mesh, highly sensitive to load" },
];

const DEFAULT_EMBELLISHMENTS = [
  { id: "metallic_beads", name: "Metallic Beads", weight: "0.80 g/cm²", loadLevel: "Heavy" },
  { id: "glass_beads", name: "Glass Beads", weight: "0.50 g/cm²", loadLevel: "Medium-Heavy" },
  { id: "sequins", name: "Sequins", weight: "0.20 g/cm²", loadLevel: "Light" },
  { id: "zardosi_wire", name: "Zardosi Wire", weight: "0.60 g/cm²", loadLevel: "Medium-Heavy" },
];

const SAMPLE_PROMPTS = [
  "Intricate bridal peacock motif with dense antique gold zardosi wire and pearl highlights",
  "Delicate floral paisley kalka with fine needlework and sitara sequins for sheer fabric",
  "Mughal royal floral jaal border with metallic dabka embroidery and micro beads",
  "Traditional temple architecture arch motif with heavy relief zardosi embellishment",
];

export default function App() {
  // Navigation State
  const [activeTab, setActiveTab] = useState("generator"); // 'generator' | 'analyzer'
  const [serverOnline, setServerOnline] = useState(null);

  // Dynamic Options
  const [fabrics, setFabrics] = useState(DEFAULT_FABRICS);
  const [embellishments, setEmbellishments] = useState(DEFAULT_EMBELLISHMENTS);

  // Tab 1: Motif Generator State
  const [genPrompt, setGenPrompt] = useState("");
  const [genFabric, setGenFabric] = useState("silk");
  const [genLoading, setGenLoading] = useState(false);
  const [genError, setGenError] = useState("");
  const [generatedImageUrl, setGeneratedImageUrl] = useState("");
  const [generatedImageBlob, setGeneratedImageBlob] = useState(null);

  // Tab 2: Feasibility Analyzer State
  const [analyzerFile, setAnalyzerFile] = useState(null);
  const [analyzerPreviewUrl, setAnalyzerPreviewUrl] = useState("");
  const [analyzerFabric, setAnalyzerFabric] = useState("silk");
  const [analyzerEmbellishment, setAnalyzerEmbellishment] = useState("metallic_beads");
  const [analyzerLoading, setAnalyzerLoading] = useState(false);
  const [analyzerError, setAnalyzerError] = useState("");
  const [analysisResult, setAnalysisResult] = useState(null);
  const [selectedZone, setSelectedZone] = useState(null);
  const [overlayMode, setOverlayMode] = useState(false);

  const fileInputRef = useRef(null);

  // Check backend connectivity and fetch fabrics/embellishments on load
  useEffect(() => {
    let isMounted = true;
    const checkServer = async () => {
      try {
        const ping = await axios.get(`${API_BASE}/`, { timeout: 3000 });
        if (isMounted && ping.status === 200) {
          setServerOnline(true);
        }
      } catch {
        if (isMounted) setServerOnline(false);
      }

      try {
        const res = await axios.get(`${API_BASE}/fabrics`, { timeout: 3000 });
        if (isMounted && res.data) {
          if (Array.isArray(res.data.fabrics) && res.data.fabrics.length > 0) {
            const mappedFabrics = res.data.fabrics.map((f) => {
              const match = DEFAULT_FABRICS.find((df) => df.id === f);
              return match || { id: f, name: f.charAt(0).toUpperCase() + f.slice(1), gsm: "--", safeLoad: "--", desc: "" };
            });
            setFabrics(mappedFabrics);
          }
          if (Array.isArray(res.data.embellishments) && res.data.embellishments.length > 0) {
            const mappedEmbs = res.data.embellishments.map((e) => {
              const match = DEFAULT_EMBELLISHMENTS.find((de) => de.id === e);
              return match || { id: e, name: e.replace(/_/g, " "), weight: "--", loadLevel: "Standard" };
            });
            setEmbellishments(mappedEmbs);
          }
        }
      } catch {
        // Fall back to default fabrics and embellishments gracefully
      }
    };

    checkServer();
    return () => {
      isMounted = false;
    };
  }, []);

  // Handler: Generate Motif (Tab 1)
  const handleGenerate = async () => {
    if (!genPrompt.trim()) {
      setGenError("Please enter a descriptive prompt for the Aari/Zardosi motif.");
      return;
    }

    setGenLoading(true);
    setGenError("");
    setGeneratedImageUrl("");
    setGeneratedImageBlob(null);

    try {
      const response = await axios.post(
        `${API_BASE}/generate`,
        {
          prompt: genPrompt.trim(),
          fabric: genFabric,
        },
        {
          headers: { "Content-Type": "application/json" },
          timeout: 120000, // Generation can take some seconds on local GPU/CPU
        }
      );

      const data = response.data;
      let finalUrl = "";
      let blobObj = null;

      // Flexible resolution of response format
      if (typeof data === "string" && (data.startsWith("http") || data.startsWith("data:"))) {
        finalUrl = data;
      } else if (data.image_url) {
        finalUrl = data.image_url.startsWith("http") ? data.image_url : `${API_BASE}${data.image_url}`;
      } else if (data.image) {
        finalUrl = data.image.startsWith("data:") || data.image.startsWith("http")
          ? data.image
          : `data:image/png;base64,${data.image}`;
      } else if (data.image_base64) {
        finalUrl = `data:image/png;base64,${data.image_base64}`;
      } else if (data.result && data.result.image_url) {
        finalUrl = data.result.image_url.startsWith("http")
          ? data.result.image_url
          : `${API_BASE}${data.result.image_url}`;
      } else {
        throw new Error("Invalid image format returned from generation server.");
      }

      setGeneratedImageUrl(finalUrl);

      // Convert URL to Blob/File for easy transfer to Tab 2
      try {
        const imgFetch = await fetch(finalUrl);
        blobObj = await imgFetch.blob();
        setGeneratedImageBlob(blobObj);
      } catch {
        // Fallback if direct fetch fails (e.g. CORS on external URL)
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.detail || err.message;
      setGenError(`Generation failed: ${msg}. Verify backend at ${API_BASE}/generate.`);
    } finally {
      setGenLoading(false);
    }
  };

  // Handler: Send generated image from Tab 1 directly to Tab 2
  const handleSendToAnalyzer = () => {
    if (!generatedImageUrl && !generatedImageBlob) return;

    let fileToUse = null;
    if (generatedImageBlob) {
      fileToUse = new File([generatedImageBlob], `aari-motif-${Date.now()}.png`, {
        type: generatedImageBlob.type || "image/png",
      });
    }

    setAnalyzerFile(fileToUse);
    setAnalyzerPreviewUrl(generatedImageUrl);
    setAnalyzerFabric(genFabric);
    setAnalysisResult(null);
    setSelectedZone(null);
    setAnalyzerError("");
    setActiveTab("analyzer");
  };

  // Handler: File Upload in Analyzer (Tab 2)
  const handleFileUpload = (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      setAnalyzerFile(file);
      const preview = URL.createObjectURL(file);
      setAnalyzerPreviewUrl(preview);
      setAnalysisResult(null);
      setSelectedZone(null);
      setAnalyzerError("");
    }
  };

  // Handler: Drag and drop in Analyzer
  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setAnalyzerFile(file);
      setAnalyzerPreviewUrl(URL.createObjectURL(file));
      setAnalysisResult(null);
      setSelectedZone(null);
      setAnalyzerError("");
    }
  };

  // Handler: Run Feasibility Analysis (Tab 2)
  const handleAnalyze = async () => {
    if (!analyzerFile && !analyzerPreviewUrl) {
      setAnalyzerError("Please upload or provide a motif image to analyze.");
      return;
    }

    setAnalyzerLoading(true);
    setAnalyzerError("");
    setSelectedZone(null);

    try {
      let fileToSend = analyzerFile;

      // If user came via generator with URL and no file instance was created yet
      if (!fileToSend && analyzerPreviewUrl) {
        const res = await fetch(analyzerPreviewUrl);
        const blob = await res.blob();
        fileToSend = new File([blob], "analyzed_motif.png", { type: blob.type || "image/png" });
      }

      const formData = new FormData();
      formData.append("file", fileToSend);
      formData.append("fabric", analyzerFabric);
      formData.append("embellishment", analyzerEmbellishment);

      const response = await axios.post(`${API_BASE}/analyze`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 30000,
      });

      if (response.data.status === "success" && response.data.result) {
        setAnalysisResult(response.data.result);
      } else if (response.data.status === "error") {
        setAnalyzerError(response.data.message || "Analysis error reported by physics engine.");
      } else if (response.data.feasibility_score !== undefined) {
        // In case result is returned at root
        setAnalysisResult(response.data);
      } else {
        throw new Error("Unexpected response schema from backend /analyze.");
      }
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.detail || err.message;
      setAnalyzerError(`Analysis failed: ${msg}. Check FastAPI console.`);
    } finally {
      setAnalyzerLoading(false);
    }
  };

  // Helper: Score color calculation
  const getScoreColor = (score) => {
    if (score >= 75) return "#10b981"; // GREEN (Safe)
    if (score >= 50) return "#f59e0b"; // AMBER (Warning)
    return "#ef4444"; // RED (Infeasible)
  };

  const getScoreVerdict = (score) => {
    if (score >= 75) return "FEASIBLE — Safe for Direct Production";
    if (score >= 50) return "BORDERLINE — Fabric Reinforcement Advised";
    return "INFEASIBLE — Critical Fabric Tearing Risk";
  };

  const getZoneColor = (label) => {
    switch (label) {
      case "GREEN":
        return "#10b981";
      case "AMBER":
        return "#f59e0b";
      case "RED":
        return "#ef4444";
      default:
        return "#6b7280";
    }
  };

  const getZoneBg = (label) => {
    switch (label) {
      case "GREEN":
        return "rgba(16, 185, 129, 0.16)";
      case "AMBER":
        return "rgba(245, 158, 11, 0.18)";
      case "RED":
        return "rgba(239, 68, 68, 0.22)";
      default:
        return "rgba(255, 255, 255, 0.05)";
    }
  };

  // Selected Fabric & Embellishment Info
  const currentGenFabricObj = fabrics.find((f) => f.id === genFabric);
  const currentAnalyzerFabricObj = fabrics.find((f) => f.id === analyzerFabric);
  const currentEmbellishmentObj = embellishments.find((e) => e.id === analyzerEmbellishment);

  return (
    <div className="aarisight-app">
      {/* Top Navigation Bar */}
      <header className="navbar">
        <div className="brand-container">
          <div className="brand-icon">🪡</div>
          <div>
            <h1 className="brand-title">AariSight</h1>
            <p className="brand-subtitle">
              Material-Aware Generative AI for Aari & Zardosi Embroidery Design
            </p>
          </div>
        </div>

        {/* Server Status Pill */}
        <div className="server-status-wrapper">
          <span
            className={`status-dot ${
              serverOnline === true ? "online" : serverOnline === false ? "offline" : "checking"
            }`}
          />
          <span className="status-text">
            {serverOnline === true
              ? "FastAPI Connected"
              : serverOnline === false
              ? "FastAPI Disconnected (127.0.0.1:8000)"
              : "Checking Backend..."}
          </span>
        </div>
      </header>

      {/* Primary Tab Switcher */}
      <nav className="tab-navigation">
        <button
          className={`tab-btn ${activeTab === "generator" ? "active" : ""}`}
          onClick={() => setActiveTab("generator")}
        >
          <span className="tab-icon">✨</span>
          <span className="tab-title">Motif Generator</span>
          <span className="tab-pill">AI Synthesis</span>
        </button>

        <button
          className={`tab-btn ${activeTab === "analyzer" ? "active" : ""}`}
          onClick={() => setActiveTab("analyzer")}
        >
          <span className="tab-icon">🔬</span>
          <span className="tab-title">Feasibility Analyzer</span>
          <span className="tab-pill">Physics Engine</span>
        </button>
      </nav>

      {/* Main Content Area */}
      <main className="tab-content">
        {/* ========================================================= */}
        {/* TAB 1: MOTIF GENERATOR                                    */}
        {/* ========================================================= */}
        {activeTab === "generator" && (
          <div className="generator-layout">
            {/* Left Control Panel */}
            <div className="panel card-glow">
              <div className="panel-header">
                <h2>Design & Material Conditioning</h2>
                <p>Synthesize Aari/Zardosi embroidery patterns tuned for specific base textiles.</p>
              </div>

              {/* Fabric Selector */}
              <div className="field-group">
                <label className="field-label" htmlFor="gen-fabric">
                  Base Fabric Type
                </label>
                <div className="select-wrapper">
                  <select
                    id="gen-fabric"
                    value={genFabric}
                    onChange={(e) => setGenFabric(e.target.value)}
                    className="styled-select"
                  >
                    {fabrics.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} {f.gsm !== "--" ? `(${f.gsm} GSM)` : ""}
                      </option>
                    ))}
                  </select>
                </div>
                {currentGenFabricObj && (
                  <div className="fabric-micro-badge">
                    <span>Safe Load: <strong>{currentGenFabricObj.safeLoad}</strong></span>
                    <span>•</span>
                    <span>{currentGenFabricObj.desc || "Standard textile profile"}</span>
                  </div>
                )}
              </div>

              {/* Prompt Input */}
              <div className="field-group">
                <div className="label-with-hint">
                  <label className="field-label" htmlFor="gen-prompt">
                    Motif Text Prompt
                  </label>
                  <span className="char-count">{genPrompt.length} chars</span>
                </div>
                <textarea
                  id="gen-prompt"
                  rows={4}
                  className="styled-textarea"
                  placeholder="Describe your motif in detail (e.g. Intricate bridal peacock motif with dense gold zardosi wire and delicate pearl outline)..."
                  value={genPrompt}
                  onChange={(e) => setGenPrompt(e.target.value)}
                />
              </div>

              {/* Prompt Inspiration Chips */}
              <div className="inspiration-container">
                <span className="inspiration-label">Quick Prompts:</span>
                <div className="chips-grid">
                  {SAMPLE_PROMPTS.map((p, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className="prompt-chip"
                      onClick={() => setGenPrompt(p)}
                    >
                      {p.slice(0, 42)}...
                    </button>
                  ))}
                </div>
              </div>

              {/* Generate Action Button */}
              <button
                type="button"
                className="action-btn primary-gradient-btn"
                onClick={handleGenerate}
                disabled={genLoading}
              >
                {genLoading ? (
                  <span className="btn-loading-flex">
                    <span className="spinner" />
                    <span>Synthesizing Motif (LoRA + SD v1.5)...</span>
                  </span>
                ) : (
                  <span>✨ Generate Aari Motif</span>
                )}
              </button>

              {/* Error feedback */}
              {genError && <div className="alert-box error-alert">{genError}</div>}
            </div>

            {/* Right Display Panel */}
            <div className="panel motif-preview-panel">
              <div className="panel-header flex-header">
                <h2>Generated Motif Preview</h2>
                {generatedImageUrl && (
                  <span className="badge-purple">
                    Ready on {genFabric.toUpperCase()}
                  </span>
                )}
              </div>

              <div className="motif-display-canvas">
                {genLoading ? (
                  <div className="generator-loading-state">
                    <div className="radar-spinner" />
                    <p className="loading-headline">Generating Embroidery Motif...</p>
                    <p className="loading-subtext">
                      Conditioning diffusion model with {genFabric} material constraints
                    </p>
                  </div>
                ) : generatedImageUrl ? (
                  <div className="generated-image-card">
                    <div className="image-frame">
                      <img
                        src={generatedImageUrl}
                        alt="Generated Aari/Zardosi Motif"
                        className="rendered-motif-image"
                      />
                    </div>

                    <div className="motif-meta-banner">
                      <div className="meta-text">
                        <strong>Fabric:</strong> {genFabric} | <strong>Prompt:</strong>{" "}
                        <span className="meta-prompt">"{genPrompt.slice(0, 75)}{genPrompt.length > 75 ? "..." : ""}"</span>
                      </div>
                    </div>

                    <div className="action-row">
                      <button
                        type="button"
                        className="action-btn success-gradient-btn"
                        onClick={handleSendToAnalyzer}
                      >
                        ⚡ Analyze Feasibility in Tab 2 &rarr;
                      </button>

                      <a
                        href={generatedImageUrl}
                        download={`aarisight-${genFabric}-motif.png`}
                        className="action-btn outline-btn"
                        target="_blank"
                        rel="noreferrer"
                      >
                        ⬇ Download
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="empty-placeholder">
                    <div className="placeholder-pattern">🪡</div>
                    <h3>No Motif Generated Yet</h3>
                    <p>
                      Enter a design prompt, choose your base fabric, and click{" "}
                      <strong>Generate Aari Motif</strong> to start AI synthesis.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 2: FEASIBILITY ANALYZER                               */}
        {/* ========================================================= */}
        {activeTab === "analyzer" && (
          <div className="analyzer-layout">
            {/* Left Inputs Panel */}
            <div className="panel card-glow">
              <div className="panel-header">
                <h2>Physical Feasibility Analysis</h2>
                <p>Calculate local stitch density and stress concentration on textiles.</p>
              </div>

              {/* Upload Drop Zone */}
              <div className="field-group">
                <label className="field-label">Motif Design Image</label>
                <div
                  className={`drop-zone ${analyzerPreviewUrl ? "has-image" : ""}`}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: "none" }}
                    onChange={handleFileUpload}
                  />

                  {analyzerPreviewUrl ? (
                    <div className="drop-preview-container">
                      <img
                        src={analyzerPreviewUrl}
                        alt="Uploaded motif design"
                        className="upload-preview-thumb"
                      />
                      <div className="drop-overlay-hint">
                        <span>Click or drop new image to replace</span>
                      </div>
                    </div>
                  ) : (
                    <div className="drop-prompt">
                      <div className="upload-icon">📁</div>
                      <p className="drop-headline">Click or Drag & Drop Motif Image</p>
                      <p className="drop-sub">Supports PNG, JPG, WEBP (Grayscale or Color)</p>
                    </div>
                  )}
                </div>

                {analyzerFile && (
                  <div className="file-info-chip">
                    <span>📄 {analyzerFile.name}</span>
                    <button
                      type="button"
                      className="clear-file-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        setAnalyzerFile(null);
                        setAnalyzerPreviewUrl("");
                        setAnalysisResult(null);
                      }}
                    >
                      ✕
                    </button>
                  </div>
                )}
              </div>

              {/* Fabric Selection */}
              <div className="field-group">
                <label className="field-label" htmlFor="analyzer-fabric">
                  Base Fabric Profile
                </label>
                <div className="select-wrapper">
                  <select
                    id="analyzer-fabric"
                    value={analyzerFabric}
                    onChange={(e) => setAnalyzerFabric(e.target.value)}
                    className="styled-select"
                  >
                    {fabrics.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} {f.gsm !== "--" ? `— ${f.gsm} GSM` : ""}
                      </option>
                    ))}
                  </select>
                </div>
                {currentAnalyzerFabricObj && (
                  <div className="fabric-micro-badge">
                    <span>Max Safe Load: <strong>{currentAnalyzerFabricObj.safeLoad}</strong></span>
                  </div>
                )}
              </div>

              {/* Embellishment Selection */}
              <div className="field-group">
                <label className="field-label" htmlFor="analyzer-emb">
                  Primary Embellishment Element
                </label>
                <div className="select-wrapper">
                  <select
                    id="analyzer-emb"
                    value={analyzerEmbellishment}
                    onChange={(e) => setAnalyzerEmbellishment(e.target.value)}
                    className="styled-select"
                  >
                    {embellishments.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name} ({e.weight})
                      </option>
                    ))}
                  </select>
                </div>
                {currentEmbellishmentObj && (
                  <div className="fabric-micro-badge">
                    <span>Unit Weight: <strong>{currentEmbellishmentObj.weight}</strong></span>
                    <span>•</span>
                    <span>Stress Impact: <strong>{currentEmbellishmentObj.loadLevel}</strong></span>
                  </div>
                )}
              </div>

              {/* Analyze Action Button */}
              <button
                type="button"
                className="action-btn primary-gradient-btn"
                onClick={handleAnalyze}
                disabled={analyzerLoading || !analyzerPreviewUrl}
              >
                {analyzerLoading ? (
                  <span className="btn-loading-flex">
                    <span className="spinner" />
                    <span>Evaluating 4×4 Zone Shear Stress...</span>
                  </span>
                ) : (
                  <span>⚡ Analyze Feasibility</span>
                )}
              </button>

              {analyzerError && <div className="alert-box error-alert">{analyzerError}</div>}
            </div>

            {/* Right Results Panel */}
            <div className="panel results-panel">
              <div className="panel-header flex-header">
                <h2>Feasibility & Stress Mapping</h2>
                {analysisResult && (
                  <div className="mode-toggle">
                    <button
                      type="button"
                      className={`toggle-option ${!overlayMode ? "active" : ""}`}
                      onClick={() => setOverlayMode(false)}
                    >
                      Zone Grid
                    </button>
                    <button
                      type="button"
                      className={`toggle-option ${overlayMode ? "active" : ""}`}
                      onClick={() => setOverlayMode(true)}
                    >
                      Heatmap Overlay
                    </button>
                  </div>
                )}
              </div>

              {!analysisResult && !analyzerLoading && (
                <div className="empty-placeholder">
                  <div className="placeholder-pattern">🔬</div>
                  <h3>Awaiting Motif Analysis</h3>
                  <p>
                    Select an embroidery motif image along with your fabric and embellishment
                    specifications to run the physics engine.
                  </p>
                  <div className="physics-legend-guide">
                    <div className="guide-item">
                      <strong>SDI</strong>
                      <span>Stitch Density Index (% dark thread/bead pixels)</span>
                    </div>
                    <div className="guide-item">
                      <strong>ZWE</strong>
                      <span>Zonal Weight Estimate (SDI × Embellishment Weight)</span>
                    </div>
                    <div className="guide-item">
                      <strong>FSR</strong>
                      <span>Fabric Stress Ratio (ZWE / Fabric Max Safe Load)</span>
                    </div>
                  </div>
                </div>
              )}

              {analyzerLoading && (
                <div className="generator-loading-state">
                  <div className="radar-spinner" />
                  <p className="loading-headline">Processing Physics Engine...</p>
                  <p className="loading-subtext">
                    Measuring pixel densities across 16 zones & mapping fabric tensile limits
                  </p>
                </div>
              )}

              {analysisResult && (
                <div className="results-container">
                  {/* Big Score Card */}
                  <div
                    className="score-hero-card"
                    style={{
                      borderColor: getScoreColor(analysisResult.feasibility_score),
                    }}
                  >
                    <div className="score-top-row">
                      <span className="score-title">Overall Feasibility Score</span>
                      <span
                        className="verdict-pill"
                        style={{
                          backgroundColor: `${getScoreColor(analysisResult.feasibility_score)}22`,
                          color: getScoreColor(analysisResult.feasibility_score),
                          borderColor: getScoreColor(analysisResult.feasibility_score),
                        }}
                      >
                        {getScoreVerdict(analysisResult.feasibility_score)}
                      </span>
                    </div>

                    <div
                      className="score-big-number"
                      style={{ color: getScoreColor(analysisResult.feasibility_score) }}
                    >
                      {analysisResult.feasibility_score}%
                    </div>

                    <div className="score-context-row">
                      <span>Tested for: <strong>{analysisResult.fabric.toUpperCase()}</strong></span>
                      <span>•</span>
                      <span>Embellishment: <strong>{analysisResult.embellishment.replace(/_/g, " ")}</strong></span>
                    </div>
                  </div>

                  {/* Zone Breakdown Stats */}
                  <div className="zones-breakdown-row">
                    <div className="stat-card green-stat">
                      <span className="stat-label">🟢 Safe (FSR &le; 0.75)</span>
                      <span className="stat-val">
                        {analysisResult.zones.filter((z) => z.label === "GREEN").length} / 16
                      </span>
                    </div>
                    <div className="stat-card amber-stat">
                      <span className="stat-label">🟡 Warning (0.75 &lt; FSR &le; 1.0)</span>
                      <span className="stat-val">
                        {analysisResult.zones.filter((z) => z.label === "AMBER").length} / 16
                      </span>
                    </div>
                    <div className="stat-card red-stat">
                      <span className="stat-label">🔴 Infeasible (FSR &gt; 1.0)</span>
                      <span className="stat-val">
                        {analysisResult.zones.filter((z) => z.label === "RED").length} / 16
                      </span>
                    </div>
                  </div>

                  {/* 4x4 Zone Grid or Heatmap Overlay */}
                  <div className="grid-section">
                    <div className="grid-header-row">
                      <h3>4×4 Zonal Risk Matrix</h3>
                      <span className="grid-sub-hint">Click any cell to inspect detailed metrics</span>
                    </div>

                    {overlayMode && analyzerPreviewUrl ? (
                      <div className="overlay-wrapper">
                        <img
                          src={analyzerPreviewUrl}
                          alt="Analyzed Motif"
                          className="overlay-base-img"
                        />
                        <div className="overlay-grid">
                          {analysisResult.zones.map((zone) => (
                            <button
                              type="button"
                              key={zone.zone}
                              className={`overlay-zone-cell ${
                                selectedZone?.zone === zone.zone ? "selected" : ""
                              }`}
                              style={{
                                backgroundColor: getZoneBg(zone.label),
                                borderColor: getZoneColor(zone.label),
                              }}
                              onClick={() => setSelectedZone(zone)}
                            >
                              <span className="cell-id">{zone.zone}</span>
                              <span
                                className="cell-badge"
                                style={{ backgroundColor: getZoneColor(zone.label) }}
                              >
                                {zone.label}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="matrix-4x4">
                        {analysisResult.zones.map((zone) => (
                          <button
                            type="button"
                            key={zone.zone}
                            className={`zone-cell ${
                              selectedZone?.zone === zone.zone ? "selected" : ""
                            }`}
                            style={{
                              backgroundColor: getZoneBg(zone.label),
                              borderLeftColor: getZoneColor(zone.label),
                            }}
                            onClick={() => setSelectedZone(zone)}
                          >
                            <div className="cell-header">
                              <span className="cell-title">{zone.zone}</span>
                              <span
                                className="cell-tag"
                                style={{
                                  backgroundColor: getZoneColor(zone.label),
                                }}
                              >
                                {zone.label}
                              </span>
                            </div>
                            <div className="cell-metrics">
                              <div className="cell-metric-item">
                                <span className="m-name">SDI</span>
                                <span className="m-val">{zone.sdi}%</span>
                              </div>
                              <div className="cell-metric-item">
                                <span className="m-name">FSR</span>
                                <span className="m-val">{zone.fsr}</span>
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Zone Legend */}
                    <div className="legend-row">
                      <div className="legend-item">
                        <span className="legend-color green-dot" />
                        <span>GREEN (Safe: FSR &le; 0.75)</span>
                      </div>
                      <div className="legend-item">
                        <span className="legend-color amber-dot" />
                        <span>AMBER (Caution: 0.75 &lt; FSR &le; 1.0)</span>
                      </div>
                      <div className="legend-item">
                        <span className="legend-color red-dot" />
                        <span>RED (High Stress: FSR &gt; 1.0)</span>
                      </div>
                    </div>
                  </div>

                  {/* Selected Zone Deep-Dive Details */}
                  {selectedZone && (
                    <div className="selected-zone-card">
                      <div className="sz-header">
                        <h4>Zone {selectedZone.zone} Deep-Dive Diagnostics</h4>
                        <span
                          className="sz-status"
                          style={{
                            color: getZoneColor(selectedZone.label),
                            borderColor: getZoneColor(selectedZone.label),
                          }}
                        >
                          {selectedZone.label}
                        </span>
                      </div>

                      <div className="sz-grid">
                        <div className="sz-stat">
                          <span className="sz-stat-label">Stitch Density Index (SDI)</span>
                          <span className="sz-stat-value">{selectedZone.sdi}%</span>
                          <span className="sz-stat-sub">Dark pixel embroidery coverage</span>
                        </div>
                        <div className="sz-stat">
                          <span className="sz-stat-label">Zonal Weight Estimate (ZWE)</span>
                          <span className="sz-stat-value">{selectedZone.zwe} g/cm²</span>
                          <span className="sz-stat-sub">Bead/thread weight concentration</span>
                        </div>
                        <div className="sz-stat">
                          <span className="sz-stat-label">Fabric Stress Ratio (FSR)</span>
                          <span className="sz-stat-value">{selectedZone.fsr}</span>
                          <span className="sz-stat-sub">Relative to fabric limit</span>
                        </div>
                      </div>

                      <div className="sz-advice">
                        <strong>Engineering Guidance: </strong>
                        {selectedZone.label === "GREEN" && (
                          <span>
                            This zone is well within safe structural limits for {analysisResult.fabric}.
                            No puckering or thread distortion expected during needle penetration.
                          </span>
                        )}
                        {selectedZone.label === "AMBER" && (
                          <span>
                            Moderate tension accumulation. Advise applying a water-soluble stabilizer
                            or tear-away backing beneath this region to prevent localized fabric distortion.
                          </span>
                        )}
                        {selectedZone.label === "RED" && (
                          <span>
                            CRITICAL: Stress exceeds material tensile threshold! Risk of fabric tearing,
                            sagging, or needle punching holes. Reduce bead density or switch to lighter sequins.
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="app-footer">
        <p>AariSight • Material-Aware Generative AI • Aari & Zardosi Physics Engine</p>
      </footer>
    </div>
  );
}