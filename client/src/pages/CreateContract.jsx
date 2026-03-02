import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PDFViewer from '../components/PDFViewer';
import SignatureField from '../components/SignatureField';
import { contractAPI } from '../api/client';

// Field type options
const FIELD_TYPES = [
  { type: 'signature', label: 'Signature', icon: '✍️', defaultSize: { width: 200, height: 60 } },
  { type: 'date', label: 'Date', icon: '📅', defaultSize: { width: 150, height: 40 } },
  { type: 'text', label: 'Text', icon: '📝', defaultSize: { width: 200, height: 40 } },
  { type: 'checkbox', label: 'Checkbox', icon: '☑️', defaultSize: { width: 30, height: 30 } },
  { type: 'initials', label: 'Initials', icon: '🔤', defaultSize: { width: 80, height: 40 } },
];

export default function CreateContract() {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [step, setStep] = useState(id ? 'edit' : 'upload');
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [contract, setContract] = useState(null);
  const [fields, setFields] = useState([]);
  const [selectedField, setSelectedField] = useState(null);
  const [pdfPages, setPdfPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(100);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showFieldTypeMenu, setShowFieldTypeMenu] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [signUrl, setSignUrl] = useState('');

  // Load existing contract if editing
  useEffect(() => {
    if (id) {
      loadContract(id);
    }
  }, [id]);

  const loadContract = async (contractId) => {
    try {
      setLoading(true);
      const response = await contractAPI.getById(contractId);
      const data = response.data;
      
      setContract(data);
      setTitle(data.title);
      setFields(data.fields || []);
      setFilePreview(data.original_file);
      setStep('edit');
    } catch (err) {
      console.error('Error loading contract:', err);
      alert('Failed to load contract');
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = async (e) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;
    
    if (selectedFile.type !== 'application/pdf') {
      alert('Please select a PDF file');
      return;
    }

    setFile(selectedFile);
    setFilePreview(URL.createObjectURL(selectedFile));
    setStep('edit');
  };

  const handleCreateContract = async () => {
    if (!file && !contract) {
      alert('Please upload a PDF file first');
      return;
    }

    try {
      setSaving(true);
      
      if (contract) {
        // Update existing contract
        await contractAPI.updateFields(contract.id, fields);
        alert('Saved successfully!');
        
        // Generate sign URL
        const response = await contractAPI.send(contract.id);
        setSignUrl(response.data.signUrl);
        setShowShareModal(true);
      } else {
        // Create new contract
        const response = await contractAPI.create(title, file);
        const newContract = response.data;
        
        // Save fields
        if (fields.length > 0) {
          await contractAPI.updateFields(newContract.id, fields);
        }
        
        // Generate sign URL
        const sendResponse = await contractAPI.send(newContract.id);
        setSignUrl(sendResponse.data.signUrl);
        setShowShareModal(true);
        
        navigate(`/create/${newContract.id}`, { replace: true });
        setContract(newContract);
      }
    } catch (err) {
      console.error('Error saving contract:', err);
      alert('Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleAddField = (fieldType = 'signature') => {
    const fieldConfig = FIELD_TYPES.find(f => f.type === fieldType) || FIELD_TYPES[0];
    const newField = {
      id: `field-${Date.now()}`,
      pageNumber: currentPage,
      x: 100,
      y: 100,
      width: fieldConfig.defaultSize.width,
      height: fieldConfig.defaultSize.height,
      type: fieldType,
      label: fieldType === 'signature' ? 'Sign here' : fieldConfig.label,
      signerName: '',
    };
    setFields([...fields, newField]);
    setSelectedField(newField);
    setShowFieldTypeMenu(false);
  };

  const handleUpdateField = (updatedField) => {
    setFields(fields.map(f => f.id === updatedField.id ? updatedField : f));
  };

  const handleDeleteField = (fieldId) => {
    setFields(fields.filter(f => f.id !== fieldId));
    if (selectedField?.id === fieldId) {
      setSelectedField(null);
    }
  };

  const handlePdfLoadSuccess = ({ numPages }) => {
    setPdfPages(numPages);
  };

  // Get field type info
  const getFieldTypeInfo = (type) => {
    return FIELD_TYPES.find(f => f.type === type) || FIELD_TYPES[0];
  };

  // Upload step
  if (step === 'upload') {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-800">Create New Contract</h1>
          <p className="text-gray-500 mt-1">Upload your Invoice or Contract PDF file</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-8">
          {/* Title Input */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Contract Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., 2024 KOL Partnership Agreement"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* File Upload */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Upload PDF File
            </label>
            <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors">
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <svg className="w-10 h-10 mb-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <p className="mb-2 text-sm text-gray-500">
                  <span className="font-semibold">Click to upload</span> or drag and drop
                </p>
                <p className="text-xs text-gray-500">PDF format only</p>
              </div>
              <input 
                type="file" 
                accept="application/pdf"
                onChange={handleFileSelect}
                className="hidden" 
              />
            </label>
          </div>

          {file && (
            <div className="flex justify-end">
              <button
                onClick={() => navigate('/')}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 mr-3"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateContract}
                disabled={!title.trim()}
                className={`px-6 py-2 rounded-lg font-medium ${
                  title.trim() 
                    ? 'bg-blue-600 text-white hover:bg-blue-700' 
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                Continue to Set Fields
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Edit step
  return (
    <div className="flex flex-col h-[calc(100vh-100px)]">
      {/* Header */}
      <div className="flex justify-between items-center mb-2 py-2">
        <div>
          <h1 className="text-xl font-bold text-gray-800">{contract?.title || title}</h1>
          <p className="text-sm text-gray-500">Drag fields to target positions</p>
        </div>
        <div className="flex gap-3">
          {/* Add Field Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowFieldTypeMenu(!showFieldTypeMenu)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add Field
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            
            {/* Dropdown Menu */}
            {showFieldTypeMenu && (
              <div className="absolute top-full left-0 mt-1 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50 min-w-[180px]">
                {FIELD_TYPES.map(field => (
                  <button
                    key={field.type}
                    onClick={() => handleAddField(field.type)}
                    className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center gap-2"
                  >
                    <span>{field.icon}</span>
                    <span className="text-gray-700">{field.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          
          <button
            onClick={handleCreateContract}
            disabled={saving}
            className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-300"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      <div className="flex flex-1 gap-4 overflow-hidden">
        {/* PDF Viewer */}
        <div className="flex-1 relative overflow-hidden bg-gray-600 rounded-lg">
          {/* Zoom Controls */}
          <div className="absolute top-4 right-4 z-10 bg-white rounded-lg shadow-md px-3 py-2 flex items-center gap-2">
            <button
              onClick={() => setZoom(Math.max(50, zoom - 10))}
              className="text-gray-600 hover:text-gray-900"
            >
              -
            </button>
            <span className="text-sm text-gray-600 min-w-[50px] text-center">{zoom}%</span>
            <button
              onClick={() => setZoom(Math.min(150, zoom + 10))}
              className="text-gray-600 hover:text-gray-900"
            >
              +
            </button>
          </div>
          
          <PDFViewer
            file={filePreview}
            onLoadSuccess={handlePdfLoadSuccess}
            zoom={zoom}
            className="h-full"
          />
          
          {/* Signature Fields Overlay */}
          <div className="absolute top-0 left-0 w-full h-full pointer-events-none" style={{ padding: '20px' }}>
            {fields.filter(f => f.pageNumber === currentPage).map(field => (
              <div key={field.id} className="pointer-events-auto">
                <SignatureField
                  field={field}
                  isEditable={true}
                  isSelected={selectedField?.id === field.id}
                  onSelect={setSelectedField}
                  onUpdate={handleUpdateField}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Sidebar */}
        <div className="w-64 bg-white rounded-lg shadow-sm p-3 overflow-y-auto">
          {/* Page Navigation */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Current Page
            </label>
            <div className="flex gap-2 flex-wrap">
              {Array.from({ length: pdfPages }, (_, i) => (
                <button
                  key={i + 1}
                  onClick={() => setCurrentPage(i + 1)}
                  className={`w-10 h-10 rounded-lg font-medium transition-colors ${
                    currentPage === i + 1
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          </div>

          {/* Zoom Control */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Zoom: {zoom}%
            </label>
            <input
              type="range"
              min="50"
              max="150"
              value={zoom}
              onChange={(e) => setZoom(parseInt(e.target.value))}
              className="w-full"
            />
          </div>

          {/* Field List */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Fields ({fields.length})
            </label>
            <div className="space-y-2">
              {fields.map(field => {
                const fieldInfo = getFieldTypeInfo(field.type);
                return (
                  <div
                    key={field.id}
                    className={`p-3 rounded-lg border-2 cursor-pointer transition-colors ${
                      selectedField?.id === field.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => setSelectedField(field)}
                  >
                    <div className="flex justify-between items-center mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{fieldInfo.icon}</span>
                        <span className="text-sm font-medium text-gray-800">
                          {field.label || fieldInfo.label}
                        </span>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteField(field.id);
                        }}
                        className="text-red-500 hover:text-red-700"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                    <div className="text-xs text-gray-500">
                      Page {field.pageNumber} · {Math.round(field.width)}×{Math.round(field.height)}px
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Field Properties */}
          {selectedField && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Field Label
                </label>
                <input
                  type="text"
                  value={selectedField.label || ''}
                  onChange={(e) => handleUpdateField({ ...selectedField, label: e.target.value })}
                  placeholder="e.g., Sign here"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Field Type
                </label>
                <select
                  value={selectedField.type}
                  onChange={(e) => {
                    const fieldInfo = FIELD_TYPES.find(f => f.type === e.target.value);
                    handleUpdateField({
                      ...selectedField,
                      type: e.target.value,
                      width: fieldInfo?.defaultSize.width || selectedField.width,
                      height: fieldInfo?.defaultSize.height || selectedField.height,
                    });
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                >
                  {FIELD_TYPES.map(field => (
                    <option key={field.type} value={field.type}>
                      {field.icon} {field.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Position
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-gray-500">X</label>
                    <input
                      type="number"
                      value={Math.round(selectedField.x)}
                      onChange={(e) => handleUpdateField({ ...selectedField, x: parseInt(e.target.value) })}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500">Y</label>
                    <input
                      type="number"
                      value={Math.round(selectedField.y)}
                      onChange={(e) => handleUpdateField({ ...selectedField, y: parseInt(e.target.value) })}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Size
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs text-gray-500">Width</label>
                    <input
                      type="number"
                      value={Math.round(selectedField.width)}
                      onChange={(e) => handleUpdateField({ ...selectedField, width: parseInt(e.target.value) })}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500">Height</label>
                    <input
                      type="number"
                      value={Math.round(selectedField.height)}
                      onChange={(e) => handleUpdateField({ ...selectedField, height: parseInt(e.target.value) })}
                      className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Share for Signing</h3>
            
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Signing Link
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={signUrl}
                  readOnly
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm bg-gray-50"
                />
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(signUrl);
                    alert('Link copied to clipboard!');
                  }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Copy
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                Send this link to the signer (KOL) to complete the signing process.
              </p>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowShareModal(false);
                  navigate('/');
                }}
                className="px-4 py-2 text-gray-600 hover:text-gray-800"
              >
                Back to Contracts
              </button>
              <a
                href={signUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
              >
                Test Link
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
