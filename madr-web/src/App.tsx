import React, { useState, useCallback, useEffect } from 'react';
import CameraCapture from './components/CameraCapture';
import ResultsDisplay from './components/ResultsDisplay';
import DocumentHistory from './components/DocumentHistory';
import { useOCR } from './hooks/useOCR';
import { useMultimodal } from './hooks/useMultimodal';
import { useStorage } from './hooks/useStorage';
import { checkBrowserSupport } from './utils/validators';
import { announce, setupSkipLink } from './utils/accessibility';
import type { OCRResult } from './services/ocr';
import type { SceneDescription } from './services/multimodal';
import type { Document } from './services/storage';

type View = 'camera' | 'results' | 'history';

function App() {
  const [view, setView] = useState<View>('camera');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [ocrResults, setOcrResults] = useState<OCRResult[]>([]);
  const [sceneDescription, setSceneDescription] = useState<SceneDescription | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { processImage } = useOCR();
  const { analyze } = useMultimodal();
  const { saveDoc, documents } = useStorage();

  // Setup accessibility features on mount
  useEffect(() => {
    setupSkipLink();
    
    // Check browser support
    const support = checkBrowserSupport();
    if (!support.camera) {
      console.warn('Camera not supported');
    }
  }, []);

  // Handle image capture
  const handleCapture = useCallback(async (imageData: string) => {
    setCapturedImage(imageData);
    setIsProcessing(true);
    setError(null);
    setView('results');
    
    announce('Image captured. Processing document...');

    try {
      const ocrResult = await processImage(imageData);
      setOcrResults(ocrResult);

      const ocrText = ocrResult.map(r => r.text).join(' ');
      const scene = await analyze(imageData, ocrText);
      setSceneDescription(scene);

      announce('Document processed successfully.');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Processing failed';
      setError(errorMessage);
      announce(`Error: ${errorMessage}`, 'assertive');
    } finally {
      setIsProcessing(false);
    }
  }, [processImage, analyze]);

  // Handle save document
  const handleSave = useCallback(async () => {
    if (!capturedImage) return;

    try {
      await saveDoc(capturedImage, ocrResults, sceneDescription?.description || '');
      announce('Document saved successfully');
      handleRetry();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Save failed';
      setError(errorMessage);
    }
  }, [capturedImage, ocrResults, sceneDescription, saveDoc]);

  // Handle retry/reset
  const handleRetry = useCallback(() => {
    setCapturedImage(null);
    setOcrResults([]);
    setSceneDescription(null);
    setError(null);
    setView('camera');
  }, []);

  // Handle document selection from history
  const handleDocumentSelect = useCallback((doc: Document) => {
    console.log('Selected document:', doc);
  }, []);

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Skip link for accessibility */}
      <a id="skip-link" href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Decorative floating orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div className="absolute top-1/4 -left-32 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl float-element" />
        <div className="absolute top-1/3 -right-32 w-96 h-96 bg-purple-500/15 rounded-full blur-3xl float-element" style={{ animationDelay: '-2s' }} />
        <div className="absolute -bottom-32 left-1/4 w-80 h-80 bg-cyan-500/15 rounded-full blur-3xl float-element" style={{ animationDelay: '-4s' }} />
      </div>

      {/* Header */}
      <header className="glass sticky top-0 z-50 border-b border-white/5">
        <div className="max-w-5xl mx-auto px-6 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {/* Animated logo */}
              <div className="relative w-12 h-12">
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 rounded-2xl animate-pulse" style={{ animationDuration: '3s' }} />
                <div className="absolute inset-1 bg-slate-900 rounded-xl flex items-center justify-center">
                  <span className="text-2xl">📄</span>
                </div>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-shimmer">MADR</h1>
                <p className="text-xs text-slate-500 tracking-wider uppercase">Document Reader</p>
              </div>
            </div>
            
            {/* Status indicator */}
            <div className="hidden sm:flex items-center gap-3 glass-card px-4 py-2 rounded-full">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              <span className="text-sm text-slate-400">Ready</span>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="glass border-b border-white/5" aria-label="Main navigation">
        <div className="max-w-5xl mx-auto px-6">
          <div className="flex">
            {(['camera', 'results', 'history'] as View[]).map((tab) => (
              <button
                key={tab}
                onClick={() => setView(tab)}
                disabled={tab === 'results' && !capturedImage}
                className={`
                  nav-tab flex-1 flex items-center justify-center gap-3 py-5
                  ${view === tab ? 'active' : ''}
                  ${tab === 'results' && !capturedImage ? 'opacity-40 cursor-not-allowed' : ''}
                `}
                aria-current={view === tab ? 'page' : undefined}
              >
                <span className="text-xl" aria-hidden="true">
                  {tab === 'camera' ? '📷' : tab === 'results' ? '✨' : '📚'}
                </span>
                <span className="font-medium capitalize">{tab}</span>
                {tab === 'history' && documents.length > 0 && (
                  <span className="bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-xs px-2.5 py-1 rounded-full font-bold shadow-lg shadow-indigo-500/30">
                    {documents.length}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Main content */}
      <main 
        id="main-content" 
        className="max-w-5xl mx-auto px-6 py-8"
        tabIndex={-1}
      >
        {/* Error banner */}
        {error && (
          <div 
            role="alert" 
            className="glass-card bg-red-500/10 border-red-500/30 p-5 mb-8 flex items-center gap-4"
          >
            <div className="w-12 h-12 bg-red-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
              <span className="text-2xl">⚠️</span>
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-red-300 mb-1">Something went wrong</h3>
              <p className="text-sm text-red-400/80">{error}</p>
            </div>
            <button 
              onClick={() => setError(null)}
              className="p-2 text-red-400 hover:text-white hover:bg-red-500/20 rounded-xl transition-all"
              aria-label="Dismiss error"
            >
              ✕
            </button>
          </div>
        )}

        {/* View content with transitions */}
        <div className="relative">
          {view === 'camera' && (
            <section 
              aria-label="Document capture"
              className="animate-in fade-in slide-in-from-bottom-4 duration-500"
            >
              <CameraCapture 
                onCapture={handleCapture}
                onError={(err) => setError(err)}
              />
            </section>
          )}

          {view === 'results' && (
            <section 
              aria-label="Document analysis results"
              className="animate-in fade-in slide-in-from-bottom-4 duration-500"
            >
              <ResultsDisplay
                image={capturedImage}
                ocrResults={ocrResults}
                sceneDescription={sceneDescription}
                isProcessing={isProcessing}
                onSave={handleSave}
                onRetry={handleRetry}
              />
            </section>
          )}

          {view === 'history' && (
            <section 
              aria-label="Document history"
              className="animate-in fade-in slide-in-from-bottom-4 duration-500"
            >
              <DocumentHistory onDocumentSelect={handleDocumentSelect} />
            </section>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="glass border-t border-white/5 mt-auto">
        <div className="max-w-5xl mx-auto px-6 py-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-sm text-slate-500">
              Built with ❤️ for accessibility
            </p>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <span className="w-2 h-2 bg-emerald-500 rounded-full" />
                <span>PWA Ready</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <span className="w-2 h-2 bg-indigo-500 rounded-full" />
                <span>WCAG 2.1 AA</span>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
