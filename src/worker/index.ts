import { Hono } from "hono";
import { cors } from "hono/cors";
import { zValidator } from "@hono/zod-validator";
import { ProcessVideoRequestSchema } from "../shared/types";

const app = new Hono<{ Bindings: Env }>();

// Enable CORS for all routes
app.use("/*", cors());

// In-memory storage for demo (in production, use KV or D1)
const processingTasks = new Map<string, {
  status: 'processing' | 'completed' | 'error';
  progress: number;
  processedVideoUrl?: string;
  errorMessage?: string;
}>();

// Generate a simple task ID
function generateTaskId(): string {
  return Math.random().toString(36).substring(2, 15);
}

// Convert base64 to ArrayBuffer
function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binaryString = atob(base64.split(',')[1] || base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

// Simple face detection simulation (in a real app, you'd use actual CV libraries)
async function processVideoWithFaceBlurring(
  _referenceImageBuffer: ArrayBuffer,
  _videoBuffer: ArrayBuffer,
  taskId: string
): Promise<string> {
  // Update progress periodically
  const updateProgress = (progress: number) => {
    const task = processingTasks.get(taskId);
    if (task) {
      task.progress = progress;
    }
  };

  try {
    // Simulate processing steps
    updateProgress(10);
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    updateProgress(30);
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    updateProgress(60);
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    updateProgress(80);
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    updateProgress(100);

    // For demo purposes, return a sample processed video
    // In a real implementation, you would:
    // 1. Extract frames from the video
    // 2. Detect faces in each frame
    // 3. Compare detected faces with the reference image
    // 4. Blur matching faces
    // 5. Reassemble the video
    
    return "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4";
  } catch (error) {
    const task = processingTasks.get(taskId);
    if (task) {
      task.status = 'error';
      task.errorMessage = error instanceof Error ? error.message : 'Processing failed';
    }
    throw error;
  }
}

// Upload and process video
app.post("/api/process-video", zValidator("json", ProcessVideoRequestSchema), async (c) => {
  try {
    const { referenceImageBase64, videoFileBase64 } = c.req.valid("json");
    
    const taskId = generateTaskId();
    
    // Initialize task
    processingTasks.set(taskId, {
      status: 'processing',
      progress: 0
    });
    
    // Convert base64 to ArrayBuffer
    const referenceImageBuffer = base64ToArrayBuffer(referenceImageBase64);
    const videoBuffer = base64ToArrayBuffer(videoFileBase64);
    
    // Process video in background (simulate async processing)
    setTimeout(async () => {
      try {
        const processedVideoUrl = await processVideoWithFaceBlurring(
          referenceImageBuffer,
          videoBuffer,
          taskId
        );
        
        const task = processingTasks.get(taskId);
        if (task) {
          task.status = 'completed';
          task.processedVideoUrl = processedVideoUrl;
        }
      } catch (error) {
        const task = processingTasks.get(taskId);
        if (task) {
          task.status = 'error';
          task.errorMessage = error instanceof Error ? error.message : 'Processing failed';
        }
      }
    }, 100);
    
    return c.json({
      success: true,
      message: "Video processing started",
      taskId
    });
    
  } catch (error) {
    console.error("Error processing video:", error);
    return c.json({
      success: false,
      message: "Failed to start video processing"
    }, 500);
  }
});

// Check processing status
app.get("/api/status/:taskId", async (c) => {
  const taskId = c.req.param("taskId");
  const task = processingTasks.get(taskId);
  
  if (!task) {
    return c.json({ error: "Task not found" }, 404);
  }
  
  return c.json({
    taskId,
    status: task.status,
    progress: task.progress,
    processedVideoUrl: task.processedVideoUrl,
    errorMessage: task.errorMessage
  });
});

// Serve static files or fallback to SPA
app.get("*", async (c) => {
  return c.text("VideoAnonymizer API", 200);
});

export default app;
