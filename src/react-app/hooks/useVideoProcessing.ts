import { useState, useCallback } from 'react';
import { extractFaceDescriptor, processVideoWithFaceBlurring } from '@/react-app/utils/faceDetection';

interface ProcessingState {
  status: 'idle' | 'processing' | 'completed' | 'error';
  progress: number;
  taskId?: string;
  processedVideoUrl?: string;
  errorMessage?: string;
}

export function useVideoProcessing() {
  const [state, setState] = useState<ProcessingState>({
    status: 'idle',
    progress: 0,
  });

  

  const startProcessing = useCallback(async (referenceImage: File, videoFile: File) => {
    try {
      setState({ status: 'processing', progress: 0 });

      // Extract face descriptor from reference image
      setState(prev => ({ ...prev, progress: 10 }));
      const referenceDescriptor = await extractFaceDescriptor(referenceImage);
      
      if (!referenceDescriptor) {
        setState({
          status: 'error',
          progress: 0,
          errorMessage: 'No face detected in the reference image. Please upload a clear image with a visible face.',
        });
        return;
      }

      setState(prev => ({ ...prev, progress: 20 }));

      // Process video with face blurring
      const processedVideoUrl = await processVideoWithFaceBlurring(
        referenceDescriptor,
        videoFile,
        (progress) => {
          setState(prev => ({ ...prev, progress: 20 + (progress * 0.79) }));
        }
      );

      setState({
        status: 'completed',
        progress: 100,
        processedVideoUrl,
      });

    } catch (error) {
      console.error('Error processing video:', error);
      setState({
        status: 'error',
        progress: 0,
        errorMessage: error instanceof Error ? error.message : 'Failed to process video',
      });
    }
  }, []);

  const reset = useCallback(() => {
    setState({ status: 'idle', progress: 0 });
  }, []);

  return {
    ...state,
    startProcessing,
    reset,
  };
}
