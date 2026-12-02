import React, { useState, useEffect } from 'react';
import {
  X,
  Download,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  FileText,
  AlertCircle
} from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';

interface PdfViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  blobUrl: string | null;
  fileName: string;
  isLoading?: boolean;
  onDownload?: () => void;
}

export const PdfViewerModal: React.FC<PdfViewerModalProps> = ({
  isOpen,
  onClose,
  title,
  blobUrl,
  fileName,
  isLoading = false,
  onDownload
}) => {
  const { dir, bi } = useLanguage();
  const [zoom, setZoom] = useState<number>(100);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setZoom(100);
      setIsFullscreen(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 25, 200));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 25, 50));
  const handleResetZoom = () => setZoom(100);

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  return (
    <div dir={dir} className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div
        className={`bg-[#141414] border border-[#2D2D2D] rounded-2xl flex flex-col overflow-hidden shadow-2xl transition-all duration-300 ${
          isFullscreen
            ? 'w-full h-full rounded-none fixed inset-0 z-50'
            : 'w-full max-w-5xl h-[92vh]'
        }`}
      >
        {/* Header Bar */}
        <div className="px-4 py-3 bg-[#1A1A1A] border-b border-[#292929] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#C6A15B]/15 text-[#C6A15B] flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white truncate font-heading">{title}</h3>
              <p className="text-[11px] text-neutral-400 truncate font-mono">{fileName}</p>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Zoom Controls */}
            <div className="hidden sm:flex items-center bg-[#101010] border border-[#282828] rounded-xl px-1.5 py-1 text-xs">
              <button
                type="button"
                onClick={handleZoomOut}
                disabled={zoom <= 50}
                className="p-1 text-neutral-400 hover:text-white disabled:opacity-30 rounded hover:bg-[#222]"
                title={bi('تصغير', 'Zoom out')}
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleResetZoom}
                className="px-2 py-0.5 font-mono text-[#C6A15B] hover:text-white"
                title={bi('إعادة ضبط الحجم', 'Reset zoom')}
              >
                {zoom}%
              </button>
              <button
                type="button"
                onClick={handleZoomIn}
                disabled={zoom >= 200}
                className="p-1 text-neutral-400 hover:text-white disabled:opacity-30 rounded hover:bg-[#222]"
                title={bi('تكبير', 'Zoom in')}
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Fullscreen Toggle */}
            <button
              type="button"
              onClick={toggleFullscreen}
              className="p-2 text-neutral-400 hover:text-white hover:bg-[#222] rounded-xl transition-colors"
              title={isFullscreen ? bi('تصغير الشاشة', 'Exit fullscreen') : bi('ملء الشاشة', 'Fullscreen')}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            {/* Download Button */}
            {onDownload && (
              <button
                type="button"
                onClick={onDownload}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#C6A15B] hover:bg-[#dfba73] text-black text-xs font-bold transition-all shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{bi('تحميل PDF', 'Download PDF')}</span>
              </button>
            )}

            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-neutral-400 hover:text-white hover:bg-[#222] rounded-xl transition-colors"
              title={bi('إغلاق', 'Close')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content View Area */}
        <div className="flex-1 bg-[#0A0A0A] relative overflow-auto flex items-center justify-center p-2 sm:p-4">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center space-y-3">
              <div className="w-10 h-10 border-2 border-[#C6A15B] border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-[#C6A15B] font-mono">
                {bi('جاري تحميل مستند PDF المشفر...', 'Loading encrypted PDF document...')}
              </p>
            </div>
          ) : blobUrl ? (
            <div
              className="w-full h-full flex justify-center transition-transform duration-200"
              style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}
            >
              <iframe
                src={`${blobUrl}#toolbar=1&navpanes=1`}
                title={title}
                className="w-full h-full rounded-lg border border-[#222] bg-white shadow-xl"
              />
            </div>
          ) : (
            <div className="text-center p-8 space-y-2 text-neutral-400">
              <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
              <p className="text-sm">{bi('تعذر فتح ملف المستند', 'Unable to open document')}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
