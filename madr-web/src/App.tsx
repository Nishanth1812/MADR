import { useState, useCallback, useEffect } from 'react';
import CameraCapture from './components/CameraCapture';
import ResultsDisplay from './components/ResultsDisplay';
import DocumentHistory from './components/DocumentHistory';
import { CameraIcon, SparklesIcon, HistoryIcon, AlertIcon, XIcon } from './components/Icons';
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

  useEffect(() => {
    setupSkipLink();
    const support = checkBrowserSupport();
    if (!support.camera) console.warn('Camera not supported');
  }, []);

  const handleCapture = useCallback(async (imageData: string) => {
    setCapturedImage(imageData);
    setIsProcessing(true);
    setError(null);
    setView('results');
    announce('Processing document...');

    try {
      const ocrResult = await processImage(imageData);
      setOcrResults(ocrResult);
      const ocrText = ocrResult.map(r => r.text).join(' ');
      const scene = await analyze(imageData, ocrText);
      setSceneDescription(scene);
      announce('Document processed.');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Processing failed';
      setError(errorMessage);
      announce(`Error: ${errorMessage}`, 'assertive');
    } finally {
      setIsProcessing(false);
    }
  }, [processImage, analyze]);

  const handleSave = useCallback(async () => {
    if (!capturedImage) return;
    try {
      await saveDoc(capturedImage, ocrResults, sceneDescription?.description || '');
      announce('Document saved');
      handleRetry();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    }
  }, [capturedImage, ocrResults, sceneDescription, saveDoc]);

  const handleRetry = useCallback(() => {
    setCapturedImage(null);
    setOcrResults([]);
    setSceneDescription(null);
    setError(null);
    setView('camera');
  }, []);

  const handleDocumentSelect = useCallback((_doc: Document) => {}, []);

  const navItems: { id: View; label: string; icon: React.ReactNode; disabled?: boolean }[] = [
    { id: 'camera', label: 'Capture', icon: <CameraIcon /> },
    { id: 'results', label: 'Results', icon: <SparklesIcon />, disabled: !capturedImage },
    { id: 'history', label: 'History', icon: <HistoryIcon /> },
  ];

  return (
    <div className="min-h-screen flex flex-col relative z-10">
      <a id="skip-link" href="#main-content" className="skip-link">Skip to content</a>

      {/* Header */}
      <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-secondary)]/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-5 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#667eea] to-[#764ba2] flex items-center justify-center shadow-lg shadow-[#667eea]/25">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
                  <path d="M3 7V5a2 2 0 0 1 2-2h2" />
                  <path d="M17 3h2a2 2 0 0 1 2 2v2" />
                  <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
                  <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
                  <line x1="7" y1="12" x2="17" y2="12" />
                </svg>
              </div>
              <div>
                <h1 className="text-xl font-semibold text-gradient">MADR</h1>
                <p className="text-xs text-[var(--text-muted)]">Accessible Document Reader</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <span className="status-dot"></span>
              <span>Ready</span>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="border-b border-[var(--border-subtle)] bg-[var(--bg-tertiary)]/50 backdrop-blur-sm" aria-label="Main">
        <div className="max-w-5xl mx-auto px-5">
          <div className="flex">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setView(item.id)}
                disabled={item.disabled}
                className={`nav-link flex-1 ${view === item.id ? 'active' : ''} ${item.disabled ? 'opacity-30 cursor-not-allowed' : ''}`}
                aria-current={view === item.id ? 'page' : undefined}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.id === 'history' && documents.length > 0 && (
                  <span className="badge">{documents.length}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Main */}
      <main id="main-content" className="flex-1 max-w-5xl mx-auto w-full px-5 py-6" tabIndex={-1}>
        {error && (
          <div className="alert alert-error mb-6 animate-fade-in" role="alert">
            <AlertIcon className="icon-lg flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="font-medium">Error</p>
              <p className="text-sm opacity-80">{error}</p>
            </div>
            <button onClick={() => setError(null)} className="btn btn-ghost btn-icon" aria-label="Dismiss">
              <XIcon />
            </button>
          </div>
        )}

        <div className="animate-fade-in">
          {view === 'camera' && <CameraCapture onCapture={handleCapture} onError={setError} />}
          {view === 'results' && (
            <ResultsDisplay
              image={capturedImage}
              ocrResults={ocrResults}
              sceneDescription={sceneDescription}
              isProcessing={isProcessing}
              onSave={handleSave}
              onRetry={handleRetry}
            />
          )}
          {view === 'history' && <DocumentHistory onDocumentSelect={handleDocumentSelect} />}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border-subtle)] py-4 mt-auto bg-[var(--bg-secondary)]/50">
        <div className="max-w-5xl mx-auto px-5 flex items-center justify-between">
          <p className="text-sm text-[var(--text-muted)]">MADR v1.0</p>
          <p className="text-sm text-[var(--text-muted)]">WCAG 2.1 AA Compliant</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
