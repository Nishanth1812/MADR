/**
 * Validation Utilities
 */

/**
 * Validate image file
 */
export function validateImageFile(file: File): {
  valid: boolean;
  error?: string;
} {
  const maxSizeMB = 10;
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  
  if (!allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: `Invalid file type. Allowed types: ${allowedTypes.join(', ')}`,
    };
  }
  
  if (file.size > maxSizeMB * 1024 * 1024) {
    return {
      valid: false,
      error: `File too large. Maximum size is ${maxSizeMB}MB`,
    };
  }
  
  return { valid: true };
}

/**
 * Validate base64 image string
 */
export function validateBase64Image(base64: string): {
  valid: boolean;
  error?: string;
} {
  if (!base64) {
    return { valid: false, error: 'Image data is required' };
  }
  
  if (!base64.startsWith('data:image/')) {
    return { valid: false, error: 'Invalid image format' };
  }
  
  // Check if it's a valid base64 string
  try {
    const parts = base64.split(',');
    if (parts.length !== 2) {
      return { valid: false, error: 'Invalid base64 format' };
    }
    
    atob(parts[1].slice(0, 100)); // Just check first 100 chars
    return { valid: true };
  } catch {
    return { valid: false, error: 'Invalid base64 encoding' };
  }
}

/**
 * Validate document ID
 */
export function validateDocumentId(id: string): boolean {
  return /^doc_\d+_[a-z0-9]+$/.test(id);
}

/**
 * Validate search query
 */
export function sanitizeSearchQuery(query: string): string {
  return query
    .trim()
    .slice(0, 200) // Limit length
    .replace(/[<>]/g, ''); // Remove potential XSS characters
}

/**
 * Validate OCR confidence threshold
 */
export function validateConfidence(confidence: number): boolean {
  return typeof confidence === 'number' && 
         confidence >= 0 && 
         confidence <= 1 &&
         !isNaN(confidence);
}

/**
 * Check if browser supports required features
 */
export function checkBrowserSupport(): {
  camera: boolean;
  indexedDB: boolean;
  speechSynthesis: boolean;
  serviceWorker: boolean;
  webGL: boolean;
} {
  return {
    camera: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
    indexedDB: 'indexedDB' in window,
    speechSynthesis: 'speechSynthesis' in window,
    serviceWorker: 'serviceWorker' in navigator,
    webGL: (() => {
      try {
        const canvas = document.createElement('canvas');
        return !!(canvas.getContext('webgl') || canvas.getContext('experimental-webgl'));
      } catch {
        return false;
      }
    })(),
  };
}

/**
 * Validate API response
 */
export function validateAPIResponse<T extends object>(
  response: unknown,
  requiredFields: (keyof T)[]
): response is T {
  if (!response || typeof response !== 'object') {
    return false;
  }
  
  return requiredFields.every(field => field in response);
}
