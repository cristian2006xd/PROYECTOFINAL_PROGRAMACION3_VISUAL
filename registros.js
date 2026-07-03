// ===== CONFIGURACIÓN =====
const API_URL = 'http://localhost:8081'; // Cambiar según tu backend
const DEMO_MODE = false; // Cambiado a false para usar API real

// ===== INICIALIZACIÓN =====
document.addEventListener('DOMContentLoaded', () => {
    // Verificar si ya hay una sesión activa
    const token = localStorage.getItem('authToken');
    if (token && window.location.pathname.includes('index.html')) {
        window.location.href = 'dashboard.html';
        return;
    }
    
    // Inicializar componentes
    initializeLoginForm();
    initializePasswordToggle();
    initializeRegisterModal();
    initializeSocialButtons();
});

// ===== FORMULARIO DE LOGIN =====
function initializeLoginForm() {
    const loginForm = document.getElementById('loginForm');
    const errorElement = document.getElementById('loginError');
    const errorText = document.getElementById('errorText');
    
    if (!loginForm) return;
    
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // Obtener credenciales
        const username = document.getElementById('username').value.trim();
        const password = document.getElementById('password').value;
        const rememberMe = document.getElementById('rememberMe').checked;
        
        // Validación básica
        if (!username || !password) {
            showError('Por favor completa todos los campos');
            return;
        }
        
        // Mostrar estado de carga
        const submitBtn = loginForm.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i><span>Verificando...</span>';
        submitBtn.disabled = true;
        
        try {
            // Intentar login
            const userData = await attemptLogin(username, password);
            
            // Guardar sesión
            saveUserSession(userData, rememberMe);
            
            // Mostrar éxito y redirigir
            showSuccess('✅ Credenciales verificadas');
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1000);
            
        } catch (error) {
            // Mostrar error
            showError(error.message);
            
        } finally {
            // Restaurar botón
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    });
    
    // Limpiar errores al cambiar inputs
    const inputs = loginForm.querySelectorAll('input');
    inputs.forEach(input => {
        input.addEventListener('input', () => {
            hideError();
        });
    });
}

async function attemptLogin(username, password) {
    if (DEMO_MODE) {
        // Simular delay de red
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Credenciales de demo
        const demoCredentials = [
            { username: 'admin@stockflow.com', password: 'admin123', role: 'Administrador' },
            { username: 'user@stockflow.com', password: 'user123', role: 'Usuario' },
            { username: 'inventory@stockflow.com', password: 'inv123', role: 'Inventario' }
        ];
        
        // Buscar credenciales válidas
        const validUser = demoCredentials.find(
            cred => cred.username === username && cred.password === password
        );
        
        if (!validUser) {
            throw new Error('Credenciales incorrectas. Usa: admin@stockflow.com / admin123');
        }
        
        // Retornar datos de usuario simulado
        return {
            token: 'demo-jwt-token-' + Date.now(),
            user: {
                id: 1,
                name: validUser.username.split('@')[0].charAt(0).toUpperCase() + 
                       validUser.username.split('@')[0].slice(1),
                email: validUser.username,
                role: validUser.role,
                avatar: validUser.username.charAt(0).toUpperCase()
            }
        };
    } else {
        // Llamada real a API
        const response = await fetch(`${API_URL}/api/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Credenciales inválidas');
        }
        
        const data = await response.json();
        
        // Transformar la respuesta del backend al formato que espera el frontend
        return {
            token: data.token,
            user: {
                name: data.username,
                email: data.username,
                role: data.rol,
                avatar: data.username.charAt(0).toUpperCase()
            }
        };
    }
}

function saveUserSession(userData, rememberMe) {
    // Guardar token
    localStorage.setItem('authToken', userData.token);
    
    // Guardar datos del usuario
    localStorage.setItem('userName', userData.user.name);
    localStorage.setItem('userEmail', userData.user.email);
    localStorage.setItem('userRole', userData.user.role);
    localStorage.setItem('userAvatar', userData.user.avatar);
    
    // Si no es "recordar sesión", usar sessionStorage para algunas cosas
    if (!rememberMe) {
        sessionStorage.setItem('sessionActive', 'true');
    }
    
    // Guardar timestamp de la sesión
    localStorage.setItem('sessionStart', Date.now());
}

// ===== TOGGLE DE CONTRASEÑA =====
function initializePasswordToggle() {
    const toggleBtn = document.getElementById('togglePassword');
    const passwordInput = document.getElementById('password');
    
    if (!toggleBtn || !passwordInput) return;
    
    toggleBtn.addEventListener('click', () => {
        const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
        passwordInput.setAttribute('type', type);
        
        // Cambiar icono
        const icon = toggleBtn.querySelector('i');
        icon.className = type === 'password' ? 'fas fa-eye' : 'fas fa-eye-slash';
        
        // Tooltip
        toggleBtn.title = type === 'password' ? 'Mostrar contraseña' : 'Ocultar contraseña';
    });
}

// ===== MODAL DE REGISTRO =====
function initializeRegisterModal() {
    const registerLink = document.getElementById('registerLink');
    const registerModal = document.getElementById('registerModal');
    const closeModal = document.querySelector('.close-modal');
    
    if (!registerLink || !registerModal || !closeModal) return;
    
    // Abrir modal
    registerLink.addEventListener('click', (e) => {
        e.preventDefault();
        registerModal.classList.add('show');
    });
    
    // Cerrar modal
    closeModal.addEventListener('click', () => {
        registerModal.classList.remove('show');
    });
    
    // Cerrar modal al hacer clic fuera
    registerModal.addEventListener('click', (e) => {
        if (e.target === registerModal) {
            registerModal.classList.remove('show');
        }
    });
    
    // Cerrar modal con Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && registerModal.classList.contains('show')) {
            registerModal.classList.remove('show');
        }
    });
}

// ===== BOTONES SOCIALES =====
function initializeSocialButtons() {
    const googleBtn = document.querySelector('.social-button.google');
    const microsoftBtn = document.querySelector('.social-button.microsoft');
    
    if (googleBtn) {
        googleBtn.addEventListener('click', () => {
            showError('Inicio de sesión con Google en desarrollo');
            // Implementar OAuth2 para Google
        });
    }
    
    if (microsoftBtn) {
        microsoftBtn.addEventListener('click', () => {
            showError('Inicio de sesión con Microsoft en desarrollo');
            // Implementar OAuth2 para Microsoft
        });
    }
}

// ===== FUNCIONES DE RECUPERACIÓN =====
document.querySelector('.forgot-password')?.addEventListener('click', (e) => {
    e.preventDefault();
    showError('Función de recuperación en desarrollo');
    // Implementar lógica de recuperación de contraseña
});

// ===== FUNCIONES DE UI =====
function showError(message) {
    const errorElement = document.getElementById('loginError');
    const errorText = document.getElementById('errorText');
    
    if (errorElement && errorText) {
        errorText.textContent = message;
        errorElement.style.display = 'flex';
        
        // Animación de shake
        errorElement.style.animation = 'none';
        setTimeout(() => {
            errorElement.style.animation = 'shake 0.5s ease';
        }, 10);
        
        // Auto-ocultar después de 5 segundos
        setTimeout(() => {
            hideError();
        }, 5000);
    }
}

function hideError() {
    const errorElement = document.getElementById('loginError');
    if (errorElement) {
        errorElement.style.display = 'none';
    }
}

function showSuccess(message) {
    // Crear elemento de éxito temporal
    const successElement = document.createElement('div');
    successElement.className = 'success-message';
    successElement.innerHTML = `
        <i class="fas fa-check-circle"></i>
        <span>${message}</span>
    `;
    
    // Estilos para éxito
    successElement.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #10b981;
        color: white;
        padding: 12px 20px;
        border-radius: 8px;
        display: flex;
        align-items: center;
        gap: 10px;
        z-index: 1000;
        animation: slideInRight 0.3s ease;
    `;
    
    document.body.appendChild(successElement);
    
    // Auto-remover después de 3 segundos
    setTimeout(() => {
        successElement.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => {
            successElement.remove();
        }, 300);
    }, 3000);
}

// ===== ANIMACIONES CSS =====
const style = document.createElement('style');
style.textContent = `
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
        20%, 40%, 60%, 80% { transform: translateX(5px); }
    }
    
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
    
    .success-message {
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        border-left: 4px solid #059669;
    }
`;
document.head.appendChild(style);

// ===== VALIDACIÓN DE EMAIL =====
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// ===== VALIDACIÓN DE CONTRASEÑA =====
function validatePassword(password) {
    const errors = [];
    
    if (password.length < 8) {
        errors.push('La contraseña debe tener al menos 8 caracteres');
    }
    
    if (!/[A-Z]/.test(password)) {
        errors.push('Debe contener al menos una mayúscula');
    }
    
    if (!/[0-9]/.test(password)) {
        errors.push('Debe contener al menos un número');
    }
    
    if (!/[!@#$%^&*]/.test(password)) {
        errors.push('Debe contener al menos un carácter especial (!@#$%^&*)');
    }
    
    return errors;
}

// ===== FUNCIONES DE DEMO =====
function fillDemoCredentials(type = 'admin') {
    const demoCredentials = {
        admin: { username: 'admin@stockflow.com', password: 'admin123' },
        user: { username: 'user@stockflow.com', password: 'user123' },
        inventory: { username: 'inventory@stockflow.com', password: 'inv123' }
    };
    
    const credentials = demoCredentials[type] || demoCredentials.admin;
    
    document.getElementById('username').value = credentials.username;
    document.getElementById('password').value = credentials.password;
    
    // Auto-enfocar el botón de submit
    setTimeout(() => {
        document.querySelector('button[type="submit"]').focus();
    }, 100);
}

// ===== ACCESO RÁPIDO DESDE CONSOLA =====
window.demoLogin = function(type = 'admin') {
    fillDemoCredentials(type);
    document.getElementById('loginForm').dispatchEvent(new Event('submit'));
};

// ===== INFORMACIÓN DE VERSIÓN =====
console.log(`
╔══════════════════════════════════════════╗
║        StockFlow v2.0.1 - API REAL       ║
╚══════════════════════════════════════════╝
`);