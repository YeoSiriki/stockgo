const API_URL = 'http://localhost:3000';

async function apiCall(path, { method = 'GET', body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = data?.message || `Erreur ${response.status}`;
    throw new Error(Array.isArray(message) ? message.join(', ') : message);
  }

  return data;
}

export const api = {
  login: (username, password) =>
    apiCall('/auth/login', { method: 'POST', body: { username, password } }),

  register: (data) => apiCall('/auth/register', { method: 'POST', body: data }),

  resetPassword: (data) =>
    apiCall('/auth/reset-password', { method: 'POST', body: data }),

  getProducts: (token) => apiCall('/products', { token }),

  createProduct: (token, data) =>
    apiCall('/products', { method: 'POST', body: data, token }),

  updateProduct: (token, id, data) =>
    apiCall(`/products/${id}`, { method: 'PATCH', body: data, token }),

  deleteProduct: (token, id) =>
    apiCall(`/products/${id}`, { method: 'DELETE', token }),

  createSale: (token, { lines, discountPercent, amountPaid }) =>
    apiCall('/sales', {
      method: 'POST',
      body: { lines, discountPercent, amountPaid },
      token,
    }),

  getSales: (token) => apiCall('/sales', { token }),

  getStockAlerts: (token) => apiCall('/stock/alerts', { token }),

  restock: (token, { productId, quantity, supplier }) =>
    apiCall('/stock/restock', {
      method: 'POST',
      body: { productId, quantity, supplier },
      token,
    }),

  getStockMovements: (token, productId) =>
    apiCall(`/stock/movements?product=${productId}`, { token }),

  getRevenue: (token, { period, from, to } = {}) => {
    const params = new URLSearchParams();
    if (from && to) {
      params.set('from', from);
      params.set('to', to);
    } else if (period) {
      params.set('period', period);
    }
    return apiCall(`/stats/revenue?${params}`, { token });
  },

  getGlobalReport: (token, { period, from, to } = {}) => {
    const params = new URLSearchParams();
    if (from && to) {
      params.set('from', from);
      params.set('to', to);
    } else if (period) {
      params.set('period', period);
    }
    return apiCall(`/stats/global-report?${params}`, { token });
  },

  getTopProducts: (token, limit = 5) =>
    apiCall(`/stats/top-products?limit=${limit}`, { token }),

  getTopSellers: (token, limit = 5) =>
    apiCall(`/stats/top-sellers?limit=${limit}`, { token }),

  getRevenueTimeline: (token, { days, from, to } = {}) => {
    const params = new URLSearchParams();
    if (from && to) {
      params.set('from', from);
      params.set('to', to);
    } else if (days) {
      params.set('days', days);
    }
    return apiCall(`/stats/revenue-timeline?${params}`, { token });
  },

  getCategoryBreakdown: (token, { period, from, to } = {}) => {
    const params = new URLSearchParams();
    if (from && to) {
      params.set('from', from);
      params.set('to', to);
    } else if (period) {
      params.set('period', period);
    }
    return apiCall(`/stats/category-breakdown?${params}`, { token });
  },

  getSalesCountTimeline: (token, { days, from, to } = {}) => {
    const params = new URLSearchParams();
    if (from && to) {
      params.set('from', from);
      params.set('to', to);
    } else if (days) {
      params.set('days', days);
    }
    return apiCall(`/stats/sales-count-timeline?${params}`, { token });
  },

  getMyRevenue: (token, period) =>
    apiCall(`/stats/my-revenue${period ? `?period=${period}` : ''}`, { token }),

  getMyTopProducts: (token, limit = 5) =>
    apiCall(`/stats/my-top-products?limit=${limit}`, { token }),

  getEmployees: (token) => apiCall('/employees', { token }),

  createEmployee: (token, data) =>
    apiCall('/employees', { method: 'POST', body: data, token }),

  deactivateEmployee: (token, id) =>
    apiCall(`/employees/${id}/deactivate`, { method: 'PUT', token }),

  activateEmployee: (token, id) =>
    apiCall(`/employees/${id}/activate`, { method: 'PUT', token }),

  getProfile: (token) => apiCall('/profile/me', { token }),

  updateProfile: (token, data) =>
    apiCall('/profile/me', { method: 'PATCH', body: data, token }),

  changePassword: (token, data) =>
    apiCall('/profile/change-password', { method: 'POST', body: data, token }),

  getExpenses: (token, { period, from, to, category, paymentMethod, page, pageSize } = {}) => {
    const params = new URLSearchParams();
    if (from && to) {
      params.set('from', from);
      params.set('to', to);
    } else if (period) {
      params.set('period', period);
    }
    if (category) params.set('category', category);
    if (paymentMethod) params.set('paymentMethod', paymentMethod);
    if (page) params.set('page', page);
    if (pageSize) params.set('pageSize', pageSize);
    return apiCall(`/expenses?${params}`, { token });
  },

  getExpensesSummary: (token, { period, from, to } = {}) => {
    const params = new URLSearchParams();
    if (from && to) {
      params.set('from', from);
      params.set('to', to);
    } else if (period) {
      params.set('period', period);
    }
    return apiCall(`/expenses/summary?${params}`, { token });
  },

  getExpensesTimeline: (token, { days, from, to } = {}) => {
    const params = new URLSearchParams();
    if (from && to) {
      params.set('from', from);
      params.set('to', to);
    } else if (days) {
      params.set('days', days);
    }
    return apiCall(`/expenses/timeline?${params}`, { token });
  },

  getExpensesBudget: (token) => apiCall('/expenses/budget', { token }),

  setExpensesBudget: (token, monthlyBudget) =>
    apiCall('/expenses/budget', { method: 'PUT', body: { monthlyBudget }, token }),

  createExpense: (token, data) =>
    apiCall('/expenses', { method: 'POST', body: data, token }),

  deleteExpense: (token, id) =>
    apiCall(`/expenses/${id}`, { method: 'DELETE', token }),

  getRecurringExpenses: (token) => apiCall('/expenses/recurring', { token }),
  createRecurringExpense: (token, data) =>
    apiCall('/expenses/recurring', { method: 'POST', body: data, token }),
  updateRecurringExpense: (token, id, data) =>
    apiCall(`/expenses/recurring/${id}`, { method: 'PATCH', body: data, token }),
  toggleRecurringExpense: (token, id) =>
    apiCall(`/expenses/recurring/${id}/toggle`, { method: 'PUT', token }),
  deleteRecurringExpense: (token, id) =>
    apiCall(`/expenses/recurring/${id}`, { method: 'DELETE', token }),

  getCategoryBudgets: (token) => apiCall('/expenses/category-budgets', { token }),
  setCategoryBudget: (token, data) =>
    apiCall('/expenses/category-budgets', { method: 'PUT', body: data, token }),
  deleteCategoryBudget: (token, id) =>
    apiCall(`/expenses/category-budgets/${id}`, { method: 'DELETE', token }),
  
  getSuppliers: (token) => apiCall('/suppliers', { token }),

  createSupplier: (token, data) =>
    apiCall('/suppliers', { method: 'POST', body: data, token }),

  updateSupplier: (token, id, data) =>
    apiCall(`/suppliers/${id}`, { method: 'PATCH', body: data, token }),

  deleteSupplier: (token, id) =>
    apiCall(`/suppliers/${id}`, { method: 'DELETE', token }),

  getStockCard: (token, productId, { from, to } = {}) => {
    const params = new URLSearchParams({ product: productId });
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    return apiCall(`/stock/card?${params}`, { token });
  },

  getReceptionNotes: (token) => apiCall('/reception-notes', { token }),
  getReceptionNote: (token, id) => apiCall(`/reception-notes/${id}`, { token }),
  createReceptionNote: (token, data) =>
    apiCall('/reception-notes', { method: 'POST', body: data, token }),
  updateReceptionNote: (token, id, data) =>
    apiCall(`/reception-notes/${id}`, { method: 'PATCH', body: data, token }),
  deleteReceptionNote: (token, id) =>
    apiCall(`/reception-notes/${id}`, { method: 'DELETE', token }),

  getStockEntries: (token) => apiCall('/stock-entries', { token }),
  getStockEntry: (token, id) => apiCall(`/stock-entries/${id}`, { token }),
  createStockEntry: (token, data) =>
    apiCall('/stock-entries', { method: 'POST', body: data, token }),
  updateStockEntry: (token, id, data) =>
    apiCall(`/stock-entries/${id}`, { method: 'PATCH', body: data, token }),
  deleteStockEntry: (token, id) =>
    apiCall(`/stock-entries/${id}`, { method: 'DELETE', token }),

  getStockExits: (token) => apiCall('/stock-exits', { token }),
  getStockExit: (token, id) => apiCall(`/stock-exits/${id}`, { token }),
  createStockExit: (token, data) =>
    apiCall('/stock-exits', { method: 'POST', body: data, token }),
  updateStockExit: (token, id, data) =>
    apiCall(`/stock-exits/${id}`, { method: 'PATCH', body: data, token }),
  deleteStockExit: (token, id) =>
    apiCall(`/stock-exits/${id}`, { method: 'DELETE', token }),

  getDeliveryNotes: (token) => apiCall('/delivery-notes', { token }),
  getDeliveryNote: (token, id) => apiCall(`/delivery-notes/${id}`, { token }),
  createDeliveryNote: (token, data) =>
    apiCall('/delivery-notes', { method: 'POST', body: data, token }),
  updateDeliveryNote: (token, id, data) =>
    apiCall(`/delivery-notes/${id}`, { method: 'PATCH', body: data, token }),
  deleteDeliveryNote: (token, id) =>
    apiCall(`/delivery-notes/${id}`, { method: 'DELETE', token }),
};