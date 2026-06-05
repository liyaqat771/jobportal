// ===================================
// Company Dashboard — JavaScript
// ===================================

const API_BASE = 'http://localhost:3000/api';
let allApplications = [];
let allMyJobs = [];
let chatRoomMap = {}; // maps studentId+jobId -> chatRoomId

// ============================================
// AUTH GUARD
// ============================================
(function authGuard() {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || 'null');

    if (!token || !user || user.role !== 'company') {
        window.location.href = '/login';
        return;
    }

    // Set welcome message
    document.getElementById('welcomeMsg').textContent = `Welcome back, ${user.name}!`;
    document.getElementById('avatarInitial').textContent = user.name.charAt(0).toUpperCase();
})();

// ============================================
// API HELPER
// ============================================
async function apiRequest(endpoint, method = 'GET', body = null) {
    const token = localStorage.getItem('token');
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
        },
    };
    if (body) {
        options.body = JSON.stringify(body);
    }

    const res = await fetch(`${API_BASE}${endpoint}`, options);
    const data = await res.json();

    if (!res.ok) {
        throw new Error(data.message || 'Something went wrong');
    }

    return data;
}

// ============================================
// TOAST NOTIFICATION
// ============================================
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
        background: type === 'success' ? '#059669' : type === 'error' ? '#dc2626' : '#0284c7'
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

// ============================================
// SIDEBAR NAVIGATION
// ============================================
function switchView(viewName, linkEl) {
    // Hide all views
    document.querySelectorAll('.dashboard-view').forEach(v => v.classList.remove('active'));
    // Show selected view
    document.getElementById(`view-${viewName}`).classList.add('active');

    // Update active link
    document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));
    if (linkEl) linkEl.classList.add('active');

    // Update page title
    const titles = {
        dashboard: 'Dashboard',
        jobs: 'My Jobs',
        applications: 'Applications',
        profile: 'Company Profile'
    };
    document.getElementById('pageTitle').textContent = titles[viewName] || 'Dashboard';

    // Close mobile sidebar
    document.getElementById('sidebar').classList.remove('open');

    // Load data for the view
    if (viewName === 'dashboard') loadDashboard();
    if (viewName === 'jobs') loadJobs();
    if (viewName === 'applications') loadApplications();
    if (viewName === 'profile') loadProfile();
}

function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
}

// ============================================
// EXPIRY HELPERS
// ============================================
function getExpiryInfo(job) {
    if (!job.expiresAt) return { text: '', cssClass: '', daysLeft: null };

    const now = new Date();
    const expiresAt = new Date(job.expiresAt);
    const diffMs = expiresAt - now;
    const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    if (job.status === 'expired') {
        return { text: `Expired on ${expiresAt.toLocaleDateString()}`, cssClass: 'expired-text', daysLeft: 0 };
    }
    if (job.status === 'archived') {
        return { text: 'Archived', cssClass: '', daysLeft: null };
    }
    if (daysLeft <= 0) {
        return { text: 'Expiring today', cssClass: 'expiring-soon', daysLeft: 0 };
    }
    if (daysLeft <= 7) {
        return { text: `Expires in ${daysLeft} day${daysLeft !== 1 ? 's' : ''}`, cssClass: 'expiring-soon', daysLeft };
    }
    return { text: `Expires in ${daysLeft} days`, cssClass: '', daysLeft };
}

function getStatusBadge(job) {
    const statusMap = {
        active: { label: 'Active', cssClass: 'status-active' },
        expired: { label: 'Expired', cssClass: 'status-expired' },
        archived: { label: 'Archived', cssClass: 'status-archived' },
    };
    const s = statusMap[job.status] || statusMap.active;
    return `<span class="status-badge ${s.cssClass}">${s.label}</span>`;
}

// ============================================
// DASHBOARD VIEW
// ============================================
async function loadDashboard() {
    try {
        const stats = await apiRequest('/company/stats');
        document.getElementById('statTotalJobs').textContent = stats.totalJobs;
        document.getElementById('statActiveJobs').textContent = stats.activeJobs;
        document.getElementById('statApplications').textContent = stats.totalApplications;
        document.getElementById('statShortlisted').textContent = stats.shortlisted;
        document.getElementById('statExpiredJobs').textContent = stats.expiredJobs;

        // Load recent jobs
        const jobs = await apiRequest('/company/jobs');
        renderRecentJobs(jobs.slice(0, 5));

        // Load recent applications
        const apps = await apiRequest('/company/applications');
        renderRecentApplications(apps.slice(0, 5));
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function renderRecentJobs(jobs) {
    const tbody = document.getElementById('recentJobsBody');
    if (jobs.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="empty-state">No jobs posted yet. Start by posting your first job!</td></tr>';
        return;
    }
    tbody.innerHTML = jobs.map(job => `
        <tr>
            <td><strong>${escapeHtml(job.title)}</strong></td>
            <td><span class="type-badge type-${job.type.toLowerCase().replace('-', '')}">${job.type}</span></td>
            <td>${escapeHtml(job.location)}</td>
            <td>${job.applicationCount || 0}</td>
            <td>${getStatusBadge(job)}</td>
        </tr>
    `).join('');
}

function renderRecentApplications(apps) {
    const tbody = document.getElementById('recentAppsBody');
    if (apps.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="empty-state">No applications received yet.</td></tr>';
        return;
    }
    tbody.innerHTML = apps.map(app => `
        <tr>
            <td><strong>${escapeHtml(app.studentId?.name || 'Unknown')}</strong></td>
            <td>${escapeHtml(app.jobId?.title || 'N/A')}</td>
            <td>${new Date(app.createdAt).toLocaleDateString()}</td>
            <td><span class="status-badge status-${app.status}">${capitalizeFirst(app.status)}</span></td>
        </tr>
    `).join('');
}

// ============================================
// JOBS VIEW
// ============================================
async function loadJobs() {
    try {
        allMyJobs = await apiRequest('/company/jobs');
        filterMyJobs();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function filterMyJobs() {
    const filter = document.getElementById('jobStatusFilter').value;
    if (filter === 'all') {
        renderJobsList(allMyJobs);
    } else {
        renderJobsList(allMyJobs.filter(j => j.status === filter));
    }
}

function renderJobsList(jobs) {
    const container = document.getElementById('jobsList');
    if (jobs.length === 0) {
        container.innerHTML = `
            <div class="empty-state-box">
                <div class="empty-icon">💼</div>
                <h3>No jobs found</h3>
                <p>No jobs match the selected filter. Try a different filter or post a new job.</p>
                <button class="btn btn-primary" onclick="openJobModal()">Post a Job</button>
            </div>`;
        return;
    }

    container.innerHTML = jobs.map(job => {
        const expiry = getExpiryInfo(job);
        const actionButtons = getJobActionButtons(job);

        return `
        <div class="job-manage-card">
            <div class="job-manage-top">
                <div class="job-manage-left">
                    <h3>${escapeHtml(job.title)}</h3>
                    <div class="job-manage-meta">
                        <span>📍 ${escapeHtml(job.location)}</span>
                        <span>💰 ${job.salary || 'Not specified'}</span>
                        <span class="type-badge type-${job.type.toLowerCase().replace('-', '')}">${job.type}</span>
                    </div>
                </div>
                <div class="job-manage-right">
                    ${getStatusBadge(job)}
                    <span class="job-app-count">${job.applicationCount || 0} applicants</span>
                    ${expiry.text ? `<span class="job-expiry-info ${expiry.cssClass}">⏰ ${expiry.text}</span>` : ''}
                </div>
            </div>
            <p class="job-manage-desc">${escapeHtml(job.description).substring(0, 150)}${job.description.length > 150 ? '...' : ''}</p>
            <div class="job-manage-actions">
                ${actionButtons}
            </div>
        </div>`;
    }).join('');
}

function getJobActionButtons(job) {
    let buttons = `<button class="btn btn-sm btn-secondary" onclick="editJob('${job._id}')">✏️ Edit</button>`;

    if (job.status === 'active') {
        buttons += `<button class="btn btn-sm btn-ghost" onclick="archiveJob('${job._id}')">📦 Archive</button>`;
    } else if (job.status === 'expired') {
        buttons += `<button class="btn btn-sm btn-primary" onclick="renewJob('${job._id}')">🔄 Renew</button>`;
        buttons += `<button class="btn btn-sm btn-ghost" onclick="archiveJob('${job._id}')">📦 Archive</button>`;
    } else if (job.status === 'archived') {
        buttons += `<button class="btn btn-sm btn-primary" onclick="renewJob('${job._id}')">🔄 Reactivate</button>`;
    }

    buttons += `<button class="btn btn-sm btn-danger" onclick="deleteJob('${job._id}')">🗑 Delete</button>`;
    return buttons;
}

// ============================================
// JOB MODAL
// ============================================
let currentEditJob = null;

function openJobModal(job = null) {
    currentEditJob = job;
    const modal = document.getElementById('jobModal');
    const form = document.getElementById('jobForm');

    document.getElementById('jobModalTitle').textContent = job ? 'Edit Job' : 'Post New Job';
    document.getElementById('jobSubmitBtn').textContent = job ? 'Update Job' : 'Post Job';

    if (job) {
        document.getElementById('editJobId').value = job._id;
        document.getElementById('jobTitle').value = job.title;
        document.getElementById('jobType').value = job.type;
        document.getElementById('jobCategory').value = job.category || '';
        document.getElementById('jobLocation').value = job.location;
        document.getElementById('jobSalary').value = job.salary || '';
        document.getElementById('jobDeadline').value = job.deadline ? job.deadline.split('T')[0] : '';
        document.getElementById('jobDescription').value = job.description;
        document.getElementById('jobRequirements').value = (job.requirements || []).join('\n');
    } else {
        form.reset();
        document.getElementById('editJobId').value = '';
    }

    modal.classList.add('active');
}

function closeJobModal() {
    document.getElementById('jobModal').classList.remove('active');
    currentEditJob = null;
}

async function handleJobSubmit(e) {
    e.preventDefault();

    const jobId = document.getElementById('editJobId').value;
    const jobData = {
        title: document.getElementById('jobTitle').value,
        type: document.getElementById('jobType').value,
        category: document.getElementById('jobCategory').value,
        location: document.getElementById('jobLocation').value,
        salary: document.getElementById('jobSalary').value,
        deadline: document.getElementById('jobDeadline').value || null,
        description: document.getElementById('jobDescription').value,
        requirements: document.getElementById('jobRequirements').value
            .split('\n')
            .map(r => r.trim())
            .filter(r => r),
    };

    const btn = document.getElementById('jobSubmitBtn');
    btn.textContent = jobId ? 'Updating...' : 'Posting...';
    btn.disabled = true;

    try {
        if (jobId) {
            await apiRequest(`/company/jobs/${jobId}`, 'PUT', jobData);
            showToast('Job updated successfully!', 'success');
        } else {
            await apiRequest('/company/jobs', 'POST', jobData);
            showToast('Job posted successfully!', 'success');
        }
        closeJobModal();
        loadJobs();
        loadDashboard();
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        btn.textContent = jobId ? 'Update Job' : 'Post Job';
        btn.disabled = false;
    }
}

async function editJob(jobId) {
    try {
        const jobs = await apiRequest('/company/jobs');
        const job = jobs.find(j => j._id === jobId);
        if (job) openJobModal(job);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// ============================================
// JOB STATUS ACTIONS
// ============================================
async function renewJob(jobId) {
    try {
        const data = await apiRequest(`/company/jobs/${jobId}/renew`, 'PUT');
        showToast(data.message || 'Job renewed successfully!', 'success');
        loadJobs();
        loadDashboard();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function archiveJob(jobId) {
    if (!confirm('Are you sure you want to archive this job? It will be hidden from public listings.')) return;
    try {
        await apiRequest(`/company/jobs/${jobId}`, 'PUT', { status: 'archived' });
        showToast('Job archived successfully!', 'success');
        loadJobs();
        loadDashboard();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function deleteJob(jobId) {
    if (!confirm('Are you sure you want to delete this job? This action cannot be undone.')) return;

    try {
        await apiRequest(`/company/jobs/${jobId}`, 'DELETE');
        showToast('Job deleted successfully!', 'success');
        loadJobs();
        loadDashboard();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// ============================================
// APPLICATIONS VIEW
// ============================================
async function loadApplications() {
    try {
        allApplications = await apiRequest('/company/applications');
        renderApplications(allApplications);
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function filterApplications() {
    const filter = document.getElementById('appStatusFilter').value;
    if (filter === 'all') {
        renderApplications(allApplications);
    } else {
        renderApplications(allApplications.filter(a => a.status === filter));
    }
}

function renderApplications(apps) {
    const tbody = document.getElementById('applicationsBody');
    if (apps.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No applications found.</td></tr>';
        return;
    }

    tbody.innerHTML = apps.map(app => {
        const hasCv = app.cvSource && app.cvSource !== 'none';
        const cvLabel = app.cvSource === 'upload' ? '📎 PDF' : app.cvSource === 'builder' ? '🔨 Builder' : '';

        return `
        <tr>
            <td>
                <strong>${escapeHtml(app.studentId?.name || 'Unknown')}</strong>
                ${hasCv ? `<br><button class="btn-cv-view" onclick="viewCV('${app._id}', '${escapeHtml(app.studentId?.name || 'Applicant')}')">${cvLabel} View CV</button>` : ''}
            </td>
            <td>${escapeHtml(app.studentId?.email || 'N/A')}</td>
            <td>${escapeHtml(app.jobId?.title || 'N/A')}</td>
            <td>${new Date(app.createdAt).toLocaleDateString()}</td>
            <td><span class="status-badge status-${app.status}">${capitalizeFirst(app.status)}</span></td>
            <td class="action-cell">
                ${app.status === 'applied' ? `
                    <button class="btn-action btn-action-success" onclick="updateAppStatus('${app._id}', 'shortlisted')" title="Shortlist">⭐</button>
                    <button class="btn-action btn-action-danger" onclick="updateAppStatus('${app._id}', 'rejected')" title="Reject">✕</button>
                ` : app.status === 'shortlisted' ? `
                    <button class="btn-action btn-action-success" onclick="updateAppStatus('${app._id}', 'accepted')" title="Accept">✓</button>
                    <button class="btn-action btn-action-danger" onclick="updateAppStatus('${app._id}', 'rejected')" title="Reject">✕</button>
                    <a href="/chat?room=${chatRoomMap[app.studentId?._id + '_' + app.jobId?._id] || ''}" class="btn-action" style="background:rgba(99,102,241,0.15);color:#a5b4fc;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:8px;font-size:0.9rem;" title="Chat with student">💬</a>
                ` : `
                    <span class="action-done">${app.status === 'accepted' ? '✓ Accepted' : '✕ Rejected'}</span>
                `}
            </td>
        </tr>`;
    }).join('');
}

async function updateAppStatus(appId, status) {
    try {
        await apiRequest(`/company/applications/${appId}/status`, 'PUT', { status });
        showToast(`Application ${status} successfully!`, 'success');
        loadApplications();
        loadDashboard();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// ============================================
// PROFILE VIEW
// ============================================
async function loadProfile() {
    try {
        const profile = await apiRequest('/company/profile');
        document.getElementById('profileCompanyName').value = profile.companyName || '';
        document.getElementById('profileIndustry').value = profile.industry || '';
        document.getElementById('profileWebsite').value = profile.website || '';
        document.getElementById('profileLocation').value = profile.location || '';
        document.getElementById('profileDescription').value = profile.description || '';
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function handleProfileUpdate(e) {
    e.preventDefault();

    const btn = document.getElementById('profileSaveBtn');
    btn.textContent = 'Saving...';
    btn.disabled = true;

    try {
        await apiRequest('/company/profile', 'PUT', {
            companyName: document.getElementById('profileCompanyName').value,
            industry: document.getElementById('profileIndustry').value,
            website: document.getElementById('profileWebsite').value,
            location: document.getElementById('profileLocation').value,
            description: document.getElementById('profileDescription').value,
        });
        showToast('Profile updated successfully!', 'success');
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        btn.textContent = 'Save Profile';
        btn.disabled = false;
    }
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
function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

// ============================================
// CV VIEWER
// ============================================
async function viewCV(applicationId, applicantName) {
    const modal = document.getElementById('cvViewerModal');
    const content = document.getElementById('cvViewerContent');
    const title = document.getElementById('cvViewerTitle');

    title.textContent = `📄 ${applicantName}'s CV`;
    content.innerHTML = '<div class="spinner"></div><p style="text-align:center;color:#94a3b8;">Loading CV...</p>';
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';

    try {
        const data = await apiRequest(`/company/applications/${applicationId}/cv`);

        if (data.cvSource === 'upload' && data.resumeUrl) {
            const isPdf = data.resumeUrl.toLowerCase().endsWith('.pdf');
            content.innerHTML = `
                <div style="text-align:center;padding:12px 0;">
                    ${isPdf ? `<iframe src="${data.resumeUrl}" class="cv-upload-frame"></iframe>` : ''}
                    <a href="${data.resumeUrl}" target="_blank" class="cv-download-link">
                        📥 ${isPdf ? 'Open in New Tab' : 'Download CV File'}
                    </a>
                </div>`;
        } else if (data.cvSource === 'builder' && data.cvData) {
            content.innerHTML = renderBuilderCV(data.cvData);
        } else {
            content.innerHTML = `
                <div class="cv-not-found">
                    <div class="cv-nf-icon">📭</div>
                    <p>No CV data found for this application.</p>
                </div>`;
        }
    } catch (err) {
        content.innerHTML = `
            <div class="cv-not-found">
                <div class="cv-nf-icon">⚠️</div>
                <p>${err.message || 'Failed to load CV.'}</p>
            </div>`;
    }
}

function closeCVViewer() {
    document.getElementById('cvViewerModal').classList.remove('active');
    document.body.style.overflow = '';
}

// Close on overlay click
document.getElementById('cvViewerModal')?.addEventListener('click', (e) => {
    if (e.target.id === 'cvViewerModal') closeCVViewer();
});

function renderBuilderCV(cv) {
    const p = cv.personalInfo || {};
    let html = '<div class="cv-rendered">';

    // Header
    html += '<div class="cv-header">';
    html += `<h2>${escapeHtml(p.fullName || 'Applicant')}</h2>`;
    html += '<div class="cv-contact">';
    if (p.email) html += `<span>✉️ ${escapeHtml(p.email)}</span>`;
    if (p.phone) html += `<span>📱 ${escapeHtml(p.phone)}</span>`;
    if (p.location) html += `<span>📍 ${escapeHtml(p.location)}</span>`;
    if (p.linkedIn) html += `<span><a href="${escapeHtml(p.linkedIn)}" target="_blank">🔗 LinkedIn</a></span>`;
    if (p.portfolio) html += `<span><a href="${escapeHtml(p.portfolio)}" target="_blank">🌐 Portfolio</a></span>`;
    html += '</div></div>';

    // Summary
    if (p.summary) {
        html += `<div class="cv-summary">${escapeHtml(p.summary)}</div>`;
    }

    // Education
    if (cv.education && cv.education.length > 0) {
        html += '<div class="cv-section"><div class="cv-section-title">🎓 Education</div>';
        cv.education.forEach(ed => {
            html += `<div class="cv-item">
                <div class="cv-item-title">${escapeHtml(ed.degree || '')}</div>
                <div class="cv-item-sub">${escapeHtml(ed.institution || '')}${ed.year ? ' • ' + escapeHtml(ed.year) : ''}${ed.gpa ? ' • GPA: ' + escapeHtml(ed.gpa) : ''}</div>
            </div>`;
        });
        html += '</div>';
    }

    // Experience
    if (cv.experience && cv.experience.length > 0) {
        html += '<div class="cv-section"><div class="cv-section-title">💼 Experience</div>';
        cv.experience.forEach(exp => {
            html += `<div class="cv-item">
                <div class="cv-item-title">${escapeHtml(exp.title || '')}</div>
                <div class="cv-item-sub">${escapeHtml(exp.company || '')}${exp.duration ? ' • ' + escapeHtml(exp.duration) : ''}</div>
                ${exp.description ? `<div class="cv-item-desc">${escapeHtml(exp.description)}</div>` : ''}
            </div>`;
        });
        html += '</div>';
    }

    // Skills
    if (cv.skills && cv.skills.length > 0) {
        html += '<div class="cv-section"><div class="cv-section-title">🛠️ Skills</div>';
        html += '<div class="cv-skills-list">';
        cv.skills.forEach(skill => {
            html += `<span class="cv-skill-tag">${escapeHtml(skill)}</span>`;
        });
        html += '</div></div>';
    }

    // Projects
    if (cv.projects && cv.projects.length > 0) {
        html += '<div class="cv-section"><div class="cv-section-title">🚀 Projects</div>';
        cv.projects.forEach(proj => {
            html += `<div class="cv-item">
                <div class="cv-item-title">${escapeHtml(proj.name || '')}${proj.link ? ` <a href="${escapeHtml(proj.link)}" target="_blank" style="color:#818cf8;font-size:0.78rem;">↗</a>` : ''}</div>
                ${proj.techStack ? `<div class="cv-item-sub">${escapeHtml(proj.techStack)}</div>` : ''}
                ${proj.description ? `<div class="cv-item-desc">${escapeHtml(proj.description)}</div>` : ''}
            </div>`;
        });
        html += '</div>';
    }

    // Certifications
    if (cv.certifications && cv.certifications.length > 0) {
        html += '<div class="cv-section"><div class="cv-section-title">🏅 Certifications</div>';
        cv.certifications.forEach(cert => {
            html += `<div class="cv-item">
                <div class="cv-item-title">${escapeHtml(cert.name || '')}</div>
                <div class="cv-item-sub">${escapeHtml(cert.issuer || '')}${cert.year ? ' • ' + escapeHtml(cert.year) : ''}</div>
            </div>`;
        });
        html += '</div>';
    }

    html += '</div>';
    return html;
}

// ============================================
// INITIALIZATION
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    loadDashboard();
    loadChatBadge();
    loadChatRoomMap();
    // Poll unread count every 30s
    setInterval(loadChatBadge, 30000);
});

// ============================================
// CHAT INTEGRATION
// ============================================
async function loadChatBadge() {
    try {
        const data = await apiRequest('/chat/unread-count');
        const count = data.unreadCount || 0;
        const sidebarBadge = document.getElementById('sidebarChatBadge');
        const topbarBadge = document.getElementById('topbarChatBadge');
        if (count > 0) {
            if (sidebarBadge) { sidebarBadge.textContent = count; sidebarBadge.style.display = 'inline-flex'; }
            if (topbarBadge) { topbarBadge.textContent = count; topbarBadge.style.display = 'flex'; }
        } else {
            if (sidebarBadge) sidebarBadge.style.display = 'none';
            if (topbarBadge) topbarBadge.style.display = 'none';
        }
    } catch (e) { /* ignore */ }
}

async function loadChatRoomMap() {
    try {
        const rooms = await apiRequest('/chat/rooms');
        chatRoomMap = {};
        rooms.forEach(room => {
            const key = room.studentId._id + '_' + room.jobId._id;
            chatRoomMap[key] = room._id;
        });
    } catch (e) { /* ignore */ }
}
