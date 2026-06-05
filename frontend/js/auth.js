// ===================================
// Auth Pages — JavaScript
// ===================================

// Toggle password visibility
function togglePassword(inputId, btn) {
    const input = document.getElementById(inputId);
    if (input.type === 'password') {
        input.type = 'text';
        btn.textContent = '🙈';
    } else {
        input.type = 'password';
        btn.textContent = '👁';
    }
}

// Switch between Student, Company, and Admin registration
function switchRole(role) {
    const options = document.querySelectorAll('.role-option');
    options.forEach(opt => {
        opt.classList.toggle('active', opt.dataset.role === role);
    });

    const studentForm = document.getElementById('studentForm');
    const companyForm = document.getElementById('companyForm');
    const adminForm = document.getElementById('adminForm');
    const collegeForm = document.getElementById('collegeForm');

    studentForm.style.display = role === 'student' ? 'block' : 'none';
    companyForm.style.display = role === 'company' ? 'block' : 'none';
    if (adminForm) {
        adminForm.style.display = role === 'admin' ? 'block' : 'none';
    }
    if (collegeForm) {
        collegeForm.style.display = role === 'college_admin' ? 'block' : 'none';
    }
}

// Handle login form submission
async function handleLogin(e) {
    e.preventDefault();

    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    // Basic validation
    if (!email || !password) {
        showToast('Please fill in all fields', 'error');
        return;
    }

    // Show loading state
    const submitBtn = e.target.querySelector('.btn-submit');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Logging in...';
    submitBtn.disabled = true;
    submitBtn.style.opacity = '0.7';

    try {
        const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
        });

        const data = await res.json();

        if (!res.ok) {
            throw new Error(data.message || 'Login failed');
        }

        // Store token and user info
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify({
            _id: data._id,
            name: data.name,
            email: data.email,
            role: data.role,
            token: data.token,
        }));

        showToast('Login successful! Redirecting...', 'success');

        // Redirect based on role
        setTimeout(() => {
            if (data.role === 'company') {
                window.location.href = '/company-dashboard';
            } else if (data.role === 'admin') {
                window.location.href = '/admin-dashboard';
            } else if (data.role === 'college_admin') {
                window.location.href = '/college-dashboard';
            } else {
                window.location.href = '/';
            }
        }, 800);
    } catch (err) {
        showToast(err.message, 'error');
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
        submitBtn.style.opacity = '1';
    }
}

// Handle register form submission
async function handleRegister(e, role) {
    e.preventDefault();

    let name, email, password;

    if (role === 'student') {
        const firstName = document.getElementById('studentFirstName').value;
        const lastName = document.getElementById('studentLastName').value;
        name = `${firstName} ${lastName}`;
        email = document.getElementById('studentEmail').value;
        password = document.getElementById('studentPassword').value;
        const confirm = document.getElementById('studentConfirmPassword').value;
        if (password !== confirm) {
            showToast('Passwords do not match', 'error');
            return;
        }
    } else if (role === 'admin') {
        const firstName = document.getElementById('adminFirstName').value;
        const lastName = document.getElementById('adminLastName').value;
        name = `${firstName} ${lastName}`;
        email = document.getElementById('adminEmail').value;
        password = document.getElementById('adminPassword').value;
        const confirm = document.getElementById('adminConfirmPassword').value;
        if (password !== confirm) {
            showToast('Passwords do not match', 'error');
            return;
        }
    } else if (role === 'college_admin') {
        name = document.getElementById('collegeName').value;
        email = document.getElementById('collegeEmail').value;
        password = document.getElementById('collegePassword').value;
        const confirm = document.getElementById('collegeConfirmPassword').value;
        if (password !== confirm) {
            showToast('Passwords do not match', 'error');
            return;
        }
    } else {
        name = document.getElementById('companyName').value;
        email = document.getElementById('companyEmail').value;
        password = document.getElementById('companyPassword').value;
    }

    // Show loading state
    const submitBtn = e.target.querySelector('.btn-submit');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Creating account...';
    submitBtn.disabled = true;
    submitBtn.style.opacity = '0.7';

    try {
        const res = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password, role }),
        });

        const data = await res.json();

        if (!res.ok) {
            throw new Error(data.message || 'Registration failed');
        }

        showToast('Account created successfully! Redirecting to login...', 'success');

        setTimeout(() => {
            window.location.href = '/login';
        }, 1200);
    } catch (err) {
        showToast(err.message, 'error');
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
        submitBtn.style.opacity = '1';
    }
}

// Toast notification
function showToast(message, type = 'info') {
    // Remove existing toast
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <span class="toast-icon">${type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ'}</span>
        <span>${message}</span>
    `;

    // Style the toast
    Object.assign(toast.style, {
        position: 'fixed',
        top: '24px',
        right: '24px',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        padding: '14px 24px',
        borderRadius: '12px',
        fontFamily: "'Inter', sans-serif",
        fontSize: '0.9rem',
        fontWeight: '500',
        color: '#fff',
        zIndex: '9999',
        animation: 'toastSlideIn 0.4s ease',
        boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
        background: type === 'success' ? '#059669' : type === 'error' ? '#dc2626' : '#0284c7'
    });

    // Add animation keyframes
    if (!document.getElementById('toast-styles')) {
        const style = document.createElement('style');
        style.id = 'toast-styles';
        style.textContent = `
            @keyframes toastSlideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            @keyframes toastSlideOut {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(100%); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }

    document.body.appendChild(toast);

    // Auto-remove after 3 seconds
    setTimeout(() => {
        toast.style.animation = 'toastSlideOut 0.3s ease forwards';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Add subtle input focus animations
document.querySelectorAll('.form-input').forEach(input => {
    input.addEventListener('focus', function () {
        this.parentElement.style.transform = 'scale(1.01)';
        this.parentElement.style.transition = 'transform 0.2s ease';
    });
    input.addEventListener('blur', function () {
        this.parentElement.style.transform = 'scale(1)';
    });
});

// Handle URL parameters for initial role and hiding role selector
document.addEventListener('DOMContentLoaded', () => {
    const urlParams = new URLSearchParams(window.location.search);
    const roleParam = urlParams.get('role');

    if (roleParam === 'student_only') {
        const roleSelector = document.getElementById('roleSelector');
        if (roleSelector) {
            roleSelector.style.display = 'none';
        }
        // Ensure student role is active
        if (typeof switchRole === 'function') {
            switchRole('student');
        }
    } else if (roleParam && typeof switchRole === 'function') {
        switchRole(roleParam);
    }
});
