/**
 * wishlist-manager.js — Enhanced wishlist functionality
 * Will's Tech Store Account Management System
 */

const WishlistManager = {
  /**
   * Get all wishlist items
   * @param {string} userId - Firebase user ID
   * @returns {Array} Wishlist items (product IDs)
   */
  getAll(userId) {
    return DataManager.get(userId, 'wishlist', []);
  },

  /**
   * Check if product is in wishlist
   * @param {string} userId - Firebase user ID
   * @param {string} productId - Product ID
   * @returns {boolean}
   */
  isInWishlist(userId, productId) {
    const wishlist = this.getAll(userId);
    return wishlist.includes(productId);
  },

  /**
   * Add product to wishlist
   * @param {string} userId - Firebase user ID
   * @param {string} productId - Product ID
   * @returns {boolean} Success status
   */
  add(userId, productId) {
    const wishlist = this.getAll(userId);
    
    if (wishlist.includes(productId)) {
      showNotification('Already in wishlist', 'info');
      return false;
    }

    wishlist.push(productId);
    DataManager.set(userId, 'wishlist', wishlist);
    
    showNotification('Added to wishlist!', 'success');
    return true;
  },

  /**
   * Remove product from wishlist
   * @param {string} userId - Firebase user ID
   * @param {string} productId - Product ID
   * @returns {boolean} Success status
   */
  remove(userId, productId) {
    const success = DataManager.removeFrom(userId, 'wishlist', productId);
    
    if (success) {
      showNotification('Removed from wishlist', 'success');
    }
    
    return success;
  },

  /**
   * Toggle product in wishlist
   * @param {string} userId - Firebase user ID
   * @param {string} productId - Product ID
   * @returns {boolean} New state (true = added, false = removed)
   */
  toggle(userId, productId) {
    if (this.isInWishlist(userId, productId)) {
      this.remove(userId, productId);
      return false;
    } else {
      this.add(userId, productId);
      return true;
    }
  },

  /**
   * Move item to cart
   * @param {string} userId - Firebase user ID
   * @param {string} productId - Product ID
   */
  moveToCart(userId, productId) {
    if (typeof Products === 'undefined' || typeof Cart === 'undefined') {
      showNotification('Unable to add to cart', 'error');
      return;
    }

    const product = Products.getProductById(productId);
    if (!product) {
      showNotification('Product not found', 'error');
      return;
    }

    Cart.add(product, 1);
    this.remove(userId, productId);
    
    showNotification('Moved to cart!', 'success');
  },

  /**
   * Clear entire wishlist
   * @param {string} userId - Firebase user ID
   */
  clear(userId) {
    if (!confirm('Are you sure you want to clear your entire wishlist?')) {
      return;
    }

    DataManager.set(userId, 'wishlist', []);
    showNotification('Wishlist cleared', 'success');
  },

  /**
   * Get wishlist count
   * @param {string} userId - Firebase user ID
   * @returns {number}
   */
  getCount(userId) {
    return this.getAll(userId).length;
  },

  /**
   * Render wishlist product card
   * @param {Object} product - Product object
   * @param {string} userId - Firebase user ID
   * @returns {string} HTML string
   */
  renderProductCard(product, userId) {
    if (!product) return '';

    const inWishlist = this.isInWishlist(userId, product.id);
    const heartIcon = inWishlist ? '❤️' : '🤍';
    
    return `
      <div class="product-card wishlist-card" data-product-id="${product.id}">
        <div class="product-image-container">
          <img src="${product.image || product.images?.[0] || 'IMAGES/logo2.png'}" 
               alt="${this.escapeHtml(product.name)}" 
               class="product-image"
               onerror="this.src='IMAGES/logo2.png'">
          <button class="wishlist-remove-btn" data-product-id="${product.id}" aria-label="Remove from wishlist">
            ${heartIcon}
          </button>
        </div>
        <div class="product-info">
          <div class="product-category">${this.escapeHtml(product.category || 'Product')}</div>
          <h3 class="product-name">${this.escapeHtml(product.name)}</h3>
          <div class="product-rating">
            ${this.renderStars(product.rating || 0)}
            <span>(${product.reviews || 0})</span>
          </div>
          <div class="product-price">
            ${product.salePrice ? `
              <span class="price-current">${formatPrice(product.salePrice)}</span>
              <span class="price-original">${formatPrice(product.price)}</span>
              <span class="price-save">-${Math.round((1 - product.salePrice / product.price) * 100)}%</span>
            ` : `
              <span class="price-current">${formatPrice(product.price)}</span>
            `}
          </div>
          <div class="wishlist-actions">
            <button class="btn btn-primary btn-sm move-to-cart-btn" data-product-id="${product.id}">
              Move to Cart
            </button>
            ${product.stock === 0 ? '<span class="badge badge-danger">Out of Stock</span>' : ''}
          </div>
        </div>
      </div>
    `;
  },

  /**
   * Render star rating
   * @param {number} rating - Rating (0-5)
   * @returns {string} HTML string
   */
  renderStars(rating) {
    const fullStars = Math.floor(rating);
    const hasHalf = rating % 1 >= 0.5;
    const emptyStars = 5 - fullStars - (hasHalf ? 1 : 0);
    
    let stars = '';
    for (let i = 0; i < fullStars; i++) stars += '★';
    if (hasHalf) stars += '½';
    for (let i = 0; i < emptyStars; i++) stars += '☆';
    
    return `<span class="stars">${stars}</span>`;
  },

  /**
   * Generate shareable wishlist link
   * @param {string} userId - Firebase user ID
   * @returns {string} Shareable URL
   */
  generateShareLink(userId) {
    // For now, return a simple encoded URL
    // In production, this could create a public wishlist page
    const wishlist = this.getAll(userId);
    const encoded = btoa(JSON.stringify(wishlist));
    return `${window.location.origin}/pages/shared-wishlist.html?data=${encoded}`;
  },

  /**
   * Share wishlist (copy link to clipboard)
   * @param {string} userId - Firebase user ID
   */
  share(userId) {
    const link = this.generateShareLink(userId);
    
    if (navigator.clipboard) {
      navigator.clipboard.writeText(link).then(() => {
        showNotification('Wishlist link copied to clipboard!', 'success');
      }).catch(() => {
        this.showShareModal(link);
      });
    } else {
      this.showShareModal(link);
    }
  },

  /**
   * Show share modal with link
   * @param {string} link - Shareable link
   */
  showShareModal(link) {
    const modal = document.createElement('div');
    modal.className = 'modal-overlay';
    modal.innerHTML = `
      <div class="modal-container modal-sm">
        <button class="modal-close" aria-label="Close">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
        <h3 class="modal-title">Share Your Wishlist</h3>
        <p class="modal-message">Copy this link to share your wishlist with friends and family:</p>
        <div class="share-link-container">
          <input type="text" value="${link}" readonly class="share-link-input">
          <button class="btn btn-primary copy-link-btn">Copy</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);
    setTimeout(() => modal.classList.add('active'), 10);

    const closeHandler = () => {
      modal.classList.remove('active');
      setTimeout(() => modal.remove(), 300);
    };

    modal.querySelector('.modal-close').addEventListener('click', closeHandler);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeHandler();
    });

    modal.querySelector('.copy-link-btn').addEventListener('click', () => {
      const input = modal.querySelector('.share-link-input');
      input.select();
      document.execCommand('copy');
      showNotification('Link copied!', 'success');
      closeHandler();
    });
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
window.WishlistManager = WishlistManager;

export default WishlistManager;
