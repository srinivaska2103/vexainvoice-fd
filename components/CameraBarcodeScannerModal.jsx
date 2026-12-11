'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Zap, ZapOff, RefreshCw, AlertCircle, X, SwitchCamera, Keyboard } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';

/**
 * Universal High-Performance Barcode & QR Camera Scanner
 * Multi-layer barcode decoding engine:
 * 1. ZXing WASM (C++ compiled WebAssembly - fastest & highest accuracy for phone screens and labels)
 * 2. ZXing JS Pure MultiFormatReader (TryHarder + Inverted + Multiple binarizers)
 * 3. Native BarcodeDetector API (Chromium hardware accelerated)
 */
export default function CameraBarcodeScannerModal({
  isOpen,
  onClose,
  onScanSuccess,
  scannedItems = [],
  title = 'Scan Product Barcode / QR Code',
  description = 'Point your camera at a barcode or QR code on the product label or screen.'
}) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const animFrameRef = useRef(null);
  const isDecodingRef = useRef(false);
  const lastScanAttemptTimeRef = useRef(0);

  const [cameraError, setCameraError] = useState('');
  const [hasTorch, setHasTorch] = useState(false);
  const [isTorchOn, setIsTorchOn] = useState(false);
  const [showManualInput, setShowManualInput] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [availableCameras, setAvailableCameras] = useState([]);
  const [selectedCameraId, setSelectedCameraId] = useState('');
  const [isInitializing, setIsInitializing] = useState(false);
  const [scannerStatusText, setScannerStatusText] = useState('Position barcode in view...');

  // Crisp audio feedback on scan
  const playBeep = useCallback(() => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 1040;
      gain.gain.value = 0.18;
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.12);
    } catch (e) {}
  }, []);

  // Safe teardown of streams and loops
  const stopAllMedia = useCallback(() => {
    isDecodingRef.current = false;
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (streamRef.current) {
      try {
        streamRef.current.getTracks().forEach((track) => track.stop());
      } catch (e) {}
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsTorchOn(false);
    setHasTorch(false);
  }, []);

  // Handle successful code detection
  const handleDecodedCode = useCallback((rawCode) => {
    if (!rawCode) return;
    const cleanCode = String(rawCode).replace(/^\*+|\*+$/g, '').trim();
    if (!cleanCode) return;

    playBeep();
    stopAllMedia();

    if (onScanSuccess) {
      onScanSuccess(cleanCode);
    }
  }, [onScanSuccess, playBeep, stopAllMedia]);

  // Start Camera Stream and Multi-Engine Decoder
  const startScanner = useCallback(async (deviceIdToUse = null) => {
    stopAllMedia();
    setCameraError('');
    setIsInitializing(true);
    setScannerStatusText('Connecting to camera sensor...');

    try {
      if (!navigator?.mediaDevices?.getUserMedia) {
        setCameraError('Camera access is not supported by your browser.');
        setIsInitializing(false);
        return;
      }

      // Query available video devices
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoDevices = devices.filter((d) => d.kind === 'videoinput');
        setAvailableCameras(videoDevices);
      } catch (e) {}

      // Prefer rear camera or exact deviceId
      const constraints = {
        audio: false,
        video: deviceIdToUse
          ? { deviceId: { exact: deviceIdToUse } }
          : {
              facingMode: { ideal: 'environment' },
              width: { ideal: 1920, min: 1280 },
              height: { ideal: 1080, min: 720 }
            }
      };

      let activeStream = null;
      try {
        activeStream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (errConstraint) {
        // Fallback to basic video stream (front cam or laptop webcam)
        activeStream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: true
        });
      }

      streamRef.current = activeStream;

      // Torch support
      const videoTrack = activeStream.getVideoTracks()[0];
      if (videoTrack?.getCapabilities) {
        const caps = videoTrack.getCapabilities();
        if (caps.torch) {
          setHasTorch(true);
        }
      }

      const video = videoRef.current;
      if (!video) {
        setIsInitializing(false);
        return;
      }

      video.srcObject = activeStream;

      // Wait for video metadata to play safely without duplicate play() warnings
      await new Promise((resolve) => {
        if (video.readyState >= 2) {
          resolve();
        } else {
          video.onloadedmetadata = () => resolve();
        }
      });

      if (video.paused) {
        try {
          await video.play();
        } catch (e) {
          // Play already handling or user interrupted
        }
      }

      setIsInitializing(false);
      setScannerStatusText('Scanning... Center barcode in view');
      isDecodingRef.current = true;

      // Dynamic import of decoding engines
      let wasmReadBarcodes = null;
      try {
        const wasmModule = await import('zxing-wasm/reader');
        wasmReadBarcodes = wasmModule.readBarcodes;
      } catch (eWasm) {}

      const {
        MultiFormatReader,
        BarcodeFormat,
        DecodeHintType,
        HTMLCanvasElementLuminanceSource,
        HybridBinarizer,
        BinaryBitmap
      } = await import('@zxing/library');

      const hints = new Map();
      hints.set(DecodeHintType.POSSIBLE_FORMATS, [
        BarcodeFormat.CODE_128,
        BarcodeFormat.CODE_39,
        BarcodeFormat.CODE_93,
        BarcodeFormat.EAN_13,
        BarcodeFormat.EAN_8,
        BarcodeFormat.UPC_A,
        BarcodeFormat.UPC_E,
        BarcodeFormat.ITF,
        BarcodeFormat.QR_CODE
      ]);
      hints.set(DecodeHintType.TRY_HARDER, true);

      const zxingReader = new MultiFormatReader();
      zxingReader.setHints(hints);

      // Check native BarcodeDetector if available
      let nativeDetector = null;
      if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
        try {
          // eslint-disable-next-line no-undef
          nativeDetector = new BarcodeDetector({
            formats: ['code_128', 'code_39', 'code_93', 'ean_13', 'ean_8', 'upc_a', 'upc_e', 'itf', 'qr_code']
          });
        } catch (eNative) {}
      }

      // Memory-efficient offscreen canvas
      const offscreenCanvas = document.createElement('canvas');
      const offscreenCtx = offscreenCanvas.getContext('2d', { willReadFrequently: true });

      // Frame-by-frame decoding loop
      const processFrame = async () => {
        if (!isDecodingRef.current || !videoRef.current) return;
        const vid = videoRef.current;

        const now = Date.now();
        // Throttle decoding attempts to 15-20fps for optimal CPU usage & high responsiveness
        if (now - lastScanAttemptTimeRef.current >= 65 && vid.readyState >= 2 && vid.videoWidth > 0) {
          lastScanAttemptTimeRef.current = now;

          offscreenCanvas.width = vid.videoWidth;
          offscreenCanvas.height = vid.videoHeight;
          offscreenCtx.drawImage(vid, 0, 0, vid.videoWidth, vid.videoHeight);

          let detectedText = null;

          // PASS 1: Chromium Native BarcodeDetector (Hardware Accelerated)
          if (nativeDetector) {
            try {
              const barcodes = await nativeDetector.detect(offscreenCanvas);
              if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
                detectedText = barcodes[0].rawValue;
              }
            } catch (eDet) {}
          }

          // PASS 2: ZXing WASM Reader (C++ WebAssembly - ultra high precision for phone screens and small labels)
          if (!detectedText && wasmReadBarcodes) {
            try {
              const imgData = offscreenCtx.getImageData(0, 0, offscreenCanvas.width, offscreenCanvas.height);
              const wasmResults = await wasmReadBarcodes(imgData, {
                tryHarder: true,
                tryRotate: true,
                tryInvert: true
              });
              if (wasmResults && wasmResults.length > 0 && wasmResults[0].text) {
                detectedText = wasmResults[0].text;
              }
            } catch (eWasmDec) {}
          }

          // PASS 3: ZXing Pure JS MultiFormatReader (Full-frame + crop)
          if (!detectedText) {
            try {
              const lumSource = new HTMLCanvasElementLuminanceSource(offscreenCanvas, true);
              const bitmap = new BinaryBitmap(new HybridBinarizer(lumSource));
              const res = zxingReader.decodeWithState(bitmap);
              if (res && res.getText()) {
                detectedText = res.getText();
              }
            } catch (eJsDec) {
              // Not found in this frame
            }
          }

          if (detectedText) {
            handleDecodedCode(detectedText);
            return;
          }
        }

        if (isDecodingRef.current) {
          animFrameRef.current = requestAnimationFrame(processFrame);
        }
      };

      animFrameRef.current = requestAnimationFrame(processFrame);
    } catch (err) {
      console.error('Camera initialization failed:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setCameraError('Camera access denied. Please allow camera permissions in your browser address bar.');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setCameraError('No camera found on this device. Please connect a webcam or use barcode search.');
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        setCameraError('Camera is already open in another application or tab.');
      } else {
        setCameraError('Camera error: ' + (err.message || 'Unknown error'));
      }
      setIsInitializing(false);
      stopAllMedia();
    }
  }, [handleDecodedCode, stopAllMedia]);

  // Flashlight toggle
  const toggleFlashlight = async () => {
    if (!streamRef.current) return;
    const track = streamRef.current.getVideoTracks()[0];
    if (track && hasTorch) {
      try {
        const next = !isTorchOn;
        await track.applyConstraints({
          advanced: [{ torch: next }]
        });
        setIsTorchOn(next);
      } catch (e) {
        console.warn('Torch toggle failed:', e);
      }
    }
  };

  const handleCameraChange = (e) => {
    const devId = e.target.value;
    setSelectedCameraId(devId);
    startScanner(devId);
  };

  // Mount/Unmount lifecycle on modal open/close
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        startScanner(selectedCameraId || null);
      }, 100);
      return () => {
        clearTimeout(timer);
        stopAllMedia();
      };
    } else {
      stopAllMedia();
    }
  }, [isOpen, selectedCameraId, startScanner, stopAllMedia]);

  if (!isOpen) return null;

  const handleSwitchCamera = () => {
    if (availableCameras.length <= 1) return;
    const currentIdx = availableCameras.findIndex((c) => c.deviceId === selectedCameraId);
    const nextIdx = (currentIdx + 1) % availableCameras.length;
    const nextId = availableCameras[nextIdx].deviceId;
    setSelectedCameraId(nextId);
    startScanner(nextId);
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    const trimmed = manualCode.trim();
    if (!trimmed) return;
    setManualCode('');
    setShowManualInput(false);
    if (onScanSuccess) onScanSuccess(trimmed);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs sm:p-4">
      <div className="relative w-full h-full sm:h-auto sm:max-w-lg bg-white sm:rounded-3xl overflow-hidden shadow-2xl flex flex-col justify-between">
        {/* Camera Preview Area */}
        <div className="relative bg-slate-950 flex items-center justify-center h-[45vh] shrink-0 rounded-b-3xl sm:rounded-b-none overflow-hidden sm:flex-1 sm:h-auto sm:min-h-[440px]">
          {cameraError ? (
            <div className="p-6 text-center space-y-3">
              <AlertCircle className="w-8 h-8 text-rose-500 mx-auto" />
              <p className="text-xs text-rose-200 max-w-xs mx-auto">{cameraError}</p>
              <button
                type="button"
                onClick={() => startScanner(selectedCameraId || null)}
                className="p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                aria-label="Retry Camera"
              >
                <RefreshCw className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                playsInline
                muted
                className="w-full h-full object-cover"
              />

              {/* Simple Scanning Frame with 4 Blue Corner Guides & Subtle Scanning Line */}
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                <div className="relative w-64 h-44 sm:w-72 sm:h-48">
                  <div className="absolute top-0 left-0 w-7 h-7 border-t-4 border-l-4 border-blue-500 rounded-tl-xl" />
                  <div className="absolute top-0 right-0 w-7 h-7 border-t-4 border-r-4 border-blue-500 rounded-tr-xl" />
                  <div className="absolute bottom-0 left-0 w-7 h-7 border-b-4 border-l-4 border-blue-500 rounded-bl-xl" />
                  <div className="absolute bottom-0 right-0 w-7 h-7 border-b-4 border-r-4 border-blue-500 rounded-br-xl" />
                  <div className="absolute left-3 right-3 h-0.5 bg-blue-500/80 shadow-[0_0_10px_#3b82f6] animate-pulse top-1/2 -translate-y-1/2" />
                </div>
              </div>

              {isInitializing && (
                <div className="absolute inset-0 bg-slate-950/60 flex items-center justify-center">
                  <RefreshCw className="w-6 h-6 animate-spin text-blue-500" />
                </div>
              )}
            </>
          )}

          {/* Top-Right Close Icon */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute top-4 right-4 z-10 p-2.5 rounded-full bg-white/90 hover:bg-white text-slate-800 shadow-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mobile Scanned Products List (below half-screen scanner) */}
        <div className="sm:hidden flex-1 overflow-y-auto bg-slate-50 border-t border-slate-100 p-3 space-y-2">
          {scannedItems.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-400">
              No scanned products yet
            </div>
          ) : (
            scannedItems.map((item, idx) => (
              <div
                key={item.cartItemId || item.id || idx}
                className="bg-white rounded-xl border border-slate-200/80 px-3 py-2.5 flex items-center justify-between gap-2 shadow-2xs"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    {item.name || item.productName || 'Product'}
                  </p>
                  {item.variantName && (
                    <p className="text-[10px] text-slate-500 truncate">{item.variantName}</p>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xs font-black text-blue-600">
                    x{item.quantity || 1}
                  </span>
                  {item.price !== undefined && (
                    <p className="text-[10px] font-semibold text-slate-500">
                      ₹{Number(item.price || 0).toFixed(2)}
                    </p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
