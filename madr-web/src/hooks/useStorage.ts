import { useState, useCallback, useEffect } from 'react';
import { 
  initStorage, 
  getAllDocuments, 
  saveDocument, 
  getDocument, 
  deleteDocument,
  searchDocuments,
} from '../services/storage';
import type { Document } from '../services/storage';
import type { OCRResult } from '../services/ocr';

interface UseStorageReturn {
  documents: Document[];
  loading: boolean;
  error: string | null;
  saveDoc: (imageBase64: string, ocrResults: OCRResult[], sceneDescription: string) => Promise<Document>;
  getDoc: (id: string) => Promise<Document | null>;
  deleteDocument: (id: string) => Promise<void>;
  searchDocs: (query: string) => Promise<Document[]>;
  refreshDocuments: () => Promise<void>;
}

export function useStorage(): UseStorageReturn {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Initialize and load documents
  useEffect(() => {
    async function init() {
      try {
        await initStorage();
        const docs = await getAllDocuments();
        setDocuments(docs);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to initialize storage');
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  const refreshDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const docs = await getAllDocuments();
      setDocuments(docs);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load documents');
    } finally {
      setLoading(false);
    }
  }, []);

  const saveDoc = useCallback(async (
    imageBase64: string, 
    ocrResults: OCRResult[], 
    sceneDescription: string
  ): Promise<Document> => {
    try {
      const doc = await saveDocument(imageBase64, ocrResults, sceneDescription);
      setDocuments(prev => [doc, ...prev]);
      return doc;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to save document';
      setError(errorMessage);
      throw new Error(errorMessage);
    }
  }, []);

  const getDoc = useCallback(async (id: string): Promise<Document | null> => {
    try {
      return await getDocument(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get document');
      return null;
    }
  }, []);

  const deleteDoc = useCallback(async (id: string): Promise<void> => {
    try {
      await deleteDocument(id);
      setDocuments(prev => prev.filter(doc => doc.id !== id));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to delete document';
      setError(errorMessage);
      throw new Error(errorMessage);
    }
  }, []);

  const searchDocs = useCallback(async (query: string): Promise<Document[]> => {
    try {
      return await searchDocuments(query);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
      return [];
    }
  }, []);

  return {
    documents,
    loading,
    error,
    saveDoc,
    getDoc,
    deleteDocument: deleteDoc,
    searchDocs,
    refreshDocuments,
  };
}
