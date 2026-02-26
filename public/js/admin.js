// State Management
let currentUser = JSON.parse(localStorage.getItem('user')) || null;
let currentToken = localStorage.getItem('token') || null;

// Redirect if not admin
if (!currentUser || !currentUser.is_admin || !currentToken) {
    location.href = '/';
}

document.addEventListener('DOMContentLoaded', () => {
    loadAdminProducts();
    loadAdminUsers();
});

async function loadAdminProducts() {
    const list = document.getElementById('admin-products-list');
    list.innerHTML = '<tr><td colspan="5">Carregando produtos...</td></tr>';

    try {
        const res = await fetch('/api/products/admin/all', {
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        const products = await res.json();

        list.innerHTML = products.map(p => `
            <tr>
                <td>
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <img src="${p.image_url || 'https://picsum.photos/50/50?seed=' + p.id}" width="40" height="40" style="object-fit: cover; border-radius: 4px;">
                        <span>${p.title}</span>
                    </div>
                </td>
                <td>
                    <button class="btn btn-text btn-sm" onclick="viewSeller(${p.seller_id})">
                        <i data-lucide="user" size="14"></i> ${p.seller_name}
                    </button>
                </td>
                <td>${p.price.toLocaleString('pt-MZ', { style: 'currency', currency: 'MZN' })}</td>
                <td><span class="status-badge status-${p.status}">${p.status}</span></td>
                <td>
                    <div class="action-btns">
                        ${p.status !== 'approved' ? `<button class="btn btn-secondary btn-sm" onclick="updateStatus(${p.id}, 'approved')">Aprovar</button>` : ''}
                        ${p.status !== 'rejected' ? `<button class="btn btn-outline btn-sm" onclick="updateStatus(${p.id}, 'rejected')">Rejeitar</button>` : ''}
                    </div>
                </td>
            </tr>
        `).join('');
    } catch (err) {
        list.innerHTML = '<tr><td colspan="5">Erro ao carregar produtos.</td></tr>';
    }
}

async function updateStatus(id, status) {
    try {
        const res = await fetch(`/api/products/${id}/status`, {
            method: 'PATCH',
            headers: { 
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentToken}`
            },
            body: JSON.stringify({ status })
        });
        const result = await res.json();
        if (result.error) throw new Error(result.error);
        
        loadAdminProducts();
    } catch (err) {
        alert(err.message);
    }
}

async function loadAdminUsers() {
    const list = document.getElementById('admin-users-list');
    list.innerHTML = '<tr><td colspan="4">Carregando vendedores...</td></tr>';

    try {
        const res = await fetch('/api/users', {
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        const users = await res.json();

        list.innerHTML = users.map(u => `
            <tr>
                <td>${u.name} ${u.is_admin ? '<span class="status-badge status-approved">Admin</span>' : ''}</td>
                <td>${u.email}</td>
                <td>${u.province}</td>
                <td>
                    ${!u.is_admin ? `<button class="btn btn-outline btn-sm" onclick="deleteUser(${u.id})">Remover</button>` : '-'}
                </td>
            </tr>
        `).join('');
    } catch (err) {
        list.innerHTML = '<tr><td colspan="4">Erro ao carregar vendedores.</td></tr>';
    }
}

async function deleteUser(id) {
    if (!confirm('Tem certeza que deseja remover este vendedor? Todos os seus produtos serão afetados.')) return;
    
    try {
        const res = await fetch(`/api/users/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        const result = await res.json();
        if (result.error) throw new Error(result.error);
        
        loadAdminUsers();
    } catch (err) {
        alert(err.message);
    }
}

async function viewSeller(id) {
    const details = document.getElementById('seller-details');
    details.innerHTML = '<p>Carregando perfil...</p>';
    showModal('seller-modal');

    try {
        const res = await fetch(`/api/users/${id}`, {
            headers: { 'Authorization': `Bearer ${currentToken}` }
        });
        const user = await res.json();

        details.innerHTML = `
            <div class="seller-info-item">
                <label>Nome Completo</label>
                <p>${user.name}</p>
            </div>
            <div class="seller-info-item">
                <label>Email</label>
                <p>${user.email}</p>
            </div>
            <div class="seller-info-item">
                <label>Telefone</label>
                <p>${user.phone || 'Não informado'}</p>
            </div>
            <div class="seller-info-item">
                <label>Província</label>
                <p>${user.province}</p>
            </div>
            <div class="seller-info-item">
                <label>Membro desde</label>
                <p>${new Date(user.created_at).toLocaleDateString('pt-MZ')}</p>
            </div>
            <div style="margin-top: 20px;">
                <a href="https://wa.me/${user.phone}" target="_blank" class="btn btn-secondary btn-block">
                    <i data-lucide="message-circle"></i> Contactar via WhatsApp
                </a>
            </div>
        `;
        lucide.createIcons();
    } catch (err) {
        details.innerHTML = '<p class="error">Erro ao carregar perfil.</p>';
    }
}

function showModal(id) {
    document.getElementById(id).style.display = 'block';
}

function hideModal(id) {
    document.getElementById(id).style.display = 'none';
}

function showTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.add('hidden'));
    document.getElementById(`${tabId}-tab`).classList.remove('hidden');
    
    document.querySelectorAll('.side-nav .btn').forEach(btn => btn.classList.remove('active'));
    event.currentTarget.classList.add('active');
}
