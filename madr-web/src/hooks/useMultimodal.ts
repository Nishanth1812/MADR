import { useState, useCallback } from 'react';
import { analyzeImage } from '../services/multimodal';
import type { SceneDescription } from '../services/multimodal';

interface UseMultimodalReturn {
  analyze: (imageBase64: string, ocrText?: string) => Promise<SceneDescription>;
  description: SceneDescription | null;
  isAnalyzing: boolean;
  error: string | null;
  clearDescription: () => void;
}

export function useMultimodal(): UseMultimodalReturn {
  const [description, setDescription] = useState<SceneDescription | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const analyze = useCallback(async (
    imageBase64: string, 
    ocrText?: string
  ): Promise<SceneDescription> => {
    setIsAnalyzing(true);
    setError(null);

    try {
      const result = await analyzeImage(imageBase64, ocrText);
      setDescription(result);
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Analysis failed';
      setError(errorMessage);
      
      // Return fallback description
      const fallback: SceneDescription = {
        description: 'Unable to analyze image at this time.',
        entities: [],
        confidence: 0,
      };
      setDescription(fallback);
      return fallback;
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  const clearDescription = useCallback(() => {
    setDescription(null);
    setError(null);
  }, []);

  return {
    analyze,
    description,
    isAnalyzing,
    error,
    clearDescription,
  };
}
