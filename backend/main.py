"""
MADR Backend API
Provides scene understanding using Gemma 3n (or fallback to rule-based)
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import base64
import os
import httpx
import json

app = FastAPI(
    title="MADR API",
    description="Mobile Accessible Document Reader API for scene understanding",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class DescribeRequest(BaseModel):
    image: str  # base64 encoded image
    ocrText: Optional[str] = ""


class DescribeResponse(BaseModel):
    description: str
    entities: List[str]
    confidence: float
    error: Optional[str] = None


# Gemini API configuration (optional - uses fallback if not configured)
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent"


def generate_fallback_description(ocr_text: str) -> DescribeResponse:
    """Generate rule-based description when AI API is unavailable"""
    
    if not ocr_text or ocr_text.strip() == "":
        return DescribeResponse(
            description="An image has been captured. No text was detected in this image.",
            entities=["image", "document"],
            confidence=0.5
        )
    
    text_lower = ocr_text.lower()
    entities: List[str] = []
    document_type = "document"
    
    # Detect document type from content
    if any(word in text_lower for word in ["invoice", "receipt", "total", "subtotal", "tax"]):
        document_type = "invoice or receipt"
        entities.extend(["financial document", "transaction"])
    elif any(word in text_lower for word in ["dear", "sincerely", "regards", "best wishes"]):
        document_type = "letter or correspondence"
        entities.extend(["letter", "message"])
    elif any(word in text_lower for word in ["chapter", "page", "table of contents", "bibliography"]):
        document_type = "book or article"
        entities.extend(["book", "reading material"])
    elif any(word in text_lower for word in ["name:", "date:", "signature", "form"]):
        document_type = "form or application"
        entities.extend(["form", "official document"])
    elif any(word in text_lower for word in ["ingredients", "directions", "recipe", "serves", "prep time"]):
        document_type = "recipe"
        entities.extend(["recipe", "food instructions"])
    elif any(word in text_lower for word in ["prescription", "mg", "dosage", "medication"]):
        document_type = "medical document"
        entities.extend(["prescription", "medical"])
    elif any(word in text_lower for word in ["www.", "http", ".com", ".org"]):
        document_type = "printed webpage or digital content"
        entities.extend(["web content", "online reference"])
    
    # Detect additional entities
    import re
    
    if re.search(r'\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}', ocr_text):
        entities.append("date information")
    
    if re.search(r'\d{3}[-.\s]?\d{3}[-.\s]?\d{4}', ocr_text):
        entities.append("phone number")
    
    if re.search(r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}', ocr_text):
        entities.append("email address")
    
    if re.search(r'\$\d+', ocr_text):
        entities.append("currency amount")
    
    # Count words
    word_count = len(ocr_text.split())
    word_count_desc = "substantial" if word_count > 100 else "moderate" if word_count > 50 else "brief"
    
    entity_text = f"The document contains {', '.join(list(set(entities))[:3])}." if entities else ""
    
    description = f"This appears to be a {document_type} with {word_count_desc} text content (approximately {word_count} words). {entity_text}"
    
    return DescribeResponse(
        description=description.strip(),
        entities=list(set(entities)),
        confidence=0.7
    )


async def analyze_with_gemini(image_base64: str, ocr_text: str) -> DescribeResponse:
    """Analyze image using Gemini API"""
    
    if not GEMINI_API_KEY:
        return generate_fallback_description(ocr_text)
    
    try:
        # Prepare the prompt
        prompt = f"""Analyze this document image and provide a concise description for a blind or low-vision user.

OCR Text detected: {ocr_text if ocr_text else 'No text detected'}

Please provide:
1. A brief, helpful description of what type of document this appears to be
2. Key information visible in the document
3. Any important entities like names, dates, amounts, etc.

Format your response as JSON with these fields:
- description: A 2-3 sentence description suitable for text-to-speech
- entities: An array of key entities found (e.g., "date", "person name", "amount")
- confidence: A number between 0 and 1 indicating your confidence"""

        # Extract base64 data
        if "," in image_base64:
            image_data = image_base64.split(",")[1]
        else:
            image_data = image_base64
        
        # Call Gemini API
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(
                f"{GEMINI_API_URL}?key={GEMINI_API_KEY}",
                json={
                    "contents": [{
                        "parts": [
                            {"text": prompt},
                            {
                                "inline_data": {
                                    "mime_type": "image/jpeg",
                                    "data": image_data
                                }
                            }
                        ]
                    }]
                }
            )
            
            if response.status_code != 200:
                return generate_fallback_description(ocr_text)
            
            result = response.json()
            text = result["candidates"][0]["content"]["parts"][0]["text"]
            
            # Parse JSON from response
            try:
                # Try to extract JSON from response
                import re
                json_match = re.search(r'\{[^{}]*\}', text, re.DOTALL)
                if json_match:
                    parsed = json.loads(json_match.group())
                    return DescribeResponse(
                        description=parsed.get("description", "Document analyzed."),
                        entities=parsed.get("entities", []),
                        confidence=float(parsed.get("confidence", 0.8))
                    )
            except (json.JSONDecodeError, KeyError):
                pass
            
            # If JSON parsing fails, return the text as description
            return DescribeResponse(
                description=text[:500],
                entities=[],
                confidence=0.6
            )
            
    except Exception as e:
        print(f"Gemini API error: {e}")
        return generate_fallback_description(ocr_text)


@app.post("/api/describe", response_model=DescribeResponse)
async def describe_image(request: DescribeRequest):
    """
    Analyze an image and return a description with detected entities.
    Uses Gemini API if available, falls back to rule-based analysis.
    """
    try:
        result = await analyze_with_gemini(request.image, request.ocrText or "")
        return result
    except Exception as e:
        return DescribeResponse(
            description="Unable to analyze image at this time.",
            entities=[],
            confidence=0.0,
            error=str(e)
        )


@app.get("/api/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "gemini_configured": bool(GEMINI_API_KEY)
    }


@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "name": "MADR API",
        "version": "1.0.0",
        "endpoints": [
            "/api/describe",
            "/api/health"
        ]
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
