import { useEffect, useRef, useState } from 'react';
import type { OCRResult } from '../services/ocr';
import type { SceneDescription } from '../services/multimodal';
import { speak, stopSpeaking } from '../services/tts';
import { SaveIcon, RefreshIcon, PlayIcon, StopIcon, ImageIcon, TextIcon, SparklesIcon, CheckCircleIcon } from './Icons';

interface ResultsDisplayProps {
  image: string | null;
  ocrResults: OCRResult[];
  sceneDescription: SceneDescription | null;
  isProcessing: boolean;
  onSave: () => void;
  onRetry: () => void;
}

const ResultsDisplay = ({ image, ocrResults, sceneDescription, isProcessing, onSave, onRetry }: ResultsDisplayProps) => {
  const resultsRef = useRef<HTMLDivElement>(null);
  const [isNarrating, setIsNarrating] = useState(false);
  const fullText = ocrResults.map(r => r.text).join(' ');

  useEffect(() => {
    if (!isProcessing && (fullText || sceneDescription?.description)) {
      const textToSpeak = sceneDescription?.description 
        ? `${sceneDescription.description}. ${fullText || ''}`
        : fullText;
      
      setIsNarrating(true);
      speak(textToSpeak).finally(() => setIsNarrating(false));
    }
    return () => stopSpeaking();
  }, [isProcessing, fullText, sceneDescription]);

  const handleStopNarration = () => {
    stopSpeaking();
    setIsNarrating(false);
  };

  const handleReplay = () => {
    const textToSpeak = sceneDescription?.description 
      ? `${sceneDescription.description}. ${fullText || ''}`
      : fullText;
    setIsNarrating(true);
    speak(textToSpeak).finally(() => setIsNarrating(false));
  };

  if (isProcessing) {
    return (
      <div className="card card-glow p-16" role="status">
        <div className="flex flex-col items-center justify-center min-h-[350px]">
          <div className="relative mb-8">
            <div className="spinner spinner-lg"></div>
            <div className="absolute inset-0 blur-2xl bg-[var(--text-accent)] opacity-40"></div>
          </div>
          
          <h2 className="text-xl font-semibold text-[var(--text-primary)] mb-2">Processing Document</h2>
          <p className="text-[var(--text-muted)] text-center mb-8">Extracting text and analyzing content...</p>
          
          <div className="flex gap-2">
            <div className="loader-dots">
              <span></span>
              <span></span>
              <span></span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!image) {
    return (
      <div className="card card-glow p-16 text-center">
        <div className="w-20 h-20 rounded-2xl bg-[var(--bg-elevated)] flex items-center justify-center mx-auto mb-6 border border-[var(--border-subtle)]">
          <ImageIcon className="icon-xl text-[var(--text-muted)]" />
        </div>
        <h2 className="text-xl font-semibold text-[var(--text-primary)] mb-2">No Document</h2>
        <p className="text-[var(--text-muted)]">Capture a document to see results</p>
      </div>
    );
  }

  return (
    <div ref={resultsRef} className="space-y-5">
      {/* Captured image */}
      <div className="card card-glow overflow-hidden">
        <div className="relative aspect-video bg-[var(--bg-primary)]">
          <img src={image} alt="Captured document" className="w-full h-full object-contain" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />
          <div className="absolute top-4 right-4">
            <span className="inline-flex items-center gap-2 bg-[var(--success)] text-white text-xs font-semibold px-3 py-1.5 rounded-full shadow-lg">
              <CheckCircleIcon className="icon-sm" />
              Captured
            </span>
          </div>
        </div>
      </div>

      {/* Results grid */}
      <div className="grid md:grid-cols-2 gap-5">
        {/* Scene analysis */}
        {sceneDescription && (
          <div className="card card-hover p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                <SparklesIcon className="icon text-purple-400" />
              </div>
              <h3 className="font-semibold text-[var(--text-primary)]">Scene Analysis</h3>
            </div>
            
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-4">
              {sceneDescription.description}
            </p>
            
            {sceneDescription.entities.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                {sceneDescription.entities.map((entity: string, i: number) => (
                  <span key={i} className="text-xs bg-[var(--bg-elevated)] text-[var(--text-secondary)] px-2.5 py-1 rounded-md border border-[var(--border-subtle)]">
                    {entity}
                  </span>
                ))}
              </div>
            )}
            
            <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
              <span>Confidence</span>
              <div className="flex-1 progress-bar">
                <div className="progress-bar-fill" style={{ width: `${sceneDescription.confidence * 100}%` }} />
              </div>
              <span className="font-medium text-[var(--text-secondary)]">{Math.round(sceneDescription.confidence * 100)}%</span>
            </div>
          </div>
        )}

        {/* Extracted text */}
        <div className="card card-hover p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 flex items-center justify-center">
              <TextIcon className="icon text-blue-400" />
            </div>
            <h3 className="font-semibold text-[var(--text-primary)]">Extracted Text</h3>
          </div>
          
          {ocrResults.length > 0 ? (
            <>
              <div className="bg-[var(--bg-primary)] rounded-lg p-4 mb-4 max-h-36 overflow-y-auto border border-[var(--border-subtle)]">
                <p className="text-sm text-[var(--text-secondary)] font-mono whitespace-pre-wrap leading-relaxed">
                  {fullText}
                </p>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Average confidence: <span className="text-[var(--success)] font-semibold">
                  {Math.round(ocrResults.reduce((acc, r) => acc + r.confidence, 0) / ocrResults.length * 100)}%
                </span>
              </p>
            </>
          ) : (
            <p className="text-sm text-[var(--text-muted)] italic">No text detected</p>
          )}
        </div>
      </div>

      {/* Audio controls */}
      <div className="card p-5">
        <div className="flex gap-3">
          {isNarrating ? (
            <button onClick={handleStopNarration} className="btn btn-secondary flex-1">
              <StopIcon />
              <span>Stop</span>
            </button>
          ) : (
            <button onClick={handleReplay} className="btn btn-secondary flex-1">
              <PlayIcon />
              <span>Read Aloud</span>
            </button>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-4">
        <button onClick={onRetry} className="btn btn-secondary flex-1">
          <RefreshIcon />
          <span>New Capture</span>
        </button>
        <button onClick={onSave} className="btn btn-primary flex-1">
          <SaveIcon />
          <span>Save Document</span>
        </button>
      </div>
    </div>
  );
};

export default ResultsDisplay;
