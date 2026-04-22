'use client';

import { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { DecodeHintType, BarcodeFormat } from '@zxing/library';
import { X, Zap } from 'lucide-react';

interface BarcodeScannerProps {
  onScan: (code: string) => void;
  onClose: () => void;
}

export default function BarcodeScanner({ onScan, onClose }: BarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [detected, setDetected] = useState(false);
  const controlsRef = useRef<any>(null);
  const scannedRef = useRef(false);

  useEffect(() => {
    let isMounted = true;
    const hints = new Map();
    hints.set(DecodeHintType.POSSIBLE_FORMATS, [
      BarcodeFormat.QR_CODE,
      BarcodeFormat.EAN_13,
      BarcodeFormat.EAN_8,
      BarcodeFormat.CODE_128,
      BarcodeFormat.CODE_39,
      BarcodeFormat.UPC_A,
      BarcodeFormat.UPC_E,
    ]);
    hints.set(DecodeHintType.TRY_HARDER, true);

    const codeReader = new BrowserMultiFormatReader(hints, {
      delayBetweenScanAttempts: 300,
    });

    const startScan = async () => {
      try {
        const devices = await BrowserMultiFormatReader.listVideoInputDevices();
        if (!isMounted) return;
        if (devices.length === 0) {
          setError('Aucune caméra trouvée.');
          return;
        }
        const backCam = devices.find(d => d.label.toLowerCase().includes('back')) || devices[0];
        if (!videoRef.current) return;

        const controls = await codeReader.decodeFromVideoDevice(
          backCam.deviceId,
          videoRef.current,
          (result, err) => {
            if (result && !scannedRef.current && isMounted) {
              scannedRef.current = true;
              setDetected(true);
              setTimeout(() => {
                if (isMounted) onScan(result.getText());
                if (isMounted) onClose();
              }, 300);
            }
            if (err && err.name !== 'NotFoundException' && isMounted) {
              console.warn('Scan error:', err.name);
            }
          }
        );
        if (isMounted) controlsRef.current = controls;
      } catch (err: any) {
        if (!isMounted) return;
        if (err.name === 'NotAllowedError') {
          setError('Accès à la caméra refusé. Veuillez autoriser.');
        } else if (err.name === 'NotFoundError') {
          setError('Aucune caméra détectée.');
        } else {
          setError('Erreur caméra : ' + (err.message || 'Inconnue'));
        }
        console.error(err);
      }
    };

    startScan();

    return () => {
      isMounted = false;
      if (controlsRef.current) {
        controlsRef.current.stop();
        controlsRef.current = null;
      }
      if (videoRef.current?.srcObject) {
        (videoRef.current.srcObject as MediaStream).getTracks().forEach(t => t.stop());
        videoRef.current.srcObject = null;
      }
    };
  }, [onScan, onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90">
      <div className="relative bg-[#0a1628] rounded-2xl p-4 max-w-lg w-full mx-4">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-white/60 hover:text-white z-10"
        >
          <X className="w-6 h-6" />
        </button>

        <h3 className="text-white font-semibold mb-3 text-center">
          Scannez le code-barres
        </h3>

        <div className="relative rounded-xl overflow-hidden bg-black">
          <video
            ref={videoRef}
            className="w-full rounded-xl"
            autoPlay
            playsInline
            muted
            style={{ minHeight: '260px' }}
          />

          {/* Viseur avec animation */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div
              className={`w-56 h-56 rounded-xl border-2 transition-all duration-300 ${
                detected
                  ? 'border-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.5)]'
                  : 'border-blue-400/80'
              } shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]`}
            >
              {/* Coins du viseur */}
              {[
                'top-0 left-0 border-t-2 border-l-2 rounded-tl-lg',
                'top-0 right-0 border-t-2 border-r-2 rounded-tr-lg',
                'bottom-0 left-0 border-b-2 border-l-2 rounded-bl-lg',
                'bottom-0 right-0 border-b-2 border-r-2 rounded-br-lg',
              ].map((cls, i) => (
                <div
                  key={i}
                  className={`absolute w-5 h-5 ${detected ? 'border-emerald-400' : 'border-white'} ${cls}`}
                />
              ))}

              {/* Ligne de scan animée */}
              {!detected && (
                <div className="absolute inset-x-0 top-0 h-0.5 bg-blue-400/60 animate-[scan_2s_ease-in-out_infinite]" />
              )}
            </div>
          </div>

          {detected && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="bg-emerald-500/20 rounded-full p-4 border border-emerald-400/40">
                <Zap className="w-8 h-8 text-emerald-400" />
              </div>
            </div>
          )}

          <p className="absolute bottom-3 left-0 right-0 text-center text-xs text-white/50">
            {detected ? '✅ Code détecté !' : 'Centrez le code dans le cadre · Bonne lumière recommandée'}
          </p>
        </div>

        {error && (
          <div className="mt-3 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-center">
            {error}
          </div>
        )}
      </div>

      <style jsx>{`
        @keyframes scan {
          0% { top: 0; }
          50% { top: calc(100% - 2px); }
          100% { top: 0; }
        }
      `}</style>
    </div>
  );
}