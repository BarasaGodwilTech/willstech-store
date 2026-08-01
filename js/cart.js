/**
 * cart.js — Shopping cart with localStorage persistence
 * Depends on: utils.js (formatPrice, showNotification)
 */

const Cart = {
  /** @type {Array<{productId: number|string, name: string, price: number, image: string, quantity: number}>} */
  items: [],
  
  /** @type {string|null} User ID for namespaced storage */
  userId: null,

  // ─────────────────────────────────────────────
  // Initialise
  // ─────────────────────────────────────────────

  /**
   * Load persisted cart from localStorage and refresh the badge.
   */
  init() {
    this.load();
    this.updateBadge();
  },

  /**
   * Set user ID for namespaced storage
   * @param {string} userId - Firebase user ID
   */
  setUserId(userId) {
    const oldUserId = this.userId;
    this.userId = userId;
    
    // If user changed, migrate or reload cart
    if (oldUserId !== userId) {
      this.load();
      this.updateBadge();
    }
  },

  /**
   * Get localStorage key for cart
   * @returns {string}
   * @private
   */
  _getStorageKey() {
    return this.userId ? `willstech-cart-${this.userId}` : 'willstech-cart';
  },

  // ─────────────────────────────────────────────
  // Getters
  // ─────────────────────────────────────────────

  /** @returns {Array} Current cart items */
  getItems() {
    return this.items;
  },

  /**
   * Calculate the total price of all items in the cart.
   * @returns {number}
   */
  getTotal() {
    return this.items.reduce((sum, item) => sum + (Number(item.price) * item.quantity), 0);
  },

  /**
   * Get the total number of individual units across all cart lines.
   * @returns {number}
   */
  getItemCount() {
    return this.items.reduce((sum, item) => sum + item.quantity, 0);
  },

  // ─────────────────────────────────────────────
  // Mutations
  // ─────────────────────────────────────────────

  /**
   * Add a product to the cart (or increment quantity if it already exists).
   * @param {{id: number|string, name: string, price: number|string, images: string[]}} product
   */
  addItem(product) {
    const id = String(product.id);
    const existing = this.items.find(item => String(item.productId) === id);

    if (existing) {
      existing.quantity += 1;
    } else {
      this.items.push({
        productId: id,
        name:      product.name,
        price:     Number(product.price),
        image:     Array.isArray(product.images) ? product.images[0] : (product.image || ''),
        quantity:  1
      });
    }

    this.save();
    this.updateBadge();
    showNotification(`"${product.name}" added to cart!`, 'success');
    this._dispatchUpdateEvent();
  },

  /**
   * Remove an item from the cart by product ID.
   * @param {number|string} productId
   */
  removeItem(productId) {
    const id = String(productId);
    this.items = this.items.filter(item => String(item.productId) !== id);
    this.save();
    this.updateBadge();
    this._dispatchUpdateEvent();
  },

  /**
   * Update the quantity of a cart item. Minimum quantity is 1.
   * @param {number|string} productId
   * @param {number} quantity
   */
  updateQuantity(productId, quantity) {
    const id = String(productId);
    const item = this.items.find(item => String(item.productId) === id);
    if (item) {
      item.quantity = Math.max(1, Number(quantity));
      this.save();
      this.updateBadge();
      this._dispatchUpdateEvent();
    }
  },

  /**
   * Empty the entire cart.
   */
  clear() {
    this.items = [];
    this.save();
    this.updateBadge();
    this._dispatchUpdateEvent();
  },

  /**
   * Dispatch a custom event to notify that cart was updated
   */
  _dispatchUpdateEvent() {
    const event = new CustomEvent('cart-updated', {
      bubbles: true,
      detail: { items: this.items, total: this.getTotal() }
    });
    document.dispatchEvent(event);
  },

  // ─────────────────────────────────────────────
  // Badge
  // ─────────────────────────────────────────────

  /**
   * Update all .cart-badge elements with the current item count.
   * Hides the badge when the cart is empty.
   */
  updateBadge() {
    const count = this.getItemCount();
    document.querySelectorAll('.cart-badge').forEach(badge => {
      badge.textContent = count;
      badge.style.display = count > 0 ? '' : 'none';
    });
  },

  // ─────────────────────────────────────────────
  // Persistence
  // ─────────────────────────────────────────────

  /**
   * Persist cart to localStorage.
   */
  save() {
    try {
      localStorage.setItem(this._getStorageKey(), JSON.stringify(this.items));
    } catch (e) {
      console.warn('[Cart] Could not save to localStorage:', e);
    }
  },

  /**
   * Load cart from localStorage. Falls back to empty array on error.
   */
  load() {
    try {
      const stored = localStorage.getItem(this._getStorageKey());
      this.items = stored ? JSON.parse(stored) : [];
    } catch (e) {
      console.warn('[Cart] Could not load from localStorage:', e);
      this.items = [];
    }
  },

  // ─────────────────────────────────────────────
  // Rendering helpers
  // ─────────────────────────────────────────────

  /**
   * Render cart items into a given container element.
   * Useful for a cart page or dropdown.
   * @param {HTMLElement} container
   */
  renderItems(container) {
    if (!container) return;

    if (this.items.length === 0) {
      container.innerHTML = '<p class="cart-empty">Your cart is empty.</p>';
      return;
    }

    container.innerHTML = this.items.map(item => `
      <div class="cart-item" data-id="${item.productId}">
        <img src="${item.image}" alt="${item.name}" class="cart-item-image" loading="lazy">
        <div class="cart-item-info">
          <p class="cart-item-name">${item.name}</p>
          <p class="cart-item-price">${formatPrice(item.price)}</p>
          <div class="cart-item-qty">
            <button class="qty-btn qty-decrease" data-id="${item.productId}" aria-label="Decrease quantity">−</button>
            <span class="qty-value">${item.quantity}</span>
            <button class="qty-btn qty-increase" data-id="${item.productId}" aria-label="Increase quantity">+</button>
          </div>
        </div>
        <button class="cart-item-remove" data-id="${item.productId}" aria-label="Remove item">✕</button>
      </div>
    `).join('');

    // Total row
    const totalEl = document.createElement('div');
    totalEl.className = 'cart-total-row';
    totalEl.innerHTML = `
      <strong>Total:</strong>
      <strong class="cart-grand-total">${formatPrice(this.getTotal())}</strong>
    `;
    container.appendChild(totalEl);

    // Bind quantity & remove controls
    container.querySelectorAll('.qty-decrease').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = this.items.find(i => String(i.productId) === String(btn.dataset.id));
        if (item) this.updateQuantity(btn.dataset.id, item.quantity - 1);
        this.renderItems(container);
      });
    });

    container.querySelectorAll('.qty-increase').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = this.items.find(i => String(i.productId) === String(btn.dataset.id));
        if (item) this.updateQuantity(btn.dataset.id, item.quantity + 1);
        this.renderItems(container);
      });
    });

    container.querySelectorAll('.cart-item-remove').forEach(btn => {
      btn.addEventListener('click', () => {
        this.removeItem(btn.dataset.id);
        this.renderItems(container);
        showNotification('Item removed from cart.', 'info');
      });
    });
  }
};

// Expose globally
window.Cart = Cart;
