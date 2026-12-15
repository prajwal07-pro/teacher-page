import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Scan, ShieldCheck, User, Camera } from 'lucide-react';
import * as faceapi from '@vladmandic/face-api';
import { toast } from 'sonner';

interface FaceScannerProps {
  onScanComplete: (descriptor: number[]) => void;
}

const FaceScanner = ({ onScanComplete }: FaceScannerProps) => {
  const [scanStatus, setScanStatus] = useState<'idle' | 'loading' | 'scanning' | 'success' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const isRequestingRef = useRef(false);
  const [modelsLoaded, setModelsLoaded] = useState(false);

  useEffect(() => {
    const loadModels = async () => {
      try {
        const MODEL_URL = '/models';
        await Promise.all([
          faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
        ]);
        setModelsLoaded(true);
      } catch (error) {
        console.error('Error loading face-api models:', error);
        toast.error('Failed to load biometric models');
      }
    };
    loadModels();

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  const startVideo = async () => {
    if (isRequestingRef.current) return;

    stopCamera();
    isRequestingRef.current = true;
    setScanStatus('loading');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: "user"
        }
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        // Wait for video to be ready
        await new Promise((resolve) => {
          if (videoRef.current) videoRef.current.onloadedmetadata = resolve;
        });
      }
      setScanStatus('scanning');
    } catch (err) {
      console.error('Error accessing camera:', err);
      let msg = 'Camera access denied';
      if (err instanceof DOMException && err.name === 'NotReadableError') {
        msg = 'Camera is locked by another tab or application';
      }
      toast.error(msg);
      setScanStatus('error');
    } finally {
      isRequestingRef.current = false;
    }
  };

  const handleScan = () => {
    if (!videoRef.current) return;
    let inFlight = false;
    let isCancelled = false;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const interval = setInterval(async () => {
      if (inFlight || isCancelled || !videoRef.current) return;
      inFlight = true;
      try {
        const detection = await faceapi
          .detectSingleFace(videoRef.current)
          .withFaceLandmarks()
          .withFaceDescriptor();

        if (detection && !isCancelled) {
          setProgress((prev) => {
            const next = Math.min(prev + 20, 100);
            if (next >= 100) {
              clearInterval(interval);
              stopCamera();
              const descriptor = Array.from(detection.descriptor);
              setScanStatus('success');
              timeoutId = setTimeout(() => {
                if (!isCancelled) onScanComplete(descriptor);
              }, 800);
            }
            return next;
          });
        }
      } catch (err) {
        console.error('Face detection error:', err);
      } finally {
        inFlight = false;
      }
    }, 500);

    return () => {
      isCancelled = true;
      clearInterval(interval);
      if (timeoutId) clearTimeout(timeoutId);
    };
  };

  useEffect(() => {
    let cleanup: (() => void) | undefined;
    if (scanStatus === 'scanning') {
      cleanup = handleScan();
    }
    return () => {
      if (cleanup) cleanup();
    };
  }, [scanStatus]);

  return (
    <div className="relative flex flex-col items-center">
      {/* Scanner Frame */}
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="relative w-72 h-72 md:w-80 md:h-80"
      >
        {/* Outer Ring */}
        <div className="absolute inset-0 rounded-full border-2 border-primary/30 pulse-ring" />

        {/* Middle Ring */}
        <div className="absolute inset-4 rounded-full border border-primary/50" />

        {/* Inner Scanner Area */}
        <div className="absolute inset-8 rounded-full glass-card overflow-hidden bg-black/40">
          {/* Mirror Effect Video Feed */}
          <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className={`absolute inset-0 w-full h-full object-cover scale-x-[-1] transition-opacity duration-500 ${scanStatus === 'scanning' || scanStatus === 'success' ? 'opacity-100' : 'opacity-0'
              }`}
          />

          {/* Face Placeholder */}
          <AnimatePresence>
            {scanStatus === 'idle' || scanStatus === 'loading' || scanStatus === 'error' ? (
              <motion.div
                key="placeholder"
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex items-center justify-center pointer-events-none"
              >
                <motion.div
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                >
                  <User className="w-24 h-24 text-muted-foreground/30" />
                </motion.div>
              </motion.div>
            ) : null}
          </AnimatePresence>

          {/* Scanning Laser Line */}
          <AnimatePresence>
            {scanStatus === 'scanning' && (
              <motion.div
                initial={{ top: '-10%' }}
                animate={{ top: '110%' }}
                exit={{ opacity: 0 }}
                transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                className="absolute left-0 right-0 h-1 z-10"
                style={{
                  background: 'linear-gradient(90deg, transparent, hsl(var(--success)), transparent)',
                  boxShadow: '0 0 20px hsl(var(--success) / 0.8), 0 0 40px hsl(var(--success) / 0.4)',
                }}
              />
            )}
          </AnimatePresence>

          {/* Success Overlay */}
          <AnimatePresence>
            {scanStatus === 'success' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 flex items-center justify-center bg-success/20 backdrop-blur-sm z-20"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                >
                  <ShieldCheck className="w-16 h-16 text-success" />
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Corner Brackets */}
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100">
          <motion.path
            d="M 10 25 L 10 10 L 25 10"
            fill="none"
            stroke="hsl(var(--primary))"
            strokeWidth="0.5"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1 }}
          />
          <motion.path
            d="M 75 10 L 90 10 L 90 25"
            fill="none"
            stroke="hsl(var(--primary))"
            strokeWidth="0.5"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1, delay: 0.2 }}
          />
          <motion.path
            d="M 90 75 L 90 90 L 75 90"
            fill="none"
            stroke="hsl(var(--primary))"
            strokeWidth="0.5"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1, delay: 0.4 }}
          />
          <motion.path
            d="M 25 90 L 10 90 L 10 75"
            fill="none"
            stroke="hsl(var(--primary))"
            strokeWidth="0.5"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1, delay: 0.6 }}
          />
        </svg>
      </motion.div>

      {/* Progress Bar */}
      {scanStatus === 'scanning' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-8 w-64"
        >
          <div className="h-1 bg-secondary rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-primary to-success"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-center text-sm text-muted-foreground mt-2">
            Verifying biometric pattern... {progress}%
          </p>
        </motion.div>
      )}

      {/* Control Buttons */}
      <div className="mt-8 flex gap-4">
        {(scanStatus === 'idle' || scanStatus === 'error') && (
          <motion.button
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={startVideo}
            disabled={!modelsLoaded}
            className="neo-button flex items-center gap-3 text-foreground disabled:opacity-50"
          >
            {modelsLoaded ? <Camera className="w-5 h-5 text-primary" /> : <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary" />}
            <span>{modelsLoaded ? 'Initialize Camera' : 'Loading Biometrics...'}</span>
          </motion.button>
        )}

        {scanStatus === 'scanning' && (
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            onClick={() => { stopCamera(); setScanStatus('idle'); setProgress(0); }}
            className="text-sm text-muted-foreground hover:text-foreground underline underline-offset-4"
          >
            Cancel Scan
          </motion.button>
        )}
      </div>

      {/* Status Message */}
      <AnimatePresence mode="wait">
        {scanStatus === 'success' && (
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-8 text-success font-medium flex items-center gap-2"
          >
            <ShieldCheck className="w-5 h-5" />
            Identity Verified - Connecting to Hub...
          </motion.p>
        )}
        {scanStatus === 'error' && (
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8 text-critical font-medium"
          >
            Security Check Failed - Please try again
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FaceScanner;
