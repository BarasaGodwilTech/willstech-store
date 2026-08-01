/**
 * products.js — Product loading, rendering, and filtering
 * Depends on: utils.js (formatPrice, createElement), cart.js (Cart)
 */

const Products = {
  /** @type {Array} All products loaded from site-config.json */
  allProducts: [],

  // ─────────────────────────────────────────────
  // Initialise
  // ─────────────────────────────────────────────

  /**
   * Fetch site-config.json, store products, and render featured
   * products on the homepage if the container exists.
   */
  async init() {
    try {
      this.allProducts = await this.loadProducts();
    } catch (e) {
      console.error('[Products] Failed to load products:', e);
      return;
    }

    // Homepage: render featured products
    const featuredContainer = document.getElementById('featured-products');
    if (featuredContainer) {
      this.renderFeatured(featuredContainer);
    }

    // Shop page: only render if there's no filter controller (app.js handles shop rendering)
    const shopGrid = document.getElementById('shop-products-grid');
    if (shopGrid && !featuredContainer) {
      // Don't render here — app.js initShopFilters will handle it
    }

    // Initialise lazy loading for any newly added images
    if (typeof lazyLoadImages === 'function') lazyLoadImages();
  },

  // ─────────────────────────────────────────────
  // Data loading
  // ─────────────────────────────────────────────

  /**
   * Fetch and parse data/site-config.json.
   * Resolves the path relative to the site root.
   * @returns {Promise<Array>} Array of product objects
   */
  async loadProducts() {
    // Determine correct path — works from any sub-directory depth
    const path = window.location.pathname;
    let basePath;
    if (path.includes('/pages/')) {
      basePath = '../data/site-config.json';
    } else {
      basePath = 'data/site-config.json';
    }

    const res = await fetch(basePath);
    if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${basePath}`);

    const data = await res.json();
    return Array.isArray(data.products) ? data.products : [];
  },

  // ─────────────────────────────────────────────
  // Rendering
  // ─────────────────────────────────────────────

  /**
   * Build a single product card element.
   * @param {Object} product
   * @returns {HTMLElement}
   */
  _buildCard(product) {
    const isDiscounted = product.originalPrice &&
      Number(product.originalPrice) > Number(product.price);

    // Determine badge label
    const badgeLabel = Array.isArray(product.badges) && product.badges.length
      ? product.badges[0]
      : (isDiscounted ? 'sale' : 'new');

    const badgeClass = badgeLabel === 'bestseller' ? 'badge-bestseller'
                     : badgeLabel === 'sale'        ? 'badge-sale'
                     : 'badge-new';

    const badgeText = badgeLabel === 'bestseller' ? 'Best Seller'
                    : badgeLabel === 'sale'        ? 'Sale'
                    : 'New';

    // Discount percentage for top-right badge
    const discountPercent = isDiscounted
      ? Math.round((1 - Number(product.price) / Number(product.originalPrice)) * 100)
      : 0;

    const discountBadgeHTML = discountPercent > 0
      ? `<span class="discount-badge">-${discountPercent}%</span>`
      : '';

    // Use first image; lazy-load remainder
    const imgSrc = Array.isArray(product.images) && product.images.length
      ? product.images[0]
      : '';

    const originalPriceHTML = isDiscounted
      ? `<span class="original-price">${formatPrice(product.originalPrice)}</span>`
      : '';

    const stockBadge = product.stock === 'limited'
      ? '<span class="stock-badge stock-limited">Limited Stock</span>'
      : product.stock === 'pre-order'
        ? '<span class="stock-badge stock-preorder">Pre-Order</span>'
        : '';

    // Star rating
    const rating = product.rating || 0;
    const reviewCount = product.reviewCount || 0;
    const starsHTML = generateCardStars(rating);

    // Category label
    const categoryLabel = product.category
      ? `<span class="product-category">${product.category}</span>`
      : '';

    // Determine correct link prefix based on current page location
    const pagePath = window.location.pathname;
    const productLink = pagePath.includes('/pages/')
      ? `product.html?id=${product.id}`
      : `pages/product.html?id=${product.id}`;
    const imgFallback = pagePath.includes('/pages/')
      ? '../IMAGES/logo2.png'
      : 'IMAGES/logo2.png';

    const card = createElement('div', 'product-card');
    card.setAttribute('data-id', product.id);
    card.setAttribute('data-category', product.category || '');

    card.innerHTML = `
      <div class="product-image">
        <a href="${productLink}" aria-label="View ${product.name}">
          <img
            src="${imgSrc}"
            alt="${product.name}"
            loading="lazy"
            onerror="this.src='${imgFallback}'"
          >
        </a>
        <span class="product-badge ${badgeClass}">${badgeText}</span>
        ${discountBadgeHTML}
        ${stockBadge}
        <button class="wishlist-btn" data-product-id="${product.id}" aria-label="Add to wishlist">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
          </svg>
        </button>
      </div>
      <div class="product-info">
        ${categoryLabel}
        <h3 class="product-name">
          <a href="${productLink}">${product.name}</a>
        </h3>
        <div class="product-card-rating">
          <div class="stars">${starsHTML}</div>
          ${reviewCount > 0 ? `<span class="review-count">(${reviewCount})</span>` : ''}
        </div>
        <div class="product-price">
          <span class="current-price">${formatPrice(product.price)}</span>
          ${originalPriceHTML}
        </div>
        <button
          class="btn-primary add-to-cart-btn"
          data-id="${product.id}"
          aria-label="Add ${product.name} to cart"
        >Shop Now</button>
      </div>
    `;

    return card;
  },

  /**
   * Render the first 4 active (and featured) products into a container.
   * @param {HTMLElement} container  Target DOM element
   */
  renderFeatured(container) {
    const featured = this.allProducts
      .filter(p => p.status === 'active' && p.featured)
      .slice(0, 4);

    if (!featured.length) {
      container.innerHTML = '<p class="no-products">No featured products available.</p>';
      return;
    }

    container.innerHTML = '';
    featured.forEach(product => container.appendChild(this._buildCard(product)));
  },

  /**
   * Render all active products into a container, with optional filters.
   * @param {HTMLElement} container
   * @param {{category?: string, badge?: string, query?: string}} [filters]
   */
  renderAll(container, filters = {}) {
    let products = this.allProducts.filter(p => p.status === 'active');

    if (filters.category && filters.category !== 'all') {
      products = this.filterByCategory(filters.category, products);
    }

    if (filters.badge) {
      products = products.filter(p =>
        Array.isArray(p.badges) && p.badges.includes(filters.badge)
      );
    }

    if (filters.query) {
      const q = filters.query.toLowerCase();
      products = products.filter(p =>
        p.name.toLowerCase().includes(q) ||
        (p.category && p.category.toLowerCase().includes(q))
      );
    }

    if (!products.length) {
      container.innerHTML = '<p class="no-products">No products found.</p>';
      return;
    }

    container.innerHTML = '';
    products.forEach(product => container.appendChild(this._buildCard(product)));

    if (typeof lazyLoadImages === 'function') lazyLoadImages();
  },

  // ─────────────────────────────────────────────
  // Lookup & filter helpers
  // ─────────────────────────────────────────────

  /**
   * Find a single product by ID.
   * @param {number|string} id
   * @returns {Object|undefined}
   */
  getProductById(id) {
    return this.allProducts.find(p => String(p.id) === String(id));
  },

  /**
   * Return products filtered by category.
   * @param {string} category
   * @param {Array} [source]  Defaults to allProducts
   * @returns {Array}
   */
  filterByCategory(category, source) {
    const pool = source || this.allProducts;
    return pool.filter(p =>
      p.category && p.category.toLowerCase() === category.toLowerCase()
    );
  },

  // ─────────────────────────────────────────────
  // Cart integration
  // ─────────────────────────────────────────────

  /**
   * Look up a product and add it to the Cart.
   * @param {number|string} productId
   */
  handleAddToCart(productId) {
    const product = this.getProductById(productId);
    if (!product) {
      showNotification('Product not found.', 'error');
      return;
    }
    Cart.addItem(product);
  }
};

// ─────────────────────────────────────────────
// Event delegation — add-to-cart buttons
// ─────────────────────────────────────────────

document.addEventListener('click', (e) => {
  const btn = e.target.closest('.add-to-cart-btn');
  if (btn) {
    const id = btn.dataset.id;
    if (id) Products.handleAddToCart(id);
  }
});

// ─────────────────────────────────────────────
// Star rating helper for product cards
// ─────────────────────────────────────────────
function generateCardStars(rating) {
  let html = '';
  const starFull = '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
  const starHalf = '<svg viewBox="0 0 24 24" fill="currentColor" opacity="0.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
  const starEmpty = '<svg viewBox="0 0 24 24" fill="currentColor" class="empty"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';

  for (let i = 1; i <= 5; i++) {
    if (i <= Math.floor(rating)) {
      html += starFull;
    } else if (i - rating < 1 && i - rating > 0) {
      html += starHalf;
    } else {
      html += starEmpty;
    }
  }
  return html;
}

// Expose globally
window.Products = Products;
