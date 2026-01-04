/**
 * Multimodal Service for Scene Understanding
 * Sends images to backend API for Gemma 3n analysis
 */

export interface SceneDescription {
  description: string;
  entities: string[];
  confidence: number;
}

interface APIResponse {
  description: string;
  entities: string[];
  confidence: number;
  error?: string;
}

// API configuration
const API_ENDPOINT = '/api/describe';
const TIMEOUT_MS = 10000;

/**
 * Analyze an image and get scene description
 */
export async function analyzeImage(
  imageBase64: string, 
  ocrText?: string
): Promise<SceneDescription> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);
    
    const response = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        image: imageBase64,
        ocrText: ocrText || '',
      }),
      signal: controller.signal,
    });
    
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }
    
    const data: APIResponse = await response.json();
    
    if (data.error) {
      throw new Error(data.error);
    }
    
    return {
      description: data.description,
      entities: data.entities,
      confidence: data.confidence,
    };
  } catch (error) {
    console.warn('API call failed, using fallback:', error);
    return generateFallbackDescription(ocrText);
  }
}

/**
 * Generate rule-based fallback description when API is unavailable
 */
function generateFallbackDescription(ocrText?: string): SceneDescription {
  if (!ocrText || ocrText.trim().length === 0) {
    return {
      description: 'An image has been captured. No text was detected in this image.',
      entities: ['image', 'document'],
      confidence: 0.5,
    };
  }
  
  const textLower = ocrText.toLowerCase();
  const entities: string[] = [];
  let documentType = 'document';
  
  // Detect document type from content
  if (textLower.includes('invoice') || textLower.includes('receipt') || textLower.includes('total')) {
    documentType = 'invoice or receipt';
    entities.push('financial document', 'transaction');
  } else if (textLower.includes('dear') || textLower.includes('sincerely') || textLower.includes('regards')) {
    documentType = 'letter or correspondence';
    entities.push('letter', 'message');
  } else if (textLower.includes('chapter') || textLower.includes('page') || textLower.includes('table of contents')) {
    documentType = 'book or article';
    entities.push('book', 'reading material');
  } else if (textLower.includes('name:') || textLower.includes('date:') || textLower.includes('signature')) {
    documentType = 'form or application';
    entities.push('form', 'official document');
  } else if (textLower.includes('ingredients') || textLower.includes('directions') || textLower.includes('recipe')) {
    documentType = 'recipe';
    entities.push('recipe', 'food instructions');
  } else if (textLower.includes('prescription') || textLower.includes('mg') || textLower.includes('dosage')) {
    documentType = 'medical document';
    entities.push('prescription', 'medical');
  } else if (textLower.includes('www.') || textLower.includes('http') || textLower.includes('.com')) {
    documentType = 'printed webpage or digital content';
    entities.push('web content', 'online reference');
  }
  
  // Detect numbers and dates
  const hasNumbers = /\d+/.test(ocrText);
  const hasDates = /\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}/.test(ocrText);
  const hasPhoneNumbers = /\d{3}[-.\s]?\d{3}[-.\s]?\d{4}/.test(ocrText);
  const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(ocrText);
  
  if (hasDates) entities.push('date information');
  if (hasPhoneNumbers) entities.push('phone number');
  if (hasEmail) entities.push('email address');
  if (hasNumbers && !hasDates && !hasPhoneNumbers) entities.push('numerical data');
  
  // Count words for description
  const wordCount = ocrText.split(/\s+/).length;
  const wordCountDesc = wordCount > 100 ? 'substantial' : wordCount > 50 ? 'moderate' : 'brief';
  
  const description = `This appears to be a ${documentType} with ${wordCountDesc} text content (approximately ${wordCount} words). ${
    entities.length > 0 
      ? `The document contains ${entities.slice(0, 3).join(', ')}.` 
      : ''
  }`;
  
  return {
    description,
    entities: [...new Set(entities)],
    confidence: 0.7,
  };
}

/**
 * Batch analyze multiple images
 */
export async function analyzeImages(
  images: { base64: string; ocrText?: string }[]
): Promise<SceneDescription[]> {
  return Promise.all(
    images.map(img => analyzeImage(img.base64, img.ocrText))
  );
}

/**
 * Get document summary from scene description
 */
export function getSummary(scene: SceneDescription): string {
  const entitiesText = scene.entities.length > 0 
    ? ` Contains: ${scene.entities.join(', ')}.`
    : '';
  
  return `${scene.description}${entitiesText}`;
}
