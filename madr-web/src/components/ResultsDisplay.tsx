import React, { useEffect, useRef } from 'react';
import type { OCRResult } from '../services/ocr';
import type { SceneDescription } from '../services/multimodal';
import { speak, stopSpeaking } from '../services/tts';

interface ResultsDisplayProps {
  image: string | null;
  ocrResults: OCRResult[];
  sceneDescription: SceneDescription | null;
  isProcessing: boolean;
  onSave: () => void;
  onRetry: () => void;
}

const ResultsDisplay: React.FC<ResultsDisplayProps> = ({
  image,
  ocrResults,
  sceneDescription,
  isProcessing,
  onSave,
  onRetry
}) => {
  const resultsRef = useRef<HTMLDivElement>(null);
  const [isNarrating, setIsNarrating] = React.useState(false);

  const fullText = ocrResults.map(r => r.text).join(' ');

  useEffect(() => {
    if (!isProcessing && (fullText || sceneDescription?.description)) {
      const textToSpeak = sceneDescription?.description 
        ? `Scene description: ${sceneDescription.description}. Text content: ${fullText || 'No text detected'}`
        : `Text content: ${fullText}`;
      
      setIsNarrating(true);
      speak(textToSpeak).finally(() => setIsNarrating(false));
    }

    return () => {
      stopSpeaking();
    };
  }, [isProcessing, fullText, sceneDescription]);

  const handleStopNarration = () => {
    stopSpeaking();
    setIsNarrating(false);
  };

  const handleReplay = () => {
    const textToSpeak = sceneDescription?.description 
      ? `Scene description: ${sceneDescription.description}. Text content: ${fullText || 'No text detected'}`
      : `Text content: ${fullText}`;
    
    setIsNarrating(true);
    speak(textToSpeak).finally(() => setIsNarrating(false));
  };

  if (isProcessing) {
    return (
      <div className="glass-card p-12" role="status" aria-live="polite" aria-busy="true">
        <div className="flex flex-col items-center justify-center min-h-[400px]">
          {/* Animated processing indicator */}
          <div className="relative w-32 h-32 mb-8">
            {/* Outer ring */}
            <svg className="absolute inset-0 w-full h-full animate-spin" style={{ animationDuration: '3s' }}>
              <defs>
                <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#6366f1" />
                  <stop offset="50%" stopColor="#8b5cf6" />
                  <stop offset="100%" stopColor="#d946ef" />
                </linearGradient>
              </defs>
              <circle cx="64" cy="64" r="56" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="6" />
              <circle 
                cx="64" cy="64" r="56" fill="none" 
                stroke="url(#progressGradient)" 
                strokeWidth="6" 
                strokeLinecap="round"
                strokeDasharray="250"
                strokeDashoffset="180"
              />
            </svg>
            
            {/* Inner pulsing orb */}
            <div className="absolute inset-4 bg-gradient-to-br from-indigo-500/20 to-purple-500/20 rounded-full flex items-center justify-center">
              <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full animate-pulse shadow-lg shadow-indigo-500/50" />
            </div>
          </div>
          
          <h2 className="text-2xl font-bold text-white mb-3 text-shimmer">Processing Document</h2>
          <p className="text-slate-400 text-center max-w-sm">
            Extracting text with AI-powered OCR and analyzing the scene...
          </p>
          
          {/* Processing steps */}
          <div className="mt-8 space-y-3">
            {['Analyzing image', 'Extracting text', 'Understanding scene'].map((step, i) => (
              <div key={step} className="flex items-center gap-3 text-sm">
                <div 
                  className={`w-2 h-2 rounded-full ${i === 0 ? 'bg-emerald-500 animate-pulse' : 'bg-slate-600'}`}
                  style={{ animationDelay: `${i * 0.2}s` }}
                />
                <span className={i === 0 ? 'text-emerald-400' : 'text-slate-500'}>{step}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!image) {
    return (
      <div className="glass-card p-12 text-center">
        <div className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-slate-700 to-slate-800 rounded-3xl flex items-center justify-center">
          <span className="text-5xl">📄</span>
        </div>
        <h2 className="text-2xl font-bold text-white mb-3">No Document Captured</h2>
        <p className="text-slate-400">Use the camera to capture a document for analysis</p>
      </div>
    );
  }

  return (
    <div ref={resultsRef} className="space-y-6">
      {/* Image preview card */}
      <div className="glass-card overflow-hidden">
        <div className="relative aspect-video bg-black">
          <img src={image} alt="Captured document" className="w-full h-full object-contain" />
          
          {/* Success overlay */}
          <div className="absolute top-4 right-4">
            <div className="flex items-center gap-2 bg-emerald-500/90 backdrop-blur-sm text-white px-4 py-2 rounded-full font-semibold shadow-lg shadow-emerald-500/30">
              <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
              Captured
            </div>
          </div>
          
          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />
        </div>
      </div>

      {/* Results grid */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Scene description */}
        {sceneDescription && (
          <div className="glass-card p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-xl flex items-center justify-center">
                <span className="text-xl">🎨</span>
              </div>
              <h3 className="text-lg font-bold text-white">Scene Analysis</h3>
            </div>
            
            <p className="text-slate-300 leading-relaxed mb-4">
              {sceneDescription.description}
            </p>
            
            {sceneDescription.entities.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                {sceneDescription.entities.map((entity, index) => (
                  <span 
                    key={index}
                    className="bg-gradient-to-r from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 text-indigo-300 text-sm px-3 py-1 rounded-full"
                  >
                    {entity}
                  </span>
                ))}
              </div>
            )}
            
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <span>Confidence:</span>
              <div className="flex-1 h-2 bg-slate-700 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-indigo-500 to-purple-500"
                  style={{ width: `${sceneDescription.confidence * 100}%` }}
                />
              </div>
              <span>{Math.round(sceneDescription.confidence * 100)}%</span>
            </div>
          </div>
        )}

        {/* Extracted text */}
        <div className="glass-card p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-gradient-to-br from-cyan-500/20 to-blue-500/20 rounded-xl flex items-center justify-center">
              <span className="text-xl">📝</span>
            </div>
            <h3 className="text-lg font-bold text-white">Extracted Text</h3>
          </div>
          
          {ocrResults.length > 0 ? (
            <>
              <div className="bg-slate-900/50 rounded-xl p-4 mb-4 max-h-48 overflow-y-auto">
                <p className="text-slate-300 font-mono text-sm whitespace-pre-wrap leading-relaxed">
                  {fullText}
                </p>
              </div>
              
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <span>Avg. confidence:</span>
                <span className="text-emerald-400 font-medium">
                  {Math.round(ocrResults.reduce((acc, r) => acc + r.confidence, 0) / ocrResults.length * 100)}%
                </span>
              </div>
            </>
          ) : (
            <p className="text-slate-500 italic">No text detected in this image</p>
          )}
        </div>
      </div>

      {/* Audio controls */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-gradient-to-br from-amber-500/20 to-orange-500/20 rounded-xl flex items-center justify-center">
            <span className="text-xl">🔊</span>
          </div>
          <h3 className="text-lg font-bold text-white">Audio Narration</h3>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4">
          {isNarrating ? (
            <button
              onClick={handleStopNarration}
              className="flex-1 flex items-center justify-center gap-3 bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-700 hover:to-pink-700 text-white py-4 px-6 rounded-xl font-semibold transition-all shadow-lg shadow-rose-500/30 hover:shadow-rose-500/50"
            >
              <span className="w-3 h-3 bg-white rounded-sm" />
              Stop Reading
            </button>
          ) : (
            <button
              onClick={handleReplay}
              className="flex-1 flex items-center justify-center gap-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white py-4 px-6 rounded-xl font-semibold transition-all shadow-lg shadow-indigo-500/30 hover:shadow-indigo-500/50"
            >
              <span className="text-lg">▶</span>
              Read Aloud
            </button>
          )}
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex flex-col sm:flex-row gap-4">
        <button
          onClick={onRetry}
          className="flex-1 btn-glow flex items-center justify-center gap-3"
        >
          <span className="text-lg">📷</span>
          Capture Another
        </button>
        <button
          onClick={onSave}
          className="flex-1 btn-primary flex items-center justify-center gap-3"
        >
          <span className="text-lg">💾</span>
          Save Document
        </button>
      </div>
    </div>
  );
};

export default ResultsDisplay;
