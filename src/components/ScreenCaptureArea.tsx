import React, { useState, useRef, useEffect } from "react";
import { Crop, Upload, Check, Monitor, Zap } from "lucide-react";
import { SampleScenario, CropRegion } from "../types";
import { cropImageDataUrl } from "../utils/canvasHelpers";

interface ScreenCaptureAreaProps {
  currentImageDataUrl: string | null;
  onImageDataUrlChange: (url: string) => void;
  samples: SampleScenario[];
  selectedSampleId: string | null;
  onSelectSample: (scenario: SampleScenario) => void;
  stream: MediaStream | null;
  onStartDisplayStream: () => void;
  onStopDisplayStream: () => void;
  isSolving: boolean;
}

export const ScreenCaptureArea: React.FC<ScreenCaptureAreaProps> = ({
  currentImageDataUrl,
  onImageDataUrlChange,
  samples,
  selectedSampleId,
  onSelectSample,
  stream,
  onStartDisplayStream,
  onStopDisplayStream,
  isSolving,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [isCropping, setIsCropping] = useState(false);
  const [crop, setCrop] = useState<CropRegion>({
    x: 10,
    y: 15,
    width: 80,
    height: 70,
  });
  const [isDraggingCrop, setIsDraggingCrop] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(console.error);
    }
  }, [stream]);

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf("image") !== -1) {
          const file = items[i].getAsFile();
          if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
              if (event.target?.result) {
                onImageDataUrlChange(event.target.result as string);
              }
            };
            reader.readAsDataURL(file);
          }
        }
      }
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [onImageDataUrlChange]);

  const captureFrameFromVideo = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      onImageDataUrlChange(dataUrl);
    }
  };

  const handleApplyCrop = async () => {
    if (!currentImageDataUrl) return;
    const croppedUrl = await cropImageDataUrl(currentImageDataUrl, crop);
    onImageDataUrlChange(croppedUrl);
    setIsCropping(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) {
          onImageDataUrlChange(ev.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleMouseDownCrop = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsDraggingCrop(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMoveContainer = (e: React.MouseEvent) => {
    if (!isDraggingCrop || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const dx = ((e.clientX - dragStart.x) / rect.width) * 100;
    const dy = ((e.clientY - dragStart.y) / rect.height) * 100;

    setCrop((prev) => ({
      ...prev,
      x: Math.max(0, Math.min(100 - prev.width, prev.x + dx)),
      y: Math.max(0, Math.min(100 - prev.height, prev.y + dy)),
    }));
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseUpContainer = () => {
    setIsDraggingCrop(false);
  };

  return (
    <div className="space-y-4">
      {/* Sample Scenarios Strip */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span className="font-semibold text-slate-200">Sample Problems</span>
          <span>Click to load into viewport</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
          {samples.map((sc) => {
            const isSelected = selectedSampleId === sc.id;
            return (
              <button
                key={sc.id}
                onClick={() => onSelectSample(sc)}
                className={`p-2.5 rounded-lg border text-left transition-colors ${
                  isSelected
                    ? "bg-indigo-600/15 border-indigo-500/60 text-white"
                    : "bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700"
                }`}
              >
                <div className="flex items-center justify-between text-[11px] text-indigo-400 mb-1">
                  <span className="truncate">{sc.category}</span>
                  {isSelected && <Check className="w-3 h-3 shrink-0" />}
                </div>
                <div className="text-xs font-semibold text-slate-100 line-clamp-1">
                  {sc.title}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Viewport Container */}
      <div className="flex items-center justify-between px-1 text-xs text-slate-400">
        <span className="font-medium text-slate-300">Captured Viewport</span>
        <label className="text-indigo-400 hover:text-indigo-300 cursor-pointer flex items-center gap-1.5">
          <Upload className="w-3.5 h-3.5" />
          <span>Upload Image</span>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
          />
        </label>
      </div>

      <div
        ref={containerRef}
        onMouseMove={handleMouseMoveContainer}
        onMouseUp={handleMouseUpContainer}
        className="relative bg-slate-900 border border-slate-800 rounded-xl overflow-hidden min-h-[340px] max-h-[520px] flex items-center justify-center"
      >
        {stream ? (
          <div className="relative w-full h-full flex items-center justify-center bg-black">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="max-h-[480px] w-auto object-contain"
            />
            <div className="absolute top-3 left-3 z-20 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/90 border border-slate-700 text-emerald-400 text-xs font-mono">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              <span>Live Screen Stream</span>
            </div>
            <div className="absolute bottom-3 right-3 z-20 flex items-center gap-2">
              <button
                onClick={captureFrameFromVideo}
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold text-xs hover:bg-indigo-500 transition-colors flex items-center gap-1.5"
              >
                <Zap className="w-3.5 h-3.5" /> Freeze Frame
              </button>
              <button
                onClick={onStopDisplayStream}
                className="px-3 py-2 rounded-lg bg-slate-950 text-slate-300 text-xs border border-slate-800 hover:text-white"
              >
                Stop
              </button>
            </div>
          </div>
        ) : currentImageDataUrl ? (
          <div className="relative w-full h-full flex items-center justify-center p-2 bg-slate-950/80">
            <img
              src={currentImageDataUrl}
              alt="Captured Screen Viewport"
              className="max-h-[470px] w-auto object-contain rounded-lg border border-slate-800"
            />

            {isSolving && (
              <div className="absolute inset-0 bg-slate-950/35 pointer-events-none flex items-center justify-center">
                <div className="bg-slate-900/95 border border-indigo-500/40 px-4 py-2 rounded-lg text-xs font-medium text-white">
                  Extracting & Solving...
                </div>
              </div>
            )}

            {isCropping && (
              <div className="absolute inset-0 bg-slate-950/60 z-10 flex items-center justify-center pointer-events-none">
                <div
                  onMouseDown={handleMouseDownCrop}
                  style={{
                    left: `${crop.x}%`,
                    top: `${crop.y}%`,
                    width: `${crop.width}%`,
                    height: `${crop.height}%`,
                  }}
                  className="absolute border-2 border-indigo-400 bg-indigo-500/10 cursor-move pointer-events-auto rounded-md flex items-center justify-center"
                >
                  <span className="text-[11px] font-mono text-indigo-200 bg-slate-950/90 px-2 py-0.5 rounded border border-indigo-500/40">
                    Drag Crop Area
                  </span>
                </div>
              </div>
            )}

            <div className="absolute top-3 right-3 z-20 flex items-center gap-2 bg-slate-900/90 border border-slate-800 p-1 rounded-lg">
              <button
                onClick={() => setIsCropping(!isCropping)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors ${
                  isCropping
                    ? "bg-indigo-600 text-white"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                <Crop className="w-3.5 h-3.5" />
                <span>{isCropping ? "Cancel" : "Crop"}</span>
              </button>

              {isCropping && (
                <button
                  onClick={handleApplyCrop}
                  className="px-2.5 py-1.5 rounded-md bg-emerald-600 text-white font-semibold text-xs hover:bg-emerald-500 flex items-center gap-1"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Apply</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="p-8 text-center max-w-md space-y-4">
            <div className="w-12 h-12 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center mx-auto text-indigo-400">
              <Monitor className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white mb-1">
                No Active Screen Capture
              </h3>
              <p className="text-xs text-slate-400">
                Share screen, pick a sample above, upload an image, or paste
                with Ctrl+V.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={onStartDisplayStream}
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold text-xs hover:bg-indigo-500 transition-colors flex items-center gap-2"
              >
                <Monitor className="w-4 h-4" />
                <span>Share Screen</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
