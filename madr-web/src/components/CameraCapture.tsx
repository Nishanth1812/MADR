import { useRef, useState, useCallback, useEffect } from 'react';
import { useCamera } from '../hooks/useCamera';
import DocumentGuide from './DocumentGuide';
import { CameraIcon, UploadIcon, AlertIcon } from './Icons';

interface CameraCaptureProps {
  onCapture: (imageData: string) => void;
  onError?: (error: string) => void;
}

const CameraCapture = ({ onCapture, onError }: CameraCaptureProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [confidence, setConfidence] = useState(0);
  const [shouldAutoCapture, setShouldAutoCapture] = useState(false);
  
  const { stream, error: cameraError, isLoading, startCamera, stopCamera } = useCamera();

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

  const handleDetectionResult = useCallback((result: { confidence: number; shouldCapture: boolean }) => {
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

  const getConfidenceInfo = () => {
    if (confidence > 0.8) return { label: 'Ready to capture', color: 'success', accent: 'var(--success)' };
    if (confidence > 0.5) return { label: 'Adjust position', color: 'warning', accent: 'var(--warning)' };
    return { label: 'Position document in frame', color: 'error', accent: 'var(--error)' };
  };

  const info = getConfidenceInfo();

  if (isLoading) {
    return (
      <div className="card card-glow p-16 flex flex-col items-center justify-center min-h-[450px]">
        <div className="relative mb-6">
          <div className="spinner spinner-lg"></div>
          <div className="absolute inset-0 blur-xl bg-[var(--text-accent)] opacity-30"></div>
        </div>
        <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-1">Initializing Camera</h2>
        <p className="text-sm text-[var(--text-muted)]">Requesting access...</p>
      </div>
    );
  }

  if (cameraError) {
    return (
      <div className="card card-glow p-12 text-center">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[var(--error)]/20 to-[var(--error)]/5 flex items-center justify-center mx-auto mb-6 border border-[var(--error)]/20">
          <AlertIcon className="icon-xl text-[var(--error)]" />
        </div>
        <h2 className="text-xl font-semibold text-[var(--text-primary)] mb-2">Camera Unavailable</h2>
        <p className="text-[var(--text-secondary)] mb-8 max-w-md mx-auto">{cameraError}</p>
        
        <label className="btn btn-primary cursor-pointer inline-flex">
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
          <UploadIcon />
          <span>Upload Image</span>
        </label>
      </div>
    );
  }

  return (
    <div className="card card-glow overflow-hidden">
      {/* Camera viewport */}
      <div className="relative bg-black aspect-[4/3] sm:aspect-video">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="w-full h-full object-cover"
          aria-label="Camera feed"
        />
        
        <DocumentGuide videoRef={videoRef} onDetectionResult={handleDetectionResult} />
        <canvas ref={canvasRef} className="hidden" />
        
        {/* Top gradient overlay */}
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/70 to-transparent pointer-events-none" />
        
        {/* Confidence indicator */}
        <div className="absolute top-4 left-4 right-4">
          <div className="bg-black/60 backdrop-blur-xl rounded-xl p-4 border border-white/10">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-white/70">Detection Confidence</span>
              <span className="text-sm font-bold text-white">{Math.round(confidence * 100)}%</span>
            </div>
            
            <div className="progress-bar">
              <div className={`progress-bar-fill ${info.color}`} style={{ width: `${confidence * 100}%` }} />
            </div>
            
            <p className="text-sm font-medium mt-3" style={{ color: info.accent }}>{info.label}</p>
          </div>
        </div>

        {/* Bottom gradient overlay */}
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />

        {/* Capture button */}
        <div className="absolute bottom-8 left-0 right-0 flex justify-center">
          <button
            onClick={captureImage}
            disabled={isCapturing || confidence < 0.3}
            className={`capture-btn ${confidence > 0.8 ? 'ready' : ''}`}
            aria-label="Capture document"
          >
            <span className="capture-btn-inner"></span>
          </button>
        </div>
      </div>

      {/* Instructions */}
      <div className="p-5 border-t border-[var(--border-subtle)] bg-[var(--bg-tertiary)]/50">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[var(--text-accent)]/20 to-transparent flex items-center justify-center flex-shrink-0">
            <CameraIcon className="icon text-[var(--text-accent)]" />
          </div>
          <div>
            <p className="text-sm font-medium text-[var(--text-primary)]">Capture Tips</p>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              Hold steady and ensure the document fills the frame. Good lighting improves accuracy.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CameraCapture;
