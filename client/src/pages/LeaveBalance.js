import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

const LeaveBalance = () => {
  const { user } = useAuth();
  const [balances, setBalances] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(user?.id || '');
  const [employees, setEmployees] = useState([]);
  const [year, setYear] = useState(new Date().getFullYear());
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (user?.role === 'Manager') {
      fetchEmployees();
    }
    fetchLeaveBalances();
  }, [selectedEmployee, year]);

  const fetchEmployees = async () => {
    try {
      const response = await api.get('/leave-balances/employees');
      setEmployees(response.data);
    } catch (error) {
      console.error('Error fetching employees:', error);
    }
  };

  const fetchLeaveBalances = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedEmployee) params.append('employeeId', selectedEmployee);
      params.append('year', year);

      const response = await api.get(`/leave-balances?${params}`);
      setBalances(response.data);
    } catch (error) {
      console.error('Error fetching leave balances:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusColor = (remaining, total) => {
    const percentage = (remaining / total) * 100;
    if (percentage >= 50) return 'bg-green-100 text-green-800';
    if (percentage >= 25) return 'bg-yellow-100 text-yellow-800';
    return 'bg-red-100 text-red-800';
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Leave Balance</h1>
        <p className="text-gray-600 mt-1">View your available leave days</p>
      </div>

      {/* Filters */}
      <div className="bg-white shadow rounded-lg p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {user?.role === 'Manager' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Employee
              </label>
              <select
                value={selectedEmployee}
                onChange={(e) => setSelectedEmployee(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              >
                {employees.map(emp => (
                  <option key={emp._id} value={emp._id}>
                    {emp.fullName} ({emp.email})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Year
            </label>
            <select
              value={year}
              onChange={(e) => setYear(parseInt(e.target.value))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            >
              {[2023, 2024, 2025, 2026].map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={fetchLeaveBalances}
              className="w-full px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md"
            >
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Leave Balance Cards */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <p className="mt-2 text-gray-600">Loading leave balances...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {balances.map(balance => (
            <div key={balance._id} className="bg-white shadow rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  {balance.leaveTypeId?.name}
                </h3>
                <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                  balance.entitlementDays - balance.usedDays,
                  balance.entitlementDays
                )}`}>
                  {balance.entitlementDays - balance.usedDays} days left
                </span>
              </div>
              
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-gray-600">Entitlement Days</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {balance.entitlementDays} days
                  </p>
                </div>
                
                <div>
                  <p className="text-sm text-gray-600">Used Days</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {balance.usedDays} days
                  </p>
                </div>
                
                <div>
                  <p className="text-sm text-gray-600">Remaining Days</p>
                  <p className="text-lg font-semibold text-gray-900">
                    {balance.entitlementDays - balance.usedDays} days
                  </p>
                </div>
              </div>
              
              <div className="mt-4 pt-4 border-t border-gray-200">
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-green-600 h-2 rounded-full"
                    style={{
                      width: `${Math.min(100, ((balance.entitlementDays - balance.usedDays) / balance.entitlementDays) * 100)}%`
                    }}
                  ></div>
                </div>
                <p className="text-xs text-gray-500 mt-1 text-center">
                  {Math.round(((balance.entitlementDays - balance.usedDays) / balance.entitlementDays) * 100)}% available
                </p>
              </div>
            </div>
          ))}
          
          {balances.length === 0 && (
            <div className="col-span-3 text-center py-12">
              <p className="text-gray-500">No leave balances found for the selected criteria.</p>
            </div>
          )}
        </div>
      )}

      {/* Summary */}
      {balances.length > 0 && (
        <div className="mt-8 bg-white shadow rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Summary</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead>
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Leave Type
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Entitlement
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Used
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Remaining
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Usage %
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {balances.map(balance => {
                  const remaining = balance.entitlementDays - balance.usedDays;
                  const usagePercentage = balance.entitlementDays > 0 
                    ? (balance.usedDays / balance.entitlementDays) * 100 
                    : 0;
                  
                  return (
                    <tr key={balance._id}>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">
                        {balance.leaveTypeId?.name}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900">
                        {balance.entitlementDays}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-900">
                        {balance.usedDays}
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-gray-900">
                        {remaining}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center">
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-blue-600 h-2 rounded-full"
                              style={{ width: `${Math.min(100, usagePercentage)}%` }}
                            ></div>
                          </div>
                          <span className="ml-2 text-xs text-gray-500">
                            {Math.round(usagePercentage)}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default LeaveBalance;