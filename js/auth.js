/**
 * SmartCafe - auth.js
 * Handles authentication (login, register, user management, and password toggle).
 */

const DEFAULT_USERS = [
  {
    id: 'user_admin',
    name: 'Admin SmartCafe',
    email: 'admin@smartcafe.id',
    phone: '081234567890',
    password: 'admin123',
    role: 'admin',
    createdAt: '2026-01-01T00:00:00.000Z'
  },
  {
    id: 'user_demo',
    name: 'Dimas Pratama',
    email: 'user@smartcafe.id',
    phone: '081298765432',
    password: 'user123',
    role: 'customer',
    createdAt: '2026-02-15T10:30:00.000Z'
  }
];

document.addEventListener('DOMContentLoaded', function () {
  initializeDefaultUsers();
  setupLoginForm();
  setupRegisterForm();
  setupPasswordToggles();
});

/**
 * Initialize default users in localStorage if not already present
 */
function initializeDefaultUsers() {
  const users = getUsers();
  if (!users || users.length === 0) {
    localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(DEFAULT_USERS));
  }
}

/**
 * Get all users from localStorage
 */
function getUsers() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.users)) || [];
  } catch (e) {
    return [];
  }
}

/**
 * Save users array to localStorage
 */
function saveUsers(users) {
  localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
}

/**
 * Setup login form submission
 */
function setupLoginForm() {
  const loginForm = document.getElementById('loginForm');
  if (!loginForm) return;

  // Auto-fill demo credentials if clicked on helper badge
  const demoBadges = document.querySelectorAll('.demo-credential-pill');
  demoBadges.forEach(pill => {
    pill.addEventListener('click', function () {
      const email = this.getAttribute('data-email');
      const pass = this.getAttribute('data-password');
      if (email && pass) {
        document.getElementById('loginEmail').value = email;
        document.getElementById('loginPassword').value = pass;
        showToast(`Mengisi data demo untuk ${email}`, 'info');
      }
    });
  });

  loginForm.addEventListener('submit', function (e) {
    e.preventDefault();

    const emailInput = document.getElementById('loginEmail');
    const passwordInput = document.getElementById('loginPassword');

    const email = emailInput ? emailInput.value.trim().toLowerCase() : '';
    const password = passwordInput ? passwordInput.value : '';

    if (!email || !password) {
      showToast('Silakan isi email dan password.', 'warning');
      return;
    }

    const users = getUsers();
    const user = users.find(u => u.email.toLowerCase() === email && u.password === password);

    if (!user) {
      showToast('Email atau password salah! Periksa kembali.', 'error');
      return;
    }

    // Save session in localStorage
    const sessionUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      createdAt: user.createdAt
    };
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(sessionUser));

    showToast(`Selamat datang kembali, ${user.name}!`, 'success');

    setTimeout(() => {
      if (user.role === 'admin') {
        window.location.href = 'admin/dashboard.html';
      } else {
        // Redirect to profile or home
        const redirect = new URLSearchParams(window.location.search).get('redirect') || 'index.html';
        window.location.href = redirect;
      }
    }, 1000);
  });
}

/**
 * Setup register form submission
 */
function setupRegisterForm() {
  const registerForm = document.getElementById('registerForm');
  if (!registerForm) return;

  registerForm.addEventListener('submit', function (e) {
    e.preventDefault();

    const nameInput = document.getElementById('registerName');
    const emailInput = document.getElementById('registerEmail');
    const phoneInput = document.getElementById('registerPhone');
    const passwordInput = document.getElementById('registerPassword');
    const confirmPasswordInput = document.getElementById('registerConfirmPassword');

    const name = nameInput ? nameInput.value.trim() : '';
    const email = emailInput ? emailInput.value.trim().toLowerCase() : '';
    const phone = phoneInput ? phoneInput.value.trim() : '';
    const password = passwordInput ? passwordInput.value : '';
    const confirmPassword = confirmPasswordInput ? confirmPasswordInput.value : '';

    // Validations
    if (!name || name.length < 3) {
      showToast('Nama lengkap minimal 3 karakter.', 'warning');
      if (nameInput) nameInput.focus();
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      showToast('Format email tidak valid.', 'warning');
      if (emailInput) emailInput.focus();
      return;
    }

    const phoneRegex = /^08[0-9]{8,12}$/;
    if (!phone || !phoneRegex.test(phone)) {
      showToast('Nomor WhatsApp harus valid diawali 08 (10-14 digit).', 'warning');
      if (phoneInput) phoneInput.focus();
      return;
    }

    if (!password || password.length < 6) {
      showToast('Password minimal 6 karakter.', 'warning');
      if (passwordInput) passwordInput.focus();
      return;
    }

    if (password !== confirmPassword) {
      showToast('Konfirmasi password tidak cocok!', 'error');
      if (confirmPasswordInput) confirmPasswordInput.focus();
      return;
    }

    const users = getUsers();
    const exists = users.find(u => u.email.toLowerCase() === email);
    if (exists) {
      showToast('Email ini sudah terdaftar. Silakan gunakan email lain atau login.', 'error');
      return;
    }

    // Create new customer
    const newUser = {
      id: 'user_' + Date.now(),
      name: name,
      email: email,
      phone: phone,
      password: password,
      role: 'customer',
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    saveUsers(users);

    showToast('Pendaftaran akun berhasil! Silakan masuk.', 'success');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 1200);
  });
}

/**
 * Setup password toggle buttons (Show/Hide password)
 */
function setupPasswordToggles() {
  const toggleButtons = document.querySelectorAll('.btn-toggle-password');
  toggleButtons.forEach(btn => {
    btn.addEventListener('click', function () {
      const targetId = this.getAttribute('data-target');
      const input = document.getElementById(targetId);
      if (!input) return;

      if (input.type === 'password') {
        input.type = 'text';
        this.textContent = '👁️';
        this.title = 'Sembunyikan password';
      } else {
        input.type = 'password';
        this.textContent = '👁️‍🗨️';
        this.title = 'Tampilkan password';
      }
    });
  });
}
