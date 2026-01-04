/**
 * Document Storage Service using IndexedDB
 * Supports saving, retrieving, searching, and deleting documents
 */

import type { OCRResult } from './ocr';

const DB_NAME = 'madr-documents';
const DB_VERSION = 1;
const STORE_NAME = 'documents';

export interface Document {
  id: string;
  timestamp: number;
  image: Blob;
  thumbnail: Blob;
  ocrText: string;
  ocrResults: OCRResult[];
  sceneDescription: string;
}

export interface DocumentMetadata {
  id: string;
  timestamp: number;
  ocrText: string;
  sceneDescription: string;
}

let db: IDBDatabase | null = null;

/**
 * Initialize IndexedDB database
 */
export async function initStorage(): Promise<void> {
  if (db) return;
  
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    
    request.onerror = () => {
      reject(new Error('Failed to open IndexedDB'));
    };
    
    request.onsuccess = () => {
      db = request.result;
      resolve();
    };
    
    request.onupgradeneeded = (event) => {
      const database = (event.target as IDBOpenDBRequest).result;
      
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        const store = database.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('timestamp', 'timestamp', { unique: false });
        store.createIndex('ocrText', 'ocrText', { unique: false });
      }
    };
  });
}

/**
 * Generate unique document ID
 */
function generateId(): string {
  return `doc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Create thumbnail from image
 */
async function createThumbnail(imageBlob: Blob): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(imageBlob);
    
    img.onload = () => {
      URL.revokeObjectURL(url);
      
      const canvas = document.createElement('canvas');
      const maxSize = 200;
      
      let width = img.width;
      let height = img.height;
      
      if (width > height) {
        if (width > maxSize) {
          height = (height * maxSize) / width;
          width = maxSize;
        }
      } else {
        if (height > maxSize) {
          width = (width * maxSize) / height;
          height = maxSize;
        }
      }
      
      canvas.width = width;
      canvas.height = height;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not get canvas context'));
        return;
      }
      
      ctx.drawImage(img, 0, 0, width, height);
      
      canvas.toBlob((blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to create thumbnail'));
        }
      }, 'image/jpeg', 0.7);
    };
    
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };
    
    img.src = url;
  });
}

/**
 * Convert base64 to Blob
 */
function base64ToBlob(base64: string): Blob {
  const parts = base64.split(',');
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const data = atob(parts[1]);
  const array = new Uint8Array(data.length);
  
  for (let i = 0; i < data.length; i++) {
    array[i] = data.charCodeAt(i);
  }
  
  return new Blob([array], { type: mime });
}

/**
 * Save a document to storage
 */
export async function saveDocument(
  imageBase64: string,
  ocrResults: OCRResult[],
  sceneDescription: string
): Promise<Document> {
  await initStorage();
  
  if (!db) throw new Error('Database not initialized');
  
  const imageBlob = base64ToBlob(imageBase64);
  const thumbnail = await createThumbnail(imageBlob);
  const ocrText = ocrResults.map(r => r.text).join(' ');
  
  const document: Document = {
    id: generateId(),
    timestamp: Date.now(),
    image: imageBlob,
    thumbnail,
    ocrText,
    ocrResults,
    sceneDescription,
  };
  
  return new Promise((resolve, reject) => {
    const transaction = db!.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.add(document);
    
    request.onerror = () => reject(new Error('Failed to save document'));
    request.onsuccess = () => resolve(document);
  });
}

/**
 * Get a document by ID
 */
export async function getDocument(id: string): Promise<Document | null> {
  await initStorage();
  
  if (!db) throw new Error('Database not initialized');
  
  return new Promise((resolve, reject) => {
    const transaction = db!.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(id);
    
    request.onerror = () => reject(new Error('Failed to get document'));
    request.onsuccess = () => resolve(request.result || null);
  });
}

/**
 * Get all documents, sorted by timestamp (newest first)
 */
export async function getAllDocuments(): Promise<Document[]> {
  await initStorage();
  
  if (!db) throw new Error('Database not initialized');
  
  return new Promise((resolve, reject) => {
    const transaction = db!.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const index = store.index('timestamp');
    const request = index.openCursor(null, 'prev');
    
    const documents: Document[] = [];
    
    request.onerror = () => reject(new Error('Failed to get documents'));
    
    request.onsuccess = (event) => {
      const cursor = (event.target as IDBRequest<IDBCursorWithValue>).result;
      
      if (cursor) {
        documents.push(cursor.value);
        cursor.continue();
      } else {
        resolve(documents);
      }
    };
  });
}

/**
 * Search documents by text content
 */
export async function searchDocuments(query: string): Promise<Document[]> {
  const allDocs = await getAllDocuments();
  const lowerQuery = query.toLowerCase();
  
  return allDocs.filter(doc => 
    doc.ocrText.toLowerCase().includes(lowerQuery) ||
    doc.sceneDescription.toLowerCase().includes(lowerQuery)
  );
}

/**
 * Delete a document by ID
 */
export async function deleteDocument(id: string): Promise<void> {
  await initStorage();
  
  if (!db) throw new Error('Database not initialized');
  
  return new Promise((resolve, reject) => {
    const transaction = db!.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(id);
    
    request.onerror = () => reject(new Error('Failed to delete document'));
    request.onsuccess = () => resolve();
  });
}

/**
 * Delete all documents
 */
export async function clearAllDocuments(): Promise<void> {
  await initStorage();
  
  if (!db) throw new Error('Database not initialized');
  
  return new Promise((resolve, reject) => {
    const transaction = db!.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.clear();
    
    request.onerror = () => reject(new Error('Failed to clear documents'));
    request.onsuccess = () => resolve();
  });
}

/**
 * Get document count
 */
export async function getDocumentCount(): Promise<number> {
  await initStorage();
  
  if (!db) throw new Error('Database not initialized');
  
  return new Promise((resolve, reject) => {
    const transaction = db!.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.count();
    
    request.onerror = () => reject(new Error('Failed to count documents'));
    request.onsuccess = () => resolve(request.result);
  });
}

/**
 * Export documents as JSON (for backup)
 */
export async function exportDocuments(): Promise<string> {
  const documents = await getAllDocuments();
  
  // Convert blobs to base64 for export
  const exportData = await Promise.all(
    documents.map(async (doc) => ({
      ...doc,
      image: await blobToBase64(doc.image),
      thumbnail: await blobToBase64(doc.thumbnail),
    }))
  );
  
  return JSON.stringify(exportData, null, 2);
}

/**
 * Convert Blob to base64
 */
function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
