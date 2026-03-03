import axios from 'axios';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Contract APIs
export const contractAPI = {
  // Get all contracts
  getAll: () => apiClient.get('/contracts'),
  
  // Get single contract
  getById: (id) => apiClient.get(`/contracts/${id}`),
  
  // Create contract with file
  create: async (title, file) => {
    const formData = new FormData();
    formData.append('title', title);
    formData.append('file', file);
    return apiClient.post('/contracts', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  
  // Update signature fields
  updateFields: (id, fields) => 
    apiClient.put(`/contracts/${id}/fields`, { fields }),
  
  // Send contract for signing
  send: (id) => apiClient.post(`/contracts/${id}/send`),
  
  // Delete contract
  delete: (id) => apiClient.delete(`/contracts/${id}`),
};

// Signing APIs
export const signingAPI = {
  // Get contract by access token
  getByToken: (token) => apiClient.get(`/sign/${token}`),
  
  // Submit signature
  submitSignature: (token, fieldId, signatureData) => 
    apiClient.post(`/sign/${token}`, { fieldId, signatureData }),
};

export default apiClient;
