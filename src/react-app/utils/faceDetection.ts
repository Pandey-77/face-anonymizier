import * as faceapi from '@vladmandic/face-api';

let isModelLoaded = false;

export async function loadFaceDetectionModels(): Promise<void> {
  if (isModelLoaded) return;
  
  try {
    // Load models from CDN
    const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@latest/model';
    
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
      faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
      faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
      faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL)
    ]);
    
    isModelLoaded = true;
    console.log('Face detection models loaded successfully');
  } catch (error) {
    console.error('Error loading face detection models:', error);
    throw error;
  }
}



export async function extractFaceDescriptor(imageFile: File): Promise<Float32Array | null> {
  try {
    await loadFaceDetectionModels();
    
    // Create image element
    const img = new Image();
    const imageUrl = URL.createObjectURL(imageFile);
    
    return new Promise((resolve, reject) => {
      img.onload = async () => {
        try {
          // Detect face and extract descriptor
          const detection = await faceapi
            .detectSingleFace(img, new faceapi.SsdMobilenetv1Options())
            .withFaceLandmarks()
            .withFaceDescriptor();
          
          URL.revokeObjectURL(imageUrl);
          
          if (detection) {
            resolve(detection.descriptor);
          } else {
            resolve(null);
          }
        } catch (error) {
          URL.revokeObjectURL(imageUrl);
          reject(error);
        }
      };
      
      img.onerror = () => {
        URL.revokeObjectURL(imageUrl);
        reject(new Error('Failed to load image'));
      };
      
      img.src = imageUrl;
    });
  } catch (error) {
    console.error('Error extracting face descriptor:', error);
    throw error;
  }
}

export async function processVideoWithFaceBlurring(
  referenceDescriptor: Float32Array,
  videoFile: File,
  onProgress: (progress: number) => void
): Promise<string> {
  try {
    await loadFaceDetectionModels();
    
    // Create video element
    const video = document.createElement('video');
    video.src = URL.createObjectURL(videoFile);
    video.muted = true;
    video.crossOrigin = 'anonymous';
    
    return new Promise((resolve, reject) => {
      video.onloadedmetadata = async () => {
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d')!;
          
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          
          const frameRate = 15; // Reduced for better performance
          const duration = Math.min(video.duration, 10); // Limit to 10 seconds for demo
          const frameInterval = 1 / frameRate;
          const totalFrames = Math.floor(duration * frameRate);
          
          const processedFrames: Blob[] = [];
          let currentFrame = 0;
          
          const processFrame = async (time: number) => {
            if (time > duration) {
              // All frames processed, create video
              console.log(`Processing complete. Creating video from ${processedFrames.length} frames`);
              try {
                const videoUrl = await createVideoFromFrames(processedFrames, frameRate, canvas.width, canvas.height);
                resolve(videoUrl);
              } catch (error) {
                console.error('Failed to create video:', error);
                reject(error);
              }
              return;
            }
            
            video.currentTime = time;
            
            await new Promise<void>((resolve) => {
              const handleSeeked = () => {
                video.removeEventListener('seeked', handleSeeked);
                resolve();
              };
              video.addEventListener('seeked', handleSeeked);
            });
            
            // Draw current frame
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            
            try {
              // Detect faces in current frame
              const detections = await faceapi
                .detectAllFaces(canvas, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.3 }))
                .withFaceLandmarks()
                .withFaceDescriptors();
              
              // Check each detected face against reference
              for (const detection of detections) {
                const distance = faceapi.euclideanDistance(referenceDescriptor, detection.descriptor);
                
                // If face matches reference (more sensitive threshold for better accuracy)
                if (distance < 0.7) {
                  const box = detection.detection.box;
                  const padding = 30; // Increased padding for better coverage
                  
                  // Calculate face region with padding
                  const faceX = Math.max(0, Math.floor(box.x - padding));
                  const faceY = Math.max(0, Math.floor(box.y - padding));
                  const faceWidth = Math.min(canvas.width - faceX, Math.ceil(box.width + 2 * padding));
                  const faceHeight = Math.min(canvas.height - faceY, Math.ceil(box.height + 2 * padding));
                  
                  // Apply multiple blur and pixelation effects for maximum privacy
                  applyStrongFaceBlur(ctx, faceX, faceY, faceWidth, faceHeight);
                }
              }
            } catch (faceDetectionError) {
              console.warn('Face detection failed for frame, keeping original:', faceDetectionError);
            }
            
            // Store frame as blob
            canvas.toBlob((blob) => {
              if (blob) {
                processedFrames.push(blob);
                console.log(`Frame ${currentFrame + 1}/${totalFrames} processed`);
              }
              
              currentFrame++;
              const progress = Math.min(99, Math.floor((currentFrame / totalFrames) * 100));
              onProgress(progress);
              
              // Process next frame
              setTimeout(() => processFrame(time + frameInterval), 50);
            }, 'image/jpeg', 0.9);
          };
          
          // Start processing
          processFrame(0);
          
        } catch (error) {
          console.error('Error in video processing:', error);
          reject(error);
        }
      };
      
      video.onerror = (error) => {
        console.error('Video load error:', error);
        reject(new Error('Failed to load video'));
      };
    });
  } catch (error) {
    console.error('Error processing video:', error);
    throw error;
  }
}

async function createVideoFromFrames(
  frames: Blob[], 
  frameRate: number,
  width: number,
  height: number
): Promise<string> {
  console.log(`Creating video from ${frames.length} frames at ${frameRate}fps`);
  
  // Use MediaRecorder as primary method for better browser compatibility
  return createSimpleVideoFromFrames(frames, frameRate, width, height);
}

// Apply strong blur and pixelation to face area
function applyStrongFaceBlur(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number): void {
  // Get the face region image data
  const imageData = ctx.getImageData(x, y, width, height);
  const data = imageData.data;
  
  // First apply pixelation (much stronger effect)
  const pixelSize = 12; // Large pixel blocks for strong anonymization
  
  for (let py = 0; py < height; py += pixelSize) {
    for (let px = 0; px < width; px += pixelSize) {
      // Get the color from the top-left pixel of each block
      const i = (py * width + px) * 4;
      if (i < data.length) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];
        
        // Fill the entire pixel block with this color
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
  
  // Put the pixelated data back
  ctx.putImageData(imageData, x, y);
  
  // Apply additional blur on top for extra anonymization
  ctx.save();
  
  // Create a temporary canvas for blur effect
  const tempCanvas = document.createElement('canvas');
  const tempCtx = tempCanvas.getContext('2d')!;
  tempCanvas.width = width;
  tempCanvas.height = height;
  
  // Copy the pixelated face region
  tempCtx.drawImage(ctx.canvas, x, y, width, height, 0, 0, width, height);
  
  // Apply heavy blur
  tempCtx.filter = 'blur(15px) brightness(0.9) contrast(0.8)';
  tempCtx.globalCompositeOperation = 'multiply';
  tempCtx.drawImage(tempCanvas, 0, 0);
  
  // Draw the heavily processed result back to main canvas
  ctx.drawImage(tempCanvas, 0, 0, width, height, x, y, width, height);
  ctx.restore();
}

async function createSimpleVideoFromFrames(
  frames: Blob[], 
  frameRate: number, 
  width: number, 
  height: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    try {
      console.log(`Creating video with MediaRecorder from ${frames.length} frames`);
      
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d')!;
      
      canvas.width = width;
      canvas.height = height;
      
      // Try different codecs for better compatibility
      let mimeType = 'video/webm;codecs=vp8';
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'video/webm';
        if (!MediaRecorder.isTypeSupported(mimeType)) {
          mimeType = 'video/mp4';
        }
      }
      
      console.log(`Using MIME type: ${mimeType}`);
      
      const stream = canvas.captureStream(frameRate);
      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      
      const chunks: Blob[] = [];
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };
      
      mediaRecorder.onstop = () => {
        console.log('MediaRecorder stopped, creating video blob');
        const videoBlob = new Blob(chunks, { type: mimeType });
        const videoUrl = URL.createObjectURL(videoBlob);
        console.log('Video created successfully:', videoUrl);
        resolve(videoUrl);
      };
      
      mediaRecorder.onerror = (event) => {
        console.error('MediaRecorder error:', event);
        reject(new Error('MediaRecorder failed'));
      };
      
      // Start recording
      mediaRecorder.start(100); // Record in 100ms chunks
      
      let frameIndex = 0;
      const frameInterval = 1000 / frameRate;
      
      const drawFrame = async () => {
        if (frameIndex >= frames.length) {
          console.log('All frames processed, stopping recorder');
          mediaRecorder.stop();
          return;
        }
        
        try {
          const frameUrl = URL.createObjectURL(frames[frameIndex]);
          const frameImg = new Image();
          
          frameImg.onload = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(frameImg, 0, 0, canvas.width, canvas.height);
            URL.revokeObjectURL(frameUrl);
            frameIndex++;
            setTimeout(drawFrame, frameInterval);
          };
          
          frameImg.onerror = () => {
            console.warn(`Failed to load frame ${frameIndex}, skipping`);
            URL.revokeObjectURL(frameUrl);
            frameIndex++;
            setTimeout(drawFrame, frameInterval);
          };
          
          frameImg.src = frameUrl;
        } catch (error) {
          console.warn(`Error processing frame ${frameIndex}:`, error);
          frameIndex++;
          setTimeout(drawFrame, frameInterval);
        }
      };
      
      // Start drawing frames
      drawFrame();
      
    } catch (error) {
      console.error('Error in createSimpleVideoFromFrames:', error);
      reject(error);
    }
  });
}
