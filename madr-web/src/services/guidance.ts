/**
 * Document edge detection service
 * Uses canvas-based contour detection for real-time positioning feedback
 */

export interface Point {
  x: number;
  y: number;
}

export interface DetectionResult {
  corners: Point[];
  confidence: number;
  shouldCapture: boolean;
}

/**
 * Simple edge detection using Sobel operator
 */
function sobelEdgeDetection(imageData: ImageData): Uint8ClampedArray {
  const width = imageData.width;
  const height = imageData.height;
  const data = imageData.data;
  const edges = new Uint8ClampedArray(width * height);

  // Convert to grayscale first
  const gray = new Uint8ClampedArray(width * height);
  for (let i = 0; i < data.length; i += 4) {
    gray[i / 4] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }

  // Sobel kernels
  const sobelX = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
  const sobelY = [-1, -2, -1, 0, 0, 0, 1, 2, 1];

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      let gx = 0;
      let gy = 0;

      for (let ky = -1; ky <= 1; ky++) {
        for (let kx = -1; kx <= 1; kx++) {
          const idx = (y + ky) * width + (x + kx);
          const kernelIdx = (ky + 1) * 3 + (kx + 1);
          gx += gray[idx] * sobelX[kernelIdx];
          gy += gray[idx] * sobelY[kernelIdx];
        }
      }

      edges[y * width + x] = Math.min(255, Math.sqrt(gx * gx + gy * gy));
    }
  }

  return edges;
}

/**
 * Find lines using a simplified Hough transform approach
 */
function findLines(edges: Uint8ClampedArray, width: number, height: number): { 
  horizontal: number[]; 
  vertical: number[] 
} {
  const threshold = 100;
  const horizontalSums = new Array(height).fill(0);
  const verticalSums = new Array(width).fill(0);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const val = edges[y * width + x];
      if (val > threshold) {
        horizontalSums[y] += val;
        verticalSums[x] += val;
      }
    }
  }

  // Find peaks
  const horizontal: number[] = [];
  const vertical: number[] = [];

  // Find horizontal lines (looking at edges in top and bottom regions)
  const regionHeight = Math.floor(height * 0.3);
  let topMax = 0, topIdx = 0;
  let bottomMax = 0, bottomIdx = height - 1;

  for (let y = 0; y < regionHeight; y++) {
    if (horizontalSums[y] > topMax) {
      topMax = horizontalSums[y];
      topIdx = y;
    }
  }
  
  for (let y = height - regionHeight; y < height; y++) {
    if (horizontalSums[y] > bottomMax) {
      bottomMax = horizontalSums[y];
      bottomIdx = y;
    }
  }

  horizontal.push(topIdx, bottomIdx);

  // Find vertical lines
  const regionWidth = Math.floor(width * 0.3);
  let leftMax = 0, leftIdx = 0;
  let rightMax = 0, rightIdx = width - 1;

  for (let x = 0; x < regionWidth; x++) {
    if (verticalSums[x] > leftMax) {
      leftMax = verticalSums[x];
      leftIdx = x;
    }
  }
  
  for (let x = width - regionWidth; x < width; x++) {
    if (verticalSums[x] > rightMax) {
      rightMax = verticalSums[x];
      rightIdx = x;
    }
  }

  vertical.push(leftIdx, rightIdx);

  return { horizontal, vertical };
}

/**
 * Calculate confidence based on detected edges
 */
function calculateConfidence(
  edges: Uint8ClampedArray, 
  width: number, 
  height: number,
  lines: { horizontal: number[]; vertical: number[] }
): number {
  let confidence = 0;

  // Check if we have meaningful line detection
  const [top, bottom] = lines.horizontal;
  const [left, right] = lines.vertical;

  // Aspect ratio check (document should be roughly rectangular)
  const detectedWidth = right - left;
  const detectedHeight = bottom - top;

  if (detectedWidth > width * 0.3 && detectedHeight > height * 0.3) {
    confidence += 0.3;
  }

  // Check edge strength in detected regions
  const padding = 10;
  let edgeSum = 0;
  let edgeCount = 0;

  // Top edge
  for (let x = left; x < right; x++) {
    edgeSum += edges[top * width + x];
    edgeCount++;
  }

  // Bottom edge
  for (let x = left; x < right; x++) {
    edgeSum += edges[bottom * width + x];
    edgeCount++;
  }

  // Left edge
  for (let y = top; y < bottom; y++) {
    edgeSum += edges[y * width + left];
    edgeCount++;
  }

  // Right edge
  for (let y = top; y < bottom; y++) {
    edgeSum += edges[y * width + right];
    edgeCount++;
  }

  const avgEdgeStrength = edgeCount > 0 ? edgeSum / edgeCount : 0;
  confidence += Math.min(0.4, avgEdgeStrength / 255 * 0.6);

  // Centering bonus
  const centerX = (left + right) / 2;
  const centerY = (top + bottom) / 2;
  const centerDeviation = Math.sqrt(
    Math.pow((centerX - width / 2) / width, 2) +
    Math.pow((centerY - height / 2) / height, 2)
  );

  if (centerDeviation < 0.1) {
    confidence += 0.3;
  } else if (centerDeviation < 0.2) {
    confidence += 0.2;
  } else if (centerDeviation < 0.3) {
    confidence += 0.1;
  }

  return Math.min(1, confidence);
}

/**
 * Main document detection function
 */
export function detectDocument(
  imageData: ImageData,
  width: number,
  height: number
): DetectionResult {
  try {
    // Perform edge detection
    const edges = sobelEdgeDetection(imageData);

    // Find document lines
    const lines = findLines(edges, width, height);

    // Calculate corners from lines
    const [top, bottom] = lines.horizontal;
    const [left, right] = lines.vertical;

    const corners: Point[] = [
      { x: left, y: top },
      { x: right, y: top },
      { x: right, y: bottom },
      { x: left, y: bottom }
    ];

    // Calculate confidence
    const confidence = calculateConfidence(edges, width, height, lines);

    return {
      corners,
      confidence,
      shouldCapture: confidence > 0.8
    };
  } catch (error) {
    console.error('Document detection error:', error);
    return {
      corners: [],
      confidence: 0,
      shouldCapture: false
    };
  }
}

/**
 * Check if document is properly aligned
 */
export function checkAlignment(corners: Point[]): {
  isAligned: boolean;
  rotation: number;
  message: string;
} {
  if (corners.length !== 4) {
    return {
      isAligned: false,
      rotation: 0,
      message: 'Position document within frame'
    };
  }

  // Calculate rotation angle
  const dx = corners[1].x - corners[0].x;
  const dy = corners[1].y - corners[0].y;
  const angle = Math.atan2(dy, dx) * (180 / Math.PI);

  if (Math.abs(angle) < 5) {
    return {
      isAligned: true,
      rotation: angle,
      message: 'Document aligned - ready to capture'
    };
  } else if (angle > 0) {
    return {
      isAligned: false,
      rotation: angle,
      message: 'Rotate clockwise slightly'
    };
  } else {
    return {
      isAligned: false,
      rotation: angle,
      message: 'Rotate counter-clockwise slightly'
    };
  }
}
