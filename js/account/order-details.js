/**
 * order-details.js — Enhanced order management
 * Will's Tech Store Account Management System
 */

const OrderDetails = {
  /**
   * Get all orders
   * @param {string} userId - Firebase user ID
   * @returns {Array} Orders array
   */
  getAll(userId) {
    return DataManager.get(userId, 'orders', []);
  },

  /**
   * Get order by ID
   * @param {string} userId - Firebase user ID
   * @param {string} orderId - Order ID
   * @returns {Object|null} Order object
   */
  getById(userId, orderId) {
    const orders = this.getAll(userId);
    return orders.find(order => order.id === orderId) || null;
  },

  /**
   * Create new order (after checkout)
   * @param {string} userId - Firebase user ID
   * @param {Object} orderData - Order data
   * @returns {Object} Created order
   */
  create(userId, orderData) {
    const orders = this.getAll(userId);
    
    const newOrder = {
      id: this.generateId(),
      status: 'pending',
      items: orderData.items,
      total: orderData.total,
      shippingAddress: orderData.shippingAddress,
      paymentMethod: orderData.paymentMethod,
      notes: orderData.notes || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      statusHistory: [
        {
          status: 'pending',
          timestamp: new Date().toISOString(),
          note: 'Order placed'
        }
      ]
    };

    orders.unshift(newOrder); // Add to beginning
    DataManager.set(userId, 'orders', orders);
    
    showNotification('Order placed successfully!', 'success');
    return newOrder;
  },

  /**
   * Update order status
   * @param {string} userId - Firebase user ID
   * @param {string} orderId - Order ID
   * @param {string} newStatus - New status
   * @param {string} note - Status change note
   */
  updateStatus(userId, orderId, newStatus, note = '') {
    const orders = this.getAll(userId);
    const order = orders.find(o => o.id === orderId);
    
    if (!order) return false;

    order.status = newStatus;
    order.updatedAt = new Date().toISOString();
    order.statusHistory = order.statusHistory || [];
    order.statusHistory.push({
      status: newStatus,
      timestamp: new Date().toISOString(),
      note
    });

    DataManager.set(userId, 'orders', orders);
    return true;
  },

  /**
   * Cancel order (only if pending)
   * @param {string} userId - Firebase user ID
   * @param {string} orderId - Order ID
   * @param {string} reason - Cancellation reason
   */
  cancel(userId, orderId, reason = '') {
    const order = this.getById(userId, orderId);
    
    if (!order) {
      showNotification('Order not found', 'error');
      return false;
    }

    if (order.status !== 'pending') {
      showNotification('Only pending orders can be cancelled', 'error');
      return false;
    }

    const success = this.updateStatus(userId, orderId, 'cancelled', reason || 'Cancelled by user');
    
    if (success) {
      showNotification('Order cancelled successfully', 'success');
    }
    
    return success;
  },

  /**
   * Reorder (add all items to cart)
   * @param {string} userId - Firebase user ID
   * @param {string} orderId - Order ID
   */
  reorder(userId, orderId) {
    const order = this.getById(userId, orderId);
    
    if (!order || !order.items || order.items.length === 0) {
      showNotification('Cannot reorder - no items found', 'error');
      return;
    }

    // Add items to cart
    if (typeof Cart !== 'undefined') {
      order.items.forEach(item => {
        Cart.add(item, item.quantity);
      });
      showNotification('All items added to cart!', 'success');
    }
  },

  /**
   * Get order status display info
   * @param {string} status - Order status
   * @returns {Object} { label, color, icon }
   */
  getStatusInfo(status) {
    const statuses = {
      pending: { label: 'Pending', color: '#f59e0b', icon: '⏳' },
      processing: { label: 'Processing', color: '#3b82f6', icon: '📦' },
      shipped: { label: 'Shipped', color: '#8b5cf6', icon: '🚚' },
      delivered: { label: 'Delivered', color: '#10b981', icon: '✅' },
      cancelled: { label: 'Cancelled', color: '#ef4444', icon: '❌' },
      refunded: { label: 'Refunded', color: '#6b7280', icon: '↩️' }
    };
    
    return statuses[status] || { label: status, color: '#6b7280', icon: '📋' };
  },

  /**
   * Render order card
   * @param {Object} order - Order object
   * @returns {string} HTML string
   */
  renderCard(order) {
    const statusInfo = this.getStatusInfo(order.status);
    const date = new Date(order.createdAt);
    const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
    
    return `
      <div class="order-card" data-order-id="${order.id}">
        <div class="order-card-header">
          <div class="order-info">
            <strong>Order #${order.id.substring(0, 8).toUpperCase()}</strong>
            <span class="order-date">${date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
          </div>
          <span class="order-status" style="background:${statusInfo.color}20; color:${statusInfo.color}; border:1px solid ${statusInfo.color}40;">
            ${statusInfo.icon} ${statusInfo.label}
          </span>
        </div>
        
        <div class="order-items-preview">
          ${order.items.slice(0, 3).map(item => `
            <div class="order-item-mini">
              <img src="${item.image || 'IMAGES/logo2.png'}" alt="${this.escapeHtml(item.name)}" onerror="this.src='IMAGES/logo2.png'">
              <span>${this.escapeHtml(item.name)} × ${item.quantity}</span>
            </div>
          `).join('')}
          ${order.items.length > 3 ? `<span class="order-more">+${order.items.length - 3} more</span>` : ''}
        </div>
        
        <div class="order-card-footer">
          <div class="order-meta">
            <span>${itemCount} item${itemCount > 1 ? 's' : ''}</span>
            <strong class="order-total">${formatPrice(order.total)}</strong>
          </div>
          <div class="order-actions">
            <button class="btn btn-sm btn-secondary view-order-btn" data-id="${order.id}">View Details</button>
            ${order.status === 'pending' ? `<button class="btn btn-sm btn-danger cancel-order-btn" data-id="${order.id}">Cancel</button>` : ''}
            <button class="btn btn-sm btn-link reorder-btn" data-id="${order.id}">Reorder</button>
          </div>
        </div>
      </div>
    `;
  },

  /**
   * Render detailed order view
   * @param {Object} order - Order object
   * @returns {string} HTML string
   */
  renderDetails(order) {
    const statusInfo = this.getStatusInfo(order.status);
    const date = new Date(order.createdAt);
    
    return `
      <div class="order-details">
        <div class="order-details-header">
          <h3>Order #${order.id.substring(0, 8).toUpperCase()}</h3>
          <span class="order-status-badge" style="background:${statusInfo.color}; color:white;">
            ${statusInfo.icon} ${statusInfo.label}
          </span>
        </div>
        
        <div class="order-details-grid">
          <div class="order-details-section">
            <h4>Order Information</h4>
            <p><strong>Date:</strong> ${date.toLocaleString()}</p>
            <p><strong>Status:</strong> ${statusInfo.label}</p>
            <p><strong>Items:</strong> ${order.items.length}</p>
          </div>
          
          ${order.shippingAddress ? `
            <div class="order-details-section">
              <h4>Shipping Address</h4>
              <p>${this.escapeHtml(order.shippingAddress.name)}</p>
              <p>${this.escapeHtml(order.shippingAddress.street)}</p>
              <p>${this.escapeHtml(order.shippingAddress.city)}, ${this.escapeHtml(order.shippingAddress.state || '')} ${this.escapeHtml(order.shippingAddress.postalCode || '')}</p>
              <p>${this.escapeHtml(order.shippingAddress.country)}</p>
              ${order.shippingAddress.phone ? `<p>📱 ${this.escapeHtml(order.shippingAddress.phone)}</p>` : ''}
            </div>
          ` : ''}
          
          ${order.paymentMethod ? `
            <div class="order-details-section">
              <h4>Payment Method</h4>
              <p>${this.escapeHtml(order.paymentMethod.type)} ${order.paymentMethod.last4 ? '••••' + order.paymentMethod.last4 : ''}</p>
            </div>
          ` : ''}
        </div>
        
        <div class="order-details-items">
          <h4>Order Items</h4>
          <div class="order-items-list">
            ${order.items.map(item => `
              <div class="order-item-row">
                <img src="${item.image || 'IMAGES/logo2.png'}" alt="${this.escapeHtml(item.name)}" class="order-item-img" onerror="this.src='IMAGES/logo2.png'">
                <div class="order-item-info">
                  <strong>${this.escapeHtml(item.name)}</strong>
                  <span class="order-item-qty">Qty: ${item.quantity}</span>
                  ${item.variant ? `<span class="order-item-variant">${this.escapeHtml(item.variant)}</span>` : ''}
                </div>
                <div class="order-item-price">
                  <strong>${formatPrice(item.price * item.quantity)}</strong>
                  ${item.quantity > 1 ? `<span>${formatPrice(item.price)} each</span>` : ''}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
        
        <div class="order-details-summary">
          <div class="summary-row">
            <span>Subtotal</span>
            <strong>${formatPrice(order.total)}</strong>
          </div>
          <div class="summary-row">
            <span>Shipping</span>
            <strong>Free</strong>
          </div>
          <div class="summary-row total">
            <span>Total</span>
            <strong>${formatPrice(order.total)}</strong>
          </div>
        </div>
        
        ${order.notes ? `
          <div class="order-details-notes">
            <h4>Order Notes</h4>
            <p>${this.escapeHtml(order.notes)}</p>
          </div>
        ` : ''}
        
        <div class="order-details-actions">
          ${order.status === 'pending' ? `<button class="btn btn-danger cancel-order-btn" data-id="${order.id}">Cancel Order</button>` : ''}
          <button class="btn btn-secondary reorder-btn" data-id="${order.id}">Reorder All Items</button>
          <button class="btn btn-link download-invoice-btn" data-id="${order.id}">Download Invoice</button>
        </div>
      </div>
    `;
  },

  /**
   * Generate unique ID
   * @returns {string}
   */
  generateId() {
    return `order_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  },

  /**
   * Escape HTML
   * @param {string} text - Text to escape
   * @returns {string}
   */
  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text || '';
    return div.innerHTML;
  }
};

// Expose to global scope
window.OrderDetails = OrderDetails;

export default OrderDetails;
