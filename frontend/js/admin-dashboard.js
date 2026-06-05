// ===================================
// Admin Dashboard — JavaScript
// ===================================

const API = 'http://localhost:3000/api/admin';
let token = localStorage.getItem('token');
let currentUser = JSON.parse(localStorage.getItem('user') || 'null');

// Data caches
let allUsers = [];
let allCompanies = [];
let allJobs = [];
let allApplications = [];

// ============================================
// AUTH GUARD
// ============================================

(function init() {
    if (!token || !currentUser || currentUser.role !== 'admin') {
        window.location.href = '/login';
        return;
    }

    // Set welcome message
    document.getElementById('welcomeMsg').textContent = `Welcome, ${currentUser.name}`;
    document.getElementById('avatarInitial').textContent = currentUser.name.charAt(0).toUpperCase();

    // Load dashboard data
    loadStats();
    loadUsers();
    loadCompanies();
    loadJobs();
    loadApplications();
})();

// ============================================
// API HELPER
// ============================================

async function apiCall(endpoint, method = 'GET', body = null) {
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
        },
    };
    if (body) options.body = JSON.stringify(body);

    const res = await fetch(`${API}${endpoint}`, options);
    const data = await res.json();

    if (!res.ok) {
        throw new Error(data.message || 'Something went wrong');
    }
    return data;
}

// ============================================
// DASHBOARD STATS
// ============================================

async function loadStats() {
    try {
        const stats = await apiCall('/stats');

        // Animate counters
        animateCounter('statTotalUsers', stats.totalUsers);
        animateCounter('statTotalCompanies', stats.totalCompanies);
        animateCounter('statTotalJobs', stats.totalJobs);
        animateCounter('statTotalApplications', stats.totalApplications);
        animateCounter('statPendingCompanies', stats.pendingCompanies);
        animateCounter('statActiveJobs', stats.activeJobs);
        animateCounter('statBannedUsers', stats.bannedUsers);
        animateCounter('statTotalStudents', stats.totalStudents);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function animateCounter(elementId, target) {
    const el = document.getElementById(elementId);
    if (!el) return;
    let current = 0;
    const increment = Math.max(1, Math.ceil(target / 30));
    const timer = setInterval(() => {
        current += increment;
        if (current >= target) {
            current = target;
            clearInterval(timer);
        }
        el.textContent = current.toLocaleString();
    }, 30);
}

// ============================================
// USER MANAGEMENT
// ============================================

async function loadUsers() {
    try {
        allUsers = await apiCall('/users');
        renderUsers(allUsers);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function renderUsers(users) {
    const tbody = document.getElementById('usersBody');

    if (users.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No users found.</td></tr>';
        return;
    }

    tbody.innerHTML = users.map(user => `
        <tr>
            <td><strong>${escapeHtml(user.name)}</strong></td>
            <td>${escapeHtml(user.email)}</td>
            <td>
                <span class="status-badge status-${user.role === 'student' ? 'applied' : 'shortlisted'}">
                    ${user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                </span>
            </td>
            <td>
                <span class="status-badge status-${user.isActive ? 'accepted' : 'rejected'}">
                    ${user.isActive ? 'Active' : 'Banned'}
                </span>
            </td>
            <td>${formatDate(user.createdAt)}</td>
            <td>
                <div class="action-btns">
                    <button class="btn btn-sm ${user.isActive ? 'btn-ghost' : 'btn-primary'}"
                        onclick="toggleBan('${user._id}', '${escapeHtml(user.name)}', ${user.isActive})"
                        title="${user.isActive ? 'Ban user' : 'Unban user'}">
                        ${user.isActive ? '🚫 Ban' : '✅ Unban'}
                    </button>
                    <button class="btn btn-sm btn-ghost"
                        onclick="confirmDeleteUser('${user._id}', '${escapeHtml(user.name)}')"
                        style="color: #dc2626;" title="Delete user">
                        🗑️ Delete
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

function filterUsers() {
    const roleFilter = document.getElementById('userRoleFilter').value;
    const statusFilter = document.getElementById('userStatusFilter').value;

    let filtered = allUsers;

    if (roleFilter !== 'all') {
        filtered = filtered.filter(u => u.role === roleFilter);
    }
    if (statusFilter !== 'all') {
        filtered = filtered.filter(u =>
            statusFilter === 'active' ? u.isActive : !u.isActive
        );
    }

    renderUsers(filtered);
}

async function toggleBan(userId, userName, isCurrentlyActive) {
    const action = isCurrentlyActive ? 'ban' : 'unban';
    showConfirmModal(
        `${isCurrentlyActive ? 'Ban' : 'Unban'} User`,
        `Are you sure you want to ${action} <strong>${userName}</strong>? ${isCurrentlyActive ? 'They will not be able to log in.' : 'They will regain access to their account.'}`,
        async () => {
            try {
                const result = await apiCall(`/users/${userId}/ban`, 'PUT');
                showToast(result.message, 'success');
                loadUsers();
                loadStats();
            } catch (err) {
                showToast(err.message, 'error');
            }
        }
    );
}

function confirmDeleteUser(userId, userName) {
    showConfirmModal(
        'Delete User',
        `Are you sure you want to permanently delete <strong>${userName}</strong>? This will remove all their data including jobs and applications. This action cannot be undone.`,
        async () => {
            try {
                const result = await apiCall(`/users/${userId}`, 'DELETE');
                showToast(result.message, 'success');
                loadUsers();
                loadCompanies();
                loadJobs();
                loadApplications();
                loadStats();
            } catch (err) {
                showToast(err.message, 'error');
            }
        }
    );
}

// ============================================
// COMPANY MANAGEMENT
// ============================================

async function loadCompanies() {
    try {
        allCompanies = await apiCall('/companies');
        renderCompanies(allCompanies);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function renderCompanies(companies) {
    const tbody = document.getElementById('companiesBody');

    if (companies.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No companies registered yet.</td></tr>';
        return;
    }

    tbody.innerHTML = companies.map(c => `
        <tr>
            <td><strong>${escapeHtml(c.companyName)}</strong></td>
            <td>${escapeHtml(c.industry || '—')}</td>
            <td>${escapeHtml(c.location || '—')}</td>
            <td>${c.userId ? escapeHtml(c.userId.name) : '—'}</td>
            <td>
                <span class="status-badge status-${c.isApproved ? 'accepted' : 'applied'}">
                    ${c.isApproved ? '✓ Approved' : '⏳ Pending'}
                </span>
            </td>
            <td>
                <button class="btn btn-sm ${c.isApproved ? 'btn-ghost' : 'btn-primary'}"
                    onclick="toggleApprove('${c._id}', '${escapeHtml(c.companyName)}', ${c.isApproved})">
                    ${c.isApproved ? '✕ Revoke' : '✓ Approve'}
                </button>
            </td>
        </tr>
    `).join('');
}

function filterCompanies() {
    const filter = document.getElementById('companyApprovalFilter').value;

    let filtered = allCompanies;
    if (filter === 'pending') {
        filtered = filtered.filter(c => !c.isApproved);
    } else if (filter === 'approved') {
        filtered = filtered.filter(c => c.isApproved);
    }

    renderCompanies(filtered);
}

async function toggleApprove(companyId, companyName, isCurrentlyApproved) {
    const action = isCurrentlyApproved ? 'revoke approval for' : 'approve';
    try {
        const result = await apiCall(`/companies/${companyId}/approve`, 'PUT');
        showToast(result.message, 'success');
        loadCompanies();
        loadStats();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// ============================================
// JOB MANAGEMENT
// ============================================

async function loadJobs() {
    try {
        allJobs = await apiCall('/jobs');
        renderJobs(allJobs);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function renderJobs(jobs) {
    const tbody = document.getElementById('jobsBody');

    if (jobs.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No jobs posted on the platform yet.</td></tr>';
        return;
    }

    tbody.innerHTML = jobs.map(job => `
        <tr>
            <td><strong>${escapeHtml(job.title)}</strong></td>
            <td>${job.companyId ? escapeHtml(job.companyId.name) : '—'}</td>
            <td>
                <span class="status-badge status-shortlisted">${escapeHtml(job.type)}</span>
            </td>
            <td>${escapeHtml(job.location)}</td>
            <td>${job.applicationCount || 0}</td>
            <td>
                <span class="status-badge status-${job.isActive ? 'accepted' : 'rejected'}">
                    ${job.isActive ? 'Active' : 'Inactive'}
                </span>
            </td>
            <td>
                <button class="btn btn-sm btn-ghost" onclick="confirmDeleteJob('${job._id}', '${escapeHtml(job.title)}')"
                    style="color: #dc2626;" title="Delete job">
                    🗑️ Delete
                </button>
            </td>
        </tr>
    `).join('');
}

function filterJobs() {
    const filter = document.getElementById('jobStatusFilter').value;

    let filtered = allJobs;
    if (filter === 'active') {
        filtered = filtered.filter(j => j.isActive);
    } else if (filter === 'inactive') {
        filtered = filtered.filter(j => !j.isActive);
    }

    renderJobs(filtered);
}

function confirmDeleteJob(jobId, jobTitle) {
    showConfirmModal(
        'Delete Job',
        `Are you sure you want to delete <strong>${jobTitle}</strong>? All associated applications will also be removed.`,
        async () => {
            try {
                const result = await apiCall(`/jobs/${jobId}`, 'DELETE');
                showToast(result.message, 'success');
                loadJobs();
                loadApplications();
                loadStats();
            } catch (err) {
                showToast(err.message, 'error');
            }
        }
    );
}

// ============================================
// APPLICATION OVERVIEW
// ============================================

async function loadApplications() {
    try {
        allApplications = await apiCall('/applications');
        renderApplications(allApplications);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function renderApplications(applications) {
    const tbody = document.getElementById('applicationsBody');

    if (applications.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No applications submitted yet.</td></tr>';
        return;
    }

    tbody.innerHTML = applications.map(app => `
        <tr>
            <td><strong>${app.studentId ? escapeHtml(app.studentId.name) : '—'}</strong></td>
            <td>${app.studentId ? escapeHtml(app.studentId.email) : '—'}</td>
            <td>${app.jobId ? escapeHtml(app.jobId.title) : '—'}</td>
            <td>${app.jobId ? escapeHtml(app.jobId.type) : '—'}</td>
            <td>${formatDate(app.createdAt)}</td>
            <td>
                <span class="status-badge status-${app.status}">
                    ${app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                </span>
            </td>
        </tr>
    `).join('');
}

function filterApplications() {
    const filter = document.getElementById('appStatusFilter').value;

    let filtered = allApplications;
    if (filter !== 'all') {
        filtered = filtered.filter(a => a.status === filter);
    }

    renderApplications(filtered);
}

// ============================================
// VIEW SWITCHING
// ============================================

function switchView(viewName, linkEl) {
    // Update sidebar active state
    document.querySelectorAll('.sidebar-link').forEach(link => link.classList.remove('active'));
    if (linkEl) linkEl.classList.add('active');

    // Switch view
    document.querySelectorAll('.dashboard-view').forEach(view => view.classList.remove('active'));
    const targetView = document.getElementById(`view-${viewName}`);
    if (targetView) targetView.classList.add('active');

    // Update topbar
    const titles = {
        dashboard: 'Admin Dashboard',
        users: 'User Management',
        companies: 'Company Management',
        jobs: 'All Job Postings',
        applications: 'All Applications',
    };
    const subtitles = {
        dashboard: 'Platform Overview',
        users: 'Manage all platform users',
        companies: 'Review and approve companies',
        jobs: 'Oversee all job postings',
        applications: 'View all applications',
    };

    document.getElementById('pageTitle').textContent = titles[viewName] || 'Admin Dashboard';
    document.getElementById('welcomeMsg').textContent = subtitles[viewName] || '';

    // Close mobile sidebar if open
    document.getElementById('sidebar').classList.remove('open');
}

// ============================================
// SIDEBAR TOGGLE (MOBILE)
// ============================================

function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
}

// ============================================
// CONFIRMATION MODAL
// ============================================

function showConfirmModal(title, message, onConfirm) {
    document.getElementById('confirmModalTitle').textContent = title;
    document.getElementById('confirmModalMsg').innerHTML = message;
    document.getElementById('confirmModal').classList.add('active');

    const btn = document.getElementById('confirmModalBtn');
    // Remove old listeners by replacing the button
    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);
    newBtn.addEventListener('click', async () => {
        newBtn.textContent = 'Processing...';
        newBtn.disabled = true;
        await onConfirm();
        closeConfirmModal();
    });
}

function closeConfirmModal() {
    document.getElementById('confirmModal').classList.remove('active');
    const btn = document.getElementById('confirmModalBtn');
    btn.textContent = 'Confirm';
    btn.disabled = false;
}

// ============================================
// LOGOUT
// ============================================

function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
}

// ============================================
// UTILITIES
// ============================================

function formatDate(dateStr) {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// Toast notification
function showToast(message, type = 'info') {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <span class="toast-icon">${type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ'}</span>
        <span>${message}</span>
    `;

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
        background: type === 'success' ? '#059669' : type === 'error' ? '#dc2626' : '#0284c7',
    });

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

    setTimeout(() => {
        toast.style.animation = 'toastSlideOut 0.3s ease forwards';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}
