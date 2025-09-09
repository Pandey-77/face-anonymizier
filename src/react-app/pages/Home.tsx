import { useState, useEffect } from 'react';
import { Shield, Eye, Zap, Upload } from 'lucide-react';
import FileUpload from '@/react-app/components/FileUpload';
import ProcessingStatus from '@/react-app/components/ProcessingStatus';
import { useVideoProcessing } from '@/react-app/hooks/useVideoProcessing';

export default function Home() {
  const [referenceImage, setReferenceImage] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const { status, progress, processedVideoUrl, errorMessage, startProcessing, reset } = useVideoProcessing();

  // Load Google Fonts
  useEffect(() => {
    const link = document.createElement('link');
    link.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);
  }, []);

  const handleProcess = async () => {
    if (!referenceImage || !videoFile) return;
    
    await startProcessing(referenceImage, videoFile);
  };

  const handleReset = () => {
    reset();
    setReferenceImage(null);
    setVideoFile(null);
  };

  const canProcess = referenceImage && videoFile && status === 'idle';

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent">
                VideoAnonymizer
              </h1>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-5xl font-bold text-gray-900 mb-6 leading-tight">
            Protect Privacy with
            <span className="block bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              AI-Powered Face Blurring
            </span>
          </h2>
          <p className="text-xl text-gray-600 mb-12 max-w-2xl mx-auto leading-relaxed">
            Upload a reference image and video to automatically detect and blur specific faces, 
            ensuring privacy and compliance with data protection regulations.
          </p>

          {/* Features */}
          <div className="grid md:grid-cols-3 gap-8 mb-16">
            <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-6 border border-gray-200">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Eye className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="font-semibold text-gray-800 mb-2">Smart Detection</h3>
              <p className="text-gray-600 text-sm">Advanced AI algorithms detect and track faces across video frames with high accuracy.</p>
            </div>
            <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-6 border border-gray-200">
              <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Shield className="w-6 h-6 text-green-600" />
              </div>
              <h3 className="font-semibold text-gray-800 mb-2">Privacy First</h3>
              <p className="text-gray-600 text-sm">Complete face anonymization while preserving video quality and maintaining natural motion.</p>
            </div>
            <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-6 border border-gray-200">
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Zap className="w-6 h-6 text-purple-600" />
              </div>
              <h3 className="font-semibold text-gray-800 mb-2">Fast Processing</h3>
              <p className="text-gray-600 text-sm">Efficient processing pipeline delivers results quickly without compromising quality.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Upload Section */}
      <section className="py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-xl border border-gray-200 p-8">
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Upload className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-gray-800 mb-2">Upload Your Files</h3>
              <p className="text-gray-600">Provide a reference image and the video you want to anonymize</p>
            </div>

            <div className="grid md:grid-cols-2 gap-8 mb-8">
              <FileUpload
                title="Reference Image"
                accept="image/*"
                onFileSelect={setReferenceImage}
                selectedFile={referenceImage}
                onRemoveFile={() => setReferenceImage(null)}
                icon="image"
                description="Upload a clear image of the face to be detected and blurred"
              />
              
              <FileUpload
                title="Video File"
                accept="video/*"
                onFileSelect={setVideoFile}
                selectedFile={videoFile}
                onRemoveFile={() => setVideoFile(null)}
                icon="video"
                description="Upload the video where you want to blur the reference face"
              />
            </div>

            <div className="text-center">
              <div className="space-y-4">
                <button
                  onClick={handleProcess}
                  disabled={!canProcess}
                  className={`px-8 py-4 rounded-xl font-semibold text-lg transition-all ${
                    canProcess
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5'
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  {status === 'processing' ? 'Processing...' : 'Start Anonymization'}
                </button>
                
                {(status === 'completed' || status === 'error') && (
                  <button
                    onClick={handleReset}
                    className="ml-4 px-6 py-3 rounded-xl font-medium text-gray-700 bg-gray-200 hover:bg-gray-300 transition-colors"
                  >
                    Process Another Video
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Processing Status */}
          <div className="mt-8">
            <ProcessingStatus 
              status={status} 
              progress={progress}
              resultUrl={processedVideoUrl}
              errorMessage={errorMessage}
            />
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white/50">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h3 className="text-3xl font-bold text-gray-800 mb-4">Development Workflow</h3>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Here's how to implement the complete face detection and blurring system using VS Code
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-12">
            <div className="space-y-6">
              <h4 className="text-xl font-semibold text-gray-800 mb-4">Frontend Implementation</h4>
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-semibold text-blue-600">1</span>
                  </div>
                  <div>
                    <h5 className="font-medium text-gray-800">Install Computer Vision Libraries</h5>
                    <p className="text-sm text-gray-600">Add face-api.js or TensorFlow.js for client-side face detection</p>
                    <code className="text-xs bg-gray-100 px-2 py-1 rounded mt-1 block">npm install face-api.js @tensorflow/tfjs</code>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-semibold text-blue-600">2</span>
                  </div>
                  <div>
                    <h5 className="font-medium text-gray-800">Implement Face Recognition</h5>
                    <p className="text-sm text-gray-600">Create face encoding from reference image and match against video frames</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-semibold text-blue-600">3</span>
                  </div>
                  <div>
                    <h5 className="font-medium text-gray-800">Video Processing</h5>
                    <p className="text-sm text-gray-600">Use Canvas API to process video frames and apply blur effects</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <h4 className="text-xl font-semibold text-gray-800 mb-4">Backend Processing</h4>
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-semibold text-green-600">1</span>
                  </div>
                  <div>
                    <h5 className="font-medium text-gray-800">Server-side Processing</h5>
                    <p className="text-sm text-gray-600">Implement OpenCV or similar library for robust face detection</p>
                    <code className="text-xs bg-gray-100 px-2 py-1 rounded mt-1 block">npm install opencv4nodejs</code>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-semibold text-green-600">2</span>
                  </div>
                  <div>
                    <h5 className="font-medium text-gray-800">File Upload Handling</h5>
                    <p className="text-sm text-gray-600">Add multer for file uploads and temporary storage</p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-semibold text-green-600">3</span>
                  </div>
                  <div>
                    <h5 className="font-medium text-gray-800">Video Export</h5>
                    <p className="text-sm text-gray-600">Use FFmpeg to process and export the final anonymized video</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto text-center">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <h4 className="text-xl font-bold">VideoAnonymizer</h4>
          </div>
          <p className="text-gray-400">
            AI-powered face detection and video anonymization tool for privacy protection
          </p>
        </div>
      </footer>
    </div>
  );
}
