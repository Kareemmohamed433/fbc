import React, { useState, useEffect } from 'react';
import {
  FileText,
  Eye,
  Download,
  Calendar,
  ShieldCheck,
  AlertCircle,
  Paperclip
} from 'lucide-react';
import { assessmentApi } from '../../services/api';
import { AssessmentDocument } from '../../types';
import { PdfViewerModal } from './PdfViewerModal';

interface AssessmentDocumentsSectionProps {
  assessmentId?: string;
}

export const AssessmentDocumentsSection: React.FC<AssessmentDocumentsSectionProps> = ({ assessmentId }) => {
  const [documents, setDocuments] = useState<AssessmentDocument[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Viewer state
  const [isViewerOpen, setIsViewerOpen] = useState<boolean>(false);
  const [activeDoc, setActiveDoc] = useState<AssessmentDocument | null>(null);
  const [viewerBlobUrl, setViewerBlobUrl] = useState<string | null>(null);
  const [isViewerLoading, setIsViewerLoading] = useState<boolean>(false);

  useEffect(() => {
    fetchDocuments();
  }, [assessmentId]);

  const fetchDocuments = async () => {
    try {
      setIsLoading(true);
      setError(null);
      let res;
      if (assessmentId) {
        res = await assessmentApi.getAssessmentDocuments(assessmentId);
      } else {
        res = await assessmentApi.getMyDocuments();
      }
      setDocuments(res.documents || []);
    } catch (err: any) {
      setError(err.message || 'تعذر تحميل المستندات المرفقة');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenViewer = async (doc: AssessmentDocument) => {
    setActiveDoc(doc);
    setIsViewerOpen(true);
    setIsViewerLoading(true);
    setViewerBlobUrl(null);

    try {
      const blobUrl = await assessmentApi.getDocumentBlobUrl(doc.assessmentId, doc.id);
      setViewerBlobUrl(blobUrl);
    } catch (err: any) {
      alert(err.message || 'فشل فتح مستند PDF');
      setIsViewerOpen(false);
    } finally {
      setIsViewerLoading(false);
    }
  };

  const handleDownload = async (doc: AssessmentDocument) => {
    try {
      await assessmentApi.downloadDocument(doc.assessmentId, doc.id, doc.originalFilename);
    } catch (err: any) {
      alert(err.message || 'فشل تنزيل المستند');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#C6A15B]/15 text-[#C6A15B] flex items-center justify-center">
            <Paperclip className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white font-heading">
              المستندات والملفات المرفقة
            </h3>
            <p className="text-xs text-neutral-400">
              ملفات التدقيق والتقارير المرفقة بالفحص التشخيصي لشركتك
            </p>
          </div>
        </div>

        {documents.length > 0 && (
          <span className="text-xs font-mono text-[#C6A15B] bg-[#C6A15B]/10 px-2.5 py-1 rounded-lg border border-[#C6A15B]/20">
            {documents.length} مستندات
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="p-8 text-center bg-[#151515] border border-[#222] rounded-2xl">
          <div className="w-6 h-6 border-2 border-[#C6A15B] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <p className="text-xs text-neutral-400 font-mono">جاري جلب الملفات والمستندات...</p>
        </div>
      ) : error ? (
        <div className="p-4 bg-red-950/20 border border-red-800/40 rounded-xl text-xs text-red-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : documents.length === 0 ? (
        <div className="p-8 text-center bg-[#141414] border border-[#222] rounded-2xl space-y-2">
          <FileText className="w-8 h-8 text-neutral-600 mx-auto" />
          <p className="text-sm font-medium text-neutral-300">لا توجد ملفات أو مستندات مرفقة حالياً</p>
          <p className="text-xs text-neutral-500">
            المستندات والفحوصات المرفقة من قبل المستشارين ستظهر هنا مباشرة فور إرفاقها.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="p-4 rounded-2xl bg-[#161616] border border-[#252525] hover:border-[#C6A15B]/40 transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-red-900/20 text-red-400 border border-red-800/30 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-white truncate font-heading">{doc.title}</h4>
                      <p className="text-[11px] text-neutral-400 truncate font-mono">{doc.originalFilename}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#101010] text-[#C6A15B] border border-[#2A2A2A] shrink-0">
                    {doc.fileSizeFormatted}
                  </span>
                </div>

                {doc.description && (
                  <p className="text-xs text-neutral-300 bg-[#101010] p-2.5 rounded-xl border border-[#202020] leading-relaxed">
                    {doc.description}
                  </p>
                )}

                <div className="flex items-center gap-2 text-[11px] text-neutral-500 pt-1 font-mono">
                  <Calendar className="w-3.5 h-3.5 text-[#C6A15B]" />
                  <span>{doc.createdAt ? doc.createdAt.slice(0, 10) : '—'}</span>
                  {doc.uploaderName && (
                    <>
                      <span>•</span>
                      <span className="text-neutral-400">{doc.uploaderName}</span>
                    </>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-3 border-t border-[#222]">
                <button
                  type="button"
                  onClick={() => handleOpenViewer(doc)}
                  className="flex-1 py-2 px-3 rounded-xl bg-[#1F1F1F] hover:bg-[#282828] text-white hover:text-[#C6A15B] text-xs font-bold transition-colors flex items-center justify-center gap-1.5 border border-[#303030]"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>عرض الملف</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDownload(doc)}
                  className="flex-1 py-2 px-3 rounded-xl bg-[#C6A15B] hover:bg-[#dfba73] text-black text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تنزيل PDF</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* PDF In-App Viewer Modal */}
      {activeDoc && (
        <PdfViewerModal
          isOpen={isViewerOpen}
          onClose={() => setIsViewerOpen(false)}
          title={activeDoc.title}
          fileName={activeDoc.originalFilename}
          blobUrl={viewerBlobUrl}
          isLoading={isViewerLoading}
          onDownload={() => handleDownload(activeDoc)}
        />
      )}
    </div>
  );
};
