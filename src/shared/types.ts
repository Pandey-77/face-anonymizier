import z from "zod";

/**
 * Types shared between the client and server go here.
 */

export const ProcessVideoRequestSchema = z.object({
  referenceImageBase64: z.string(),
  videoFileBase64: z.string(),
  referenceImageType: z.string(),
  videoFileType: z.string(),
});

export type ProcessVideoRequest = z.infer<typeof ProcessVideoRequestSchema>;

export const ProcessVideoResponseSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
  processedVideoUrl: z.string().optional(),
  taskId: z.string().optional(),
});

export type ProcessVideoResponse = z.infer<typeof ProcessVideoResponseSchema>;

export const ProcessingStatusResponseSchema = z.object({
  taskId: z.string(),
  status: z.enum(['processing', 'completed', 'error']),
  progress: z.number(),
  processedVideoUrl: z.string().optional(),
  errorMessage: z.string().optional(),
});

export type ProcessingStatusResponse = z.infer<typeof ProcessingStatusResponseSchema>;
