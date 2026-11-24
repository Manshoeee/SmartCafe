/**
 * SmartCafe - products.js
 * Handles product listing, filtering, search, and interactions on the Menu page.
 */

let currentCategory = 'all';
let currentSearch = '';
let currentPriceFilter = 'all';
let currentSort = 'default';

document.addEventListener('DOMContentLoaded', function () {
  // Read category from URL query param if present
  const urlParams = new URLSearchParams(window.location.search);
  const catParam = urlParams.get('category');
  if (catParam) {
    currentCategory = catParam;
  }

  setupCategoryFilters();
  setupSearch();
  setupPriceFilter();
  setupSorting();
  filterAndRenderProducts();
});

/**
 * Setup category filter pills / buttons
 */
function setupCategoryFilters() {
  const filterContainer = document.getElementById('categoryFilters');
  if (!filterContainer) return;

  const buttons = filterContainer.querySelectorAll('[data-category]');
  buttons.forEach(btn => {
    const cat = btn.getAttribute('data-category');
    if (cat === currentCategory) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }

    btn.addEventListener('click', function () {
      buttons.forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      currentCategory = this.getAttribute('data-category');
      filterAndRenderProducts();
    });
  });
}

/**
 * Setup search input with live filtering
 */
function setupSearch() {
  const searchInput = document.getElementById('searchInput');
  if (!searchInput) return;

  let debounceTimer;
  searchInput.addEventListener('input', function (e) {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      currentSearch = e.target.value.trim().toLowerCase();
      filterAndRenderProducts();
    }, 250);
  });
}

/**
 * Setup price filter dropdown
 */
function setupPriceFilter() {
  const priceSelect = document.getElementById('priceFilter');
  if (!priceSelect) return;

  priceSelect.addEventListener('change', function (e) {
    currentPriceFilter = e.target.value;
    filterAndRenderProducts();
  });
}

/**
 * Setup sorting dropdown
 */
function setupSorting() {
  const sortSelect = document.getElementById('sortSelect');
  if (!sortSelect) return;

  sortSelect.addEventListener('change', function (e) {
    currentSort = e.target.value;
    filterAndRenderProducts();
  });
}

/**
 * Filter, sort, and render products
 */
function filterAndRenderProducts() {
  let products = getProducts();

  // Category filter
  if (currentCategory && currentCategory !== 'all') {
    products = products.filter(p => p.category === currentCategory);
  }

  // Search filter
  if (currentSearch) {
    products = products.filter(p =>
      p.name.toLowerCase().includes(currentSearch) ||
      (p.description && p.description.toLowerCase().includes(currentSearch))
    );
  }

  // Price filter
  if (currentPriceFilter === 'under25') {
    products = products.filter(p => p.price < 25000);
  } else if (currentPriceFilter === '25to35') {
    products = products.filter(p => p.price >= 25000 && p.price <= 35000);
  } else if (currentPriceFilter === 'above35') {
    products = products.filter(p => p.price > 35000);
  }

  // Sorting
  if (currentSort === 'price-low') {
    products.sort((a, b) => a.price - b.price);
  } else if (currentSort === 'price-high') {
    products.sort((a, b) => b.price - a.price);
  } else if (currentSort === 'rating') {
    products.sort((a, b) => b.rating - a.rating);
  } else if (currentSort === 'popular') {
    products.sort((a, b) => (b.popular ? 1 : 0) - (a.popular ? 1 : 0));
  } else if (currentSort === 'name-asc') {
    products.sort((a, b) => a.name.localeCompare(b.name));
  }

  renderProductsGrid(products);
}

/**
 * Render product cards in the grid
 */
function renderProductsGrid(products) {
  const grid = document.getElementById('productsGrid');
  const emptyState = document.getElementById('emptyState');
  const countDisplay = document.getElementById('productCount');

  if (countDisplay) {
    countDisplay.textContent = `${products.length} menu ditemukan`;
  }

  if (!grid) return;

  if (products.length === 0) {
    grid.innerHTML = '';
    if (emptyState) emptyState.style.display = 'block';
    return;
  }

  if (emptyState) emptyState.style.display = 'none';

  const categoryLabels = {
    'espresso': 'Espresso Based',
    'coffee-milk': 'Coffee Milk',
    'manual-brew': 'Manual Brew',
    'signature': 'Signature',
    'non-coffee': 'Non-Coffee',
    'tea': 'Tea & Refreshment'
  };

  grid.innerHTML = products.map(product => {
    const isFav = isFavorite(product.id);
    const catLabel = categoryLabels[product.category] || product.category;
    const isOutOfStock = product.stock <= 0 || !product.available;

    return `
      <div class="product-card" data-id="${product.id}" data-category="${product.category}">
        <div class="product-image">
          <img src="${product.image}" alt="${product.name}" loading="lazy">
          <span class="category-badge">${catLabel}</span>
          ${product.popular ? '<span class="badge-popular">★ Populer</span>' : ''}
          <button class="favorite-btn ${isFav ? 'active' : ''}" 
                  onclick="handleToggleFavorite(${product.id}, this)" 
                  title="${isFav ? 'Hapus dari Favorit' : 'Tambah ke Favorit'}">
            ${isFav ? '❤️' : '🤍'}
          </button>
        </div>
        <div class="product-info">
          <h3 class="product-title">${product.name}</h3>
          <p class="product-desc">${product.description}</p>
          <div class="product-meta">
            <div class="product-rating">
              <span class="rating-stars">${renderStars(product.rating)}</span>
              <span class="rating-value">(${product.rating})</span>
            </div>
            <div class="stock-info ${isOutOfStock ? 'text-danger' : 'text-muted'}">
              ${isOutOfStock ? '❌ Stok Habis' : `Tersedia: <strong>${product.stock}</strong>`}
            </div>
          </div>
          <div class="product-footer">
            <div class="product-price">${formatRupiah(product.price)}</div>
            <button class="btn-primary btn-add-cart" 
                    ${isOutOfStock ? 'disabled style="opacity:0.6;cursor:not-allowed;"' : ''} 
                    onclick="handleAddToCart(${product.id})">
              ${isOutOfStock ? 'Habis' : '+ Pesan'}
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

/**
 * Handle Add to Cart with button animation
 */
function handleAddToCart(productId) {
  addToCart(productId, 1);
}

/**
 * Handle Toggle Favorite with UI update
 */
function handleToggleFavorite(productId, buttonEl) {
  const nowFav = toggleFavorite(productId);
  if (nowFav) {
    buttonEl.classList.add('active');
    buttonEl.innerHTML = '❤️';
    showToast('Ditambahkan ke daftar favorit!', 'success');
  } else {
    buttonEl.classList.remove('active');
    buttonEl.innerHTML = '🤍';
    showToast('Dihapus dari daftar favorit', 'info');
  }
}
