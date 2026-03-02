import { useState, useEffect, useCallback } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';

// 使用本地 worker（react-pdf 自带）
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.js',
  import.meta.url
).toString();

export default function PDFViewer({ 
  file, 
  onLoadSuccess, 
  scale = 1.2,
  className = '',
  zoom = 100
}) {
  const [numPages, setNumPages] = useState(null);
  const [containerWidth, setContainerWidth] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const containerRef = useCallback((node) => {
    if (node !== null) {
      const width = node.offsetWidth;
      setContainerWidth(width);
    }
  }, []);

  const onDocumentLoadSuccess = ({ numPages }) => {
    setNumPages(numPages);
    setLoading(false);
    setError(null);
    onLoadSuccess?.({ numPages });
  };

  const onDocumentLoadError = (err) => {
    console.error('PDF load error:', err);
    setLoading(false);
    setError('Failed to load PDF: ' + (err?.message || 'Unknown error'));
  };

  // 处理文件
  const getFileUrl = () => {
    if (!file) return null;
    if (file.startsWith('blob:')) return file;
    if (file.startsWith('/')) return `http://localhost:3001${file}`;
    return file;
  };

  const fileUrl = getFileUrl();

  // Calculate page width based on container and zoom
  const getPageWidth = () => {
    if (!containerWidth) return 800;
    const baseWidth = Math.min(containerWidth - 40, 1200);
    return (baseWidth * zoom) / 100;
  };

  if (!fileUrl) {
    return (
      <div className={`flex items-center justify-center bg-gray-100 ${className}`} style={{ minHeight: '600px' }}>
        <p className="text-gray-500">Please upload a PDF file</p>
      </div>
    );
  }

  return (
    <div 
      ref={containerRef} 
      className={`pdf-viewer overflow-auto bg-gray-600 ${className}`}
      style={{ minHeight: '600px', padding: '24px' }}
    >
      {error && (
        <div className="flex items-center justify-center p-8">
          <p className="text-red-500">{error}</p>
        </div>
      )}
      
      {loading && !error && (
        <div className="flex items-center justify-center p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-2 text-gray-500">Loading...</span>
        </div>
      )}
      
      <Document
        file={fileUrl}
        onLoadSuccess={onDocumentLoadSuccess}
        onLoadError={onDocumentLoadError}
        loading={null}
      >
        {numPages && Array.from(new Array(numPages), (el, index) => (
          <div 
            key={`page_${index + 1}`} 
            className="relative mx-auto mb-4 shadow-lg bg-white"
            style={{ width: getPageWidth() }}
          >
            <Page
              pageNumber={index + 1}
              width={getPageWidth()}
              scale={zoom / 100}
              renderTextLayer={true}
              renderAnnotationLayer={true}
            />
          </div>
        ))}
      </Document>
    </div>
  );
}
