import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import PDFViewer from '../components/PDFViewer';
import SignatureField from '../components/SignatureField';
import SignaturePadModal from '../components/SignaturePad';
import { signingAPI } from '../api/client';

export default function SignDocument() {
  const { token } = useParams();
  
  const [contract, setContract] = useState(null);
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [signed, setSigned] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState(null);
  const [currentField, setCurrentField] = useState(null);
  const [showSignaturePad, setShowSignaturePad] = useState(false);
  const [showTextInput, setShowTextInput] = useState(false);
  const [textInputValue, setTextInputValue] = useState('');
  const [zoom, setZoom] = useState(100);

  useEffect(() => {
    loadContract();
  }, [token]);

  const loadContract = async () => {
    try {
      setLoading(true);
      const response = await signingAPI.getByToken(token);
      setContract(response.data);
      setFields(response.data.fields || []);
    } catch (err) {
      console.error('Error loading contract:', err);
      if (err.response?.status === 404) {
        setError('Contract not found or link is invalid');
      } else if (err.response?.status === 400) {
        setError('This contract has already been signed');
      } else {
        setError('Failed to load contract');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFieldClick = (field) => {
    if (field.signedAt) return;
    
    setCurrentField(field);
    
    // Different input method based on field type
    switch (field.type) {
      case 'signature':
      case 'initials':
        setShowSignaturePad(true);
        break;
      case 'date':
        // Auto-fill date
        handleDateFill(field);
        break;
      case 'text':
        setTextInputValue(field.value || '');
        setShowTextInput(true);
        break;
      case 'checkbox':
        // Toggle checkbox immediately
        handleCheckboxToggle(field);
        break;
      default:
        setShowSignaturePad(true);
    }
  };

  const handleDateFill = async (field) => {
    // Auto-fill current date
    const today = new Date();
    const dateString = today.toISOString().split('T')[0]; // YYYY-MM-DD
    const displayDate = today.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
    
    await submitFieldValue(field.id, displayDate);
  };

  const handleCheckboxToggle = async (field) => {
    const newValue = !field.value;
    await submitFieldValue(field.id, newValue ? '☑️' : '☐');
  };

  const handleTextSubmit = async () => {
    if (!currentField || !textInputValue.trim()) return;
    await submitFieldValue(currentField.id, textInputValue);
    setShowTextInput(false);
    setTextInputValue('');
    setCurrentField(null);
  };

  const submitFieldValue = async (fieldId, value) => {
    try {
      // Update local state first for immediate feedback
      const updatedFields = fields.map(f => 
        f.id === fieldId 
          ? { ...f, value: value, signedAt: new Date().toISOString() }
          : f
      );
      setFields(updatedFields);

      // Submit to server
      const response = await signingAPI.submitSignature(token, fieldId, value);
      
      if (response.data.signed) {
        setSigned(true);
        setDownloadUrl(response.data.downloadUrl);
      }
    } catch (err) {
      console.error('Error submitting field:', err);
      // Revert local state on error
      loadContract();
      alert('Failed to submit. Please try again.');
    }
  };

  const handleSignatureSave = async (signatureData) => {
    if (!currentField || !signatureData) return;
    await submitFieldValue(currentField.id, signatureData);
    setShowSignaturePad(false);
    setCurrentField(null);
  };

  const isAllSigned = fields.length > 0 && fields.every(f => f.signedAt || f.value);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading contract...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center max-w-md mx-auto p-8">
          <div className="text-red-500 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-gray-800 mb-2">Unable to Load Contract</h2>
          <p className="text-gray-600">{error}</p>
        </div>
      </div>
    );
  }

  if (signed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center max-w-md mx-auto p-8 bg-white rounded-xl shadow-sm">
          <div className="text-green-500 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Signing Complete!</h2>
          <p className="text-gray-600 mb-6">Thank you for signing. The contract has been submitted successfully.</p>
          {downloadUrl && (
            <a
              href={downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Download Signed Contract
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-full mx-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-lg font-semibold text-gray-800">{contract?.title}</h1>
            <p className="text-sm text-gray-500">Please complete all fields below</p>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-500 mb-1">
              Completed: {fields.filter(f => f.signedAt || f.value).length} / {fields.length}
            </div>
            <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
              <div 
                className="h-full bg-green-500 transition-all"
                style={{ width: `${(fields.filter(f => f.signedAt || f.value).length / fields.length) * 100}%` }}
              />
            </div>
          </div>
        </div>
      </header>

      {/* PDF Viewer with Fields */}
      <div className="p-4">
        {/* Zoom Controls */}
        <div className="mb-4 flex items-center gap-4">
          <div className="flex items-center gap-2 bg-white rounded-lg shadow-sm px-4 py-2">
            <span className="text-sm text-gray-600">Zoom:</span>
            <button
              onClick={() => setZoom(Math.max(50, zoom - 10))}
              className="w-8 h-8 rounded hover:bg-gray-100 flex items-center justify-center"
            >
              -
            </button>
            <span className="text-sm text-gray-600 min-w-[50px] text-center">{zoom}%</span>
            <button
              onClick={() => setZoom(Math.min(150, zoom + 10))}
              className="w-8 h-8 rounded hover:bg-gray-100 flex items-center justify-center"
            >
              +
            </button>
          </div>
          
          <div className="text-sm text-gray-500">
            Click on fields to fill them
          </div>
        </div>

        <div className="flex justify-center">
          <div className="relative" style={{ width: `${zoom * 6}px`, maxWidth: '100%' }}>
            <PDFViewer
              file={contract?.originalFile}
              zoom={zoom}
              className="bg-white shadow-lg"
            />
            
            {/* Fields Overlay */}
            {fields.map(field => (
              <div key={field.id} className="absolute top-0 left-0 w-full h-full pointer-events-none" style={{ padding: '20px' }}>
                <div className="pointer-events-auto relative" style={{ width: '100%', height: '100%' }}>
                  <SignatureField
                    field={field}
                    isEditable={false}
                    onSelect={() => handleFieldClick(field)}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Floating Action Button */}
      <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2">
        <button
onClick={() => {
            const unsignedField = fields.find(f => !f.signedAt && !f.value);
            if (unsignedField) {
              handleFieldClick(unsignedField);
            }
          }}
          disabled={isAllSigned}
          className={`px-8 py-3 rounded-full shadow-lg font-medium transition-all ${
            isAllSigned
              ? 'bg-green-600 text-white'
              : 'bg-blue-600 text-white hover:bg-blue-700 hover:scale-105'
          }`}
        >
          {isAllSigned ? 'All Fields Completed' : 'Continue Signing'}
        </button>
      </div>

      {/* Signature Pad Modal */}
      {showSignaturePad && (
        <SignaturePadModal
          onSave={handleSignatureSave}
          onCancel={() => {
            setShowSignaturePad(false);
            setCurrentField(null);
          }}
        />
      )}

      {/* Text Input Modal */}
      {showTextInput && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              {currentField?.type === 'initials' ? 'Enter Initials' : 'Enter Text'}
            </h3>
            
            <input
              type="text"
              value={textInputValue}
              onChange={(e) => setTextInputValue(e.target.value)}
              placeholder={currentField?.type === 'initials' ? 'e.g., JD' : 'Enter text...'}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg text-lg focus:ring-2 focus:ring-blue-500"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleTextSubmit();
              }}
            />

            <div className="flex justify-end gap-3 mt-4">
              <button
                onClick={() => {
                  setShowTextInput(false);
                  setTextInputValue('');
                  setCurrentField(null);
                }}
                className="px-4 py-2 text-gray-600 hover:text-gray-800"
              >
                Cancel
              </button>
              <button
                onClick={handleTextSubmit}
                disabled={!textInputValue.trim()}
                className={`px-6 py-2 rounded-lg font-medium ${
                  textInputValue.trim()
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
