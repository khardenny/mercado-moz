// State Management
let currentUser = JSON.parse(localStorage.getItem('user')) || null;
let currentToken = localStorage.getItem('token') || null;

if (!currentUser || !currentToken) {
    location.href = '/';
}

document.addEventListener('DOMContentLoaded', () => {
    loadMyProducts();
    setupDashboardListeners();
});

async function loadMyProducts() {
    const grid = document.getElementById('my-products-grid');
    grid.innerHTML = '<div class="loading">Carregando seus produtos...</div>';

    try {
        const res = await fetch(`/api/products/seller/${currentUser.id}`);
        const products = await res.json();

        if (products.length === 0) {
            grid.innerHTML = '<div class="no-results">Você ainda não tem produtos publicados.</div>';
            return;
        }

        grid.innerHTML = products.map(p => `
            <div class="product-card">
                <span class="status-badge status-${p.status}">${p.status}</span>
                <img src="${p.image_url || 'https://picsum.photos/400/300?seed=' + p.id}" alt="${p.title}" class="product-image">
                <div class="product-info">
                    <div class="product-price">${p.price.toLocaleString('pt-MZ', { style: 'currency', currency: 'MZN' })}</div>
                    <h3 class="product-title">${p.title}</h3>
                    <div class="product-meta">
                        <span><i data-lucide="map-pin" size="14"></i> ${p.location}</span>
                    </div>
                </div>
            </div>
        `).join('');
        
        lucide.createIcons();
    } catch (err) {
        grid.innerHTML = '<div class="error">Erro ao carregar seus produtos.</div>';
    }
}

function setupDashboardListeners() {
    // Image Preview
    const imageInput = document.getElementById('product-image-input');
    const preview = document.getElementById('image-preview');
    const hiddenUrl = document.getElementById('image-url-hidden');

    imageInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                preview.innerHTML = `<img src="${event.target.result}" alt="Preview">`;
                hiddenUrl.value = event.target.result;
            };
            reader.readAsDataURL(file);
        }
    });

    // AI Analyze
    document.getElementById('ai-analyze-btn').addEventListener('click', async () => {
        const base64 = hiddenUrl.value;
        if (!base64) return alert('Por favor, carregue uma foto primeiro.');

        const btn = document.getElementById('ai-analyze-btn');
        const originalText = btn.innerHTML;
        btn.innerHTML = '<i data-lucide="loader" class="spin"></i> Analisando...';
        btn.disabled = true;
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
            
            document.getElementById('product-title').value = analysis.title;
            document.getElementById('product-description').value = analysis.description;
            document.getElementById('product-price').value = analysis.estimatedPrice;
            
            alert('IA analisou a foto e preencheu os campos para você!');
        } catch (err) {
            alert('Erro ao analisar imagem: ' + err.message);
        } finally {
            btn.innerHTML = originalText;
            btn.disabled = false;
            lucide.createIcons();
        }
    });

    // AI Generate Modal
    document.getElementById('ai-generate-btn').addEventListener('click', () => {
        showModal('ai-generate-modal');
    });

    document.getElementById('ai-gen-submit').addEventListener('click', async () => {
        const prompt = document.getElementById('ai-gen-prompt').value;
        const ratio = document.getElementById('ai-gen-ratio').value;
        if (!prompt) return alert('Descreva o que quer gerar.');

        const btn = document.getElementById('ai-gen-submit');
        btn.innerHTML = 'Gerando...';
        btn.disabled = true;

        try {
            const res = await fetch('/api/ai/generate', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${currentToken}`
                },
                body: JSON.stringify({ prompt, aspectRatio: ratio })
            });
            const result = await res.json();
            
            const resultDiv = document.getElementById('ai-gen-result');
            const resultImg = document.getElementById('ai-gen-img');
            resultImg.src = result.imageUrl;
            resultDiv.classList.remove('hidden');
        } catch (err) {
            alert('Erro ao gerar imagem: ' + err.message);
        } finally {
            btn.innerHTML = 'Gerar Imagem';
            btn.disabled = false;
        }
    });

    document.getElementById('ai-gen-use').addEventListener('click', () => {
        const imageUrl = document.getElementById('ai-gen-img').src;
        preview.innerHTML = `<img src="${imageUrl}" alt="Preview">`;
        hiddenUrl.value = imageUrl;
        hideModal('ai-generate-modal');
    });

    // AI Edit Modal
    document.getElementById('ai-edit-btn').addEventListener('click', () => {
        if (!hiddenUrl.value) return alert('Carregue uma foto primeiro para editar.');
        showModal('ai-edit-modal');
    });

    document.getElementById('ai-edit-submit').addEventListener('click', async () => {
        const prompt = document.getElementById('ai-edit-prompt').value;
        const base64 = hiddenUrl.value;
        if (!prompt) return alert('Descreva o que quer mudar.');

        const btn = document.getElementById('ai-edit-submit');
        btn.innerHTML = 'Editando...';
        btn.disabled = true;

        try {
            const res = await fetch('/api/ai/edit', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${currentToken}`
                },
                body: JSON.stringify({ 
                    image: base64.split(',')[1], 
                    mimeType: base64.split(';')[0].split(':')[1],
                    prompt 
                })
            });
            const result = await res.json();
            
            const resultDiv = document.getElementById('ai-edit-result');
            const resultImg = document.getElementById('ai-edit-img');
            resultImg.src = result.imageUrl;
            resultDiv.classList.remove('hidden');
        } catch (err) {
            alert('Erro ao editar imagem: ' + err.message);
        } finally {
            btn.innerHTML = 'Editar Imagem';
            btn.disabled = false;
        }
    });

    document.getElementById('ai-edit-use').addEventListener('click', () => {
        const imageUrl = document.getElementById('ai-edit-img').src;
        preview.innerHTML = `<img src="${imageUrl}" alt="Preview">`;
        hiddenUrl.value = imageUrl;
        hideModal('ai-edit-modal');
    });

    // Form Submit
    document.getElementById('add-product-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = Object.fromEntries(formData);
        data.image_url = hiddenUrl.value;

        try {
            const res = await fetch('/api/products', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${currentToken}`
                },
                body: JSON.stringify(data)
            });
            const result = await res.json();
            if (result.error) throw new Error(result.error);

            alert('Produto enviado para aprovação!');
            hideModal('add-product-modal');
            loadMyProducts();
        } catch (err) {
            alert(err.message);
        }
    });
}

function showModal(id) {
    document.getElementById(id).style.display = 'block';
}

function hideModal(id) {
    document.getElementById(id).style.display = 'none';
}

window.onclick = (event) => {
    if (event.target.className === 'modal') {
        event.target.style.display = 'none';
    }
};
