/**
 * app.js — Main application initialization
 * Will's Tech Store
 * Depends on: utils.js, cart.js, products.js, search.js
 */

(function () {
  'use strict';

  // ─────────────────────────────────────────────
  // Header scroll effect
  // ─────────────────────────────────────────────
  function initHeaderScroll() {
    const header = document.getElementById('main-header');
    if (!header) return;

    const onScroll = () => {
      header.classList.toggle('scrolled', window.scrollY > 20);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // ─────────────────────────────────────────────
  // Mobile menu toggle
  // ─────────────────────────────────────────────
  function initMobileMenu() {
    const btn = document.getElementById('mobile-menu-btn');
    const nav = document.getElementById('mobile-nav');
    if (!btn || !nav) return;

    const hamburger = document.getElementById('hamburger-icon');
    const closeIcon = document.getElementById('close-icon');

    btn.addEventListener('click', () => {
      const isOpen = nav.classList.toggle('open');
      btn.classList.toggle('open', isOpen);
      btn.setAttribute('aria-expanded', isOpen);
      nav.setAttribute('aria-hidden', !isOpen);

      if (hamburger && closeIcon) {
        hamburger.style.display = isOpen ? 'none' : '';
        closeIcon.style.display = isOpen ? '' : 'none';
      }

      document.body.style.overflow = isOpen ? 'hidden' : '';
    });

    nav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        nav.classList.remove('open');
        btn.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
        nav.setAttribute('aria-hidden', 'true');
        if (hamburger && closeIcon) {
          hamburger.style.display = '';
          closeIcon.style.display = 'none';
        }
        document.body.style.overflow = '';
      });
    });
  }

  // ─────────────────────────────────────────────
  // Active nav link highlighting
  // ─────────────────────────────────────────────
  function initActiveNav() {
    const path = window.location.pathname;
    let page = path.split('/').pop() || 'index.html';
    page = page.split('?')[0].split('#')[0];
    
    const searchParams = new URLSearchParams(window.location.search);
    const currentFilter = searchParams.get('filter');

    document.querySelectorAll('.nav-menu a, .mobile-nav a').forEach(link => {
      const href = link.getAttribute('href');
      if (!href) return;
      
      // Split href into path and query
      const [hrefPath, hrefQuery] = href.split('?');
      let hrefParts = hrefPath.split('/');
      let hrefPage = hrefParts.pop() || 'index.html';
      if (hrefPage === '') hrefPage = 'index.html';
      
      const hrefSearchParams = new URLSearchParams(hrefQuery || '');
      const hrefFilter = hrefSearchParams.get('filter');
      
      // Remove active class first
      link.classList.remove('active');
      
      let isActive = false;
      if (page === 'index.html') {
        isActive = (href === '/' || hrefPage === 'index.html');
      } else if (hrefPage === page) {
        if (currentFilter) {
          // If there's a filter, only match the exact filter
          isActive = (hrefFilter === currentFilter);
        } else {
          // If no filter, only match links without filters
          isActive = !hrefFilter;
        }
      }
      
      if (isActive) {
        link.classList.add('active');
      }
    });
  }

  // ─────────────────────────────────────────────
  // Newsletter form
  // ─────────────────────────────────────────────
  function initNewsletter() {
    const form = document.getElementById('newsletter-form');
    if (!form) return;

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const emailInput = document.getElementById('newsletter-email');
      const successMsg = document.getElementById('newsletter-success');
      const email = emailInput ? emailInput.value.trim() : '';

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showNotification('Please enter a valid email address.', 'error');
        return;
      }

      form.classList.add('success');
      form.style.display = 'none';
      if (successMsg) successMsg.style.display = 'flex';
      showNotification('Thanks for subscribing!', 'success');
    });
  }

  // ─────────────────────────────────────────────
  // Scroll animations
  // ─────────────────────────────────────────────
  function initScrollAnimations() {
    if (!('IntersectionObserver' in window)) return;

    const targets = document.querySelectorAll(
      '.featured-section, .promo-banner, .category-section, .newsletter-section, .trust-bar, .trending-section, .recently-viewed-section, .related-section, .recommendations-section'
    );

    targets.forEach(el => {
      if (el.dataset.animated) return;
      el.dataset.animated = '1';
      el.style.opacity = '0';
      el.style.transform = 'translateY(24px)';
      el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    });

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });

    targets.forEach(el => observer.observe(el));
  }

  // ─────────────────────────────────────────────
  // Back to Top button
  // ─────────────────────────────────────────────
  function initBackToTop() {
    let btn = document.getElementById('back-to-top');
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'back-to-top';
      btn.className = 'back-to-top-btn';
      btn.setAttribute('aria-label', 'Back to top');
      btn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="18 15 12 9 6 15"/></svg>';
      document.body.appendChild(btn);
    }

    btn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    window.addEventListener('scroll', () => {
      btn.classList.toggle('visible', window.scrollY > 400);
    }, { passive: true });
  }

  // ─────────────────────────────────────────────
  // Scroll progress bar
  // ─────────────────────────────────────────────
  function initScrollProgress() {
    let bar = document.getElementById('scroll-progress');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'scroll-progress';
      bar.className = 'scroll-progress-bar';
      document.body.appendChild(bar);
    }

    window.addEventListener('scroll', () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const pct = h > 0 ? (window.scrollY / h) * 100 : 0;
      bar.style.width = pct + '%';
    }, { passive: true });
  }

  // ─────────────────────────────────────────────
  // Horizontal Carousel Renderer (uses ProductSlider DOM structure)
  // ─────────────────────────────────────────────
  function renderCarousel(container, products, sectionSelector) {
    try {
      if (!container || !products.length) {
        if (sectionSelector) container.closest(sectionSelector)?.style.setProperty('display', 'none');
        return;
      }

      const section = sectionSelector ? container.closest(sectionSelector) : null;
      if (section) section.style.removeProperty('display');

      // Build slider HTML (same structure as ProductSlider for shared CSS)
      container.innerHTML = '';

      const wrapper = document.createElement('div');
      wrapper.className = 'product-slider-wrapper';

      // Left arrow (overlaid on card edge)
      const prevBtn = document.createElement('button');
      prevBtn.className = 'slider-arrow slider-arrow-left';
      prevBtn.setAttribute('aria-label', 'Previous set');
      prevBtn.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg>`;

      // Right arrow (overlaid on card edge)
      const nextBtn = document.createElement('button');
      nextBtn.className = 'slider-arrow slider-arrow-right';
      nextBtn.setAttribute('aria-label', 'Next set');
      nextBtn.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>`;

      // Track
      const track = document.createElement('div');
      track.className = 'slider-track';

      // Add product cards
      products.forEach(p => {
        const card = Products._buildCard(p);
        card.classList.add('slider-card');
        track.appendChild(card);
      });

      // Assemble
      wrapper.appendChild(track);
      wrapper.appendChild(prevBtn);
      wrapper.appendChild(nextBtn);
      container.appendChild(wrapper);

      // Ensure section has a .slider-section-header wrapping the h2
      if (section) {
        let header = section.querySelector('.slider-section-header');
        if (!header) {
          const h2 = section.querySelector('h2');
          if (h2) {
            header = document.createElement('div');
            header.className = 'slider-section-header';
            h2.parentNode.insertBefore(header, h2);
            header.appendChild(h2);
          }
        }
      }

      // Add "View All" button in section header if 18+ products
      if (section && products.length >= 18) {
        const header = section.querySelector('.slider-section-header');
        if (header && !header.querySelector('.slider-view-all-btn')) {
          const viewAllLink = document.createElement('a');
          viewAllLink.className = 'slider-view-all-btn';
          viewAllLink.href = 'pages/shop.html';
          viewAllLink.textContent = 'View All';
          header.appendChild(viewAllLink);
        }
      }

      // Scroll by 6 cards (desktop) or 2 cards (mobile)
      const getScrollAmount = () => {
        const cards = track.querySelectorAll('.slider-card');
        if (!cards.length) return 300;
        const style = getComputedStyle(track);
        const gap = parseFloat(style.columnGap) || parseFloat(style.gap) || 16;
        const isMobile = window.innerWidth <= 768;
        const count = isMobile ? 2 : 6;

        let totalWidth = 0;
        for (let i = 0; i < Math.min(count, cards.length); i++) {
          totalWidth += cards[i].offsetWidth;
        }
        totalWidth += gap * Math.min(count, Math.max(cards.length - 1, 0));
        return totalWidth;
      };

      prevBtn.addEventListener('click', () => {
        track.scrollBy({ left: -getScrollAmount(), behavior: 'smooth' });
      });
      nextBtn.addEventListener('click', () => {
        track.scrollBy({ left: getScrollAmount(), behavior: 'smooth' });
      });

      // Disable arrows at scroll boundaries
      const updateArrows = () => {
        const { scrollLeft, scrollWidth, clientWidth } = track;
        const atStart = scrollLeft <= 2;
        const atEnd = scrollLeft + clientWidth >= scrollWidth - 2;
        prevBtn.classList.toggle('slider-arrow-disabled', atStart);
        nextBtn.classList.toggle('slider-arrow-disabled', atEnd);
      };

      track.addEventListener('scroll', updateArrows, { passive: true });
      requestAnimationFrame(updateArrows);

      let resizeTimer;
      window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(updateArrows, 100);
      });
    } catch (e) {
      console.error('[Carousel] Error rendering carousel:', e);
      if (sectionSelector) container.closest(sectionSelector)?.style.setProperty('display', 'none');
    }
  }

  // ─────────────────────────────────────────────
  // Recently Viewed Products (localStorage)
  // ─────────────────────────────────────────────
  const RECENT_KEY = 'willstech-recently-viewed';
  const MAX_RECENT = 24;

  function getRecentlyViewed() {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  }

  function addRecentlyViewed(productId) {
    try {
      let recent = getRecentlyViewed().filter(id => String(id) !== String(productId));
      recent.unshift(String(productId));
      recent = recent.slice(0, MAX_RECENT);
      localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
    } catch {}
  }

  function renderRecentlyViewed(container) {
    try {
      if (!container || !Products.allProducts.length) return;
      const ids = getRecentlyViewed();
      if (ids.length < 2) { container.closest('.recently-viewed-section')?.style.setProperty('display', 'none'); return; }

      const products = ids
        .map(id => Products.getProductById(id))
        .filter(Boolean)
        .filter(p => p.status === 'active')
        .slice(0, 24);

      renderCarousel(container, products, '.recently-viewed-section');
    } catch (e) {
      console.error('[Recommendations] Error rendering recently viewed:', e);
      container.closest('.recently-viewed-section')?.style.setProperty('display', 'none');
    }
  }

  // ─────────────────────────────────────────────
  // Customers who viewed this also viewed
  // ─────────────────────────────────────────────
  function renderCustomersAlsoViewed(container, currentProduct) {
    try {
      if (!container || !Products.allProducts.length) return;

      // Filter products (exclude current, prioritise featured, same category first)
      let alsoViewed = Products.allProducts
        .filter(p => p.status === 'active')
        .filter(p => String(p.id) !== String(currentProduct.id));

      if (currentProduct && currentProduct.category) {
        const sameCategory = alsoViewed.filter(p => p.category === currentProduct.category);
        const others = alsoViewed.filter(p => p.category !== currentProduct.category);
        alsoViewed = [...sameCategory, ...others];
      }

      // Take up to 24
      alsoViewed = alsoViewed.slice(0, 24);

      renderCarousel(container, alsoViewed, '#customers-also-viewed-section');
    } catch (e) {
      console.error('[Recommendations] Error rendering customers also viewed:', e);
      container.closest('#customers-also-viewed-section')?.style.setProperty('display', 'none');
    }
  }

  // ─────────────────────────────────────────────
  // Recommendations (same category, excluding current)
  // ─────────────────────────────────────────────
  function renderRecommendations(container, currentProduct, excludeIds = []) {
    try {
      if (!container || !Products.allProducts.length) return;

      let recs = Products.allProducts
        .filter(p => p.status === 'active')
        .filter(p => !excludeIds.includes(String(p.id)));

      // Prioritise same category
      if (currentProduct && currentProduct.category) {
        const sameCategory = recs.filter(p => p.category === currentProduct.category && String(p.id) !== String(currentProduct.id));
        const others = recs.filter(p => p.category !== currentProduct.category);
        recs = [...sameCategory, ...others];
      }

      // Mix in bestsellers / featured
      const featured = recs.filter(p => p.featured);
      const rest = recs.filter(p => !p.featured);
      recs = [...featured, ...rest].slice(0, 24);

      renderCarousel(container, recs, '.related-section');
    } catch (e) {
      console.error('[Recommendations] Error rendering recommendations:', e);
      container.closest('.related-section')?.style.setProperty('display', 'none');
    }
  }

  // ─────────────────────────────────────────────
  // Trending Products (featured + bestsellers)
  // ─────────────────────────────────────────────
  function renderTrending(container) {
    try {
      if (!container || !Products.allProducts.length) return;

      const trending = Products.allProducts
        .filter(p => p.status === 'active')
        .filter(p => p.featured || (Array.isArray(p.badges) && p.badges.includes('bestseller')))
        .slice(0, 24);

      renderCarousel(container, trending, '.trending-section');
    } catch (e) {
      console.error('[Recommendations] Error rendering trending:', e);
      container.closest('.trending-section')?.style.setProperty('display', 'none');
    }
  }

  // ─────────────────────────────────────────────
  // Shop page — Filters, Sort, Search from URL
  // ─────────────────────────────────────────────
  function initShopFilters() {
    const shopGrid = document.getElementById('shop-products-grid');
    if (!shopGrid) return;

    const params = new URLSearchParams(window.location.search);
    const category = params.get('category') || '';
    const filter = params.get('filter') || '';
    const query = params.get('q') || '';
    const sort = params.get('sort') || '';

    // Update filter button active states
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.classList.remove('active');
      const btnCat = btn.dataset.category || '';
      const btnFilter = btn.dataset.filter || '';
      if ((!category && !filter && btnCat === '') || btnCat === category || btnFilter === filter) {
        btn.classList.add('active');
      }
    });

    // Update shop header if searching
    if (query) {
      const titleEl = document.querySelector('.shop-header h1');
      if (titleEl) titleEl.textContent = `Search results for "${query}"`;
    }

    renderShopProducts(shopGrid, { category, filter, query, sort });
    bindFilterButtons(shopGrid);
    bindSortDropdown(shopGrid);
    bindPriceRange(shopGrid);
  }

  function getCurrentFilters() {
    const activeBtn = document.querySelector('.filter-btn.active');
    const filters = {};
    if (activeBtn) {
      if (activeBtn.dataset.category) filters.category = activeBtn.dataset.category;
      if (activeBtn.dataset.filter === 'new') filters.badge = 'new';
      if (activeBtn.dataset.filter === 'bestseller') filters.badge = 'bestseller';
    }

    const sortSelect = document.getElementById('sort-select');
    if (sortSelect) filters.sort = sortSelect.value;

    const minPrice = document.getElementById('price-min');
    const maxPrice = document.getElementById('price-max');
    if (minPrice && minPrice.value) filters.minPrice = Number(minPrice.value);
    if (maxPrice && maxPrice.value) filters.maxPrice = Number(maxPrice.value);

    const params = new URLSearchParams(window.location.search);
    const q = params.get('q');
    if (q) filters.query = q;

    return filters;
  }

  function renderShopProducts(grid, filters) {
    let products = Products.allProducts.filter(p => p.status === 'active');

    if (filters.category) {
      products = products.filter(p => p.category && p.category.toLowerCase() === filters.category.toLowerCase());
    }

    if (filters.filter === 'new') {
      products = products.filter(p => Array.isArray(p.badges) && p.badges.includes('new'));
    } else if (filters.filter === 'bestseller') {
      products = products.filter(p => Array.isArray(p.badges) && p.badges.includes('bestseller'));
    }

    if (filters.badge === 'new') {
      products = products.filter(p => Array.isArray(p.badges) && p.badges.includes('new'));
    } else if (filters.badge === 'bestseller') {
      products = products.filter(p => Array.isArray(p.badges) && p.badges.includes('bestseller'));
    }

    if (filters.query) {
      const q = filters.query.toLowerCase();
      products = products.filter(p =>
        p.name.toLowerCase().includes(q) ||
        (p.category && p.category.toLowerCase().includes(q)) ||
        (p.description && p.description.toLowerCase().includes(q))
      );
    }

    // Price range
    if (filters.minPrice) products = products.filter(p => Number(p.price) >= filters.minPrice);
    if (filters.maxPrice) products = products.filter(p => Number(p.price) <= filters.maxPrice);

    // Sort
    switch (filters.sort) {
      case 'price-asc': products.sort((a, b) => Number(a.price) - Number(b.price)); break;
      case 'price-desc': products.sort((a, b) => Number(b.price) - Number(a.price)); break;
      case 'name-asc': products.sort((a, b) => a.name.localeCompare(b.name)); break;
      case 'name-desc': products.sort((a, b) => b.name.localeCompare(a.name)); break;
      case 'rating': products.sort((a, b) => (b.rating || 0) - (a.rating || 0)); break;
      case 'newest': products.sort((a, b) => Number(b.id) - Number(a.id)); break;
      default: break; // default order
    }

    if (!products.length) {
      grid.innerHTML = `
        <div class="shop-empty-state">
          <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="opacity:0.35;margin-bottom:16px"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <h3>No products found</h3>
          <p>Try adjusting your filters or browse all products.</p>
          <button class="btn btn-primary btn-sm" id="reset-filters-btn">Show All Products</button>
        </div>`;
      const resetBtn = document.getElementById('reset-filters-btn');
      if (resetBtn) resetBtn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        const allBtn = document.querySelector('.filter-btn[data-category=""]');
        if (allBtn) allBtn.classList.add('active');
        const sortSelect = document.getElementById('sort-select');
        if (sortSelect) sortSelect.value = '';
        renderShopProducts(grid, {});
        updateResultsCount(grid);
      });
    } else {
      grid.innerHTML = '';
      products.forEach(p => grid.appendChild(Products._buildCard(p)));
    }

    updateResultsCount(grid);
    if (typeof lazyLoadImages === 'function') lazyLoadImages();
  }

  function updateResultsCount(grid) {
    const countEl = document.getElementById('results-count');
    if (countEl) {
      const count = grid.querySelectorAll('.product-card').length;
      countEl.textContent = `${count} product${count !== 1 ? 's' : ''}`;
    }
  }

  function bindFilterButtons(grid) {
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const filters = getCurrentFilters();
        renderShopProducts(grid, filters);
      });
    });
  }

  function bindSortDropdown(grid) {
    const sortSelect = document.getElementById('sort-select');
    if (!sortSelect) return;
    sortSelect.addEventListener('change', () => {
      const filters = getCurrentFilters();
      renderShopProducts(grid, filters);
    });
  }

  function bindPriceRange(grid) {
    const applyBtn = document.getElementById('apply-price-filter');
    if (!applyBtn) return;
    applyBtn.addEventListener('click', () => {
      const filters = getCurrentFilters();
      renderShopProducts(grid, filters);
    });
  }

  // ─────────────────────────────────────────────
  // Product detail page
  // ─────────────────────────────────────────────
  function initProductPage() {
    const container = document.getElementById('product-detail');
    if (!container) return;

    const params = new URLSearchParams(window.location.search);
    const productId = params.get('id');

    if (!productId) {
      container.innerHTML = '<div class="empty-state"><h3>Product not found</h3><p>Please select a product from our store.</p><a href="shop.html" class="btn btn-primary">Browse Products</a></div>';
      return;
    }

    renderProductDetail(productId, container);
  }

  function renderProductDetail(productId, container) {
    const product = Products.getProductById(productId);
    if (!product) {
      container.innerHTML = '<div class="empty-state"><h3>Product not found</h3><p>This product may no longer be available.</p><a href="shop.html" class="btn btn-primary">Browse Products</a></div>';
      return;
    }

    // Track as recently viewed
    addRecentlyViewed(product.id);

    // Update page title & breadcrumb
    document.title = `${product.name} | Will's Tech Store`;
    const breadcrumbProduct = document.getElementById('breadcrumb-product');
    if (breadcrumbProduct) breadcrumbProduct.textContent = product.name;

    const isDiscounted = product.originalPrice && Number(product.originalPrice) > 0 && Number(product.originalPrice) > Number(product.price);
    const fallbackImg = window.location.pathname.includes('/pages/') ? '../IMAGES/logo2.png' : 'IMAGES/logo2.png';
    const images = Array.isArray(product.images) && product.images.length ? product.images : [fallbackImg];
    const features = Array.isArray(product.features) ? product.features : [];

    const discountPercent = isDiscounted
      ? Math.round((1 - Number(product.price) / Number(product.originalPrice)) * 100)
      : 0;

    // Stock info
    let stockHTML = '';
    if (product.stock === 'in-stock') stockHTML = '<span class="stock-indicator stock-instock"><span class="stock-dot"></span> In Stock</span>';
    else if (product.stock === 'limited') stockHTML = '<span class="stock-indicator stock-limited"><span class="stock-dot"></span> Limited Stock</span>';
    else if (product.stock === 'pre-order') stockHTML = '<span class="stock-indicator stock-preorder"><span class="stock-dot"></span> Pre-Order</span>';
    else stockHTML = '<span class="stock-indicator stock-instock"><span class="stock-dot"></span> In Stock</span>';

    container.innerHTML = `
      <div class="product-detail-grid">
        <!-- Image Gallery -->
        <div class="product-gallery">
          <div class="product-main-image">
            <img src="${images[0]}" alt="${product.name}" id="main-product-img"
                 onerror="this.src='${fallbackImg}'">
            ${discountPercent > 0 ? `<span class="product-badge badge-sale">-${discountPercent}%</span>` : ''}
          </div>
          ${images.length > 1 ? `
          <div class="product-thumbnails">
            ${images.map((img, i) => `
              <button class="thumb-btn ${i === 0 ? 'active' : ''}" data-src="${img}" aria-label="View image ${i + 1}">
                <img src="${img}" alt="" loading="lazy" onerror="this.parentElement.style.display='none'">
              </button>
            `).join('')}
          </div>
          ` : ''}
        </div>

        <!-- Product Info -->
        <div class="product-detail-info">
          <span class="product-category">${product.category || 'Product'}</span>
          <h1 class="product-detail-name">${product.name}</h1>

          <div class="product-rating-row">
            <div class="stars" aria-label="Rating: ${product.rating || 0} out of 5">
              ${generateStars(product.rating || 0)}
            </div>
            <span class="review-count">(${product.reviewCount || 0} reviews)</span>
          </div>

          <div class="product-detail-price">
            <span class="current-price">${formatPrice(product.price)}</span>
            ${isDiscounted ? `<span class="original-price">${formatPrice(product.originalPrice)}</span>` : ''}
            ${discountPercent > 0 ? `<span class="save-badge">Save ${discountPercent}%</span>` : ''}
          </div>

          <div class="product-stock-row">${stockHTML}</div>

          <p class="product-description">${product.description || ''}</p>

          ${features.length > 0 ? `
          <div class="product-features">
            <h3>Key Features</h3>
            <ul>
              ${features.slice(0, 6).map(f => `<li>${f}</li>`).join('')}
            </ul>
          </div>
          ` : ''}

          <div class="product-detail-actions">
            <button class="btn btn-primary btn-lg add-to-cart-btn" data-id="${product.id}">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
              Add to Cart
            </button>
            <button class="btn btn-secondary btn-lg wishlist-btn-detail" data-product-id="${product.id}" aria-label="Add to wishlist">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
              Add to Wishlist
            </button>
            <a href="https://wa.me/256751924844?text=${encodeURIComponent('Hi! I\'m interested in: ' + product.name + ' (' + formatPrice(product.price) + ')')}" target="_blank" rel="noopener" class="btn btn-secondary btn-lg">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>
              Buy via WhatsApp
            </a>
          </div>

          <div class="product-meta">
            <span>SKU: ${product.sku || 'N/A'}</span>
            <span>Category: ${product.category || 'N/A'}</span>
          </div>

          <div class="product-trust-badges">
            <div class="product-trust-badge">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="3" width="15" height="13" rx="2"/><path d="M16 8h4l3 4v3h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
              <span>Free Delivery</span>
            </div>
            <div class="product-trust-badge">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>
              <span>100% Authentic</span>
            </div>
            <div class="product-trust-badge">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
              <span>30-Day Returns</span>
            </div>
          </div>
        </div>
      </div>
    `;

    // Thumbnail click handlers
    container.querySelectorAll('.thumb-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('.thumb-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const mainImg = document.getElementById('main-product-img');
        if (mainImg) mainImg.src = btn.dataset.src;
      });
    });

    // Render customers also viewed
    const alsoViewedGrid = document.getElementById('customers-also-viewed-grid');
    if (alsoViewedGrid) {
      renderCustomersAlsoViewed(alsoViewedGrid, product);
    }

    // Render related products
    const relatedGrid = document.getElementById('related-products-grid');
    if (relatedGrid) {
      renderRecommendations(relatedGrid, product, [String(product.id)]);
    }

    // Render recently viewed
    const recentGrid = document.getElementById('recently-viewed-grid');
    if (recentGrid) {
      setTimeout(() => renderRecentlyViewed(recentGrid), 100);
    }

    // Set up sticky add-to-cart bar
    const stickyBar = document.getElementById('sticky-add-to-cart');
    const stickyProductName = document.getElementById('sticky-product-name');
    const stickyProductPrice = document.getElementById('sticky-product-price');
    const stickyAddBtn = document.getElementById('sticky-add-btn');

    if (stickyBar && stickyProductName && stickyProductPrice && stickyAddBtn) {
      stickyProductName.textContent = product.name;
      stickyProductPrice.textContent = formatPrice(product.price);
      stickyAddBtn.dataset.id = product.id;

      // Show/hide sticky bar on scroll
      const productActions = container.querySelector('.product-detail-actions');
      if (productActions) {
        const observer = new IntersectionObserver((entries) => {
          const entry = entries[0];
          stickyBar.classList.toggle('visible', !entry.isIntersecting);
        }, { threshold: 0.1 });

        observer.observe(productActions);
      }
    }
  }

  function generateStars(rating) {
    let html = '';
    for (let i = 1; i <= 5; i++) {
      if (i <= Math.floor(rating)) {
        html += '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
      } else if (i - rating < 1 && i - rating > 0) {
        html += '<svg viewBox="0 0 24 24" fill="currentColor" opacity="0.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
      } else {
        html += '<svg viewBox="0 0 24 24" fill="currentColor" class="empty"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
      }
    }
    return html;
  }

  // ─────────────────────────────────────────────
  // Cart page
  // ─────────────────────────────────────────────
  function initCartPage() {
    const container = document.getElementById('cart-items');
    if (!container) return;

    Cart.renderItems(container);

    renderCartRecommendations();

    // Listen for cart updates to re-render recommendations
    document.addEventListener('cart-updated', renderCartRecommendations);

    const checkoutBtn = document.getElementById('checkout-btn');
    if (checkoutBtn) {
      checkoutBtn.addEventListener('click', () => {
        if (Cart.items.length === 0) {
          showNotification('Your cart is empty!', 'error');
          return;
        }
        const total = formatPrice(Cart.getTotal());
        const itemList = Cart.items.map(i => `• ${i.name} x${i.quantity} — ${formatPrice(i.price * i.quantity)}`).join('%0A');
        const msg = `Hi! I'd like to order:%0A${itemList}%0A%0ATotal: ${total}`;
        window.open(`https://wa.me/256751924844?text=${msg}`, '_blank');
      });
    }

    const clearBtn = document.getElementById('clear-cart-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        if (Cart.items.length === 0) return;
        Cart.clear();
        Cart.renderItems(container);
        showNotification('Cart cleared.', 'info');
      });
    }
  }

  // ─────────────────────────────────────────────
  // Render cart recommendations
  // ─────────────────────────────────────────────
  function renderCartRecommendations() {
    try {
      const frequentlyBoughtSection = document.getElementById('cart-frequently-bought');
      const suggestionsSection = document.getElementById('cart-suggestions');

      if (!Products.allProducts.length) return;

      // Collect all product categories from cart items
      const cartProductIds = Cart.items.map(i => String(i.productId));
      const cartProducts = cartProductIds.map(id => Products.getProductById(id)).filter(Boolean);
      const cartCategories = [...new Set(cartProducts.map(p => p.category).filter(Boolean))];

      // Render "frequently bought together" using ProductSlider
      if (frequentlyBoughtSection) {
        let frequentlyBought = Products.allProducts
          .filter(p => p.status === 'active')
          .filter(p => !cartProductIds.includes(String(p.id)));

        // Prioritise products from the same categories
        if (cartCategories.length > 0) {
          const sameCat = frequentlyBought.filter(p => cartCategories.includes(p.category));
          const other = frequentlyBought.filter(p => !cartCategories.includes(p.category));
          frequentlyBought = [...sameCat, ...other];
        }

        frequentlyBought = frequentlyBought.slice(0, 24);

        if (typeof ProductSlider !== 'undefined') {
          ProductSlider.init(frequentlyBoughtSection, {
            products: frequentlyBought,
            title: 'Frequently Bought Together'
          });
        }
      }

      // Render "you might also like" using ProductSlider
      if (suggestionsSection) {
        let suggestions = Products.allProducts
          .filter(p => p.status === 'active')
          .filter(p => !cartProductIds.includes(String(p.id)))
          .filter(p => p.featured);

        suggestions = suggestions.slice(0, 24);

        if (Cart.items.length === 0) {
          // If cart is empty, show featured products
          suggestions = Products.allProducts
            .filter(p => p.status === 'active' && p.featured)
            .slice(0, 24);
        }

        if (typeof ProductSlider !== 'undefined') {
          ProductSlider.init(suggestionsSection, {
            products: suggestions,
            title: 'You Might Also Like'
          });
        }
      }
    } catch (e) {
      console.error('[Recommendations] Error rendering cart recommendations:', e);
      document.getElementById('cart-frequently-bought')?.style.setProperty('display', 'none');
      document.getElementById('cart-suggestions')?.style.setProperty('display', 'none');
    }
  }

  // ─────────────────────────────────────────────
  // Contact form
  // ─────────────────────────────────────────────
  function initContactForm() {
    const form = document.getElementById('contact-form');
    if (!form) return;

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = form.querySelector('[name="name"]')?.value?.trim();
      const email = form.querySelector('[name="email"]')?.value?.trim();
      const message = form.querySelector('[name="message"]')?.value?.trim();

      if (!name || !email || !message) {
        showNotification('Please fill in all required fields.', 'error');
        return;
      }

      const subject = form.querySelector('[name="subject"]')?.value?.trim() || 'Website Inquiry';
      const waMsg = `Hi! My name is ${name} (${email}).%0A%0ASubject: ${subject}%0A%0A${message}`;
      window.open(`https://wa.me/256751924844?text=${encodeURIComponent(waMsg).replace(/%250A/g, '%0A')}`, '_blank');
      showNotification('Redirecting to WhatsApp...', 'success');
      form.reset();
    });
  }

  // ─────────────────────────────────────────────
  // Homepage extras: trending + recently viewed
  // ─────────────────────────────────────────────
  function initHomepageExtras() {
    const trendingGrid = document.getElementById('trending-products');
    if (trendingGrid) renderTrending(trendingGrid);

    const recentGrid = document.getElementById('home-recently-viewed');
    if (recentGrid) {
      setTimeout(() => renderRecentlyViewed(recentGrid), 200);
    }

    // Shop page recently viewed
    const shopRecentGrid = document.getElementById('shop-recently-viewed');
    if (shopRecentGrid) {
      setTimeout(() => renderRecentlyViewed(shopRecentGrid), 200);
    }
  }

  // ─────────────────────────────────────────────
  // Bootstrap everything on DOM ready
  // ─────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', async () => {
    // Core modules
    Cart.init();

    try {
      await Products.init();
    } catch (e) {
      console.warn('[App] Products init error:', e);
    }

    if (typeof Search !== 'undefined') Search.init();

    // Page-specific features
    initHeaderScroll();
    initMobileMenu();
    initActiveNav();
    initNewsletter();
    initScrollAnimations();
    initBackToTop();
    initScrollProgress();
    initShopFilters();
    initProductPage();
    initCartPage();
    initContactForm();
    initHomepageExtras();

    console.log('✅ Will\'s Tech Store loaded');
  });

})();
