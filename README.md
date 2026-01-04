MADR Web App - Implementation Prompt
Build a progressive web application that enables blind and low-vision users to capture and read documents using their device camera. The app should provide real-time guidance for document positioning, extract text via OCR, generate scene descriptions, and provide audio feedback.
Technical Requirements
Tech Stack

Frontend: React 18 with TypeScript and TailwindCSS
OCR Engine: PaddleOCR (ONNX Runtime Web) - 50MB model with 40-100ms inference time
Document Guidance: Canvas-based contour detection for real-time positioning feedback
Scene Understanding: Gemma 3n backend API for multimodal analysis
Storage: IndexedDB for documents, Service Workers for offline functionality
Deployment: Vercel with GitHub Actions CI/CD

Performance Targets

End-to-end latency: <1 second
Bundle size (gzipped): <500KB
OCR inference: 40-100ms
Time to interactive: <2 seconds
Lighthouse score: 90+ across all metrics

Accessibility Requirements (WCAG 2.1 AA)

Full keyboard navigation (Tab/Enter/Space)
Focus indicators with 3:1 minimum contrast
Semantic HTML with proper ARIA labels
Screen reader compatible
Minimum text size: 16px
Touch targets: 44x44px minimum

Core Features to Implement

1. Camera Capture System
   Create a CameraCapture component that:

Accesses device camera via getUserMedia API
Displays live video feed with real-time guidance overlay
Shows confidence score for document detection
Provides haptic feedback when document is properly positioned
Includes accessible capture button

2. Document Guidance System
   Implement a guidance.ts service that:

Performs edge detection on canvas frames in real-time
Identifies 4 corner points defining document boundaries
Calculates confidence score (0-1) based on corner clarity
Returns detection result indicating when capture should occur

typescriptinterface DetectionResult {
corners: Point[];
confidence: number;
shouldCapture: boolean;
} 3. OCR Processing
Create an ocr.ts service that:

Loads PaddleOCR ONNX model from public/models/paddleocr.onnx
Preprocesses captured images (resize to 640x640)
Runs inference via ONNX Runtime Web
Returns extracted text with bounding boxes and confidence scores

typescriptinterface OCRResult {
text: string;
confidence: number;
boundingBox: {x: number, y: number, width: number, height: number};
} 4. Scene Understanding
Implement a multimodal.ts service that:

Sends image (base64) + OCR text to backend API endpoint /api/describe
Receives scene description, entities, and confidence
Provides rule-based fallback when API is unavailable

typescriptinterface SceneDescription {
description: string;
entities: string[];
confidence: number;
} 5. Document Storage
Create a storage.ts service using IndexedDB to:

Save documents with metadata (timestamp, image, thumbnail, OCR results, scene description)
Retrieve, list, search, and delete documents
Support 100+ documents with efficient querying

typescriptinterface Document {
id: string;
timestamp: number;
image: Blob;
thumbnail: Blob;
ocrText: string;
ocrResults: OCRResult[];
sceneDescription: string;
}

```

### 6. Text-to-Speech
Implement a `tts.ts` service that:
- Uses browser Web Speech API for synthesis
- Narrates OCR results and scene descriptions
- Provides stop method for user interrupts

### 7. Document History
Create a `DocumentHistory` component that:
- Displays saved documents in a list with thumbnails
- Supports search and sorting by date
- Allows viewing and deleting documents

### 8. Offline Support
Implement Service Worker that:
- Precaches app shell and OCR models
- Uses cache-first strategy for static assets and models
- Uses network-first with cache fallback for API calls
- Stores models in Service Worker Cache (50MB)

## Project Structure
```

madr-web/
├── src/
│ ├── components/
│ │ ├── CameraCapture.tsx
│ │ ├── DocumentGuide.tsx
│ │ ├── ResultsDisplay.tsx
│ │ └── DocumentHistory.tsx
│ ├── services/
│ │ ├── ocr.ts
│ │ ├── guidance.ts
│ │ ├── multimodal.ts
│ │ ├── storage.ts
│ │ └── tts.ts
│ ├── hooks/
│ │ ├── useCamera.ts
│ │ ├── useOCR.ts
│ │ ├── useStorage.ts
│ │ └── useMultimodal.ts
│ ├── utils/
│ │ ├── imageProcessing.ts
│ │ ├── validators.ts
│ │ └── accessibility.ts
│ └── App.tsx
├── public/
│ ├── models/
│ │ └── paddleocr.onnx
│ └── service-worker.js
└── package.json
Data Flow

User starts camera → Real-time video feed displayed
Document guidance analyzes frames → Overlay shows positioning feedback
When confidence is high → User captures image
OCR service processes image → Extracts text (40-100ms)
Multimodal service analyzes → Generates scene description (300-500ms)
TTS service narrates → Reads results to user
Storage service saves → Document stored in IndexedDB
History component updates → New document appears in list

Error Handling & Fallbacks

Camera unavailable: Provide image upload option
OCR fails: Offer manual text entry
Model not cached: Download and cache on first use
API offline: Use rule-based description from OCR text
Network offline: Process locally with cached responses

Implementation Order

Setup React + TypeScript + TailwindCSS project structure
Implement CameraCapture component with video feed
Build DocumentGuide service with contour detection
Create OCRService with PaddleOCR ONNX inference
Wire components together for end-to-end flow
Add ResultsDisplay component and storage integration
Implement MultimodalService with backend API
Add TextToSpeechService for audio feedback
Implement Service Worker for offline caching
Conduct accessibility audit and optimizations
Write comprehensive test suite
Setup Vercel deployment with GitHub Actions

Success Criteria

✅ Camera works across all modern browsers
✅ Real-time document guidance with visual feedback
✅ OCR achieves >85% text extraction accuracy
✅ Scene descriptions generated successfully
✅ Text-to-speech narrates all content
✅ Documents save and retrieve offline
✅ WCAG 2.1 AA compliance verified
✅ Lighthouse score 90+ on all metrics
✅ End-to-end latency under 1 second
✅ Deployed on Vercel with automated CI/CD

Begin implementation with the project setup and camera capture functionality. Ensure all components are fully accessible and optimized for performance from the start.
