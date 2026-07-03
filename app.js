// ===== CONFIGURACIÓN INICIAL =====
const API = 'http://localhost:8081'; // Puedes cambiar esta URL según tu backend
const SESSION_TIMEOUT = 30 * 60 * 1000; // 30 minutos en milisegundos

// ===== ESTADO DE LA APLICACIÓN =====
let currentUser = {
    name: localStorage.getItem('userName') || 'Usuario',
    role: localStorage.getItem('userRole') || 'Administrador',
    email: localStorage.getItem('userEmail') || 'usuario@empresa.com'
};

let sessionTimer = null;

// ===== INICIALIZACIÓN =====
document.addEventListener('DOMContentLoaded', () => {
    // Verificar autenticación
    const token = localStorage.getItem('authToken');
    if (!token && window.location.pathname.includes('dashboard')) {
        window.location.href = 'index.html';
        return;
    }
    
    // Inicializar interfaz
    initializeDashboard();
    
    // Configurar timer de sesión
    setupSessionTimer();
    
    // Cargar datos iniciales
    loadDashboardData();
});

// ===== FUNCIONES DE AUTENTICACIÓN =====
function initializeDashboard() {
    // Configurar usuario
    document.getElementById('userAvatar').textContent = currentUser.name.charAt(0).toUpperCase();
    document.getElementById('userName').textContent = currentUser.name;
    document.getElementById('userRole').textContent = currentUser.role;
    
    // Configurar navegación
    setupNavigation();
    
    // Configurar fecha actual
    updateCurrentDate();
    
    // Configurar listeners de formularios
    setupFormListeners();
    
    // Configurar búsquedas y filtros
    setupSearchAndFilters();
}

function logout() {
    // Limpiar localStorage
    localStorage.removeItem('authToken');
    localStorage.removeItem('userName');
    localStorage.removeItem('userRole');
    localStorage.removeItem('userEmail');
    
    // Limpiar session timer
    if (sessionTimer) {
        clearTimeout(sessionTimer);
    }
    
    // Redirigir al login
    window.location.href = 'index.html';
}

function setupSessionTimer() {
    // Resetear timer en interacción del usuario
    const resetSessionTimer = () => {
        if (sessionTimer) {
            clearTimeout(sessionTimer);
        }
        sessionTimer = setTimeout(() => {
            showToast('Sesión expirada por inactividad', 'warning');
            logout();
        }, SESSION_TIMEOUT);
    };
    
    // Resetear timer en eventos de interacción
    document.addEventListener('click', resetSessionTimer);
    document.addEventListener('keypress', resetSessionTimer);
    document.addEventListener('mousemove', resetSessionTimer);
    
    // Iniciar timer
    resetSessionTimer();
}

// ===== FUNCIONES DE NAVEGACIÓN =====
function setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const sectionId = item.dataset.section;
            switchSection(sectionId);
            
            // Actualizar estado activo
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');
        });
    });
}

function switchSection(sectionId) {
    // Ocultar todas las secciones
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active-section');
        section.style.display = 'none';
    });
    
    // Mostrar sección seleccionada
    const targetSection = document.getElementById(`section-${sectionId}`);
    if (targetSection) {
        targetSection.style.display = 'block';
        setTimeout(() => {
            targetSection.classList.add('active-section');
        }, 50);
    }
    
    // Cargar datos específicos de la sección
    loadSectionData(sectionId);
}

// ===== FUNCIONES DE FECHA =====
function updateCurrentDate() {
    const now = new Date();
    const options = { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    };
    
    const formattedDate = now.toLocaleDateString('es-ES', options);
    const dateElement = document.getElementById('currentDate');
    
    if (dateElement) {
        dateElement.textContent = formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1);
    }
}

// ===== FUNCIONES DE FORMULARIOS =====
function setupFormListeners() {
    // Formulario de producto
    const productForm = document.getElementById('newProductForm');
    if (productForm) {
        productForm.addEventListener('submit', handleProductSubmit);
    }
    
    // Modal de registro (login)
    const registerLink = document.getElementById('registerLink');
    const registerModal = document.getElementById('registerModal');
    const closeModal = document.querySelector('.close-modal');
    
    if (registerLink && registerModal) {
        registerLink.addEventListener('click', (e) => {
            e.preventDefault();
            registerModal.classList.add('show');
        });
    }
    
    if (closeModal && registerModal) {
        closeModal.addEventListener('click', () => {
            registerModal.classList.remove('show');
        });
        
        // Cerrar modal al hacer clic fuera
        registerModal.addEventListener('click', (e) => {
            if (e.target === registerModal) {
                registerModal.classList.remove('show');
            }
        });
    }
}

function showForm(formId) {
    const formModal = document.getElementById(formId);
    if (formModal) {
        formModal.classList.add('show');
        
        // Desplazarse al inicio del modal
        setTimeout(() => {
            formModal.scrollTop = 0;
        }, 100);
    }
}

function hideForm(formId) {
    const formModal = document.getElementById(formId);
    if (formModal) {
        formModal.classList.remove('show');
        
        // Limpiar formulario
        const form = formModal.querySelector('form');
        if (form) {
            form.reset();
        }
        
        // Limpiar mensajes de error
        const errorElement = formModal.querySelector('.error-message');
        if (errorElement) {
            errorElement.style.display = 'none';
        }
    }
}

async function handleProductSubmit(e) {
    e.preventDefault();
    
    const form = e.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    
    try {
        // Mostrar estado de carga
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i><span>Guardando...</span>';
        submitBtn.disabled = true;
        
        // Obtener datos del formulario
        const formData = {
            name: document.getElementById('productName').value.trim(),
            sku: document.getElementById('productSKU').value.trim(),
            category: document.getElementById('productCategory').value,
            supplier: document.getElementById('productSupplier').value || null,
            purchasePrice: parseFloat(document.getElementById('productPrice').value),
            salePrice: parseFloat(document.getElementById('productSalePrice').value),
            stock: parseInt(document.getElementById('productStock').value),
            minStock: parseInt(document.getElementById('productMinStock').value),
            description: document.getElementById('productDescription').value.trim()
        };
        
        // Validación básica
        if (!formData.name || !formData.sku || !formData.category || 
            isNaN(formData.purchasePrice) || isNaN(formData.salePrice) || 
            isNaN(formData.stock) || isNaN(formData.minStock)) {
            throw new Error('Por favor completa todos los campos obligatorios');
        }
        
        // Simular envío a API (reemplazar con fetch real)
        await simulateApiCall('products', 'POST', formData);
        
        // Mostrar éxito
        showToast('✅ Producto creado exitosamente', 'success');
        
        // Cerrar formulario
        hideForm('product-form');
        
        // Recargar productos
        await loadSectionData('products');
        
    } catch (error) {
        // Mostrar error
        const errorElement = document.getElementById('productFormError');
        const errorText = document.getElementById('productErrorText');
        
        if (errorElement && errorText) {
            errorText.textContent = error.message;
            errorElement.style.display = 'flex';
        }
        
        showToast(`❌ ${error.message}`, 'error');
        
    } finally {
        // Restaurar botón
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
}

// ===== FUNCIONES DE BÚSQUEDA Y FILTROS =====
function setupSearchAndFilters() {
    // Búsqueda de productos
    const productSearch = document.getElementById('productSearch');
    if (productSearch) {
        productSearch.addEventListener('input', debounce(searchProducts, 300));
    }
    
    // Filtros de productos
    const categoryFilter = document.getElementById('categoryFilter');
    const statusFilter = document.getElementById('statusFilter');
    
    if (categoryFilter) {
        categoryFilter.addEventListener('change', filterProducts);
    }
    
    if (statusFilter) {
        statusFilter.addEventListener('change', filterProducts);
    }
}

function searchProducts() {
    const searchTerm = document.getElementById('productSearch').value.toLowerCase();
    const rows = document.querySelectorAll('#productsList tr');
    
    rows.forEach(row => {
        const productName = row.querySelector('.product-name')?.textContent.toLowerCase() || '';
        const productSKU = row.querySelector('.product-sku')?.textContent.toLowerCase() || '';
        
        if (productName.includes(searchTerm) || productSKU.includes(searchTerm)) {
            row.style.display = '';
        } else {
            row.style.display = 'none';
        }
    });
}

function filterProducts() {
    const category = document.getElementById('categoryFilter').value;
    const status = document.getElementById('statusFilter').value;
    const rows = document.querySelectorAll('#productsList tr');
    
    rows.forEach(row => {
        const rowCategory = row.cells[2]?.textContent.toLowerCase() || '';
        const statusBadge = row.querySelector('.status-badge')?.classList;
        
        let showRow = true;
        
        // Filtrar por categoría
        if (category && !rowCategory.includes(category.toLowerCase())) {
            showRow = false;
        }
        
        // Filtrar por estado
        if (status) {
            const hasStatus = statusBadge?.contains(`status-${status}`);
            if (!hasStatus) {
                showRow = false;
            }
        }
        
        row.style.display = showRow ? '' : 'none';
    });
}

// ===== FUNCIONES DE DATOS =====
async function loadDashboardData() {
    try {
        // Cargar datos del dashboard
        const [products, movements, categories] = await Promise.all([
            fetchData('products'),
            fetchData('movements'),
            fetchData('categories')
        ]);
        
        // Actualizar estadísticas
        updateDashboardStats(products, movements, categories);
        
        // Actualizar movimientos recientes
        updateRecentMovements(movements);
        
    } catch (error) {
        console.error('Error cargando datos del dashboard:', error);
        showToast('❌ Error cargando datos', 'error');
    }
}

async function loadSectionData(sectionId) {
    try {
        switch (sectionId) {
            case 'products':
                await loadProducts();
                break;
            case 'categories':
                await loadCategories();
                break;
            case 'suppliers':
                await loadSuppliers();
                break;
            case 'reports':
                await loadReports();
                break;
        }
    } catch (error) {
        console.error(`Error cargando sección ${sectionId}:`, error);
        showToast(`❌ Error cargando ${sectionId}`, 'error');
    }
}

async function loadProducts() {
    try {
        const products = await fetchData('products');
        updateProductsTable(products);
    } catch (error) {
        throw error;
    }
}

async function loadCategories() {
    // Implementar carga de categorías
    console.log('Cargando categorías...');
}

async function loadSuppliers() {
    // Implementar carga de proveedores
    console.log('Cargando proveedores...');
}

async function loadReports() {
    // Implementar carga de reportes
    console.log('Cargando reportes...');
}

function updateDashboardStats(products, movements, categories) {
    // Productos totales
    const totalProducts = products?.length || 0;
    document.getElementById('totalProducts').textContent = totalProducts.toLocaleString();
    
    // Valor total
    const totalValue = products?.reduce((sum, product) => {
        return sum + (product.price || 0) * (product.stock || 0);
    }, 0) || 0;
    
    document.getElementById('totalValue').textContent = `$${totalValue.toLocaleString()}`;
    
    // Productos con stock bajo
    const lowStockCount = products?.filter(product => {
        return product.stock <= (product.minStock || 5) && product.stock > 0;
    }).length || 0;
    
    document.getElementById('lowStock').textContent = lowStockCount;
    
    // Productos agotados
    const outOfStockCount = products?.filter(product => {
        return product.stock === 0;
    }).length || 0;
    
    document.getElementById('outOfStock').textContent = outOfStockCount;
}

function updateRecentMovements(movements) {
    const tbody = document.getElementById('recentMovements');
    if (!tbody) return;
    
    // Tomar solo los últimos 5 movimientos
    const recentMovements = movements?.slice(0, 5) || [];
    
    if (recentMovements.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7">
                    <div style="text-align: center; padding: 20px; color: #64748b;">
                        <i class="fas fa-inbox" style="font-size: 24px; margin-bottom: 10px;"></i>
                        <p>No hay movimientos recientes</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = recentMovements.map(movement => `
        <tr>
            <td>#${movement.id}</td>
            <td>${movement.productName || 'Producto no especificado'}</td>
            <td>
                <span class="status-badge ${movement.type === 'in' ? 'status-in-stock' : 'status-out-of-stock'}">
                    ${movement.type === 'in' ? 'Entrada' : 'Salida'}
                </span>
            </td>
            <td>${movement.quantity || 0} unidades</td>
            <td>${formatDate(movement.date)}</td>
            <td>${movement.user || 'Usuario'}</td>
            <td>${movement.notes || ''}</td>
        </tr>
    `).join('');
}

function updateProductsTable(products) {
    const tbody = document.getElementById('productsList');
    if (!tbody) return;
    
    if (!products || products.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8">
                    <div style="text-align: center; padding: 40px; color: #64748b;">
                        <i class="fas fa-box-open" style="font-size: 32px; margin-bottom: 15px;"></i>
                        <h3 style="margin-bottom: 10px;">No hay productos</h3>
                        <p style="margin-bottom: 20px;">Comienza agregando tu primer producto</p>
                        <button class="action-button" onclick="showForm('product-form')">
                            <i class="fas fa-plus"></i>
                            <span>Agregar Producto</span>
                        </button>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = products.map(product => {
        const stockStatus = getStockStatus(product.stock, product.minStock);
        const statusClass = `status-${stockStatus.status}`;
        const statusText = stockStatus.text;
        const statusIcon = stockStatus.icon;
        
        return `
            <tr>
                <td>${product.sku || `#PROD-${product.id.toString().padStart(3, '0')}`}</td>
                <td>
                    <div class="product-info">
                        <div class="product-name">${product.name || 'Producto sin nombre'}</div>
                        <div class="product-sku">SKU: ${product.sku || 'N/A'}</div>
                    </div>
                </td>
                <td>${product.category || 'Sin categoría'}</td>
                <td>
                    <div class="stock-info">
                        <div class="stock-amount">${product.stock || 0} unidades</div>
                        <div class="stock-min">Mín: ${product.minStock || 5}</div>
                    </div>
                </td>
                <td>$${(product.price || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                <td>$${((product.price || 0) * (product.stock || 0)).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                <td>
                    <span class="status-badge ${statusClass}">
                        <i class="fas ${statusIcon}"></i>
                        <span>${statusText}</span>
                    </span>
                </td>
                <td>
                    <div class="action-cell">
                        <button class="table-action" title="Editar" onclick="editProduct(${product.id})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="table-action" title="Ver detalles" onclick="viewProduct(${product.id})">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="table-action danger" title="Eliminar" onclick="deleteProduct(${product.id}, '${product.name}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// ===== FUNCIONES DE UTILIDAD =====
function getStockStatus(currentStock, minStock = 5) {
    if (currentStock === 0) {
        return { status: 'out-of-stock', text: 'Agotado', icon: 'fa-times-circle' };
    } else if (currentStock <= minStock) {
        return { status: 'low-stock', text: 'Stock bajo', icon: 'fa-exclamation-triangle' };
    } else {
        return { status: 'in-stock', text: 'En stock', icon: 'fa-check-circle' };
    }
}

function formatDate(dateString) {
    if (!dateString) return 'Fecha no disponible';
    
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Fecha inválida';
    
    return date.toLocaleDateString('es-ES', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// ===== FUNCIONES DE API =====
async function fetchData(endpoint) {
    try {
        const token = localStorage.getItem('authToken');
        const headers = {
            'Content-Type': 'application/json'
        };
        
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
        
        const response = await fetch(`${API}/api/${endpoint}`, { headers });
        
        if (!response.ok) {
            throw new Error(`Error ${response.status}: ${response.statusText}`);
        }
        
        return await response.json();
    } catch (error) {
        console.error(`Error fetching ${endpoint}:`, error);
        
        // Simular datos para demo si la API no está disponible
        return getMockData(endpoint);
    }
}

function getMockData(endpoint) {
    switch (endpoint) {
        case 'products':
            return [
                {
                    id: 1,
                    name: 'Laptop Dell XPS 13',
                    sku: 'DEL-XPS13-2026',
                    category: 'Electrónicos',
                    stock: 45,
                    minStock: 10,
                    price: 1299.99,
                    description: 'Laptop ultradelgada con pantalla InfinityEdge'
                },
                {
                    id: 2,
                    name: 'Mouse Logitech MX Master 3',
                    sku: 'LOG-MX3-2026',
                    category: 'Electrónicos',
                    stock: 12,
                    minStock: 5,
                    price: 99.99,
                    description: 'Mouse ergonómico con scroll MagSpeed'
                },
                {
                    id: 3,
                    name: 'Monitor Dell UltraSharp 27"',
                    sku: 'DEL-ULTRA27-2026',
                    category: 'Electrónicos',
                    stock: 3,
                    minStock: 5,
                    price: 399.99,
                    description: 'Monitor 4K con calibración de color'
                },
                {
                    id: 4,
                    name: 'Teclado Mecánico Keychron K2',
                    sku: 'KEY-K2-2026',
                    category: 'Electrónicos',
                    stock: 0,
                    minStock: 3,
                    price: 79.99,
                    description: 'Teclado mecánico 75% con switches Gateron'
                }
            ];
            
        case 'movements':
            return [
                {
                    id: 'MOV-001',
                    productName: 'Laptop Dell XPS 13',
                    type: 'in',
                    quantity: 10,
                    date: '2026-07-02T14:30:00',
                    user: 'Juan Pérez',
                    notes: 'Compra nueva'
                },
                {
                    id: 'MOV-002',
                    productName: 'Mouse Logitech MX Master 3',
                    type: 'out',
                    quantity: 25,
                    date: '2026-07-02T11:15:00',
                    user: 'María García',
                    notes: 'Venta a cliente'
                }
            ];
            
        case 'categories':
            return [
                { id: 1, name: 'Electrónicos', productCount: 245, totalValue: 85420 },
                { id: 2, name: 'Oficina', productCount: 120, totalValue: 21500 },
                { id: 3, name: 'Mobiliario', productCount: 85, totalValue: 45200 }
            ];
            
        default:
            return [];
    }
}

async function simulateApiCall(endpoint, method, data) {
    // Simular delay de red
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    console.log(`Simulando ${method} request a ${endpoint}:`, data);
    
    // Simular respuesta exitosa
    return { success: true, data: { id: Date.now(), ...data } };
}

// ===== FUNCIONES DE UI =====
function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const iconMap = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        warning: 'fa-exclamation-triangle',
        info: 'fa-info-circle'
    };
    
    const icon = iconMap[type] || 'fa-info-circle';
    
    toast.innerHTML = `
        <i class="fas ${icon} toast-icon"></i>
        <div class="toast-message">${message}</div>
        <button class="close-toast" onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    container.appendChild(toast);
    
    // Auto-remove después de 5 segundos
    setTimeout(() => {
        if (toast.parentElement) {
            toast.remove();
        }
    }, 5000);
}

// ===== FUNCIONES DE PRODUCTOS (CRUD) =====
function editProduct(productId) {
    showToast('Función de edición en desarrollo', 'info');
    // Implementar lógica de edición
}

function viewProduct(productId) {
    showToast('Función de detalles en desarrollo', 'info');
    // Implementar lógica de visualización
}

function deleteProduct(productId, productName) {
    if (confirm(`¿Estás seguro de eliminar el producto "${productName}"? Esta acción no se puede deshacer.`)) {
        showToast(`Producto "${productName}" eliminado`, 'success');
        // Aquí iría la lógica real de eliminación
        loadSectionData('products');
    }
}

function exportProducts() {
    showToast('Exportando productos a CSV...', 'info');
    // Implementar lógica de exportación
}

// ===== FUNCIONES GLOBALES =====
window.showForm = showForm;
window.hideForm = hideForm;
window.logout = logout;
window.exportProducts = exportProducts;