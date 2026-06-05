// ===================================
// Landing Page — Main JavaScript
// Premium UI/UX Enhancements
// ===================================

// Navbar scroll effect with smooth transition
const navbar = document.getElementById('navbar');
let lastScrollY = 0;

window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;
    if (scrollY > 20) {
        navbar.classList.add('scrolled');
    } else {
        navbar.classList.remove('scrolled');
    }
    lastScrollY = scrollY;
}, { passive: true });

// Mobile nav toggle
function toggleMobileNav() {
    const overlay = document.getElementById('mobileOverlay');
    const nav = document.getElementById('mobileNav');

    overlay.classList.toggle('active');
    nav.classList.toggle('active');
    document.body.style.overflow = nav.classList.contains('active') ? 'hidden' : '';
}

// ============================================
// ENHANCED SCROLL REVEAL ANIMATION
// ============================================
const fadeElements = document.querySelectorAll('.fade-in');

const observerOptions = {
    root: null,
    rootMargin: '0px 0px -60px 0px',
    threshold: 0.1
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
        }
    });
}, observerOptions);

fadeElements.forEach(el => observer.observe(el));

// Smooth scroll for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            const offset = 80;
            const position = target.getBoundingClientRect().top + window.scrollY - offset;
            window.scrollTo({ top: position, behavior: 'smooth' });
        }
    });
});

// ============================================
// ANIMATED COUNTERS — Smooth easeOutExpo
// ============================================
function easeOutExpo(t) {
    return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function animateCounters() {
    const counters = document.querySelectorAll('.stat-number');

    counters.forEach(counter => {
        const text = counter.textContent;
        const match = text.match(/(\d+)/);
        if (!match) return;

        const target = parseInt(match[1]);
        const suffix = text.replace(match[1], '');
        const duration = 2000;
        const startTime = performance.now();

        function updateCounter(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const easedProgress = easeOutExpo(progress);
            const current = Math.round(target * easedProgress);

            counter.textContent = current + suffix;

            if (progress < 1) {
                requestAnimationFrame(updateCounter);
            }
        }

        requestAnimationFrame(updateCounter);
    });
}

// Run counter animation when hero is visible
const heroSection = document.querySelector('.hero');
if (heroSection) {
    const heroObserver = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
            animateCounters();
            heroObserver.unobserve(heroSection);
        }
    }, { threshold: 0.3 });
    heroObserver.observe(heroSection);
}

// ============================================
// SUBTLE CURSOR GLOW (desktop only)
// ============================================
if (window.matchMedia('(pointer: fine)').matches && window.innerWidth > 768) {
    const glow = document.createElement('div');
    glow.className = 'cursor-glow';
    document.body.appendChild(glow);

    let mouseX = 0, mouseY = 0;
    let glowX = 0, glowY = 0;

    document.addEventListener('mousemove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
    }, { passive: true });

    function animateGlow() {
        glowX += (mouseX - glowX) * 0.08;
        glowY += (mouseY - glowY) * 0.08;
        glow.style.transform = `translate(${glowX - 150}px, ${glowY - 150}px)`;
        requestAnimationFrame(animateGlow);
    }
    animateGlow();
}

// Add staggered animation to job cards
const jobCards = document.querySelectorAll('.job-card');
jobCards.forEach((card, index) => {
    card.style.animationDelay = `${index * 100}ms`;
});

// Add staggered animation to category cards
const categoryCards = document.querySelectorAll('.category-card');
categoryCards.forEach((card, index) => {
    card.style.animationDelay = `${index * 80}ms`;
});

// ============================================
// API BASE (matches jobs.js pattern)
// ============================================
const API_BASE = window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost'
    ? (window.location.port === '5500' || window.location.port === '5501'
        ? 'http://localhost:3000'
        : '')
    : '';

// ============================================
// SIDEBAR NAVIGATION
// ============================================
function openSidebar() {
    document.getElementById('appSidebar').classList.add('active');
    document.getElementById('sidebarOverlay').classList.add('active');
    document.body.style.overflow = 'hidden';
    renderSidebarState();
}

function closeSidebar() {
    document.getElementById('appSidebar').classList.remove('active');
    document.getElementById('sidebarOverlay').classList.remove('active');
    document.body.style.overflow = '';
}

function renderSidebarState() {
    const user = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    const sidebarAuth = document.getElementById('sidebarAuth');
    const sidebarUser = document.getElementById('sidebarUser');
    const toggleBtn = document.getElementById('sidebarToggle');

    if (user && token) {
        const parsed = JSON.parse(user);
        sidebarAuth.style.display = 'none';
        sidebarUser.style.display = 'flex';

        // Update profile info
        document.getElementById('sidebarAvatar').textContent = (parsed.name || 'U')[0].toUpperCase();
        document.getElementById('sidebarUserName').textContent = parsed.name || 'User';

        const badge = document.getElementById('sidebarRoleBadge');
        if (parsed.role === 'college_admin') {
            badge.textContent = 'College Admin';
        } else {
            badge.textContent = parsed.role.charAt(0).toUpperCase() + parsed.role.slice(1);
        }
        badge.className = 'sidebar-role-badge role-' + parsed.role;

        // Role-based links
        const roleLinksContainer = document.getElementById('sidebarRoleLinks');
        if (parsed.role === 'student') {
            roleLinksContainer.innerHTML = `
                <a href="./jobs.html" class="sidebar-nav-link">
                    <span class="sidebar-nav-icon">📄</span> My Applications
                </a>
                <a href="./chat" class="sidebar-nav-link">
                    <span class="sidebar-nav-icon">💬</span> Messages
                </a>
            `;
        } else if (parsed.role === 'company') {
            roleLinksContainer.innerHTML = `
                <a href="./company-dashboard.html" class="sidebar-nav-link">
                    <span class="sidebar-nav-icon">📊</span> Dashboard
                </a>
            `;
        } else if (parsed.role === 'admin') {
            roleLinksContainer.innerHTML = `
                <a href="./admin-dashboard.html" class="sidebar-nav-link">
                    <span class="sidebar-nav-icon">⚙️</span> Admin Dashboard
                </a>
            `;
        } else if (parsed.role === 'college_admin') {
            roleLinksContainer.innerHTML = `
                <a href="./college-dashboard.html" class="sidebar-nav-link">
                    <span class="sidebar-nav-icon">🏫</span> College Dashboard
                </a>
            `;
        }

        // Toggle button appearance
        if (toggleBtn) {
            toggleBtn.classList.add('logged-in');
            toggleBtn.innerHTML = (parsed.name || 'U')[0].toUpperCase();
            toggleBtn.style.fontSize = '1rem';
            toggleBtn.style.fontWeight = '700';
        }
    } else {
        sidebarAuth.style.display = 'block';
        sidebarUser.style.display = 'none';
        if (toggleBtn) {
            toggleBtn.classList.remove('logged-in');
            toggleBtn.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
            toggleBtn.style.fontSize = '';
            toggleBtn.style.fontWeight = '';
        }
    }
}

function switchSidebarTab(tab) {
    document.querySelectorAll('.sidebar-tab').forEach(t => {
        t.classList.toggle('active', t.dataset.tab === tab);
    });
    document.getElementById('sidebarLoginForm').style.display = tab === 'login' ? 'flex' : 'none';
    document.getElementById('sidebarSignupForm').style.display = tab === 'signup' ? 'flex' : 'none';

    // Clear any toasts
    const existingToast = document.querySelector('.sidebar-toast');
    if (existingToast) existingToast.remove();
}

function showSidebarToast(message, type = 'error') {
    // Remove existing
    const existing = document.querySelector('.sidebar-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `sidebar-toast ${type}`;
    toast.textContent = message;

    const authSection = document.getElementById('sidebarAuth');
    authSection.insertBefore(toast, authSection.querySelector('.sidebar-form[style*="flex"], .sidebar-form:not([style*="none"])') || authSection.querySelector('.sidebar-form'));

    setTimeout(() => toast.remove(), 4000);
}

async function handleSidebarLogin(e) {
    e.preventDefault();
    const email = document.getElementById('sidebarLoginEmail').value;
    const password = document.getElementById('sidebarLoginPassword').value;

    const submitBtn = e.target.querySelector('.sidebar-submit-btn');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Logging in...';
    submitBtn.disabled = true;

    try {
        const res = await fetch(`${API_BASE}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
        });
        const data = await res.json();

        if (!res.ok) throw new Error(data.message || 'Login failed');

        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify({
            _id: data._id,
            name: data.name,
            email: data.email,
            role: data.role,
        }));

        renderSidebarState();
    } catch (err) {
        showSidebarToast(err.message, 'error');
    } finally {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
}

async function handleSidebarSignup(e) {
    e.preventDefault();
    const name = document.getElementById('sidebarSignupName').value;
    const email = document.getElementById('sidebarSignupEmail').value;
    const password = document.getElementById('sidebarSignupPassword').value;
    const role = document.getElementById('sidebarSignupRole').value;

    const submitBtn = e.target.querySelector('.sidebar-submit-btn');
    const originalText = submitBtn.textContent;
    submitBtn.textContent = 'Creating account...';
    submitBtn.disabled = true;

    try {
        const res = await fetch(`${API_BASE}/api/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password, role }),
        });
        const data = await res.json();

        if (!res.ok) throw new Error(data.message || 'Registration failed');

        showSidebarToast('Account created! Please log in.', 'success');

        // Clear signup form and switch to login tab
        e.target.reset();
        setTimeout(() => switchSidebarTab('login'), 1200);
    } catch (err) {
        showSidebarToast(err.message, 'error');
    } finally {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
    }
}

function sidebarLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    renderSidebarState();
    closeSidebar();
    window.location.reload();
}

// ============================================
// MOCK APPLY MODAL FOR FEATURED JOBS
// ============================================
function handleMockApply(jobTitle, company, e) {
    if (e) e.preventDefault();

    const user = localStorage.getItem('user');
    const token = localStorage.getItem('token');

    // If logged out, open sidebar to login
    if (!user || !token) {
        openSidebar();
        return;
    }

    const parsedUser = JSON.parse(user);
    if (parsedUser.role !== 'student') {
        alert('Only student accounts can apply for jobs.');
        return;
    }

    // Logged in student: If they clicked a link with an href, redirect them there so they can apply for real
    if (e && e.currentTarget && e.currentTarget.href && e.currentTarget.href !== '#') {
        window.location.href = e.currentTarget.href;
        return;
    }

    // Fallback for mock flow
    const applyTitle = document.getElementById('applyJobTitle');
    if (applyTitle) applyTitle.textContent = jobTitle + ' at ' + company;

    document.getElementById('applyForm').style.display = 'block';

    const applySuccess = document.getElementById('applySuccess');
    if (applySuccess) applySuccess.style.display = 'none';

    const coverLetter = document.getElementById('coverLetter');
    if (coverLetter) coverLetter.value = '';

    document.getElementById('applyModal').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeApplyModal() {
    document.getElementById('applyModal').classList.remove('active');
    document.body.style.overflow = '';
}

// ============================================
// FETCH FEATURED JOBS FOR HOMEPAGE
// ============================================
async function fetchFeaturedJobs() {
    const grid = document.getElementById('featuredJobsGrid');
    if (!grid) return;

    try {
        const response = await fetch(`${API_BASE}/api/jobs`);
        const jobs = await response.json();

        if (!jobs || jobs.length === 0) {
            grid.innerHTML = '<p style="grid-column: 1 / -1; text-align: center; color: var(--gray-500);">No featured jobs available presently.</p>';
            return;
        }

        // Limit to 6 jobs for home page
        const featuredJobs = jobs.slice(0, 6);

        grid.innerHTML = featuredJobs.map((job, idx) => {
            const postedDate = getTimeAgo(job.createdAt);
            const title = escapeHtml(job.title);
            const company = escapeHtml(job.companyName || 'Company');
            const location = escapeHtml(job.location);
            const description = escapeHtml(truncate(job.description, 100));
            const salaryHtml = job.salary ? `<span class="tag tag-salary">${escapeHtml(job.salary)}</span>` : '';

            return `
                <div class="job-card" style="animation-delay: ${idx * 100}ms">
                    <div class="job-card-header">
                        <div class="job-company-avatar" style="background: ${getGradient(job.companyName || '')}">
                            ${company.charAt(0).toUpperCase()}
                        </div>
                        <div class="job-card-meta">
                            <h3>${title}</h3>
                            <span>${company} • ${location}</span>
                        </div>
                    </div>
                    <div class="job-card-body">
                        <p>${description}</p>
                    </div>
                    <div class="job-card-tags">
                        <span class="tag tag-type">${job.type}</span>
                        <span class="tag tag-location">${job.category}</span>
                        ${salaryHtml}
                    </div>
                    <div class="job-card-footer">
                        <span class="time">${postedDate}</span>
                        <a href="./jobs.html?jobId=${job._id}" onclick="handleMockApply('${title.replace(/'/g, "\\'")}', '${company.replace(/'/g, "\\'")}', event)" class="apply-link">Apply →</a>
                    </div>
                </div>
            `;
        }).join('');
    } catch (error) {
        console.error('Failed to fetch featured jobs:', error);
        grid.innerHTML = '<p style="grid-column: 1 / -1; text-align: center; color: var(--red-500);">Error loading jobs. Please try again later.</p>';
    }
}

// Utility functions for rendering jobs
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
    return new Date(dateStr).toLocaleDateString('en-IN');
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
// DOM CONTENT LOADED INIT
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    // Render sidebar state on page load
    renderSidebarState();
    fetchFeaturedJobs();

    // Sidebar form handlers
    document.getElementById('sidebarLoginForm').addEventListener('submit', handleSidebarLogin);
    document.getElementById('sidebarSignupForm').addEventListener('submit', handleSidebarSignup);

    // Inject Apply Modal HTML
    const modalHTML = `
    <!-- APPLY MODAL -->
    <div class="modal-overlay" id="applyModal">
        <div class="modal-content apply-modal">
            <button class="modal-close" id="closeApplyModal">&times;</button>
            <h2>Apply for this Job</h2>
            <p class="apply-job-title" id="applyJobTitle"></p>
            <form id="applyForm">
                <div style="margin-bottom:20px;">
                    <p style="font-weight:600;margin-bottom:12px;color:#e2e8f0;font-size:0.95rem;">Attach your CV <span style="color:#ef4444;">*</span></p>
                    <div style="padding:16px;border:2px dashed rgba(99,102,241,0.3);border-radius:12px;background:rgba(99,102,241,0.05);text-align:center;">
                        <p style="color:#a5b4fc;font-size:0.9rem;margin-bottom:12px;">📎 Upload your CV or build one with our CV Builder</p>
                        <a href="./cv-builder.html" class="btn btn-primary btn-sm" style="margin-right:8px;">🔨 Open CV Builder</a>
                        <a href="./jobs.html" class="btn btn-secondary btn-sm">📋 Go to Jobs Page</a>
                    </div>
                    <p style="color:#94a3b8;font-size:0.75rem;margin-top:8px;">For full apply functionality with CV upload, please use the Jobs page.</p>
                </div>
            </form>
            <div class="apply-success" id="applySuccess" style="display:none;">
                <div class="success-icon">✅</div>
                <h3>Application Submitted!</h3>
                <p>The company will review your application and CV soon.</p>
                <button class="btn btn-secondary" id="closeSuccessBtn">Close</button>
            </div>
        </div>
    </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHTML);

    document.getElementById('closeApplyModal').addEventListener('click', closeApplyModal);
    document.getElementById('closeSuccessBtn').addEventListener('click', closeApplyModal);

    document.getElementById('applyModal').addEventListener('click', (e) => {
        if (e.target === document.getElementById('applyModal')) closeApplyModal();
    });

    document.getElementById('applyForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const submitBtn = e.target.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting...';

        // Simulating API call
        setTimeout(() => {
            document.getElementById('applyForm').style.display = 'none';
            document.getElementById('applySuccess').style.display = 'flex';
            submitBtn.disabled = false;
            submitBtn.textContent = '🚀 Submit Application';
        }, 800);
    });
});
