const API_BASE_URL = 'https://api.freeapi.app/api/v1/users';

const authSection = document.getElementById('auth-section');
const dashboardSection = document.getElementById('dashboard-section');
const initialLoader = document.getElementById('initial-loader');

const authForm = document.getElementById('auth-form');
const authTitle = document.getElementById('auth-title');
const registerFields = document.getElementById('register-fields');
const toggleAuthBtn = document.getElementById('toggle-auth');
const toggleText = document.getElementById('toggle-text');
const submitText = document.getElementById('submit-text');
const submitLoader = document.getElementById('submit-loader');

const emailInput = document.getElementById('email');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const roleInput = document.getElementById('role');

const logoutBtn = document.getElementById('logout-btn');
const logoutText = document.getElementById('logout-text');
const logoutLoader = document.getElementById('logout-loader');

const profileAvatar = document.getElementById('profile-avatar');
const profileUsername = document.getElementById('profile-username');
const profileEmail = document.getElementById('profile-email');
const profileRole = document.getElementById('profile-role');
const profileCreated = document.getElementById('profile-created');

const toastContainer = document.getElementById('toast-container');

let isLoginMode = true;

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    const bgColor = type === 'success' ? 'bg-green-500' : 'bg-red-500';
    const icon = type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle';
    
    toast.className = `${bgColor} text-white px-6 py-3 rounded-lg shadow-lg flex items-center gap-3 transform translate-x-full transition-transform duration-300 toast`;
    toast.innerHTML = `<i class="fas ${icon}"></i><span>${message}</span>`;
    
    toastContainer.appendChild(toast);
    
    setTimeout(() => {
        toast.classList.remove('translate-x-full');
    }, 10);
    
    setTimeout(() => {
        toast.classList.add('translate-x-full');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

function toggleMode() {
    isLoginMode = !isLoginMode;
    
    if (isLoginMode) {
        authTitle.textContent = 'Login';
        submitText.textContent = 'Login';
        toggleText.textContent = "Don't have an account?";
        toggleAuthBtn.textContent = 'Register';
        registerFields.classList.add('hidden');
        emailInput.removeAttribute('required');
    } else {
        authTitle.textContent = 'Register';
        submitText.textContent = 'Register';
        toggleText.textContent = 'Already have an account?';
        toggleAuthBtn.textContent = 'Login';
        registerFields.classList.remove('hidden');
        emailInput.setAttribute('required', 'true');
    }
    
    authForm.reset();
}

function setLoading(isLoading, element = 'submit') {
    if (element === 'submit') {
        if (isLoading) {
            submitText.classList.add('hidden');
            submitLoader.classList.remove('hidden');
            authForm.querySelector('button').disabled = true;
        } else {
            submitText.classList.remove('hidden');
            submitLoader.classList.add('hidden');
            authForm.querySelector('button').disabled = false;
        }
    } else if (element === 'logout') {
        if (isLoading) {
            logoutText.classList.add('hidden');
            logoutLoader.classList.remove('hidden');
            logoutBtn.disabled = true;
        } else {
            logoutText.classList.remove('hidden');
            logoutLoader.classList.add('hidden');
            logoutBtn.disabled = false;
        }
    }
}

async function apiRequest(endpoint, method, body = null, requireAuth = false) {
    const headers = {
        'Content-Type': 'application/json'
    };

    if (requireAuth) {
        const token = localStorage.getItem('accessToken');
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
    }

    const options = {
        method,
        headers,
        credentials: 'omit'
    };

    if (body) {
        options.body = JSON.stringify(body);
    }

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
        const data = await response.json();
        
        if (!response.ok) {
            let errorMsg = data.message || 'Something went wrong';
            if (data.errors && data.errors.length > 0) {
                const firstError = data.errors[0];
                const key = Object.keys(firstError)[0];
                if (key && firstError[key]) {
                    errorMsg = firstError[key];
                }
            }
            throw new Error(errorMsg);
        }
        
        return data;
    } catch (error) {
        throw error;
    }
}

async function handleAuth(e) {
    e.preventDefault();
    setLoading(true);

    try {
        const username = usernameInput.value.trim();
        const password = passwordInput.value;

        if (isLoginMode) {
            const data = await apiRequest('/login', 'POST', { username, password });
            
            if (data.data && data.data.accessToken) {
                localStorage.setItem('accessToken', data.data.accessToken);
            }
            
            showToast('Logged in successfully!');
            await checkUser();
        } else {
            const email = emailInput.value.trim();
            const role = roleInput.value;
            
            await apiRequest('/register', 'POST', { email, username, password, role });
            showToast('Registered successfully! Please login.');
            toggleMode();
        }
    } catch (error) {
        showToast(error.message, 'error');
    } finally {
        setLoading(false);
    }
}

async function handleLogout() {
    setLoading(true, 'logout');
    
    try {
        await apiRequest('/logout', 'POST', null, true);
    } catch (error) {
    } finally {
        localStorage.removeItem('accessToken');
        showToast('Logged out successfully');
        setLoading(false, 'logout');
        showAuth();
    }
}

function showAuth() {
    initialLoader.classList.add('hidden');
    dashboardSection.classList.add('hidden');
    authSection.classList.remove('hidden');
    if (!isLoginMode) toggleMode();
    authForm.reset();
}

function showDashboard(userData) {
    initialLoader.classList.add('hidden');
    authSection.classList.add('hidden');
    dashboardSection.classList.remove('hidden');
    
    profileAvatar.textContent = userData.username.charAt(0).toUpperCase();
    profileUsername.textContent = userData.username;
    profileEmail.textContent = userData.email;
    profileRole.textContent = userData.role;
    profileCreated.textContent = new Date(userData.createdAt).toLocaleDateString();
}

async function checkUser() {
    const token = localStorage.getItem('accessToken');
    
    if (!token) {
        showAuth();
        return;
    }

    authSection.classList.add('hidden');
    dashboardSection.classList.add('hidden');
    initialLoader.classList.remove('hidden');

    try {
        const data = await apiRequest('/current-user', 'GET', null, true);
        showDashboard(data.data);
    } catch (error) {
        localStorage.removeItem('accessToken');
        showAuth();
    }
}

toggleAuthBtn.addEventListener('click', toggleMode);
authForm.addEventListener('submit', handleAuth);
logoutBtn.addEventListener('click', handleLogout);

checkUser();
