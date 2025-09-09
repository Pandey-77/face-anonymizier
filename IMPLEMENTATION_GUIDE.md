# Video Anonymization App - VS Code Implementation Guide

This guide walks you through implementing a complete AI-powered video anonymization app using VS Code.

## Prerequisites

- VS Code installed
- Node.js 18+ installed
- Basic knowledge of React, TypeScript, and JavaScript

## Project Setup

### 1. Create New Project
```bash
mkdir video-anonymizer
cd video-anonymizer
npm init -y
```

### 2. Install Dependencies

#### Core Dependencies
```bash
npm install react@19.0.0 react-dom@19.0.0 react-router@7.5.3
npm install hono@4.7.7 @hono/zod-validator@0.5.0 zod@3.24.3
npm install lucide-react@0.510.0
```

#### Face Detection & Video Processing
```bash
npm install @vladmandic/face-api@1.7.15
npm install @ffmpeg/ffmpeg@0.12.15 @ffmpeg/util@0.12.2
```

#### Development Dependencies
```bash
npm install -D @types/react@19.0.10 @types/react-dom@19.0.4
npm install -D @types/node@22.14.1 typescript@5.8.3
npm install -D @vitejs/plugin-react@4.4.1 vite@7.1.3
npm install -D tailwindcss@3.4.17 autoprefixer@10.4.21 postcss@8.5.3
npm install -D @cloudflare/vite-plugin@1.12.0 wrangler@4.33.0
npm install -D eslint@9.25.1 typescript-eslint@8.31.0
```

### 3. Project Structure
Create the following directory structure:
```
video-anonymizer/
├── src/
│   ├── react-app/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── hooks/
│   │   ├── utils/
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── worker/
│   │   └── index.ts
│   └── shared/
│       └── types.ts
├── public/
├── index.html
├── package.json
├── vite.config.ts
├── tailwind.config.js
├── tsconfig.json
└── wrangler.jsonc
```

## Core Implementation

### 4. Configure TypeScript (tsconfig.json)
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    }
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

### 5. Configure Vite (vite.config.ts)
```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  optimizeDeps: {
    exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/util']
  },
  server: {
    headers: {
      'Cross-Origin-Embedder-Policy': 'require-corp',
      'Cross-Origin-Opener-Policy': 'same-origin',
    },
  },
})
```

### 6. Configure Tailwind CSS
```javascript
// tailwind.config.js
module.exports = {
  content: [
    "./index.html",
    "./src/react-app/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
```

## Face Detection Implementation

### 7. Face Detection Utils (src/react-app/utils/faceDetection.ts)

Key implementation details:

#### Model Loading
```typescript
import * as faceapi from '@vladmandic/face-api';

export async function loadFaceDetectionModels(): Promise<void> {
  const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@latest/model';
  
  await Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
    faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
    faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
    faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL)
  ]);
}
```

#### Face Descriptor Extraction
```typescript
export async function extractFaceDescriptor(imageFile: File): Promise<Float32Array | null> {
  await loadFaceDetectionModels();
  
  const img = new Image();
  const imageUrl = URL.createObjectURL(imageFile);
  
  return new Promise((resolve, reject) => {
    img.onload = async () => {
      const detection = await faceapi
        .detectSingleFace(img, new faceapi.SsdMobilenetv1Options())
        .withFaceLandmarks()
        .withFaceDescriptor();
      
      URL.revokeObjectURL(imageUrl);
      resolve(detection ? detection.descriptor : null);
    };
    img.src = imageUrl;
  });
}
```

#### Video Processing with Strong Anonymization
```typescript
// Apply aggressive pixelation and blur
function applyStrongFaceBlur(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number): void {
  const imageData = ctx.getImageData(x, y, width, height);
  const data = imageData.data;
  const pixelSize = 12; // Large pixel blocks
  
  // Pixelation pass
  for (let py = 0; py < height; py += pixelSize) {
    for (let px = 0; px < width; px += pixelSize) {
      const i = (py * width + px) * 4;
      if (i < data.length) {
        const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
        
        // Fill entire pixel block
        for (let dy = 0; dy < pixelSize && py + dy < height; dy++) {
          for (let dx = 0; dx < pixelSize && px + dx < width; dx++) {
            const blockI = ((py + dy) * width + (px + dx)) * 4;
            if (blockI < data.length) {
              data[blockI] = r;
              data[blockI + 1] = g;
              data[blockI + 2] = b;
              data[blockI + 3] = a;
            }
          }
        }
      }
    }
  }
  
  ctx.putImageData(imageData, x, y);
  
  // Additional blur layer
  const tempCanvas = document.createElement('canvas');
  const tempCtx = tempCanvas.getContext('2d')!;
  tempCanvas.width = width;
  tempCanvas.height = height;
  
  tempCtx.drawImage(ctx.canvas, x, y, width, height, 0, 0, width, height);
  tempCtx.filter = 'blur(15px) brightness(0.9) contrast(0.8)';
  tempCtx.globalCompositeOperation = 'multiply';
  tempCtx.drawImage(tempCanvas, 0, 0);
  
  ctx.drawImage(tempCanvas, 0, 0, width, height, x, y, width, height);
}
```

## React Components

### 8. Main App Component (src/react-app/App.tsx)
```typescript
import { BrowserRouter as Router, Routes, Route } from "react-router";
import HomePage from "@/react-app/pages/Home";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<HomePage />} />
      </Routes>
    </Router>
  );
}
```

### 9. File Upload Component
Key features:
- Drag and drop support
- File type validation
- Visual feedback
- File size display

### 10. Processing Status Component
Progress tracking:
- Real-time progress updates
- Error handling
- Video preview
- Download functionality

### 11. Custom Hook for Video Processing
```typescript
export function useVideoProcessing() {
  const [state, setState] = useState<ProcessingState>({
    status: 'idle',
    progress: 0,
  });

  const startProcessing = useCallback(async (referenceImage: File, videoFile: File) => {
    try {
      setState({ status: 'processing', progress: 0 });
      
      const referenceDescriptor = await extractFaceDescriptor(referenceImage);
      if (!referenceDescriptor) {
        throw new Error('No face detected in reference image');
      }

      const processedVideoUrl = await processVideoWithFaceBlurring(
        referenceDescriptor,
        videoFile,
        (progress) => setState(prev => ({ ...prev, progress: 20 + (progress * 0.79) }))
      );

      setState({
        status: 'completed',
        progress: 100,
        processedVideoUrl,
      });
    } catch (error) {
      setState({
        status: 'error',
        progress: 0,
        errorMessage: error.message,
      });
    }
  }, []);

  return { ...state, startProcessing, reset };
}
```

## Backend Implementation

### 12. Cloudflare Worker API (src/worker/index.ts)
```typescript
import { Hono } from "hono";
import { cors } from "hono/cors";
import { zValidator } from "@hono/zod-validator";

const app = new Hono<{ Bindings: Env }>();

app.use("/*", cors());

// Video processing endpoint
app.post("/api/process-video", zValidator("json", ProcessVideoRequestSchema), async (c) => {
  // Implementation for server-side processing
});

// Status checking endpoint
app.get("/api/status/:taskId", async (c) => {
  // Implementation for checking processing status
});

export default app;
```

## Development Workflow

### 13. VS Code Setup

#### Recommended Extensions:
- ES7+ React/Redux/React-Native snippets
- TypeScript Importer
- Tailwind CSS IntelliSense
- Auto Rename Tag
- Bracket Pair Colorizer
- GitLens
- Thunder Client (for API testing)

#### VS Code Settings (.vscode/settings.json):
```json
{
  "typescript.preferences.importModuleSpecifier": "relative",
  "editor.codeActionsOnSave": {
    "source.organizeImports": true
  },
  "tailwindCSS.includeLanguages": {
    "typescript": "html",
    "typescriptreact": "html"
  }
}
```

#### Launch Configuration (.vscode/launch.json):
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Launch Dev Server",
      "type": "node",
      "request": "launch",
      "program": "${workspaceFolder}/node_modules/.bin/vite",
      "args": ["dev"],
      "console": "integratedTerminal"
    }
  ]
}
```

### 14. Development Scripts (package.json)
```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "lint": "eslint . --ext .ts,.tsx",
    "type-check": "tsc --noEmit"
  }
}
```

## Testing and Debugging

### 15. Browser Development Tools
- Use Chrome DevTools for debugging
- Network tab for monitoring video processing
- Console for face detection logs
- Performance tab for optimization

### 16. Common Issues and Solutions

#### CORS Issues:
- Ensure proper CORS headers in worker
- Use HTTPS for production

#### Face Detection Performance:
- Limit video duration for processing
- Reduce frame rate for better performance
- Use Web Workers for heavy computation

#### Memory Management:
- Clean up object URLs after use
- Limit concurrent processing
- Optimize video resolution

## Deployment

### 17. Cloudflare Pages Setup
```bash
npm run build
npx wrangler pages publish dist
```

### 18. Environment Variables
Set up secrets for production:
- API keys for enhanced face detection services
- Database credentials
- CDN configurations

## Advanced Features

### 19. Potential Enhancements
- Real-time face tracking
- Multiple face anonymization
- Custom blur effects
- Batch video processing
- User authentication
- Cloud storage integration

### 20. Performance Optimization
- WebGL acceleration
- Web Workers for processing
- Streaming video processing
- Progressive loading

This comprehensive guide provides everything needed to implement a professional video anonymization app in VS Code with strong privacy protection features.
