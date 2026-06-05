/* ============================================
   CV Builder — HireHub
   Clean, LinkedIn-inspired design
   Form logic, preview rendering, PDF export
   ============================================ */

const API_BASE = window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost'
    ? (window.location.port === '5500' || window.location.port === '5501'
        ? 'http://localhost:3000'
        : '')
    : '';

let currentTemplate = 'classic';
let skillsList = [];

// ── Auth helpers ──────────────────────────────────────
function getToken() {
    return localStorage.getItem('token');
}

function getUserData() {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = './login.html';
}

// ── Mobile nav ──────────────────────────────────────
function toggleMobileNav() {
    const nav = document.getElementById('mobileNav');
    const overlay = document.getElementById('mobileOverlay');
    nav.classList.toggle('open');
    overlay.classList.toggle('open');
}

// ── Init on page load ──────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    const token = getToken();
    const user = getUserData();

    // Auth gate
    if (!token || !user || user.role !== 'student') {
        window.location.href = './login.html';
        return;
    }

    // Update nav for logged-in state
    const loginBtn = document.getElementById('loginBtn');
    const registerBtn = document.getElementById('registerBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    if (loginBtn) loginBtn.style.display = 'none';
    if (registerBtn) registerBtn.style.display = 'none';
    if (logoutBtn) logoutBtn.style.display = 'inline-flex';

    // Pre-fill name/email from user data
    document.getElementById('cv-fullName').value = user.name || '';
    document.getElementById('cv-email').value = user.email || '';

    // Add one blank entry to each repeating section
    addEntry('education');
    addEntry('experience');
    addEntry('projects');
    addEntry('certifications');

    // Load saved CV from API
    loadCV();

    updatePreview();

    // Animate sections on load
    requestAnimationFrame(() => {
        document.querySelectorAll('.cvb-tab-body, .cvb-form-panel, .cvb-preview-panel').forEach(el => {
            el.style.opacity = '1';
            el.style.transform = 'translateY(0)';
        });
    });
});

// ── Tab switching ──────────────────────────────────────
function switchTab(tabName) {
    document.querySelectorAll('.cvb-section-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.cvb-tab-body').forEach(c => c.classList.remove('active'));

    document.querySelector(`.cvb-section-tab[data-tab="${tabName}"]`).classList.add('active');
    document.getElementById(`tab-${tabName}`).classList.add('active');
}

// ── Dynamic entry management ──────────────────────────────────────
const entryTemplates = {
    education: (index) => `
        <div class="cvb-entry-card" data-index="${index}">
            <div class="cvb-entry-top">
                <span class="cvb-entry-badge">#${index + 1}</span>
                <button class="cvb-entry-delete" onclick="removeEntry('education', ${index})" title="Remove">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
            </div>
            <div class="cvb-field-row">
                <div class="cvb-field">
                    <label>Degree</label>
                    <input type="text" class="edu-degree" placeholder="e.g. B.Tech Computer Science" oninput="updatePreview()">
                </div>
                <div class="cvb-field">
                    <label>Institution</label>
                    <input type="text" class="edu-institution" placeholder="e.g. IIT Delhi" oninput="updatePreview()">
                </div>
            </div>
            <div class="cvb-field-row">
                <div class="cvb-field">
                    <label>Year</label>
                    <input type="text" class="edu-year" placeholder="e.g. 2020 – 2024" oninput="updatePreview()">
                </div>
                <div class="cvb-field">
                    <label>GPA / Percentage</label>
                    <input type="text" class="edu-gpa" placeholder="e.g. 8.5 / 10" oninput="updatePreview()">
                </div>
            </div>
        </div>`,
    experience: (index) => `
        <div class="cvb-entry-card" data-index="${index}">
            <div class="cvb-entry-top">
                <span class="cvb-entry-badge">#${index + 1}</span>
                <button class="cvb-entry-delete" onclick="removeEntry('experience', ${index})" title="Remove">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
            </div>
            <div class="cvb-field-row">
                <div class="cvb-field">
                    <label>Job Title</label>
                    <input type="text" class="exp-title" placeholder="e.g. Software Engineering Intern" oninput="updatePreview()">
                </div>
                <div class="cvb-field">
                    <label>Company</label>
                    <input type="text" class="exp-company" placeholder="e.g. Wipro" oninput="updatePreview()">
                </div>
            </div>
            <div class="cvb-field-row">
                <div class="cvb-field">
                    <label>Duration</label>
                    <input type="text" class="exp-duration" placeholder="e.g. Jun 2023 – Aug 2023" oninput="updatePreview()">
                </div>
            </div>
            <div class="cvb-field">
                <label>Description</label>
                <textarea class="exp-description" rows="3" placeholder="What you did, technologies used, impact..." oninput="updatePreview()"></textarea>
            </div>
        </div>`,
    projects: (index) => `
        <div class="cvb-entry-card" data-index="${index}">
            <div class="cvb-entry-top">
                <span class="cvb-entry-badge">#${index + 1}</span>
                <button class="cvb-entry-delete" onclick="removeEntry('projects', ${index})" title="Remove">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
            </div>
            <div class="cvb-field-row">
                <div class="cvb-field">
                    <label>Project Name</label>
                    <input type="text" class="proj-name" placeholder="e.g. E-Commerce Platform" oninput="updatePreview()">
                </div>
                <div class="cvb-field">
                    <label>Tech Stack</label>
                    <input type="text" class="proj-techStack" placeholder="e.g. React, Node.js, MongoDB" oninput="updatePreview()">
                </div>
            </div>
            <div class="cvb-field">
                <label>Description</label>
                <textarea class="proj-description" rows="2" placeholder="What the project does..." oninput="updatePreview()"></textarea>
            </div>
            <div class="cvb-field">
                <label>Link</label>
                <input type="url" class="proj-link" placeholder="https://github.com/you/project" oninput="updatePreview()">
            </div>
        </div>`,
    certifications: (index) => `
        <div class="cvb-entry-card" data-index="${index}">
            <div class="cvb-entry-top">
                <span class="cvb-entry-badge">#${index + 1}</span>
                <button class="cvb-entry-delete" onclick="removeEntry('certifications', ${index})" title="Remove">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
            </div>
            <div class="cvb-field-row">
                <div class="cvb-field">
                    <label>Certification Name</label>
                    <input type="text" class="cert-name" placeholder="e.g. AWS Solutions Architect" oninput="updatePreview()">
                </div>
                <div class="cvb-field">
                    <label>Issuer</label>
                    <input type="text" class="cert-issuer" placeholder="e.g. TCS" oninput="updatePreview()">
                </div>
            </div>
            <div class="cvb-field" style="max-width:220px;">
                <label>Year</label>
                <input type="text" class="cert-year" placeholder="e.g. 2024" oninput="updatePreview()">
            </div>
        </div>`
};

function addEntry(section) {
    const container = document.getElementById(`${section}-entries`);
    const index = container.querySelectorAll('.cvb-entry-card').length;
    const html = entryTemplates[section](index);
    container.insertAdjacentHTML('beforeend', html);
    updatePreview();
}

function removeEntry(section, index) {
    const container = document.getElementById(`${section}-entries`);
    const cards = container.querySelectorAll('.cvb-entry-card');
    if (cards[index]) {
        cards[index].remove();
        // Re-number remaining entries
        container.querySelectorAll('.cvb-entry-card').forEach((card, i) => {
            card.dataset.index = i;
            card.querySelector('.cvb-entry-badge').textContent = `#${i + 1}`;
        });
        updatePreview();
    }
}

// ── Skills management ──────────────────────────────────────
function addSkill() {
    const input = document.getElementById('cv-skills-input');
    const skill = input.value.trim();
    if (!skill || skillsList.includes(skill)) {
        input.value = '';
        return;
    }
    skillsList.push(skill);
    input.value = '';
    renderSkillsCloud();
    updatePreview();
}

function removeSkill(skill) {
    skillsList = skillsList.filter(s => s !== skill);
    renderSkillsCloud();
    updatePreview();
}

function renderSkillsCloud() {
    const cloud = document.getElementById('skills-cloud');
    cloud.innerHTML = skillsList.map(s =>
        `<span class="cvb-skill-chip">${s} <button onclick="removeSkill('${s.replace(/'/g, "\\\'")}')">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button></span>`
    ).join('');
}

// ── Collect form data ──────────────────────────────────────
function collectFormData() {
    const personalInfo = {
        fullName: document.getElementById('cv-fullName').value.trim(),
        email: document.getElementById('cv-email').value.trim(),
        phone: document.getElementById('cv-phone').value.trim(),
        location: document.getElementById('cv-location').value.trim(),
        linkedIn: document.getElementById('cv-linkedIn').value.trim(),
        portfolio: document.getElementById('cv-portfolio').value.trim(),
        summary: document.getElementById('cv-summary').value.trim(),
    };

    const education = [];
    document.querySelectorAll('#education-entries .cvb-entry-card').forEach(card => {
        const deg = card.querySelector('.edu-degree').value.trim();
        const inst = card.querySelector('.edu-institution').value.trim();
        const yr = card.querySelector('.edu-year').value.trim();
        const gpa = card.querySelector('.edu-gpa').value.trim();
        if (deg || inst) education.push({ degree: deg, institution: inst, year: yr, gpa });
    });

    const experience = [];
    document.querySelectorAll('#experience-entries .cvb-entry-card').forEach(card => {
        const title = card.querySelector('.exp-title').value.trim();
        const company = card.querySelector('.exp-company').value.trim();
        const dur = card.querySelector('.exp-duration').value.trim();
        const desc = card.querySelector('.exp-description').value.trim();
        if (title || company) experience.push({ title, company, duration: dur, description: desc });
    });

    const projects = [];
    document.querySelectorAll('#projects-entries .cvb-entry-card').forEach(card => {
        const name = card.querySelector('.proj-name').value.trim();
        const desc = card.querySelector('.proj-description').value.trim();
        const tech = card.querySelector('.proj-techStack').value.trim();
        const link = card.querySelector('.proj-link').value.trim();
        if (name) projects.push({ name, description: desc, techStack: tech, link });
    });

    const certifications = [];
    document.querySelectorAll('#certifications-entries .cvb-entry-card').forEach(card => {
        const name = card.querySelector('.cert-name').value.trim();
        const issuer = card.querySelector('.cert-issuer').value.trim();
        const year = card.querySelector('.cert-year').value.trim();
        if (name) certifications.push({ name, issuer, year });
    });

    return {
        templateId: currentTemplate,
        personalInfo,
        education,
        experience,
        skills: skillsList,
        projects,
        certifications,
    };
}

// ── Live Preview Rendering ──────────────────────────────────────
function updatePreview() {
    const data = collectFormData();
    const preview = document.getElementById('cvPreview');
    const p = data.personalInfo;

    // Check if anything is filled
    const hasContent = p.fullName || p.email || p.summary ||
        data.education.length > 0 || data.experience.length > 0 ||
        data.skills.length > 0 || data.projects.length > 0 || data.certifications.length > 0;

    if (!hasContent) {
        preview.className = 'cv-preview';
        preview.innerHTML = `<div class="cv-preview-empty">
            <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" style="color: #c7d2fe;">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
                <line x1="16" y1="13" x2="8" y2="13"></line>
                <line x1="16" y1="17" x2="8" y2="17"></line>
                <polyline points="10 9 9 9 8 9"></polyline>
            </svg>
            <p>Start filling the form to see<br>your CV come to life</p>
        </div>`;
        return;
    }

    preview.className = 'cv-preview cv-preview-classic';

    let html = '';

    // ── Header section
    html += `<div class="cvp-header">`;
    html += `<h1 class="cvp-name">${escapeHtml(p.fullName) || 'Your Name'}</h1>`;

    const contactParts = [];
    if (p.email) contactParts.push(`<span>📧 ${escapeHtml(p.email)}</span>`);
    if (p.phone) contactParts.push(`<span>📱 ${escapeHtml(p.phone)}</span>`);
    if (p.location) contactParts.push(`<span>📍 ${escapeHtml(p.location)}</span>`);
    if (contactParts.length) html += `<div class="cvp-contact">${contactParts.join('<span class="cvp-divider">|</span>')}</div>`;

    const linkParts = [];
    if (p.linkedIn) linkParts.push(`<span>🔗 ${escapeHtml(p.linkedIn)}</span>`);
    if (p.portfolio) linkParts.push(`<span>🌐 ${escapeHtml(p.portfolio)}</span>`);
    if (linkParts.length) html += `<div class="cvp-links">${linkParts.join('<span class="cvp-divider">|</span>')}</div>`;
    html += `</div>`;

    // ── Summary
    if (p.summary) {
        html += `<div class="cvp-section">`;
        html += `<h2 class="cvp-section-title">Professional Summary</h2>`;
        html += `<p class="cvp-summary-text">${escapeHtml(p.summary)}</p>`;
        html += `</div>`;
    }

    // ── Education
    if (data.education.length) {
        html += `<div class="cvp-section">`;
        html += `<h2 class="cvp-section-title">Education</h2>`;
        data.education.forEach(e => {
            html += `<div class="cvp-item">`;
            html += `<div class="cvp-item-header">`;
            html += `<strong>${escapeHtml(e.degree)}</strong>`;
            if (e.year) html += `<span class="cvp-date">${escapeHtml(e.year)}</span>`;
            html += `</div>`;
            if (e.institution) html += `<div class="cvp-item-sub">${escapeHtml(e.institution)}</div>`;
            if (e.gpa) html += `<div class="cvp-item-detail">GPA: ${escapeHtml(e.gpa)}</div>`;
            html += `</div>`;
        });
        html += `</div>`;
    }

    // ── Experience
    if (data.experience.length) {
        html += `<div class="cvp-section">`;
        html += `<h2 class="cvp-section-title">Experience</h2>`;
        data.experience.forEach(e => {
            html += `<div class="cvp-item">`;
            html += `<div class="cvp-item-header">`;
            html += `<strong>${escapeHtml(e.title)}</strong>`;
            if (e.duration) html += `<span class="cvp-date">${escapeHtml(e.duration)}</span>`;
            html += `</div>`;
            if (e.company) html += `<div class="cvp-item-sub">${escapeHtml(e.company)}</div>`;
            if (e.description) html += `<p class="cvp-item-desc">${escapeHtml(e.description)}</p>`;
            html += `</div>`;
        });
        html += `</div>`;
    }

    // ── Skills
    if (data.skills.length) {
        html += `<div class="cvp-section">`;
        html += `<h2 class="cvp-section-title">Skills</h2>`;
        html += `<div class="cvp-skills">`;
        data.skills.forEach(s => {
            html += `<span class="cvp-skill-pill">${escapeHtml(s)}</span>`;
        });
        html += `</div></div>`;
    }

    // ── Projects
    if (data.projects.length) {
        html += `<div class="cvp-section">`;
        html += `<h2 class="cvp-section-title">Projects</h2>`;
        data.projects.forEach(p => {
            html += `<div class="cvp-item">`;
            html += `<div class="cvp-item-header"><strong>${escapeHtml(p.name)}</strong></div>`;
            if (p.techStack) html += `<div class="cvp-item-sub">${escapeHtml(p.techStack)}</div>`;
            if (p.description) html += `<p class="cvp-item-desc">${escapeHtml(p.description)}</p>`;
            if (p.link) html += `<div class="cvp-item-detail">🔗 ${escapeHtml(p.link)}</div>`;
            html += `</div>`;
        });
        html += `</div>`;
    }

    // ── Certifications
    if (data.certifications.length) {
        html += `<div class="cvp-section">`;
        html += `<h2 class="cvp-section-title">Certifications</h2>`;
        data.certifications.forEach(c => {
            html += `<div class="cvp-item">`;
            html += `<div class="cvp-item-header">`;
            html += `<strong>${escapeHtml(c.name)}</strong>`;
            if (c.year) html += `<span class="cvp-date">${escapeHtml(c.year)}</span>`;
            html += `</div>`;
            if (c.issuer) html += `<div class="cvp-item-sub">${escapeHtml(c.issuer)}</div>`;
            html += `</div>`;
        });
        html += `</div>`;
    }

    preview.innerHTML = html;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ── API: Save CV ──────────────────────────────────────
async function saveCV() {
    const btn = document.getElementById('btnSaveCV');
    btn.disabled = true;
    btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="cvb-spin"><circle cx="12" cy="12" r="10"></circle><path d="M12 6v6l4 2"></path></svg> Saving...`;

    try {
        const data = collectFormData();
        const res = await fetch(`${API_BASE}/api/cv`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${getToken()}`,
            },
            body: JSON.stringify(data),
        });

        const result = await res.json();
        if (res.ok) {
            showToast('CV saved successfully!', 'success');
        } else {
            showToast(result.message || 'Failed to save', 'error');
        }
    } catch (err) {
        console.error(err);
        showToast('Network error, please try again.', 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg> Save`;
    }
}

// ── API: Load CV ──────────────────────────────────────
async function loadCV() {
    try {
        const res = await fetch(`${API_BASE}/api/cv`, {
            headers: { 'Authorization': `Bearer ${getToken()}` },
        });

        if (res.status === 404) return; // No saved CV yet

        const cv = await res.json();
        if (!res.ok) return;

        // Fill personal info
        const p = cv.personalInfo || {};
        if (p.fullName) document.getElementById('cv-fullName').value = p.fullName;
        if (p.email) document.getElementById('cv-email').value = p.email;
        if (p.phone) document.getElementById('cv-phone').value = p.phone;
        if (p.location) document.getElementById('cv-location').value = p.location;
        if (p.linkedIn) document.getElementById('cv-linkedIn').value = p.linkedIn;
        if (p.portfolio) document.getElementById('cv-portfolio').value = p.portfolio;
        if (p.summary) document.getElementById('cv-summary').value = p.summary;

        // Fill education
        if (cv.education && cv.education.length) {
            document.getElementById('education-entries').innerHTML = '';
            cv.education.forEach((e, i) => {
                addEntry('education');
                const cards = document.querySelectorAll('#education-entries .cvb-entry-card');
                const card = cards[cards.length - 1];
                card.querySelector('.edu-degree').value = e.degree || '';
                card.querySelector('.edu-institution').value = e.institution || '';
                card.querySelector('.edu-year').value = e.year || '';
                card.querySelector('.edu-gpa').value = e.gpa || '';
            });
        }

        // Fill experience
        if (cv.experience && cv.experience.length) {
            document.getElementById('experience-entries').innerHTML = '';
            cv.experience.forEach((e, i) => {
                addEntry('experience');
                const cards = document.querySelectorAll('#experience-entries .cvb-entry-card');
                const card = cards[cards.length - 1];
                card.querySelector('.exp-title').value = e.title || '';
                card.querySelector('.exp-company').value = e.company || '';
                card.querySelector('.exp-duration').value = e.duration || '';
                card.querySelector('.exp-description').value = e.description || '';
            });
        }

        // Fill skills
        if (cv.skills && cv.skills.length) {
            skillsList = cv.skills;
            renderSkillsCloud();
        }

        // Fill projects
        if (cv.projects && cv.projects.length) {
            document.getElementById('projects-entries').innerHTML = '';
            cv.projects.forEach((p, i) => {
                addEntry('projects');
                const cards = document.querySelectorAll('#projects-entries .cvb-entry-card');
                const card = cards[cards.length - 1];
                card.querySelector('.proj-name').value = p.name || '';
                card.querySelector('.proj-description').value = p.description || '';
                card.querySelector('.proj-techStack').value = p.techStack || '';
                card.querySelector('.proj-link').value = p.link || '';
            });
        }

        // Fill certifications
        if (cv.certifications && cv.certifications.length) {
            document.getElementById('certifications-entries').innerHTML = '';
            cv.certifications.forEach((c, i) => {
                addEntry('certifications');
                const cards = document.querySelectorAll('#certifications-entries .cvb-entry-card');
                const card = cards[cards.length - 1];
                card.querySelector('.cert-name').value = c.name || '';
                card.querySelector('.cert-issuer').value = c.issuer || '';
                card.querySelector('.cert-year').value = c.year || '';
            });
        }

        updatePreview();
    } catch (err) {
        console.error('Error loading CV:', err);
    }
}

// ── PDF Export ──────────────────────────────────────
function downloadPDF() {
    const preview = document.getElementById('cvPreview');

    if (preview.querySelector('.cv-preview-empty')) {
        showToast('Fill in some details first before downloading.', 'warning');
        return;
    }

    const btn = document.getElementById('btnDownloadPDF');
    btn.disabled = true;
    btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="cvb-spin"><circle cx="12" cy="12" r="10"></circle><path d="M12 6v6l4 2"></path></svg> Generating...`;

    const fullName = document.getElementById('cv-fullName').value.trim() || 'My_CV';
    const filename = `${fullName.replace(/\s+/g, '_')}_CV.pdf`;

    const opt = {
        margin: 0,
        filename: filename,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
    };

    html2pdf().set(opt).from(preview).save().then(() => {
        btn.disabled = false;
        btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg> Download PDF`;
        showToast('PDF downloaded!', 'success');
    }).catch(() => {
        btn.disabled = false;
        btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg> Download PDF`;
        showToast('PDF export failed. Please try again.', 'error');
    });
}

// ── Clear CV ──────────────────────────────────────
function clearCV() {
    if (!confirm('Are you sure you want to clear all fields? This will not delete your saved CV from the server.')) return;

    // Reset personal info
    document.getElementById('cv-fullName').value = '';
    document.getElementById('cv-email').value = '';
    document.getElementById('cv-phone').value = '';
    document.getElementById('cv-location').value = '';
    document.getElementById('cv-linkedIn').value = '';
    document.getElementById('cv-portfolio').value = '';
    document.getElementById('cv-summary').value = '';

    // Reset repeating sections
    ['education', 'experience', 'projects', 'certifications'].forEach(section => {
        document.getElementById(`${section}-entries`).innerHTML = '';
        addEntry(section);
    });

    // Reset skills
    skillsList = [];
    renderSkillsCloud();

    updatePreview();
    showToast('All fields cleared.', 'info');
}

// ── Toast notification ──────────────────────────────────────
function showToast(message, type = 'info') {
    let toast = document.getElementById('cv-toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'cv-toast';
        toast.className = 'cvb-toast';
        document.body.appendChild(toast);
    }

    // Set icon based on type
    const icons = {
        success: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`,
        error: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`,
        warning: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`,
        info: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`,
    };

    toast.innerHTML = `${icons[type] || icons.info} <span>${message}</span>`;
    toast.className = `cvb-toast cvb-toast-${type}`;

    // Trigger show
    requestAnimationFrame(() => {
        toast.classList.add('show');
    });

    setTimeout(() => toast.classList.remove('show'), 3500);
}
