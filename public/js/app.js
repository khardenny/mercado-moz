// State Management
let currentUser = JSON.parse(localStorage.getItem('user')) || null;
let currentToken = localStorage.getItem('token') || null;

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    updateAuthUI();
    loadProducts();
    setupEventListeners();
    checkLightMode();
});

// UI Updates
function updateAuthUI() {
    const authLinks = document.getElementById('auth-links');
    const userMenu = document.getElementById('user-menu');
    const userName = document.getElementById('user-name');

    if (currentUser) {
        authLinks.classList.add('hidden');
        userMenu.classList.remove('hidden');
        userName.textContent = `Olá, ${currentUser.name.split(' ')[0]}`;
        
        // Show Admin link if admin
        if (currentUser.is_admin) {
            const adminLink = document.createElement('button');
            adminLink.className = 'btn btn-outline';
            adminLink.innerHTML = '<i data-lucide="shield"></i> Admin';
            adminLink.onclick = () => location.href = '/admin.html';
            userMenu.insertBefore(adminLink, userMenu.firstChild);
            lucide.createIcons();
        }
    } else {
        authLinks.classList.remove('hidden');
        userMenu.classList.add('hidden');
    }
}

// Event Listeners
function setupEventListeners() {
    // Logout
    document.getElementById('logout-btn')?.addEventListener('click', () => {
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        currentUser = null;
        currentToken = null;
        updateAuthUI();
        location.reload();
    });

    // Login Form
    document.getElementById('login-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData);

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            const result = await res.json();
            if (result.error) throw new Error(result.error);

            localStorage.setItem('token', result.token);
            localStorage.setItem('user', JSON.stringify(result.user));
            location.reload();
        } catch (err) {
            alert(err.message);
        }
    });

    // Register Form
    document.getElementById('register-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData);

        try {
            const res = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            const result = await res.json();
            if (result.error) throw new Error(result.error);

            alert('Cadastro realizado! Agora faça login.');
            hideModal('register-modal');
            showModal('login-modal');
        } catch (err) {
            alert(err.message);
        }
    });

    // Filters
    document.getElementById('apply-filters')?.addEventListener('click', () => {
        const province = document.getElementById('province-filter').value;
        loadProducts({ province });
    });

    // Search
    document.getElementById('search-btn')?.addEventListener('click', () => {
        const search = document.getElementById('search-input').value;
        loadProducts({ search });
    });

    // AI Visual Search
    const visualSearchBtn = document.getElementById('ai-visual-search-btn');
    const visualSearchInput = document.getElementById('ai-visual-search-input');

    visualSearchBtn?.addEventListener('click', () => visualSearchInput.click());

    visualSearchInput?.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (event) => {
            const base64 = event.target.result;
            visualSearchBtn.innerHTML = '<i data-lucide="loader" class="spin"></i>';
            lucide.createIcons();

            try {
                const res = await fetch('/api/ai/analyze', {
                    method: 'POST',
                    headers: { 
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${currentToken}`
                    },
                    body: JSON.stringify({ 
                        image: base64.split(',')[1], 
                        mimeType: base64.split(';')[0].split(':')[1] 
                    })
                });
                const analysis = await res.json();
                
                document.getElementById('search-input').value = analysis.title;
                loadProducts({ search: analysis.title });
                alert(`IA identificou: ${analysis.title}. Pesquisando...`);
            } catch (err) {
                alert('Erro na pesquisa visual: ' + err.message);
            } finally {
                visualSearchBtn.innerHTML = '<i data-lucide="camera"></i>';
                lucide.createIcons();
            }
        };
        reader.readAsDataURL(file);
    });

    // AI Nearby Sellers
    document.getElementById('ai-nearby-btn')?.addEventListener('click', () => {
        if (!navigator.geolocation) return alert('Geolocalização não suportada.');

        const btn = document.getElementById('ai-nearby-btn');
        btn.innerHTML = '<i data-lucide="loader" class="spin"></i>';
        lucide.createIcons();

        navigator.geolocation.getCurrentPosition(async (pos) => {
            const { latitude, longitude } = pos.coords;
            const query = document.getElementById('search-input').value || 'vendedores de produtos';

            try {
                const res = await fetch('/api/ai/nearby', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ query, lat: latitude, lng: longitude })
                });
                const results = await res.json();
                
                alert(`IA encontrou informações próximas: ${results.text}`);
                // In a real app, we'd map these results to the product list
            } catch (err) {
                alert('Erro ao buscar próximos: ' + err.message);
            } finally {
                btn.innerHTML = '<i data-lucide="map-pin"></i>';
                lucide.createIcons();
            }
        }, () => {
            alert('Permissão de localização negada.');
            btn.innerHTML = '<i data-lucide="map-pin"></i>';
            lucide.createIcons();
        });
    });

    // Light Mode Toggle
    document.getElementById('toggle-light-mode')?.addEventListener('click', () => {
        const isLight = document.body.classList.toggle('light-mode');
        localStorage.setItem('lightMode', isLight);
    });
}

// Product Loading
async function loadProducts(filters = {}) {
    const grid = document.getElementById('products-grid');
    grid.innerHTML = '<div class="loading">Carregando produtos...</div>';

    const query = new URLSearchParams(filters).toString();
    try {
        const res = await fetch(`/api/products?${query}`);
        const products = await res.json();

        if (products.length === 0) {
            grid.innerHTML = '<div class="no-results">Nenhum produto encontrado.</div>';
            return;
        }

        grid.innerHTML = products.map(p => `
            <div class="product-card ${p.is_sponsored ? 'sponsored' : ''}">
                ${p.is_sponsored ? '<span class="badge">Patrocinado</span>' : ''}
                <img src="${p.image_url || 'https://picsum.photos/400/300?seed=' + p.id}" alt="${p.title}" class="product-image" loading="lazy">
                <div class="product-info">
                    <div class="product-price">${p.price.toLocaleString('pt-MZ', { style: 'currency', currency: 'MZN' })}</div>
                    <h3 class="product-title">${p.title}</h3>
                    <div class="product-meta">
                        <span><i data-lucide="map-pin" size="14"></i> ${p.location}</span>
                        <span><i data-lucide="user" size="14"></i> ${p.seller_name}</span>
                    </div>
                    <a href="https://wa.me/${p.whatsapp_number || '258840000000'}?text=Olá, estou interessado no produto: ${p.title}" 
                       target="_blank" class="btn btn-secondary btn-block">
                        <i data-lucide="message-circle"></i> WhatsApp
                    </a>
                </div>
            </div>
        `).join('');
        
        lucide.createIcons();
    } catch (err) {
        grid.innerHTML = '<div class="error">Erro ao carregar produtos.</div>';
    }
}

// Modal Helpers
function showModal(id) {
    document.getElementById(id).style.display = 'block';
}

function hideModal(id) {
    document.getElementById(id).style.display = 'none';
}

// Light Mode Check
function checkLightMode() {
    if (localStorage.getItem('lightMode') === 'true') {
        document.body.classList.add('light-mode');
    }
}

// Close modals on outside click
window.onclick = (event) => {
    if (event.target.className === 'modal') {
        event.target.style.display = 'none';
    }
};
