// ===================================
// Jobs Browsing Page — JavaScript
// ===================================

const API_BASE = window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost'
    ? (window.location.port === '5500' || window.location.port === '5501'
        ? 'http://localhost:3000'
        : '')
    : '';

// State
let currentCategory = '';
let currentType = '';
let currentSearch = '';
let allJobs = [];
let currentJobId = null;

// DOM Elements
const jobsGrid = document.getElementById('jobsGrid');
const emptyState = document.getElementById('emptyState');
const loadingState = document.getElementById('loadingState');
const resultsCount = document.getElementById('resultsCount');
const filterTabs = document.getElementById('filterTabs');
const typeFilters = document.getElementById('typeFilters');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const headerCategoryName = document.getElementById('headerCategoryName');

// Modals
const jobDetailModal = document.getElementById('jobDetailModal');
const applyModal = document.getElementById('applyModal');

// ============================================
// INITIALIZATION
// ============================================
function init() {
    // Read category from URL
    const params = new URLSearchParams(window.location.search);
    const urlCategory = params.get('category');

    if (urlCategory) {
        currentCategory = urlCategory;
        // Activate the right tab
        document.querySelectorAll('.filter-tab').forEach(tab => {
            tab.classList.remove('active');
            if (tab.dataset.category === urlCategory) {
                tab.classList.add('active');
            }
        });
        headerCategoryName.textContent = urlCategory;
    }

    updateNavActions();
    fetchJobs();
    setupEventListeners();
}

// ============================================
// AUTH HELPERS
// ============================================
function getToken() {
    return localStorage.getItem('token');
}

function getUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
}

function updateNavActions() {
    const navActions = document.getElementById('navActions');
    const user = getUser();
    const token = getToken();

    if (user && token) {
        let dashLink = './index.html';
        if (user.role === 'admin') dashLink = './admin-dashboard.html';
        else if (user.role === 'company') dashLink = './company-dashboard.html';

        navActions.innerHTML = `
            <span class="nav-user-greeting">Hi, ${user.name.split(' ')[0]}!</span>
            ${user.role !== 'student' ? `<a href="${dashLink}" class="btn btn-ghost btn-sm">Dashboard</a>` : ''}
            <button class="btn btn-ghost btn-sm" onclick="logout()">Logout</button>
        `;
    }
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.reload();
}

// ============================================
// FETCH JOBS
// ============================================
async function fetchJobs() {
    loadingState.style.display = 'flex';
    jobsGrid.style.display = 'none';
    emptyState.style.display = 'none';

    try {
        const params = new URLSearchParams();
        if (currentCategory) params.append('category', currentCategory);
        if (currentType) params.append('type', currentType);
        if (currentSearch) params.append('search', currentSearch);

        const response = await fetch(`${API_BASE}/api/jobs?${params.toString()}`);
        const data = await response.json();

        allJobs = data;
        renderJobs(data);
    } catch (error) {
        console.error('Failed to fetch jobs:', error);
        jobsGrid.innerHTML = '<p class="error-text">Failed to load jobs. Please try again.</p>';
        jobsGrid.style.display = 'block';
    } finally {
        loadingState.style.display = 'none';
    }
}

// ============================================
// RENDER JOBS
// ============================================
function renderJobs(jobs) {
    if (jobs.length === 0) {
        emptyState.style.display = 'flex';
        jobsGrid.style.display = 'none';
        resultsCount.textContent = 'No jobs found';
        return;
    }

    emptyState.style.display = 'none';
    jobsGrid.style.display = 'grid';
    resultsCount.textContent = `${jobs.length} job${jobs.length !== 1 ? 's' : ''} found`;

    jobsGrid.innerHTML = jobs.map((job, idx) => {
        const postedDate = getTimeAgo(job.createdAt);
        const deadlineStr = job.deadline ? formatDate(job.deadline) : null;
        const isExpired = job.deadline && new Date(job.deadline) < new Date();

        return `
            <div class="job-listing-card" style="animation-delay: ${idx * 60}ms" onclick="openJobDetail('${job._id}')">
                <div class="job-listing-header">
                    <div class="job-listing-company-avatar" style="background: ${getGradient(job.companyName || '')}">
                        ${(job.companyName || 'C')[0].toUpperCase()}
                    </div>
                    <div class="job-listing-meta">
                        <h3 class="job-listing-title">${escapeHtml(job.title)}</h3>
                        <span class="job-listing-company">${escapeHtml(job.companyName || 'Company')} • ${escapeHtml(job.location)}</span>
                    </div>
                </div>
                <p class="job-listing-description">${escapeHtml(truncate(job.description, 120))}</p>
                <div class="job-listing-tags">
                    <span class="tag tag-type">${job.type}</span>
                    <span class="tag tag-category">${job.category}</span>
                    ${job.salary ? `<span class="tag tag-salary">${escapeHtml(job.salary)}</span>` : ''}
                </div>
                <div class="job-listing-footer">
                    <span class="job-listing-time">${postedDate}</span>
                    ${deadlineStr ? `<span class="job-listing-deadline ${isExpired ? 'expired' : ''}">${isExpired ? '⏰ Expired' : '📅 Deadline: ' + deadlineStr}</span>` : ''}
                    <span class="job-listing-applicants">👥 ${job.applicationCount || 0} applicant${(job.applicationCount || 0) !== 1 ? 's' : ''}</span>
                </div>
            </div>
        `;
    }).join('');
}

// ============================================
// JOB DETAIL MODAL
// ============================================
async function openJobDetail(jobId) {
    currentJobId = jobId;
    jobDetailModal.classList.add('active');
    document.body.style.overflow = 'hidden';

    const content = document.getElementById('jobDetailContent');
    content.innerHTML = '<div class="spinner"></div><p>Loading...</p>';

    try {
        const response = await fetch(`${API_BASE}/api/jobs/${jobId}`);
        const job = await response.json();

        const postedDate = getTimeAgo(job.createdAt);
        const deadlineStr = job.deadline ? formatDate(job.deadline) : null;
        const isExpired = job.deadline && new Date(job.deadline) < new Date();

        content.innerHTML = `
            <div class="detail-header">
                <div class="detail-company-avatar" style="background: ${getGradient(job.companyName || '')}">
                    ${(job.companyName || 'C')[0].toUpperCase()}
                </div>
                <div>
                    <h2 class="detail-title">${escapeHtml(job.title)}</h2>
                    <p class="detail-company">${escapeHtml(job.companyName || 'Company')}</p>
                </div>
            </div>

            <div class="detail-info-grid">
                <div class="detail-info-item">
                    <span class="detail-info-label">📍 Location</span>
                    <span class="detail-info-value">${escapeHtml(job.location)}</span>
                </div>
                <div class="detail-info-item">
                    <span class="detail-info-label">💼 Type</span>
                    <span class="detail-info-value">${job.type}</span>
                </div>
                <div class="detail-info-item">
                    <span class="detail-info-label">📂 Category</span>
                    <span class="detail-info-value">${job.category}</span>
                </div>
                ${job.salary ? `
                <div class="detail-info-item">
                    <span class="detail-info-label">💰 Salary</span>
                    <span class="detail-info-value">${escapeHtml(job.salary)}</span>
                </div>` : ''}
                <div class="detail-info-item">
                    <span class="detail-info-label">🕐 Posted</span>
                    <span class="detail-info-value">${postedDate}</span>
                </div>
                ${deadlineStr ? `
                <div class="detail-info-item">
                    <span class="detail-info-label">📅 Deadline</span>
                    <span class="detail-info-value ${isExpired ? 'expired' : ''}">${deadlineStr}${isExpired ? ' (Expired)' : ''}</span>
                </div>` : ''}
                <div class="detail-info-item">
                    <span class="detail-info-label">👥 Applicants</span>
                    <span class="detail-info-value">${job.applicationCount || 0}</span>
                </div>
            </div>

            <div class="detail-section">
                <h3>Description</h3>
                <p>${escapeHtml(job.description).replace(/\n/g, '<br>')}</p>
            </div>

            ${job.requirements && job.requirements.length > 0 ? `
            <div class="detail-section">
                <h3>Requirements</h3>
                <ul class="detail-requirements">
                    ${job.requirements.map(r => `<li>${escapeHtml(r)}</li>`).join('')}
                </ul>
            </div>` : ''}

            <div class="detail-actions">
                ${isExpired
                ? '<button class="btn btn-lg" disabled style="opacity:0.5;cursor:not-allowed;">⏰ Deadline Passed</button>'
                : `<button class="btn btn-primary btn-lg" onclick="handleApplyClick('${job._id}', '${escapeHtml(job.title).replace(/'/g, "\\'")}')">🚀 Apply Now</button>`
            }
            </div>
        `;
    } catch (error) {
        content.innerHTML = '<p class="error-text">Failed to load job details.</p>';
    }
}

function closeJobDetailModal() {
    jobDetailModal.classList.remove('active');
    document.body.style.overflow = '';
}

// ============================================
// APPLY FLOW
// ============================================
let hasSavedCV = false;
let selectedCVFile = null;

function handleApplyClick(jobId, jobTitle) {
    const user = getUser();
    const token = getToken();

    if (!user || !token) {
        alert('Please log in as a student to apply for jobs.');
        window.location.href = `./login.html`;
        return;
    }

    if (user.role !== 'student') {
        alert('Only student accounts can apply for jobs.');
        return;
    }

    currentJobId = jobId;
    document.getElementById('applyJobTitle').textContent = jobTitle;
    document.getElementById('applyForm').style.display = 'block';
    document.getElementById('applySuccess').style.display = 'none';

    // Reset state
    selectedCVFile = null;
    selectCVOption('upload');
    removeCVFile();

    // Check if student has a saved CV
    checkSavedCV(token);

    // Close detail modal, open apply modal
    closeJobDetailModal();
    applyModal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

async function checkSavedCV(token) {
    const statusEl = document.getElementById('builderStatus');
    statusEl.textContent = 'Checking saved CV...';
    hasSavedCV = false;

    try {
        const res = await fetch(`${API_BASE}/api/cv`, {
            headers: { 'Authorization': `Bearer ${token}` },
        });
        if (res.ok) {
            const data = await res.json();
            if (data && data.personalInfo && data.personalInfo.fullName) {
                hasSavedCV = true;
                statusEl.textContent = `✅ "${data.personalInfo.fullName}" CV ready`;
            } else {
                statusEl.textContent = 'No CV saved yet';
            }
        } else {
            statusEl.textContent = 'No CV saved yet';
        }
    } catch (e) {
        statusEl.textContent = 'Could not check — build one below';
    }
}

function selectCVOption(option) {
    const uploadCard = document.getElementById('cvOptionUpload');
    const builderCard = document.getElementById('cvOptionBuilder');
    const uploadArea = document.getElementById('cvUploadArea');
    const builderArea = document.getElementById('cvBuilderArea');

    uploadCard.classList.toggle('active', option === 'upload');
    builderCard.classList.toggle('active', option === 'builder');

    uploadCard.querySelector('input[type=radio]').checked = (option === 'upload');
    builderCard.querySelector('input[type=radio]').checked = (option === 'builder');

    uploadArea.style.display = option === 'upload' ? 'block' : 'none';
    builderArea.style.display = option === 'builder' ? 'block' : 'none';

    if (option === 'builder') {
        const attached = document.getElementById('builderAttached');
        const notFound = document.getElementById('builderNotFound');
        attached.style.display = hasSavedCV ? 'block' : 'none';
        notFound.style.display = hasSavedCV ? 'none' : 'flex';
    }
}

function handleCVFileSelect(event) {
    const file = event.target.files[0];
    if (!file) return;

    // Validate size
    if (file.size > 5 * 1024 * 1024) {
        alert('File is too large. Maximum 5 MB allowed.');
        event.target.value = '';
        return;
    }

    selectedCVFile = file;
    document.getElementById('cvFileInfo').style.display = 'flex';
    document.getElementById('cvFileName').textContent = `📄 ${file.name} (${(file.size / 1024).toFixed(0)} KB)`;
}

function removeCVFile() {
    selectedCVFile = null;
    const fileInput = document.getElementById('cvFileInput');
    if (fileInput) fileInput.value = '';
    const fileInfo = document.getElementById('cvFileInfo');
    if (fileInfo) fileInfo.style.display = 'none';
}

async function submitApplication(e) {
    e.preventDefault();

    const token = getToken();
    const cvSource = document.querySelector('input[name="cvSource"]:checked')?.value || 'upload';

    // Validate
    if (cvSource === 'upload' && !selectedCVFile) {
        alert('Please select a CV file to upload.');
        return;
    }
    if (cvSource === 'builder' && !hasSavedCV) {
        alert('No saved CV found. Please build your CV first using the CV Builder.');
        return;
    }

    const submitBtn = e.target.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting...';

    try {
        const formData = new FormData();
        formData.append('cvSource', cvSource);

        if (cvSource === 'upload' && selectedCVFile) {
            formData.append('cvFile', selectedCVFile);
        }

        const response = await fetch(`${API_BASE}/api/jobs/${currentJobId}/apply`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
            },
            body: formData,
        });

        const data = await response.json();

        if (response.ok) {
            document.getElementById('applyForm').style.display = 'none';
            document.getElementById('applySuccess').style.display = 'flex';
        } else {
            alert(data.message || 'Failed to submit application.');
        }
    } catch (error) {
        alert('Network error. Please try again.');
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = '🚀 Submit Application';
    }
}

function closeApplyModal() {
    applyModal.classList.remove('active');
    document.body.style.overflow = '';
}

// ============================================
// EVENT LISTENERS
// ============================================
function setupEventListeners() {
    // Category tabs
    filterTabs.addEventListener('click', (e) => {
        const tab = e.target.closest('.filter-tab');
        if (!tab) return;

        document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');

        currentCategory = tab.dataset.category;
        headerCategoryName.textContent = currentCategory || 'All';

        // Update URL without reload
        const url = new URL(window.location);
        if (currentCategory) {
            url.searchParams.set('category', currentCategory);
        } else {
            url.searchParams.delete('category');
        }
        window.history.replaceState({}, '', url);

        fetchJobs();
    });

    // Type pills
    typeFilters.addEventListener('click', (e) => {
        const pill = e.target.closest('.type-pill');
        if (!pill) return;

        document.querySelectorAll('.type-pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');

        currentType = pill.dataset.type;
        fetchJobs();
    });

    // Search
    searchBtn.addEventListener('click', () => {
        currentSearch = searchInput.value.trim();
        fetchJobs();
    });

    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            currentSearch = searchInput.value.trim();
            fetchJobs();
        }
    });

    // Modal closes
    document.getElementById('closeDetailModal').addEventListener('click', closeJobDetailModal);
    document.getElementById('closeApplyModal').addEventListener('click', closeApplyModal);
    document.getElementById('closeSuccessBtn').addEventListener('click', closeApplyModal);

    jobDetailModal.addEventListener('click', (e) => {
        if (e.target === jobDetailModal) closeJobDetailModal();
    });
    applyModal.addEventListener('click', (e) => {
        if (e.target === applyModal) closeApplyModal();
    });

    // Apply form
    document.getElementById('applyForm').addEventListener('submit', submitApplication);
}

// ============================================
// UTILITY FUNCTIONS
// ============================================
function getTimeAgo(dateStr) {
    const diff = Date.now() - new Date(dateStr).getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days === 1) return 'Yesterday';
    if (days < 30) return `${days}d ago`;
    return formatDate(dateStr);
}

function formatDate(dateStr) {
    return new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function truncate(str, len) {
    if (!str) return '';
    return str.length > len ? str.slice(0, len) + '...' : str;
}

function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function getGradient(name) {
    const gradients = [
        'linear-gradient(135deg, #667eea, #764ba2)',
        'linear-gradient(135deg, #f093fb, #f5576c)',
        'linear-gradient(135deg, #4facfe, #00f2fe)',
        'linear-gradient(135deg, #43e97b, #38f9d7)',
        'linear-gradient(135deg, #fa709a, #fee140)',
        'linear-gradient(135deg, #a18cd1, #fbc2eb)',
        'linear-gradient(135deg, #ff9a9e, #fecfef)',
        'linear-gradient(135deg, #ffecd2, #fcb69f)',
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return gradients[Math.abs(hash) % gradients.length];
}

// ============================================
// INIT
// ============================================
document.addEventListener('DOMContentLoaded', init);
