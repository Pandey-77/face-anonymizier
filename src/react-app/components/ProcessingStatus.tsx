import { CheckCircle, Clock, AlertCircle, Download } from 'lucide-react';

interface ProcessingStatusProps {
  status: 'idle' | 'processing' | 'completed' | 'error';
  progress?: number;
  errorMessage?: string;
  resultUrl?: string;
}

export default function ProcessingStatus({ 
  status, 
  progress = 0, 
  errorMessage,
  resultUrl 
}: ProcessingStatusProps) {
  if (status === 'idle') return null;

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="bg-white rounded-xl shadow-lg border border-gray-200 p-6">
        {status === 'processing' && (
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
              <Clock className="w-6 h-6 text-blue-600 animate-pulse" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-gray-800">Processing Video</h3>
              <p className="text-gray-600 text-sm">Detecting and blurring faces...</p>
              <div className="mt-3 w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-sm text-gray-500 mt-1">{progress}% complete</p>
            </div>
          </div>
        )}

        {status === 'completed' && (
          <div className="space-y-4">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-gray-800">Processing Complete!</h3>
                <p className="text-gray-600 text-sm">Your anonymized video is ready. Preview it below.</p>
              </div>
            </div>
            {resultUrl && (
              <div className="mt-6">
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                  <h4 className="font-medium text-gray-800 mb-3 flex items-center">
                    <Download className="w-4 h-4 mr-2" />
                    Anonymized Video Result
                  </h4>
                  <video
                    src={resultUrl}
                    controls
                    className="w-full max-w-2xl mx-auto rounded-lg shadow-lg bg-black"
                    style={{ maxHeight: '400px' }}
                    preload="metadata"
                    onError={(e) => console.error('Video playback error:', e)}
                  >
                    Your browser does not support the video tag.
                  </video>
                  <div className="mt-4 text-center">
                    <a
                      href={resultUrl}
                      download="anonymized-video.webm"
                      className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Download Video
                    </a>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {status === 'error' && (
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-red-600" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-gray-800">Processing Failed</h3>
              <p className="text-gray-600 text-sm">
                {errorMessage || 'An error occurred while processing your video.'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
