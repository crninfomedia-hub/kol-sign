import { useState, useEffect } from 'react';
import { contractAPI } from '../api/client';
import { Link, useNavigate } from 'react-router-dom';

export default function ContractList() {
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadContracts();
  }, []);

  const loadContracts = async () => {
    try {
      setLoading(true);
      const response = await contractAPI.getAll();
      setContracts(response.data);
    } catch (err) {
      console.error('Error loading contracts:', err);
      setError('Failed to load contracts');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id, e) => {
    e.preventDefault();
    if (!confirm('Are you sure you want to delete this contract?')) return;
    
    try {
      await contractAPI.delete(id);
      loadContracts();
    } catch (err) {
      console.error('Error deleting contract:', err);
      alert('Failed to delete');
    }
  };

  const handleSend = async (contract, e) => {
    e.preventDefault();
    try {
      const response = await contractAPI.send(contract.id);
      const { signUrl } = response.data;
      
      // Copy to clipboard
      await navigator.clipboard.writeText(signUrl);
      alert(`Signing link copied to clipboard:\n${signUrl}`);
    } catch (err) {
      console.error('Error sending contract:', err);
      alert('Failed to generate signing link');
    }
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      draft: { label: 'Draft', className: 'bg-gray-100 text-gray-700' },
      sent: { label: 'Pending', className: 'bg-yellow-100 text-yellow-700' },
      signed: { label: 'Signed', className: 'bg-green-100 text-green-700' },
    };
    const { label, className } = statusMap[status] || statusMap.draft;
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${className}`}>
        {label}
      </span>
    );
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-500 mb-4">{error}</p>
        <button
          onClick={loadContracts}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    );
  }

  if (contracts.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-gray-400 mb-4">
          <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <p className="text-gray-500 mb-4">No contracts yet</p>
        <Link
          to="/create"
          className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Create Your First Contract
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Contract Name
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Status
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Created
            </th>
            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {contracts.map((contract) => (
            <tr key={contract.id} className="hover:bg-gray-50">
              <td className="px-6 py-4 whitespace-nowrap">
                <Link
                  to={`/create/${contract.id}`}
                  className="text-blue-600 hover:text-blue-800 font-medium"
                >
                  {contract.title}
                </Link>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                {getStatusBadge(contract.status)}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                {formatDate(contract.created_at)}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-right text-sm space-x-2">
                {contract.status === 'draft' && (
                  <>
                    <Link
                      to={`/create/${contract.id}`}
                      className="text-blue-600 hover:text-blue-800"
                    >
                      Edit
                    </Link>
                    <button
                      onClick={(e) => handleSend(contract, e)}
                      className="text-green-600 hover:text-green-800"
                    >
                      Send to Sign
                    </button>
                  </>
                )}
                {contract.status === 'signed' && contract.signed_file && (
                  <a
                    href={contract.signed_file}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-green-600 hover:text-green-800"
                  >
                    Download Signed
                  </a>
                )}
                <button
                  onClick={(e) => handleDelete(contract.id, e)}
                  className="text-red-600 hover:text-red-800"
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
