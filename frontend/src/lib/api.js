import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const getAuthHeader = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const api = {
  // Cars
  getCars: async (params = {}) => {
    const response = await axios.get(`${API}/cars`, { params });
    return response.data;
  },
  
  getCar: async (carId) => {
    const response = await axios.get(`${API}/cars/${carId}`);
    return response.data;
  },
  
  createCar: async (carData) => {
    const response = await axios.post(`${API}/cars`, carData, {
      headers: getAuthHeader()
    });
    return response.data;
  },
  
  updateCar: async (carId, carData) => {
    const response = await axios.put(`${API}/cars/${carId}`, carData, {
      headers: getAuthHeader()
    });
    return response.data;
  },
  
  deleteCar: async (carId) => {
    const response = await axios.delete(`${API}/cars/${carId}`, {
      headers: getAuthHeader()
    });
    return response.data;
  },
  
  // Bookings
  createBooking: async (bookingData) => {
    const response = await axios.post(`${API}/bookings`, bookingData, {
      headers: getAuthHeader()
    });
    return response.data;
  },
  
  getMyBookings: async () => {
    const response = await axios.get(`${API}/bookings`, {
      headers: getAuthHeader()
    });
    return response.data;
  },
  
  getBooking: async (bookingId) => {
    const response = await axios.get(`${API}/bookings/${bookingId}`, {
      headers: getAuthHeader()
    });
    return response.data;
  },
  
  cancelBooking: async (bookingId) => {
    const response = await axios.patch(`${API}/bookings/${bookingId}/cancel`, {}, {
      headers: getAuthHeader()
    });
    return response.data;
  },
  
  // Admin
  getAllBookings: async (status) => {
    const response = await axios.get(`${API}/admin/bookings`, {
      headers: getAuthHeader(),
      params: status ? { status } : {}
    });
    return response.data;
  },
  
  updateBookingStatus: async (bookingId, status) => {
    const response = await axios.patch(`${API}/admin/bookings/${bookingId}/status`, 
      { status },
      { headers: getAuthHeader() }
    );
    return response.data;
  },
  
  updatePaymentStatus: async (bookingId, status) => {
    const response = await axios.patch(`${API}/admin/bookings/${bookingId}/payment`, 
      { status },
      { headers: getAuthHeader() }
    );
    return response.data;
  },
  
  getAllUsers: async () => {
    const response = await axios.get(`${API}/admin/users`, {
      headers: getAuthHeader()
    });
    return response.data;
  },
  
  deleteUser: async (userId) => {
    const response = await axios.delete(`${API}/admin/users/${userId}`, {
      headers: getAuthHeader()
    });
    return response.data;
  },
  
  getStats: async () => {
    const response = await axios.get(`${API}/admin/stats`, {
      headers: getAuthHeader()
    });
    return response.data;
  },
  
  getReports: async (period = 'month') => {
    const response = await axios.get(`${API}/admin/reports`, {
      headers: getAuthHeader(),
      params: { period }
    });
    return response.data;
  },
  
  // Auth
  uploadLicense: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await axios.post(`${API}/auth/upload-license`, formData, {
      headers: { 
        ...getAuthHeader(),
        'Content-Type': 'multipart/form-data'
      }
    });
    return response.data;
  },
  
  // Seed
  seedDatabase: async () => {
    const response = await axios.post(`${API}/seed`);
    return response.data;
  }
};
