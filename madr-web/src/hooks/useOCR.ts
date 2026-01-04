import { useState, useCallback, useEffect } from 'react';
import { initOCR, extractTextFromImage, isOCRReady, getOCRStatus } from '../services/ocr';
import type { OCRResult } from '../services/ocr';

interface UseOCRReturn {
  processImage: (imageBase64: string) => Promise<OCRResult[]>;
  results: OCRResult[];
  isProcessing: boolean;
  isReady: boolean;
  error: string | null;
  clearResults: () => void;
}

export function useOCR(): UseOCRReturn {
  const [results, setResults] = useState<OCRResult[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize OCR on mount
  useEffect(() => {
    async function init() {
      try {
        await initOCR();
        setIsReady(true);
      } catch (err) {
        // OCR will use fallback
        setIsReady(true);
      }
    }
    init();
  }, []);

  // Check OCR status periodically
  useEffect(() => {
    const interval = setInterval(() => {
      if (!isReady && isOCRReady()) {
        setIsReady(true);
        const status = getOCRStatus();
        if (status.error) {
          console.log('OCR using fallback:', status.error);
        }
      }
    }, 500);

    return () => clearInterval(interval);
  }, [isReady]);

  const processImage = useCallback(async (imageBase64: string): Promise<OCRResult[]> => {
    setIsProcessing(true);
    setError(null);

    try {
      const ocrResults = await extractTextFromImage(imageBase64);
      setResults(ocrResults);
      return ocrResults;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'OCR processing failed';
      setError(errorMessage);
      return [];
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const clearResults = useCallback(() => {
    setResults([]);
    setError(null);
  }, []);

  return {
    processImage,
    results,
    isProcessing,
    isReady,
    error,
    clearResults,
  };
}
