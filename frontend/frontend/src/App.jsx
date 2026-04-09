import { useState, useRef } from 'react';

function App() {
  const [imageSrc, setImageSrc] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const fileInputRef = useRef(null);

  const handleImageUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Reset state
    setImageSrc(URL.createObjectURL(file));
    setResult(null);
    setError(null);
    setIsScanning(true);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('http://127.0.0.1:8000/analyze', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) throw new Error("Failed to analyze image");

      const data = await response.json();
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-200 p-8 font-mono">
      <div className="max-w-3xl mx-auto space-y-8">
        
        {/* Header */}
        <header className="border-b border-cyan-500/30 pb-4">
          <h1 className="text-4xl font-bold text-cyan-400 tracking-wider">
            IMAGE_DETECTIVE<span className="animate-pulse">_</span>
          </h1>
          <p className="text-slate-400 mt-2 text-sm">Forensic Neural Network Analysis | MobileNetV2 Engine</p>
        </header>

        {/* Drop Zone / Image Display */}
        <div 
          className="relative bg-slate-800 border-2 border-dashed border-cyan-500/50 rounded-xl aspect-video flex items-center justify-center overflow-hidden cursor-pointer hover:border-cyan-400 transition-colors"
          onClick={() => fileInputRef.current?.click()}
        >
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleImageUpload} 
            accept="image/*" 
            className="hidden" 
          />

          {!imageSrc && (
            <div className="text-center text-slate-500">
              <svg className="w-12 h-12 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"></path></svg>
              <p>Click or drag image to initialize scan</p>
            </div>
          )}

          {imageSrc && (
            <img src={imageSrc} alt="Target" className="object-contain w-full h-full opacity-80" />
          )}

          {/* Scanning Animation */}
          {isScanning && (
            <div className="absolute inset-0 pointer-events-none">
              <div className="w-full h-1 bg-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.8)] animate-scan"></div>
              <div className="absolute inset-0 bg-cyan-500/10 mix-blend-overlay"></div>
            </div>
          )}
        </div>

        {/* Results Panel */}
        {error && <div className="p-4 bg-red-900/50 border border-red-500 text-red-200 rounded-lg">{error}</div>}

        {result && (
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 shadow-2xl">
            <h2 className="text-xl text-slate-400 mb-4 border-b border-slate-700 pb-2">Analysis Results</h2>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-900 p-4 rounded-lg">
                <p className="text-xs text-slate-500 uppercase tracking-wider">Classification</p>
                <p className={`text-3xl font-bold mt-1 ${result.classification === 'Deepfake' ? 'text-red-500' : 'text-emerald-400'}`}>
                  {result.classification}
                </p>
              </div>
              
              <div className="bg-slate-900 p-4 rounded-lg">
                <p className="text-xs text-slate-500 uppercase tracking-wider">Confidence</p>
                <p className="text-3xl font-bold text-cyan-400 mt-1">{result.confidence}%</p>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-700 flex justify-between text-xs text-slate-500">
              <span>Engine: MobileNetV2.keras</span>
              <span>Inference Time: {result.inference_time}</span>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

export default App;