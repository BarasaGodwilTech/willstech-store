/**
 * slider.js — Responsive product slider/carousel with arrow navigation
 * Will's Tech Store
 * Depends on: utils.js, products.js
 *
 * Desktop:  6 cards visible, arrows overlaid on card edges, page-by-6 scroll
 * Mobile:   2 full + 1 partial card, no arrows, touch/swipe only
 * After 18+ cards: "View All" button appears
 *
 * Usage:
 *   ProductSlider.init(sectionEl, { products: [...], title: '...', viewAllUrl: '...' });
 *   ProductSlider.initAll();
 */

const ProductSlider = {

  /**
   * Initialise a slider inside the given section element.
   * Replaces all inner content with the slider layout.
   *
   * @param {HTMLElement} sectionEl  The <section> element to convert
   * @param {Object}      opts
   * @param {Array}       opts.products    Array of product objects
   * @param {string}      opts.title       Section heading text
   * @param {string}      opts.viewAllUrl  URL for the "View All" link (default: shop.html)
   */
  init(sectionEl, opts = {}) {
    if (!sectionEl) return;

    const products = opts.products || [];
    if (!products.length) {
      sectionEl.style.display = 'none';
      return;
    }

    const title = opts.title || sectionEl.querySelector('h2')?.textContent || '';
    const viewAllUrl = opts.viewAllUrl || 'pages/shop.html';
    const SHOW_VIEW_ALL_THRESHOLD = 18; // show "View All" after 3 sets of 6

    // Build slider HTML structure
    sectionEl.innerHTML = '';
    sectionEl.classList.add('product-slider-section');
    sectionEl.style.display = '';

    // Section header (title + optional "View All" link)
    const header = document.createElement('div');
    header.className = 'slider-section-header';

    const h2 = document.createElement('h2');
    h2.className = 'slider-section-title';
    h2.textContent = title;
    header.appendChild(h2);

    if (products.length >= SHOW_VIEW_ALL_THRESHOLD) {
      const viewAllLink = document.createElement('a');
      viewAllLink.className = 'slider-view-all-btn';
      viewAllLink.href = viewAllUrl;
      viewAllLink.textContent = 'View All';
      header.appendChild(viewAllLink);
    }

    sectionEl.appendChild(header);

    // Slider wrapper (relative container for absolute-positioned arrows)
    const wrapper = document.createElement('div');
    wrapper.className = 'product-slider-wrapper';

    // Left arrow (overlaid on left edge of cards)
    const leftArrow = document.createElement('button');
    leftArrow.className = 'slider-arrow slider-arrow-left';
    leftArrow.setAttribute('aria-label', 'Previous set');
    leftArrow.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg>`;

    // Right arrow (overlaid on right edge of cards)
    const rightArrow = document.createElement('button');
    rightArrow.className = 'slider-arrow slider-arrow-right';
    rightArrow.setAttribute('aria-label', 'Next set');
    rightArrow.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>`;

    // Track (scrollable container)
    const track = document.createElement('div');
    track.className = 'slider-track';

    // Populate cards
    products.forEach(p => {
      const card = Products._buildCard(p);
      card.classList.add('slider-card');
      track.appendChild(card);
    });

    // Assemble: arrows overlay the track
    wrapper.appendChild(track);
    wrapper.appendChild(leftArrow);
    wrapper.appendChild(rightArrow);
    sectionEl.appendChild(wrapper);

    // --- Scroll behaviour ---

    /**
     * Desktop: scroll by 6 cards (one full page/set)
     * Mobile: scroll by 2 cards
     */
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
      totalWidth += gap * Math.min(count, cards.length - 1);
      return totalWidth;
    };

    leftArrow.addEventListener('click', () => {
      track.scrollBy({ left: -getScrollAmount(), behavior: 'smooth' });
    });

    rightArrow.addEventListener('click', () => {
      track.scrollBy({ left: getScrollAmount(), behavior: 'smooth' });
    });

    // Show/hide arrows based on scroll position
    const updateArrows = () => {
      const { scrollLeft, scrollWidth, clientWidth } = track;
      const atStart = scrollLeft <= 2;
      const atEnd = scrollLeft + clientWidth >= scrollWidth - 2;
      leftArrow.classList.toggle('slider-arrow-disabled', atStart);
      rightArrow.classList.toggle('slider-arrow-disabled', atEnd);
    };

    track.addEventListener('scroll', updateArrows, { passive: true });

    // Initial check after paint
    requestAnimationFrame(() => {
      updateArrows();
    });

    // Recheck on resize
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(updateArrows, 100);
    });
  },

  /**
   * Auto-initialise sliders for any element with [data-slider] attribute.
   * Expects data-slider-products="featured|bestseller|all"
   */
  initAll() {
    document.querySelectorAll('[data-slider]').forEach(el => {
      const filter = el.dataset.sliderProducts || 'featured';
      let products = Products.allProducts.filter(p => p.status === 'active');

      if (filter === 'featured') {
        products = products.filter(p => p.featured);
      } else if (filter === 'bestseller') {
        products = products.filter(p => Array.isArray(p.badges) && p.badges.includes('bestseller'));
      }

      const title = el.querySelector('h2')?.textContent || el.dataset.sliderTitle || 'Recommended';
      this.init(el, { products, title });
    });
  }
};

window.ProductSlider = ProductSlider;
