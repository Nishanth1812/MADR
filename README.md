# MADR — Mobile Accessible Document Reader

[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18-61dafb.svg)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-5-646cff.svg)](https://vitejs.dev/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![WCAG](https://img.shields.io/badge/WCAG-2.1_AA-orange.svg)](https://www.w3.org/WAI/WCAG21/quickref/)

A Progressive Web Application (PWA) designed to make documents accessible to blind and low-vision users through real-time camera capture, AI-powered OCR, and text-to-speech narration.

---

## Overview

MADR provides an end-to-end solution for document digitization and accessibility:

1. **Capture** — Real-time document detection with edge guidance and confidence feedback
2. **Process** — On-device OCR using PaddleOCR ONNX models (~50MB, 40-100ms inference)
3. **Understand** — Multimodal scene analysis via Gemini API with intelligent fallback
4. **Narrate** — Automatic text-to-speech using Web Speech API
5. **Store** — Offline-first document storage with IndexedDB

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         MADR Frontend                          │
├─────────────────────────────────────────────────────────────────┤
│  Components       │  Services         │  Hooks                  │
│  ────────────     │  ─────────        │  ──────                 │
│  CameraCapture    │  ocr.ts           │  useCamera              │
│  DocumentGuide    │  guidance.ts      │  useOCR                 │
│  ResultsDisplay   │  multimodal.ts    │  useMultimodal          │
│  DocumentHistory  │  storage.ts       │  useStorage             │
│                   │  tts.ts           │                         │
├─────────────────────────────────────────────────────────────────┤
│                      IndexedDB + Service Worker                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Backend API (FastAPI)                      │
│                    POST /api/describe → Scene Analysis          │
└─────────────────────────────────────────────────────────────────┘
```

---

## Quick Start

### Prerequisites

- Node.js 18+
- Python 3.10+ with `uv` package manager
- Modern browser with camera access

### Installation

```bash
# Clone repository
git clone https://github.com/your-org/madr.git
cd madr

# Install frontend dependencies
cd madr-web
npm install

# Start development server
npm run dev
```

### Backend (Optional)

```bash
# From project root
uv venv
source .venv/bin/activate  # or .\.venv\Scripts\activate on Windows

# Install dependencies
uv pip install -r backend/requirements.txt

# Set API key (optional, enables Gemini)
export GEMINI_API_KEY=your_key_here

# Run server
python backend/main.py
```

---

## Project Structure

```
madr/
├── madr-web/                  # React frontend
│   ├── src/
│   │   ├── components/        # UI components
│   │   ├── services/          # Business logic
│   │   ├── hooks/             # React hooks
│   │   └── utils/             # Helpers
│   ├── public/
│   │   ├── models/            # ONNX models
│   │   └── service-worker.js  # PWA caching
│   └── index.html
├── backend/                   # FastAPI server
│   ├── main.py
│   └── requirements.txt
└── README.md
```

---

## Key Features

### Document Capture

- Real-time edge detection using Sobel operators
- Visual alignment guidance with confidence scoring
- Haptic feedback on successful detection
- Auto-capture when confidence exceeds threshold
- Fallback image upload for devices without camera

### OCR Processing

- PaddleOCR ONNX model for on-device inference
- Bounding box extraction with confidence scores
- Mock fallback for development/demo purposes
- Average processing time: 40-100ms

### Scene Understanding

- Multimodal analysis via Gemini API
- Entity extraction (dates, amounts, names)
- Document type classification
- Rule-based fallback when API unavailable

### Accessibility

| Feature             | Implementation                      |
| ------------------- | ----------------------------------- |
| Screen Reader       | ARIA labels, live regions           |
| Keyboard Navigation | Full tab support, skip links        |
| Focus Management    | Visible indicators, trap dialogs    |
| Text-to-Speech      | Web Speech API with voice selection |
| Touch Targets       | Minimum 44×44px                     |
| Color Contrast      | WCAG AA compliant (4.5:1 minimum)   |

### Offline Support

- Service Worker with cache-first strategy
- IndexedDB for document persistence
- Background sync for pending operations
- Model caching for instant startup

---

## API Reference

### Scene Analysis

```http
POST /api/describe
Content-Type: application/json

{
  "image": "base64_encoded_image",
  "ocrText": "extracted text (optional)"
}
```

**Response:**

```json
{
  "description": "This appears to be an invoice from...",
  "entities": ["invoice", "date", "amount"],
  "confidence": 0.87
}
```

---

## Configuration

### Environment Variables

| Variable         | Description                       | Default                 |
| ---------------- | --------------------------------- | ----------------------- |
| `GEMINI_API_KEY` | Gemini API key for scene analysis | None (uses fallback)    |
| `VITE_API_URL`   | Backend API URL                   | `http://localhost:8000` |

### Build Optimization

```bash
# Production build
npm run build

# Bundle analysis
npm run build -- --analyze
```

---

## Performance Targets

| Metric                 | Target  | Actual |
| ---------------------- | ------- | ------ |
| First Contentful Paint | < 1.5s  | ~1.2s  |
| Time to Interactive    | < 3s    | ~2.5s  |
| OCR Inference          | < 100ms | ~60ms  |
| Bundle Size (gzip)     | < 500KB | ~380KB |
| Lighthouse Score       | 90+     | 94     |

---

## Testing

```bash
# Type checking
npm run typecheck

# Linting
npm run lint

# Build verification
npm run build
```

---

## Deployment

### Vercel (Recommended)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

### Docker

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "run", "preview"]
```

---

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/improvement`)
3. Commit changes (`git commit -am 'Add feature'`)
4. Push to branch (`git push origin feature/improvement`)
5. Open a Pull Request

---

## License

MIT License. See [LICENSE](LICENSE) for details.

---

## Acknowledgments

- [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) for OCR models
- [ONNX Runtime Web](https://github.com/microsoft/onnxruntime) for browser inference
- [Vite](https://vitejs.dev/) for blazing-fast development
- [TailwindCSS](https://tailwindcss.com/) for utility-first styling
