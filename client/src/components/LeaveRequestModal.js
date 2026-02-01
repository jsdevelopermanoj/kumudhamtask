import React, { useState } from 'react';

const LeaveRequestModal = ({ request, user, onClose, onApprove, onDecline }) => {
  const [managerComment, setManagerComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const handleApprove = async () => {
    if (!managerComment.trim()) {
      alert('Please enter a comment before approving');
      return;
    }

    setIsSubmitting(true);
    try {
      await onApprove(request._id, managerComment);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDecline = async () => {
    if (!managerComment.trim()) {
      alert('Please enter a comment before declining');
      return;
    }

    setIsSubmitting(true);
    try {
      await onDecline(request._id, managerComment);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium text-gray-900">
              Leave Request Details
            </h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-500"
            >
              <span className="sr-only">Close</span>
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="px-6 py-4">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <h4 className="text-sm font-medium text-gray-500">Employee</h4>
              <p className="mt-1 text-sm text-gray-900">{request.employeeId?.fullName}</p>
            </div>
            <div>
              <h4 className="text-sm font-medium text-gray-500">Leave Type</h4>
              <p className="mt-1 text-sm text-gray-900">{request.leaveTypeId?.name}</p>
            </div>
            <div>
              <h4 className="text-sm font-medium text-gray-500">From Date</h4>
              <p className="mt-1 text-sm text-gray-900">{formatDate(request.fromDate)}</p>
            </div>
            <div>
              <h4 className="text-sm font-medium text-gray-500">To Date</h4>
              <p className="mt-1 text-sm text-gray-900">{formatDate(request.toDate)}</p>
            </div>
            <div>
              <h4 className="text-sm font-medium text-gray-500">Number of Days</h4>
              <p className="mt-1 text-sm text-gray-900">{request.days}</p>
            </div>
            <div>
              <h4 className="text-sm font-medium text-gray-500">Status</h4>
              <span className={`mt-1 inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                request.status === 'Approved' ? 'bg-green-100 text-green-800' :
                request.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' :
                request.status === 'Declined' ? 'bg-red-100 text-red-800' :
                'bg-gray-100 text-gray-800'
              }`}>
                {request.status}
              </span>
            </div>
            <div className="col-span-2">
              <h4 className="text-sm font-medium text-gray-500">Reason</h4>
              <p className="mt-1 text-sm text-gray-900 whitespace-pre-wrap">{request.reason}</p>
            </div>
            {request.managerComment && (
              <div className="col-span-2">
                <h4 className="text-sm font-medium text-gray-500">Manager Comment</h4>
                <p className="mt-1 text-sm text-gray-900">{request.managerComment}</p>
              </div>
            )}
            {request.managerId && (
              <div>
                <h4 className="text-sm font-medium text-gray-500">Processed By</h4>
                <p className="mt-1 text-sm text-gray-900">{request.managerId?.fullName}</p>
              </div>
            )}
            <div>
              <h4 className="text-sm font-medium text-gray-500">Submitted On</h4>
              <p className="mt-1 text-sm text-gray-900">{formatDate(request.submittedOn)}</p>
            </div>
          </div>

          {/* Approval section for managers */}
          {user?.role === 'Manager' && request.status === 'Pending' && (
            <div className="mt-6 pt-6 border-t border-gray-200">
              <h4 className="text-sm font-medium text-gray-900 mb-3">Manager Actions</h4>
              <div className="space-y-4">
                <div>
                  <label htmlFor="managerComment" className="block text-sm font-medium text-gray-700 mb-1">
                    Comment (required)
                  </label>
                  <textarea
                    id="managerComment"
                    value={managerComment}
                    onChange={(e) => setManagerComment(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Enter your comments here..."
                    required
                  />
                </div>
                <div className="flex space-x-3">
                  <button
                    onClick={handleApprove}
                    disabled={isSubmitting || !managerComment.trim()}
                    className="flex-1 px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? 'Approving...' : 'Approve'}
                  </button>
                  <button
                    onClick={handleDecline}
                    disabled={isSubmitting || !managerComment.trim()}
                    className="flex-1 px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? 'Declining...' : 'Decline'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default LeaveRequestModal;