import { useRef, useEffect, useState } from 'react';
import SignatureCanvas from 'react-signature-canvas';

export default function SignaturePad({ onSave, onCancel }) {
  const sigCanvas = useRef(null);
  const [isEmpty, setIsEmpty] = useState(true);
  const [penColor, setPenColor] = useState('#000000');

  useEffect(() => {
    sigCanvas.current?.clear();
  }, []);

  const handleClear = () => {
    sigCanvas.current?.clear();
    setIsEmpty(true);
  };

  const handleSave = () => {
    if (!sigCanvas.current?.isEmpty()) {
      const dataUrl = sigCanvas.current.toDataURL('image/png');
      onSave?.(dataUrl);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-800">Sign Here</h3>
          <button
            onClick={onCancel}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Signature Canvas */}
        <div className="p-6">
          <div className="border-2 border-gray-300 rounded-lg bg-white">
            <SignatureCanvas
              ref={sigCanvas}
              penColor={penColor}
              canvasProps={{
                width: 400,
                height: 200,
                className: 'signature-canvas',
                style: { touchAction: 'none' }
              }}
              onEnd={() => setIsEmpty(sigCanvas.current?.isEmpty() ?? true)}
            />
          </div>
          
          {/* Color Selection */}
          <div className="mt-4 flex items-center gap-2">
            <span className="text-sm text-gray-600">Pen Color:</span>
            <button
              onClick={() => setPenColor('#000000')}
              className={`w-8 h-8 rounded-full border-2 ${penColor === '#000000' ? 'border-blue-500' : 'border-gray-300'}`}
              style={{ backgroundColor: '#000000' }}
            />
            <button
              onClick={() => setPenColor('#1e40af')}
              className={`w-8 h-8 rounded-full border-2 ${penColor === '#1e40af' ? 'border-blue-500' : 'border-gray-300'}`}
              style={{ backgroundColor: '#1e40af' }}
            />
            <button
              onClick={() => setPenColor('#dc2626')}
              className={`w-8 h-8 rounded-full border-2 ${penColor === '#dc2626' ? 'border-blue-500' : 'border-gray-300'}`}
              style={{ backgroundColor: '#dc2626' }}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex justify-between">
          <button
            onClick={handleClear}
            className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
          >
            Clear
          </button>
          <div className="space-x-3">
            <button
              onClick={onCancel}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={isEmpty}
              className={`px-6 py-2 rounded-lg font-medium transition-colors ${
                isEmpty 
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed' 
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              Confirm Signature
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
