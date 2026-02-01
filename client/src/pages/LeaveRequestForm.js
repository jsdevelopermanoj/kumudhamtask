import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

const LeaveRequestForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isEditMode = !!id;

  const [formData, setFormData] = useState({
    leaveTypeId: '',
    fromDate: '',
    toDate: '',
    reason: '',
    days: 0
  });
  
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [typesLoading, setTypesLoading] = useState(true);
  const [overlapCheck, setOverlapCheck] = useState({ checking: false, hasOverlap: false, overlappingRequests: [] });

  useEffect(() => {
    fetchLeaveTypes();
    if (isEditMode) {
      fetchLeaveRequest();
    }
  }, [id]);

  useEffect(() => {
    if (formData.fromDate && formData.toDate) {
      checkDateOverlap();
      calculateDays();
    }
  }, [formData.fromDate, formData.toDate]);

  const fetchLeaveTypes = async () => {
    try {
      setTypesLoading(true);
      const response = await api.get('/leave-types');
      console.log('Leave types fetched:', response.data);
      setLeaveTypes(response.data);
    } catch (error) {
      console.error('Error fetching leave types:', error);
      setErrors({ general: 'Failed to load leave types' });
    } finally {
      setTypesLoading(false);
    }
  };

  const fetchLeaveRequest = async () => {
    try {
      const response = await api.get(`/leave-requests/${id}`);
      const request = response.data;
      
      setFormData({
        leaveTypeId: request.leaveTypeId._id,
        fromDate: new Date(request.fromDate).toISOString().split('T')[0],
        toDate: new Date(request.toDate).toISOString().split('T')[0],
        reason: request.reason,
        days: request.days
      });
    } catch (error) {
      console.error('Error fetching leave request:', error);
      navigate('/dashboard');
    }
  };

  const checkDateOverlap = async () => {
    if (!formData.fromDate || !formData.toDate) return;

    setOverlapCheck({ ...overlapCheck, checking: true });
    
    try {
      const params = new URLSearchParams({
        fromDate: formData.fromDate,
        toDate: formData.toDate
      });
      
      if (isEditMode) {
        params.append('excludeId', id);
      }

      const response = await api.get(`/leave-requests/overlap-check?${params}`);
      setOverlapCheck({
        checking: false,
        hasOverlap: response.data.overlapping.length > 0,
        overlappingRequests: response.data.overlapping
      });
    } catch (error) {
      console.error('Error checking overlap:', error);
      setOverlapCheck({ ...overlapCheck, checking: false });
    }
  };

  const calculateDays = () => {
    if (!formData.fromDate || !formData.toDate) return;

    const from = new Date(formData.fromDate);
    const to = new Date(formData.toDate);
    
    if (from > to) {
      setErrors(prev => ({ ...prev, toDate: 'To date must be after from date' }));
      return;
    }

    const timeDiff = to.getTime() - from.getTime();
    const days = Math.ceil(timeDiff / (1000 * 3600 * 24)) + 1;
    
    setFormData(prev => ({ ...prev, days }));
    setErrors(prev => ({ ...prev, toDate: '' }));
  };

  const validateForm = () => {
    const newErrors = {};
    
    if (!formData.leaveTypeId) {
      newErrors.leaveTypeId = 'Leave type is required';
    } else {
      // Verify the leave type ID exists in the fetched types
      const selectedType = leaveTypes.find(t => t._id === formData.leaveTypeId);
      if (!selectedType) {
        newErrors.leaveTypeId = 'Invalid leave type selected';
      }
    }
    
    if (!formData.fromDate) {
      newErrors.fromDate = 'From date is required';
    } else {
      const fromDate = new Date(formData.fromDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (fromDate < today && !isEditMode) {
        newErrors.fromDate = 'Cannot request leave for past dates';
      }
    }
    
    if (!formData.toDate) {
      newErrors.toDate = 'To date is required';
    } else if (formData.fromDate && formData.toDate < formData.fromDate) {
      newErrors.toDate = 'To date must be after from date';
    }
    
    if (!formData.reason.trim()) {
      newErrors.reason = 'Reason is required';
    } else if (formData.reason.length < 10) {
      newErrors.reason = 'Reason must be at least 10 characters';
    }
    
    if (overlapCheck.hasOverlap) {
      newErrors.overlap = 'Overlapping leave request exists';
    }
    
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formErrors = validateForm();
    
    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    setIsLoading(true);
    
    try {
      if (isEditMode) {
        await api.put(`/leave-requests/${id}`, formData);
      } else {
        await api.post('/leave-requests', formData);
      }
      
      navigate('/dashboard');
    } catch (error) {
      if (error.response?.data?.error) {
        setErrors({ submit: error.response.data.error });
        
        if (error.response.data.conflictingRequestId) {
          setOverlapCheck({
            checking: false,
            hasOverlap: true,
            overlappingRequests: [{ _id: error.response.data.conflictingRequestId }]
          });
        }
      } else {
        setErrors({ submit: 'An error occurred. Please try again.' });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setErrors(prev => ({ ...prev, [name]: '' }));
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          {isEditMode ? 'Edit Leave Request' : 'New Leave Request'}
        </h1>
        <p className="text-gray-600 mt-1">
          Fill in the details below to {isEditMode ? 'update' : 'create'} your leave request
        </p>
      </div>

      <div className="bg-white shadow rounded-lg p-6">
        {errors.general && (
          <div className="mb-6 rounded-md bg-red-50 p-4">
            <div className="text-sm text-red-700">{errors.general}</div>
          </div>
        )}

        {errors.submit && (
          <div className="mb-6 rounded-md bg-red-50 p-4">
            <div className="text-sm text-red-700">{errors.submit}</div>
          </div>
        )}

        {typesLoading && (
          <div className="mb-6 rounded-md bg-blue-50 p-4">
            <div className="text-sm text-blue-700">Loading leave types...</div>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            {/* Leave Type */}
            <div>
              <label htmlFor="leaveTypeId" className="block text-sm font-medium text-gray-700 mb-1">
                Leave Type *
              </label>
              <select
                id="leaveTypeId"
                name="leaveTypeId"
                value={formData.leaveTypeId}
                onChange={handleChange}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.leaveTypeId ? 'border-red-300' : 'border-gray-300'
                }`}
                disabled={isEditMode}
              >
                <option value="">Select leave type</option>
                {leaveTypes.map(type => (
                  <option key={type._id} value={type._id}>
                    {type.name} ({type.defaultEntitlementDaysPerYear} days/year)
                  </option>
                ))}
              </select>
              {errors.leaveTypeId && (
                <p className="mt-1 text-sm text-red-600">{errors.leaveTypeId}</p>
              )}
            </div>

            {/* Dates */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="fromDate" className="block text-sm font-medium text-gray-700 mb-1">
                  From Date *
                </label>
                <input
                  type="date"
                  id="fromDate"
                  name="fromDate"
                  value={formData.fromDate}
                  onChange={handleChange}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.fromDate ? 'border-red-300' : 'border-gray-300'
                  }`}
                  min={isEditMode ? undefined : new Date().toISOString().split('T')[0]}
                />
                {errors.fromDate && (
                  <p className="mt-1 text-sm text-red-600">{errors.fromDate}</p>
                )}
              </div>

              <div>
                <label htmlFor="toDate" className="block text-sm font-medium text-gray-700 mb-1">
                  To Date *
                </label>
                <input
                  type="date"
                  id="toDate"
                  name="toDate"
                  value={formData.toDate}
                  onChange={handleChange}
                  className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    errors.toDate ? 'border-red-300' : 'border-gray-300'
                  }`}
                  min={formData.fromDate || new Date().toISOString().split('T')[0]}
                />
                {errors.toDate && (
                  <p className="mt-1 text-sm text-red-600">{errors.toDate}</p>
                )}
              </div>
            </div>

            {/* Days calculation */}
            {formData.days > 0 && (
              <div className="bg-blue-50 p-4 rounded-md">
                <p className="text-sm text-blue-800">
                  <strong>Number of Days:</strong> {formData.days} day{formData.days !== 1 ? 's' : ''}
                </p>
              </div>
            )}

            {/* Overlap warning */}
            {overlapCheck.checking && (
              <div className="bg-yellow-50 p-4 rounded-md">
                <p className="text-sm text-yellow-800">
                  Checking for overlapping leave requests...
                </p>
              </div>
            )}

            {overlapCheck.hasOverlap && (
              <div className="bg-red-50 p-4 rounded-md">
                <p className="text-sm font-medium text-red-800 mb-2">
                  ⚠️ Overlapping leave request detected!
                </p>
                {overlapCheck.overlappingRequests.length > 0 && (
                  <ul className="text-sm text-red-700 list-disc list-inside">
                    {overlapCheck.overlappingRequests.map(req => (
                      <li key={req._id}>
                        Request from {new Date(req.fromDate).toLocaleDateString()} to {new Date(req.toDate).toLocaleDateString()}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Reason */}
            <div>
              <label htmlFor="reason" className="block text-sm font-medium text-gray-700 mb-1">
                Reason *
              </label>
              <textarea
                id="reason"
                name="reason"
                value={formData.reason}
                onChange={handleChange}
                rows={4}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                  errors.reason ? 'border-red-300' : 'border-gray-300'
                }`}
                placeholder="Please provide details about your leave request (minimum 10 characters)"
              />
              {errors.reason && (
                <p className="mt-1 text-sm text-red-600">{errors.reason}</p>
              )}
              <p className="mt-1 text-sm text-gray-500">
                {formData.reason.length}/10 characters
              </p>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-gray-200 flex justify-end space-x-3">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <span className="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></span>
                  {isEditMode ? 'Updating...' : 'Submitting...'}
                </>
              ) : (
                isEditMode ? 'Update Request' : 'Submit Request'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LeaveRequestForm;