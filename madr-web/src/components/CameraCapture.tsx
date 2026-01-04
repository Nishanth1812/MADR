import React, { useRef, useState, useCallback, useEffect } from 'react';
import { useCamera } from '../hooks/useCamera';
import DocumentGuide from './DocumentGuide';

interface CameraCaptureProps {
  onCapture: (imageData: string) => void;
  onError?: (error: string) => void;
}

const CameraCapture: React.FC<CameraCaptureProps> = ({ onCapture, onError }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [confidence, setConfidence] = useState(0);
  const [shouldAutoCapture, setShouldAutoCapture] = useState(false);
  
  const { 
    stream, 
    error: cameraError, 
    isLoading, 
    startCamera, 
    stopCamera 
  } = useCamera();

  useEffect(() => {
    startCamera();
    return () => stopCamera();
  }, [startCamera, stopCamera]);

  useEffect(() => {
    if (stream && videoRef.current) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  useEffect(() => {
    if (cameraError && onError) {
      onError(cameraError);
    }
  }, [cameraError, onError]);

  const handleDetectionResult = useCallback((result: { 
    confidence: number; 
    shouldCapture: boolean; 
  }) => {
    setConfidence(result.confidence);
    setShouldAutoCapture(result.shouldCapture);
    
    if (result.confidence > 0.8 && 'vibrate' in navigator) {
      navigator.vibrate(50);
    }
  }, []);

  const captureImage = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;
    
    setIsCapturing(true);
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    if (!ctx) return;
    
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);
    
    const imageData = canvas.toDataURL('image/jpeg', 0.9);
    onCapture(imageData);
    
    if ('vibrate' in navigator) {
      navigator.vibrate([100, 50, 100]);
    }
    
    setIsCapturing(false);
  }, [onCapture]);

  useEffect(() => {
    if (shouldAutoCapture && confidence > 0.9) {
      const timer = setTimeout(captureImage, 500);
      return () => clearTimeout(timer);
    }
  }, [shouldAutoCapture, confidence, captureImage]);

  const getConfidenceGradient = () => {
    if (confidence > 0.8) return 'from-emerald-500 to-teal-400';
    if (confidence > 0.5) return 'from-amber-500 to-orange-400';
    return 'from-rose-500 to-pink-400';
  };

  const getConfidenceMessage = () => {
    if (confidence > 0.8) return '✓ Document detected - Ready!';
    if (confidence > 0.5) return '◐ Adjust position slightly';
    return '○ Position document in frame';
  };

  if (isLoading) {
    return (
      <div className="glass-card p-12 flex flex-col items-center justify-center min-h-[500px]" role="status" aria-live="polite">
        <div className="loader-orbit mb-8">
          <span></span>
          <span></span>
          <span></span>
        </div>
        <h2 className="text-xl font-semibold text-white mb-2">Initializing Camera</h2>
        <p className="text-slate-400">Requesting camera access...</p>
      </div>
    );
  }

  if (cameraError) {
    return (
      <div className="glass-card p-12 text-center" role="alert">
        <div className="w-24 h-24 mx-auto mb-6 bg-gradient-to-br from-rose-500/20 to-pink-500/20 rounded-3xl flex items-center justify-center">
          <span className="text-5xl">📵</span>
        </div>
        <h2 className="text-2xl font-bold text-white mb-3">Camera Unavailable</h2>
        <p className="text-slate-400 mb-8 max-w-md mx-auto">{cameraError}</p>
        
        <label className="btn-primary inline-flex items-center gap-3 cursor-pointer">
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                const reader = new FileReader();
                reader.onload = (event) => {
                  const result = event.target?.result as string;
                  if (result) onCapture(result);
                };
                reader.readAsDataURL(file);
              }
            }}
          />
          <span>📤</span>
          <span>Upload Image Instead</span>
        </label>
      </div>
    );
  }

  return (
    <div className="glass-card overflow-hidden">
      {/* Camera viewport */}
      <div className="relative bg-black aspect-[3/4] sm:aspect-video overflow-hidden">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
          aria-label="Live camera feed for document capture"
        />
        
        {/* Document guidance overlay */}
        <DocumentGuide 
          videoRef={videoRef} 
          onDetectionResult={handleDetectionResult}
        />
        
        <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
        
        {/* Cinematic vignette */}
        <div 
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,0.6) 100%)'
          }}
          aria-hidden="true"
        />
        
        {/* Top gradient overlay */}
        <div 
          className="absolute top-0 left-0 right-0 h-32 pointer-events-none"
          style={{
            background: 'linear-gradient(to bottom, rgba(0,0,0,0.7), transparent)'
          }}
          aria-hidden="true"
        />

        {/* Confidence indicator - top */}
        <div className="absolute top-0 left-0 right-0 p-6" role="status" aria-live="polite">
          <div className="glass-card p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-slate-300">Detection Confidence</span>
              <span className={`text-lg font-bold bg-gradient-to-r ${getConfidenceGradient()} bg-clip-text text-transparent`}>
                {Math.round(confidence * 100)}%
              </span>
            </div>
            
            <div className="h-2 bg-slate-800/80 rounded-full overflow-hidden">
              <div 
                className={`h-full bg-gradient-to-r ${getConfidenceGradient()} transition-all duration-300 ease-out`}
                style={{ width: `${confidence * 100}%` }}
                role="progressbar"
                aria-valuenow={Math.round(confidence * 100)}
                aria-valuemin={0}
                aria-valuemax={100}
              />
            </div>
            
            <p className={`mt-3 text-sm font-medium bg-gradient-to-r ${getConfidenceGradient()} bg-clip-text text-transparent`}>
              {getConfidenceMessage()}
            </p>
          </div>
        </div>

        {/* Capture button - bottom */}
        <div className="absolute bottom-8 left-0 right-0 flex justify-center">
          <button
            onClick={captureImage}
            disabled={isCapturing || confidence < 0.3}
            className={`
              capture-btn
              ${confidence > 0.8 ? 'ready' : ''}
              ${isCapturing ? 'opacity-50 cursor-not-allowed' : ''}
              ${confidence < 0.3 ? 'opacity-30 cursor-not-allowed' : ''}
            `}
            aria-label={
              isCapturing 
                ? 'Capturing image...' 
                : confidence > 0.8 
                  ? 'Capture document - ready' 
                  : 'Capture document'
            }
          >
            <span className="sr-only">
              {isCapturing ? 'Capturing...' : 'Capture Document'}
            </span>
          </button>
        </div>

        {/* Corner accent decorations */}
        <div className="absolute bottom-0 left-0 right-0 h-32 pointer-events-none" 
          style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.7), transparent)' }} 
          aria-hidden="true" 
        />
      </div>

      {/* Instructions footer */}
      <div className="p-6 bg-gradient-to-r from-slate-900/50 to-slate-800/50">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-gradient-to-br from-indigo-500/20 to-purple-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
            <span className="text-2xl">💡</span>
          </div>
          <div>
            <h3 className="font-semibold text-white mb-1">Capture Tips</h3>
            <p className="text-sm text-slate-400">
              Hold your device steady and ensure the document fills most of the frame. 
              Good lighting helps achieve better results.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CameraCapture;
