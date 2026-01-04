import React, { useEffect, useRef, useCallback, useState } from 'react';
import { detectDocument } from '../services/guidance';
import type { DetectionResult } from '../services/guidance';

interface DocumentGuideProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  onDetectionResult: (result: DetectionResult) => void;
}

const DocumentGuide: React.FC<DocumentGuideProps> = ({ 
  videoRef, 
  onDetectionResult 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number | undefined>(undefined);
  const [isProcessing, setIsProcessing] = useState(false);

  const processFrame = useCallback(() => {
    if (!videoRef.current || !canvasRef.current || isProcessing) {
      animationFrameRef.current = requestAnimationFrame(processFrame);
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    if (!ctx || video.readyState !== video.HAVE_ENOUGH_DATA) {
      animationFrameRef.current = requestAnimationFrame(processFrame);
      return;
    }

    setIsProcessing(true);

    // Set canvas size to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw video frame to canvas
    ctx.drawImage(video, 0, 0);

    // Get image data for processing
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

    // Detect document edges (this is a lightweight operation)
    const result = detectDocument(imageData, canvas.width, canvas.height);
    onDetectionResult(result);

    // Draw guidance overlay
    drawGuidanceOverlay(ctx, canvas.width, canvas.height, result);

    setIsProcessing(false);
    animationFrameRef.current = requestAnimationFrame(processFrame);
  }, [videoRef, onDetectionResult, isProcessing]);

  const drawGuidanceOverlay = (
    ctx: CanvasRenderingContext2D, 
    width: number, 
    height: number, 
    result: DetectionResult
  ) => {
    // Clear previous overlay
    ctx.clearRect(0, 0, width, height);

    // Draw semi-transparent overlay outside document area
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    
    // Document guide frame (centered rectangle)
    const padding = Math.min(width, height) * 0.08;
    const guideWidth = width - padding * 2;
    const guideHeight = height - padding * 2;

    // Draw corners of the guide frame
    const cornerLength = Math.min(guideWidth, guideHeight) * 0.1;
    const cornerThickness = 4;

    // Determine color based on confidence
    const color = result.confidence > 0.8 
      ? '#22c55e' // green
      : result.confidence > 0.5 
        ? '#f59e0b' // yellow
        : '#ef4444'; // red

    ctx.strokeStyle = color;
    ctx.lineWidth = cornerThickness;
    ctx.lineCap = 'round';

    // Top-left corner
    ctx.beginPath();
    ctx.moveTo(padding, padding + cornerLength);
    ctx.lineTo(padding, padding);
    ctx.lineTo(padding + cornerLength, padding);
    ctx.stroke();

    // Top-right corner
    ctx.beginPath();
    ctx.moveTo(width - padding - cornerLength, padding);
    ctx.lineTo(width - padding, padding);
    ctx.lineTo(width - padding, padding + cornerLength);
    ctx.stroke();

    // Bottom-right corner
    ctx.beginPath();
    ctx.moveTo(width - padding, height - padding - cornerLength);
    ctx.lineTo(width - padding, height - padding);
    ctx.lineTo(width - padding - cornerLength, height - padding);
    ctx.stroke();

    // Bottom-left corner
    ctx.beginPath();
    ctx.moveTo(padding + cornerLength, height - padding);
    ctx.lineTo(padding, height - padding);
    ctx.lineTo(padding, height - padding - cornerLength);
    ctx.stroke();

    // If we have detected corners, draw them
    if (result.corners.length === 4) {
      ctx.fillStyle = color;
      result.corners.forEach(corner => {
        ctx.beginPath();
        ctx.arc(corner.x, corner.y, 8, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw lines between corners
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(result.corners[0].x, result.corners[0].y);
      result.corners.forEach((corner, i) => {
        if (i > 0) ctx.lineTo(corner.x, corner.y);
      });
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);
    }
  };

  useEffect(() => {
    animationFrameRef.current = requestAnimationFrame(processFrame);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [processFrame]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      aria-hidden="true"
    />
  );
};

export default DocumentGuide;
