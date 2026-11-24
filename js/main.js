// ============================================================
// SmartCafe - main.js
// Core utilities loaded on every page
// ============================================================

// --------------- Constants ---------------
const STORAGE_KEYS = {
  cart: 'smartcafe_cart',
  user: 'smartcafe_user',
  users: 'smartcafe_users',
  orders: 'smartcafe_orders',
  products: 'smartcafe_products',
  vouchers: 'smartcafe_vouchers',
  favorites: 'smartcafe_favorites'
};

// ============================================================
// 1. FORMAT UTILITIES
// ============================================================

/**
 * Format a number to Indonesian Rupiah string.
 * @param {number} amount
 * @returns {string} e.g. "Rp 25.000"
 */
function formatRupiah(amount) {
  const number = Math.round(Number(amount) || 0);
  const formatted = number.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return 'Rp ' + formatted;
}

/**
 * Generate a unique order ID like "SC-A1B2C3".
 * @returns {string}
 */
function generateOrderId() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let id = 'SC-';
  for (let i = 0; i < 6; i++) {
    id += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return id;
}

/**
 * Format a date string to Indonesian locale.
 * @param {string} dateStr - ISO date string or any Date-parseable string
 * @returns {string} e.g. "23 November 2026, 13:45"
 */
function formatDate(dateStr) {
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  const day = date.getDate();
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return day + ' ' + month + ' ' + year + ', ' + hours + ':' + minutes;
}

// ============================================================
// 2. TOAST NOTIFICATION SYSTEM
// ============================================================

/**
 * Show a toast notification.
 * @param {string} message - Text to display
 * @param {string} type - 'success' | 'error' | 'warning' | 'info'
 */
function showToast(message, type) {
  if (typeof type === 'undefined') type = 'success';

  // Ensure container exists
  var container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.style.cssText =
      'position:fixed;top:90px;right:20px;z-index:10000;display:flex;flex-direction:column;gap:10px;pointer-events:none;';
    document.body.appendChild(container);
  }

  var icons = {
    success: '✅',
    error: '❌',
    warning: '⚠️',
    info: 'ℹ️'
  };

  var bgColors = {
    success: '#4CAF50',
    error: '#f44336',
    warning: '#FF9800',
    info: '#2196F3'
  };

  var toast = document.createElement('div');
  toast.className = 'toast toast-' + type;
  toast.style.cssText =
    'pointer-events:auto;display:flex;align-items:center;gap:10px;' +
    'padding:14px 22px;border-radius:8px;color:#fff;font-family:Poppins,sans-serif;' +
    'font-size:14px;box-shadow:0 4px 16px rgba(0,0,0,0.18);' +
    'transform:translateX(120%);transition:transform 0.35s ease,opacity 0.35s ease;' +
    'opacity:0;min-width:260px;max-width:380px;background:' + (bgColors[type] || bgColors.info) + ';';

  toast.innerHTML =
    '<span style="font-size:18px;">' + (icons[type] || icons.info) + '</span>' +
    '<span style="flex:1;">' + message + '</span>' +
    '<button onclick="this.parentElement.remove()" style="background:none;border:none;color:#fff;font-size:18px;cursor:pointer;padding:0 0 0 8px;">×</button>';

  container.appendChild(toast);

  // Trigger slide-in
  requestAnimationFrame(function () {
    requestAnimationFrame(function () {
      toast.style.transform = 'translateX(0)';
      toast.style.opacity = '1';
    });
  });

  // Auto-remove after 3 seconds
  setTimeout(function () {
    toast.style.transform = 'translateX(120%)';
    toast.style.opacity = '0';
    setTimeout(function () {
      if (toast.parentElement) toast.remove();
    }, 400);
  }, 3000);
}

// ============================================================
// 3. CART UTILITIES
// ============================================================

/**
 * Get cart array from localStorage.
 * @returns {Array}
 */
function getCart() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.cart)) || [];
  } catch (e) {
    return [];
  }
}

/**
 * Save cart array to localStorage.
 * @param {Array} cart
 */
function saveCart(cart) {
  localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
}

/**
 * Update the cart count badge in the navbar.
 */
function updateCartCount() {
  var cart = getCart();
  var totalItems = cart.reduce(function (sum, item) {
    return sum + (item.quantity || 1);
  }, 0);
  var badges = document.querySelectorAll('#cartCount, .cart-count');
  badges.forEach(function (badge) {
    badge.textContent = totalItems;
    badge.style.display = totalItems > 0 ? 'inline-flex' : 'none';
  });
}

/**
 * Add a product to the cart.
 * @param {number} productId
 * @param {number} quantity
 */
function addToCart(productId, quantity) {
  if (typeof quantity === 'undefined') quantity = 1;
  var cart = getCart();
  var product = getProductById(productId);
  if (!product) {
    showToast('Produk tidak ditemukan', 'error');
    return;
  }
  if (!product.available) {
    showToast('Produk sedang tidak tersedia', 'warning');
    return;
  }

  var existing = null;
  for (var i = 0; i < cart.length; i++) {
    if (cart[i].productId === productId) {
      existing = cart[i];
      break;
    }
  }

  if (existing) {
    var newQty = existing.quantity + quantity;
    if (newQty > product.stock) {
      showToast('Stok tidak mencukupi (tersisa ' + product.stock + ')', 'warning');
      return;
    }
    existing.quantity = newQty;
  } else {
    if (quantity > product.stock) {
      showToast('Stok tidak mencukupi (tersisa ' + product.stock + ')', 'warning');
      return;
    }
    cart.push({
      productId: productId,
      name: product.name,
      price: product.price,
      image: product.image,
      quantity: quantity
    });
  }

  saveCart(cart);
  updateCartCount();
  showToast(product.name + ' ditambahkan ke keranjang!', 'success');
}

/**
 * Remove a product from the cart entirely.
 * @param {number} productId
 */
function removeFromCart(productId) {
  var cart = getCart();
  cart = cart.filter(function (item) {
    return item.productId !== productId;
  });
  saveCart(cart);
  updateCartCount();
}

/**
 * Update the quantity of a cart item.
 * @param {number} productId
 * @param {number} quantity - New quantity; removes if <= 0
 */
function updateCartItemQuantity(productId, quantity) {
  var cart = getCart();
  if (quantity <= 0) {
    removeFromCart(productId);
    return;
  }
  var product = getProductById(productId);
  if (product && quantity > product.stock) {
    showToast('Stok tidak mencukupi (tersisa ' + product.stock + ')', 'warning');
    return;
  }
  for (var i = 0; i < cart.length; i++) {
    if (cart[i].productId === productId) {
      cart[i].quantity = quantity;
      break;
    }
  }
  saveCart(cart);
  updateCartCount();
}

/**
 * Get the total price of all items in the cart.
 * @returns {number}
 */
function getCartTotal() {
  var cart = getCart();
  return cart.reduce(function (total, item) {
    return total + item.price * item.quantity;
  }, 0);
}

/**
 * Clear the entire cart.
 */
function clearCart() {
  saveCart([]);
  updateCartCount();
}

// ============================================================
// 4. AUTH UTILITIES
// ============================================================

/**
 * Check if a user is logged in.
 * @returns {Object|null}
 */
function checkAuth() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.user)) || null;
  } catch (e) {
    return null;
  }
}

/**
 * Get the current logged-in user.
 * @returns {Object|null}
 */
function getCurrentUser() {
  return checkAuth();
}

/**
 * Log out the current user: remove session and reload.
 */
function logout() {
  localStorage.removeItem(STORAGE_KEYS.user);
  showToast('Berhasil logout. Sampai jumpa!', 'success');
  setTimeout(function () {
    window.location.href = 'index.html';
  }, 800);
}

/**
 * Show/hide login & register buttons vs. user menu in the navbar.
 */
function updateNavAuth() {
  var user = checkAuth();
  var btnLogin = document.getElementById('btnLoginNav');
  var btnRegister = document.getElementById('btnRegisterNav');
  var userMenu = document.getElementById('userMenu');
  var userAvatar = document.getElementById('userAvatar');

  if (user) {
    if (btnLogin) btnLogin.style.display = 'none';
    if (btnRegister) btnRegister.style.display = 'none';
    if (userMenu) userMenu.style.display = 'flex';
    if (userAvatar) {
      userAvatar.textContent = user.name ? user.name.charAt(0).toUpperCase() : '👤';
    }
  } else {
    if (btnLogin) btnLogin.style.display = '';
    if (btnRegister) btnRegister.style.display = '';
    if (userMenu) userMenu.style.display = 'none';
  }
}

// ============================================================
// 5. PRODUCT UTILITIES
// ============================================================

/** Default product catalog – 18 products, 3 per category */
var DEFAULT_PRODUCTS = [
  // ---- Espresso Based ----
  {
    id: 1,
    name: 'Espresso',
    category: 'espresso',
    description: 'Shot espresso murni yang kaya dan bold, diseduh dari biji Arabika pilihan dengan crema sempurna.',
    price: 18000,
    image: 'https://images.unsplash.com/photo-1510707577719-ae7c14805e3a?w=400&h=400&fit=crop',
    rating: 4.7,
    stock: 50,
    available: true,
    popular: true
  },
  {
    id: 2,
    name: 'Americano',
    category: 'espresso',
    description: 'Espresso yang diencerkan dengan air panas, menghasilkan kopi hitam yang smooth namun tetap berkarakter.',
    price: 22000,
    image: 'https://images.unsplash.com/photo-1551030173-122aabc4489c?w=400&h=400&fit=crop',
    rating: 4.5,
    stock: 45,
    available: true,
    popular: false
  },
  {
    id: 3,
    name: 'Long Black',
    category: 'espresso',
    description: 'Double shot espresso di atas air panas, mempertahankan crema tebal dan rasa yang lebih intens dari Americano.',
    price: 28000,
    image: 'https://images.unsplash.com/photo-1497636577773-f1231844b336?w=400&h=400&fit=crop',
    rating: 4.4,
    stock: 40,
    available: true,
    popular: false
  },

  // ---- Coffee Milk ----
  {
    id: 4,
    name: 'Cafe Latte',
    category: 'coffee-milk',
    description: 'Perpaduan lembut espresso dan steamed milk dengan lapisan foam tipis, cocok untuk pecinta kopi susu.',
    price: 28000,
    image: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=400&h=400&fit=crop',
    rating: 4.8,
    stock: 60,
    available: true,
    popular: true
  },
  {
    id: 5,
    name: 'Cappuccino',
    category: 'coffee-milk',
    description: 'Komposisi klasik sepertiga espresso, sepertiga steamed milk, dan sepertiga foam tebal yang creamy.',
    price: 30000,
    image: 'https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=400&h=400&fit=crop',
    rating: 4.7,
    stock: 55,
    available: true,
    popular: true
  },
  {
    id: 6,
    name: 'Flat White',
    category: 'coffee-milk',
    description: 'Double ristretto dengan susu microfoam yang velvety, menghasilkan rasa kopi susu yang kuat dan halus.',
    price: 35000,
    image: 'https://images.unsplash.com/photo-1577968897966-3d4325b36b61?w=400&h=400&fit=crop',
    rating: 4.6,
    stock: 35,
    available: true,
    popular: false
  },

  // ---- Manual Brew ----
  {
    id: 7,
    name: 'V60 Pour Over',
    category: 'manual-brew',
    description: 'Kopi single origin diseduh dengan metode V60, menonjolkan karakter unik biji kopi dengan rasa yang clean.',
    price: 35000,
    image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&h=400&fit=crop',
    rating: 4.9,
    stock: 25,
    available: true,
    popular: true
  },
  {
    id: 8,
    name: 'Aeropress',
    category: 'manual-brew',
    description: 'Seduhan Aeropress menghasilkan kopi full-bodied dengan keasaman yang balance dan aftertaste manis.',
    price: 38000,
    image: 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?w=400&h=400&fit=crop',
    rating: 4.6,
    stock: 20,
    available: true,
    popular: false
  },
  {
    id: 9,
    name: 'French Press',
    category: 'manual-brew',
    description: 'Kopi full immersion dengan French Press, menghasilkan body yang tebal dan rasa yang kaya akan minyak kopi.',
    price: 32000,
    image: 'https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=400&h=400&fit=crop',
    rating: 4.5,
    stock: 30,
    available: true,
    popular: false
  },

  // ---- Signature Coffee ----
  {
    id: 10,
    name: 'Caramel Macchiato',
    category: 'signature',
    description: 'Espresso dengan vanilla syrup, steamed milk, dan drizzle karamel yang manis sempurna.',
    price: 38000,
    image: 'https://images.unsplash.com/photo-1485808191679-5f86510681a2?w=400&h=400&fit=crop',
    rating: 4.8,
    stock: 40,
    available: true,
    popular: true
  },
  {
    id: 11,
    name: 'Mocha',
    category: 'signature',
    description: 'Harmoni sempurna antara espresso, cokelat premium, dan steamed milk dengan whipped cream.',
    price: 40000,
    image: 'https://images.unsplash.com/photo-1578314675249-a6910f80cc4e?w=400&h=400&fit=crop',
    rating: 4.7,
    stock: 45,
    available: true,
    popular: true
  },
  {
    id: 12,
    name: 'Affogato',
    category: 'signature',
    description: 'Shot espresso panas dituangkan di atas vanilla gelato, perpaduan panas-dingin yang menggoda.',
    price: 45000,
    image: 'https://images.unsplash.com/photo-1579888944880-d98341245702?w=400&h=400&fit=crop',
    rating: 4.9,
    stock: 20,
    available: true,
    popular: true
  },

  // ---- Non-Coffee ----
  {
    id: 13,
    name: 'Hot Chocolate',
    category: 'non-coffee',
    description: 'Cokelat premium Belgium yang dilelehkan dengan susu hangat, disajikan dengan marshmallow lembut.',
    price: 30000,
    image: 'https://images.unsplash.com/photo-1542990253-0d0f5be5f0ed?w=400&h=400&fit=crop',
    rating: 4.6,
    stock: 35,
    available: true,
    popular: false
  },
  {
    id: 14,
    name: 'Matcha Latte',
    category: 'non-coffee',
    description: 'Bubuk matcha ceremonial grade dari Uji, Jepang, diseduh dengan susu segar dan sedikit madu.',
    price: 35000,
    image: 'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?w=400&h=400&fit=crop',
    rating: 4.7,
    stock: 30,
    available: true,
    popular: true
  },
  {
    id: 15,
    name: 'Vanilla Milkshake',
    category: 'non-coffee',
    description: 'Milkshake creamy dengan es krim vanilla premium dan susu segar, topping whipped cream.',
    price: 38000,
    image: 'https://images.unsplash.com/photo-1568901839119-631418a3910d?w=400&h=400&fit=crop',
    rating: 4.5,
    stock: 25,
    available: true,
    popular: false
  },

  // ---- Tea & Refreshment ----
  {
    id: 16,
    name: 'Green Tea',
    category: 'tea',
    description: 'Teh hijau organik premium yang diseduh dengan suhu sempurna, kaya antioksidan dan menyegarkan.',
    price: 20000,
    image: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=400&h=400&fit=crop',
    rating: 4.4,
    stock: 50,
    available: true,
    popular: false
  },
  {
    id: 17,
    name: 'Lemon Tea',
    category: 'tea',
    description: 'Teh hitam Ceylon dengan perasan lemon segar dan madu, tersedia panas atau dingin.',
    price: 22000,
    image: 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?w=400&h=400&fit=crop',
    rating: 4.3,
    stock: 45,
    available: true,
    popular: false
  },
  {
    id: 18,
    name: 'Berry Smoothie',
    category: 'tea',
    description: 'Blended smoothie dari campuran strawberry, blueberry, dan raspberry segar dengan yogurt.',
    price: 35000,
    image: 'https://images.unsplash.com/photo-1553530666-ba11a7da3888?w=400&h=400&fit=crop',
    rating: 4.6,
    stock: 25,
    available: true,
    popular: true
  }
];

/**
 * Seed default products into localStorage if not already present.
 */
function initializeProducts() {
  if (!localStorage.getItem(STORAGE_KEYS.products)) {
    localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(DEFAULT_PRODUCTS));
  }
}

/**
 * Get all products from localStorage.
 * @returns {Array}
 */
function getProducts() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.products)) || DEFAULT_PRODUCTS;
  } catch (e) {
    return DEFAULT_PRODUCTS;
  }
}

/**
 * Get a single product by its id.
 * @param {number} id
 * @returns {Object|null}
 */
function getProductById(id) {
  var products = getProducts();
  id = Number(id);
  for (var i = 0; i < products.length; i++) {
    if (products[i].id === id) return products[i];
  }
  return null;
}

// ============================================================
// 6. VOUCHER SYSTEM
// ============================================================

/** Default vouchers */
var DEFAULT_VOUCHERS = [
  {
    code: 'KOPI10',
    type: 'percent',
    discount: 10,
    minOrder: 50000,
    maxDiscount: 15000,
    active: true,
    expiryDate: '2027-12-31',
    description: 'Diskon 10% untuk semua minuman (maks Rp 15.000)'
  },
  {
    code: 'HEMAT20',
    type: 'percent',
    discount: 20,
    minOrder: 80000,
    maxDiscount: 30000,
    active: true,
    expiryDate: '2027-06-30',
    description: 'Diskon 20% untuk pesanan minimal Rp 80.000'
  },
  {
    code: 'GRATIS_ONGKIR',
    type: 'fixed',
    discount: 10000,
    minOrder: 40000,
    maxDiscount: 10000,
    active: true,
    expiryDate: '2027-12-31',
    description: 'Gratis ongkir senilai Rp 10.000'
  },
  {
    code: 'NEWUSER',
    type: 'percent',
    discount: 15,
    minOrder: 0,
    maxDiscount: 25000,
    active: true,
    expiryDate: '2027-12-31',
    description: 'Diskon 15% untuk pengguna baru (maks Rp 25.000)'
  }
];

/**
 * Seed default vouchers into localStorage if not already present.
 */
function initializeVouchers() {
  if (!localStorage.getItem(STORAGE_KEYS.vouchers)) {
    localStorage.setItem(STORAGE_KEYS.vouchers, JSON.stringify(DEFAULT_VOUCHERS));
  }
}

/**
 * Get all vouchers.
 * @returns {Array}
 */
function getVouchers() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.vouchers)) || DEFAULT_VOUCHERS;
  } catch (e) {
    return DEFAULT_VOUCHERS;
  }
}

/**
 * Validate a voucher code against the current cart total.
 * @param {string} code
 * @returns {Object} { valid: boolean, voucher: Object|null, discountAmount: number, message: string }
 */
function validateVoucher(code) {
  var vouchers = getVouchers();
  var voucher = null;
  var upperCode = (code || '').toUpperCase().trim();

  for (var i = 0; i < vouchers.length; i++) {
    if (vouchers[i].code === upperCode) {
      voucher = vouchers[i];
      break;
    }
  }

  if (!voucher) {
    return { valid: false, voucher: null, discountAmount: 0, message: 'Kode voucher tidak ditemukan.' };
  }
  if (!voucher.active) {
    return { valid: false, voucher: voucher, discountAmount: 0, message: 'Voucher sudah tidak aktif.' };
  }
  if (new Date(voucher.expiryDate) < new Date()) {
    return { valid: false, voucher: voucher, discountAmount: 0, message: 'Voucher sudah kedaluwarsa.' };
  }

  var cartTotal = getCartTotal();
  if (cartTotal < voucher.minOrder) {
    return {
      valid: false,
      voucher: voucher,
      discountAmount: 0,
      message: 'Minimum pembelian ' + formatRupiah(voucher.minOrder) + ' untuk voucher ini.'
    };
  }

  var discountAmount = 0;
  if (voucher.type === 'percent') {
    discountAmount = Math.floor(cartTotal * voucher.discount / 100);
    if (discountAmount > voucher.maxDiscount) {
      discountAmount = voucher.maxDiscount;
    }
  } else {
    discountAmount = voucher.discount;
    if (discountAmount > voucher.maxDiscount) {
      discountAmount = voucher.maxDiscount;
    }
  }

  return {
    valid: true,
    voucher: voucher,
    discountAmount: discountAmount,
    message: 'Voucher berhasil! Diskon ' + formatRupiah(discountAmount)
  };
}

// ============================================================
// 7. ORDER UTILITIES
// ============================================================

/**
 * Get all orders from localStorage.
 * @returns {Array}
 */
function getOrders() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.orders)) || [];
  } catch (e) {
    return [];
  }
}

/**
 * Save a new order.
 * @param {Object} order
 */
function saveOrder(order) {
  var orders = getOrders();
  orders.push(order);
  localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders));
}

/**
 * Get orders belonging to a specific user.
 * @param {number|string} userId
 * @returns {Array}
 */
function getOrdersByUser(userId) {
  var orders = getOrders();
  return orders.filter(function (order) {
    return String(order.userId) === String(userId);
  });
}

/**
 * Update the status of an order.
 * @param {string} orderId
 * @param {string} status - e.g. 'pending', 'processing', 'completed', 'cancelled'
 */
function updateOrderStatus(orderId, status) {
  var orders = getOrders();
  for (var i = 0; i < orders.length; i++) {
    if (orders[i].orderId === orderId) {
      orders[i].status = status;
      orders[i].updatedAt = new Date().toISOString();
      break;
    }
  }
  localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders));
}

// ============================================================
// 8. FAVORITES UTILITIES
// ============================================================

/**
 * Get the favorites array for the current user.
 * @returns {Array} Array of product IDs
 */
function getFavorites() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.favorites)) || [];
  } catch (e) {
    return [];
  }
}

/**
 * Toggle a product in/out of favorites.
 * @param {number} productId
 * @returns {boolean} true if added, false if removed
 */
function toggleFavorite(productId) {
  productId = Number(productId);
  var favorites = getFavorites();
  var index = favorites.indexOf(productId);
  if (index > -1) {
    favorites.splice(index, 1);
    localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favorites));
    showToast('Dihapus dari favorit', 'info');
    return false;
  } else {
    favorites.push(productId);
    localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favorites));
    showToast('Ditambahkan ke favorit ❤️', 'success');
    return true;
  }
}

/**
 * Check whether a product is in the favorites list.
 * @param {number} productId
 * @returns {boolean}
 */
function isFavorite(productId) {
  productId = Number(productId);
  return getFavorites().indexOf(productId) > -1;
}

// ============================================================
// 9. MODAL UTILITIES
// ============================================================

/**
 * Open a modal by its element ID.
 * @param {string} modalId
 */
function openModal(modalId) {
  var modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('active');
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
  }
}

/**
 * Close a modal by its element ID.
 * @param {string} modalId
 */
function closeModal(modalId) {
  var modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('active');
    modal.style.display = 'none';
    document.body.style.overflow = '';
  }
}

// ============================================================
// 10. NAVBAR FUNCTIONALITY
// ============================================================

/**
 * Highlight the navbar link matching the current page.
 */
function highlightActiveNav() {
  var currentPage = window.location.pathname.split('/').pop() || 'index.html';
  var links = document.querySelectorAll('.nav-menu a');
  links.forEach(function (link) {
    var href = link.getAttribute('href');
    if (href === currentPage) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });
}

/**
 * Setup the navbar scroll effect (background opacity change).
 */
function setupNavbarScroll() {
  var navbar = document.getElementById('navbar');
  if (!navbar) return;

  function onScroll() {
    if (window.scrollY > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll(); // initial state
}

/**
 * Setup the mobile hamburger toggle.
 */
function setupMobileNav() {
  var toggle = document.getElementById('navToggle');
  var menu = document.getElementById('navMenu');
  if (!toggle || !menu) return;

  toggle.addEventListener('click', function () {
    toggle.classList.toggle('active');
    menu.classList.toggle('active');
  });

  // Close menu when a link is clicked
  var menuLinks = menu.querySelectorAll('a');
  menuLinks.forEach(function (link) {
    link.addEventListener('click', function () {
      toggle.classList.remove('active');
      menu.classList.remove('active');
    });
  });
}

/**
 * Setup user dropdown toggle.
 */
function setupUserDropdown() {
  var avatarBtn = document.getElementById('userAvatar');
  var dropdown = document.getElementById('userDropdown');
  if (!avatarBtn || !dropdown) return;

  avatarBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    dropdown.classList.toggle('active');
  });

  // Close dropdown when clicking outside
  document.addEventListener('click', function (e) {
    if (!dropdown.contains(e.target) && e.target !== avatarBtn) {
      dropdown.classList.remove('active');
    }
  });

  // Logout button
  var logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', function (e) {
      e.preventDefault();
      logout();
    });
  }
}

// ============================================================
// 11. SMOOTH SCROLL FOR ANCHOR LINKS
// ============================================================

function setupSmoothScroll() {
  document.addEventListener('click', function (e) {
    var link = e.target.closest('a[href^="#"]');
    if (!link) return;
    var targetId = link.getAttribute('href');
    if (targetId === '#' || targetId.length <= 1) return;
    var target = document.querySelector(targetId);
    if (target) {
      e.preventDefault();
      var navbarHeight = 70;
      var targetPosition = target.getBoundingClientRect().top + window.pageYOffset - navbarHeight;
      window.scrollTo({ top: targetPosition, behavior: 'smooth' });
    }
  });
}

// ============================================================
// 12. CLOSE MODALS ON OVERLAY CLICK
// ============================================================

function setupModalOverlayClose() {
  document.addEventListener('click', function (e) {
    if (e.target.classList.contains('modal') && e.target.classList.contains('active')) {
      closeModal(e.target.id);
    }
  });

  // Close modals with Escape key
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      var activeModals = document.querySelectorAll('.modal.active');
      activeModals.forEach(function (modal) {
        closeModal(modal.id);
      });
    }
  });
}

// ============================================================
// 13. RATING STARS HELPER
// ============================================================

/**
 * Generate HTML for star rating display.
 * @param {number} rating - Value between 0 and 5
 * @returns {string} HTML string of star characters
 */
function renderStars(rating) {
  var html = '';
  var fullStars = Math.floor(rating);
  var halfStar = rating % 1 >= 0.5;
  for (var i = 0; i < fullStars; i++) {
    html += '<span class="star filled">★</span>';
  }
  if (halfStar) {
    html += '<span class="star half">★</span>';
    fullStars++;
  }
  for (var j = fullStars; j < 5; j++) {
    html += '<span class="star empty">☆</span>';
  }
  return html;
}

// ============================================================
// 14. DOMContentLoaded – BOOTSTRAP EVERYTHING
// ============================================================

document.addEventListener('DOMContentLoaded', function () {
  // Seed data
  initializeProducts();
  initializeVouchers();

  // UI state
  updateCartCount();
  updateNavAuth();

  // Navbar
  setupNavbarScroll();
  setupMobileNav();
  highlightActiveNav();
  setupUserDropdown();

  // Global UX
  setupSmoothScroll();
  setupModalOverlayClose();
});
