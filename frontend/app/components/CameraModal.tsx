'use client';
import { useRef, useState, useEffect, useCallback } from 'react';
import { Camera, X, RotateCcw } from 'lucide-react';

interface CameraModalProps {
  isOpen: boolean; onClose: () => void;
  onCapture: (base64Image: string) => void; title: string;
}

export default function CameraModal({ isOpen, onClose, onCapture, title }: CameraModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null; setReady(false);
  }, []);

  const startCamera = useCallback(async () => {
    setError(''); setReady(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) { videoRef.current.srcObject = stream; videoRef.current.onloadedmetadata = () => setReady(true); }
    } catch { setError('Akses kamera ditolak. Izinkan akses kamera di browser kamu.'); }
  }, []);

  useEffect(() => {
    if (isOpen) startCamera(); else stopCamera();
    return () => stopCamera();
  }, [isOpen, startCamera, stopCamera]);

  const handleCapture = () => {
    if (!videoRef.current || !canvasRef.current || !ready) return;
    const v = videoRef.current; const c = canvasRef.current;
    c.width = v.videoWidth; c.height = v.videoHeight;
    const ctx = c.getContext('2d'); if (!ctx) return;
    ctx.translate(c.width, 0); ctx.scale(-1, 1); ctx.drawImage(v, 0, 0, c.width, c.height);
    onCapture(c.toDataURL('image/jpeg', 0.82)); stopCamera();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-navy-dark/75 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
      <div className="bg-card rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h2 className="font-semibold text-navy-dark flex items-center gap-2 text-sm">
            <Camera size={17} className="text-brand" /> {title}
          </h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition p-1 rounded-lg hover:bg-page">
            <X size={18} />
          </button>
        </div>
        <div className="relative bg-navy-dark aspect-video overflow-hidden">
          {error ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
              <p className="text-slate-400 text-sm">{error}</p>
              <button onClick={startCamera}
                className="flex items-center gap-2 px-4 py-2 bg-white/10 text-slate-200 rounded-lg text-sm hover:bg-white/20 transition">
                <RotateCcw size={14} /> Coba Lagi
              </button>
            </div>
          ) : (
            <>
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" style={{ transform: 'scaleX(-1)' }} />
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-40 h-48 rounded-2xl border-2 border-white/30" />
              </div>
              {!ready && (
                <div className="absolute inset-0 bg-navy-dark flex items-center justify-center">
                  <div className="w-6 h-6 border-2 border-brand border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </>
          )}
          <canvas ref={canvasRef} className="hidden" />
        </div>
        <div className="flex gap-3 p-4">
          <button onClick={onClose}
            className="flex-1 py-2.5 border border-border text-slate-700 rounded-xl text-sm font-medium hover:bg-page transition">Batal</button>
          <button onClick={handleCapture} disabled={!!error || !ready}
            className="flex-1 py-2.5 bg-brand text-white rounded-xl text-sm font-semibold hover:bg-brand-dark transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
            <Camera size={15} /> Ambil Foto
          </button>
        </div>
      </div>
    </div>
  );
}
