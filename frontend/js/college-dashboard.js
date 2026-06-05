// ============================================
// COLLEGE DASHBOARD JS
// ============================================

const API_BASE = 'http://localhost:3000/api';

// Auth helpers
function getToken() {
    const user = JSON.parse(localStorage.getItem('user'));
    return user ? user.token : null;
}

function getUser() {
    return JSON.parse(localStorage.getItem('user'));
}

function authHeaders() {
    return {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getToken()}`,
    };
}

// ============================================
// INIT — Auth Check
// ============================================
(function init() {
    const user = getUser();
    if (!user || user.role !== 'college_admin') {
        window.location.href = '/login';
        return;
    }

    // Set avatar
    const avatarEl = document.getElementById('avatarInitial');
    if (avatarEl) avatarEl.textContent = user.name.charAt(0).toUpperCase();

    const welcomeEl = document.getElementById('welcomeMsg');
    if (welcomeEl) welcomeEl.textContent = `Welcome back, ${user.name}`;

    loadStats();
    loadStudents();
    loadCompanies();
    loadDrives();
})();

// ============================================
// VIEW SWITCHING (matches admin dashboard pattern)
// ============================================
function switchView(viewName, el) {
    // Hide all views
    document.querySelectorAll('.dashboard-view').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.sidebar-link').forEach(l => l.classList.remove('active'));

    // Show selected view
    const targetView = document.getElementById('view-' + viewName);
    if (targetView) targetView.classList.add('active');
    if (el) el.classList.add('active');

    // Update topbar
    const titles = {
        dashboard: 'College Placement Dashboard',
        students: 'Student Management',
        companies: 'Available Companies',
        drives: 'Campus Drives',
    };
    const subtitles = {
        dashboard: 'Campus Overview',
        students: 'Filter & manage students by batch, CGPA, and branch',
        companies: 'Browse approved companies for campus drives',
        drives: 'Schedule and manage campus recruitment drives',
    };
    document.getElementById('pageTitle').textContent = titles[viewName] || '';
    document.getElementById('welcomeMsg').textContent = subtitles[viewName] || '';
}

function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
}

function handleLogout() {
    localStorage.removeItem('user');
    window.location.href = '/';
}

// ============================================
// STATS
// ============================================
async function loadStats() {
    try {
        const res = await fetch(`${API_BASE}/college/stats`, { headers: authHeaders() });
        const data = await res.json();

        document.getElementById('statTotalStudents').textContent = data.totalStudents || 0;
        document.getElementById('statPlacedStudents').textContent = data.placedStudents || 0;
        document.getElementById('statUnplacedStudents').textContent = data.unplacedStudents || 0;
        document.getElementById('statActiveDrives').textContent = data.activeDrives || 0;
        document.getElementById('statTotalCompanies').textContent = data.totalCompanies || 0;
        document.getElementById('statTotalDrives').textContent = data.totalDrives || 0;

        const rate = data.totalStudents > 0
            ? Math.round((data.placedStudents / data.totalStudents) * 100)
            : 0;
        document.getElementById('statPlacementRate').textContent = rate + '%';
    } catch (err) {
        console.error('Failed to load stats:', err);
    }
}

// ============================================
// STUDENTS
// ============================================
let allStudents = [];

async function loadStudents() {
    try {
        const res = await fetch(`${API_BASE}/college/students`, { headers: authHeaders() });
        allStudents = await res.json();
        renderStudents(allStudents);
    } catch (err) {
        console.error('Failed to load students:', err);
    }
}

function renderStudents(students) {
    const tbody = document.getElementById('studentsBody');

    if (students.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No students found matching the criteria.</td></tr>';
        return;
    }

    tbody.innerHTML = students.map(s => {
        const name = s.userId ? s.userId.name : 'Unknown';
        const email = s.userId ? s.userId.email : '—';
        const statusClass = s.placedStatus === 'placed' ? 'status-active'
            : s.placedStatus === 'opted-out' ? 'status-banned'
                : 'status-pending';
        const statusLabel = s.placedStatus === 'unplaced' ? 'Unplaced'
            : s.placedStatus === 'placed' ? 'Placed'
                : 'Opted Out';

        return `
            <tr>
                <td><strong>${name}</strong></td>
                <td>${email}</td>
                <td>${s.batch || '—'}</td>
                <td>${s.branch || '—'}</td>
                <td><strong>${s.cgpa != null ? s.cgpa.toFixed(1) : '—'}</strong></td>
                <td><span class="status-badge ${statusClass}">${statusLabel}</span></td>
                <td>
                    <div class="action-btns">
                        ${s.placedStatus !== 'placed' ?
                `<button class="btn-action btn-approve" title="Mark Placed" onclick="updatePlacementStatus('${s._id}', 'placed')">✅</button>` : ''}
                        ${s.placedStatus !== 'unplaced' ?
                `<button class="btn-action btn-view" title="Mark Unplaced" onclick="updatePlacementStatus('${s._id}', 'unplaced')">↩️</button>` : ''}
                    </div>
                </td>
            </tr>`;
    }).join('');
}

function filterStudents() {
    const search = document.getElementById('studentSearch').value.toLowerCase();
    const batch = document.getElementById('batchFilter').value;
    const branch = document.getElementById('branchFilter').value;
    const minCGPA = document.getElementById('cgpaFilter').value;
    const status = document.getElementById('statusFilter').value;

    let filtered = allStudents;

    if (search) {
        filtered = filtered.filter(s =>
            s.userId && (
                s.userId.name.toLowerCase().includes(search) ||
                s.userId.email.toLowerCase().includes(search)
            )
        );
    }
    if (batch) filtered = filtered.filter(s => s.batch === batch);
    if (branch) filtered = filtered.filter(s => s.branch && s.branch.toUpperCase() === branch.toUpperCase());
    if (minCGPA) filtered = filtered.filter(s => s.cgpa && s.cgpa >= parseFloat(minCGPA));
    if (status) filtered = filtered.filter(s => s.placedStatus === status);

    // Update summary bar
    const summaryEl = document.getElementById('filterSummary');
    const summaryTextEl = document.getElementById('filterSummaryText');
    const activeFilters = [batch, branch, minCGPA ? `CGPA ≥ ${minCGPA}` : '', status, search].filter(Boolean);

    if (activeFilters.length > 0) {
        summaryEl.style.display = 'flex';
        summaryTextEl.textContent = `Showing ${filtered.length} students — Filters: ${activeFilters.join(', ')}`;
    } else {
        summaryEl.style.display = 'none';
    }

    renderStudents(filtered);
}

function clearStudentFilters() {
    document.getElementById('studentSearch').value = '';
    document.getElementById('batchFilter').value = '';
    document.getElementById('branchFilter').value = '';
    document.getElementById('cgpaFilter').value = '';
    document.getElementById('statusFilter').value = '';
    document.getElementById('filterSummary').style.display = 'none';
    renderStudents(allStudents);
}

async function updatePlacementStatus(studentId, status) {
    try {
        const res = await fetch(`${API_BASE}/college/students/${studentId}/status`, {
            method: 'PUT',
            headers: authHeaders(),
            body: JSON.stringify({ placedStatus: status }),
        });
        if (res.ok) {
            await loadStudents();
            loadStats();
            filterStudents();
        }
    } catch (err) {
        console.error('Failed to update status:', err);
    }
}

// ============================================
// COMPANIES
// ============================================
let allCompanies = [];

async function loadCompanies() {
    try {
        const res = await fetch(`${API_BASE}/college/companies`, { headers: authHeaders() });
        allCompanies = await res.json();
        renderCompanies(allCompanies);
    } catch (err) {
        console.error('Failed to load companies:', err);
    }
}

function renderCompanies(companies) {
    const grid = document.getElementById('companiesGrid');

    if (companies.length === 0) {
        grid.innerHTML = '<div class="empty-state" style="padding:40px;text-align:center;grid-column:1/-1;">No approved companies available yet.</div>';
        return;
    }

    grid.innerHTML = companies.map(c => `
        <div class="college-company-card">
            <div class="company-card-header">
                <div class="company-card-logo">${(c.companyName || 'C').charAt(0)}</div>
                <div>
                    <h3 class="company-card-name">${c.companyName}</h3>
                    <span class="company-card-industry">${c.industry || '—'}</span>
                </div>
            </div>
            <div class="company-card-details">
                ${c.location ? `<span>📍 ${c.location}</span>` : ''}
                ${c.website ? `<span>🔗 ${c.website}</span>` : ''}
            </div>
            <div class="company-card-footer">
                <span class="status-badge status-active">Approved</span>
            </div>
        </div>
    `).join('');
}

// ============================================
// CAMPUS DRIVES
// ============================================
let allDrives = [];
let editingDriveId = null;

async function loadDrives() {
    try {
        const res = await fetch(`${API_BASE}/college/drives`, { headers: authHeaders() });
        allDrives = await res.json();
        renderDrives(allDrives);
    } catch (err) {
        console.error('Failed to load drives:', err);
    }
}

function renderDrives(drives) {
    const tbody = document.getElementById('drivesBody');

    if (drives.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No campus drives yet. Click "Schedule Drive" to create one.</td></tr>';
        return;
    }

    tbody.innerHTML = drives.map(d => {
        const date = new Date(d.driveDate).toLocaleDateString('en-IN', {
            day: 'numeric', month: 'short', year: 'numeric'
        });
        const companyNames = d.companies && d.companies.length > 0
            ? d.companies.map(c => c.companyName || 'N/A').join(', ')
            : '—';
        const eligParts = [];
        if (d.eligibility) {
            if (d.eligibility.minCGPA) eligParts.push(`CGPA ≥ ${d.eligibility.minCGPA}`);
            if (d.eligibility.batches && d.eligibility.batches.length) eligParts.push(`Batch: ${d.eligibility.batches.join(', ')}`);
            if (d.eligibility.branches && d.eligibility.branches.length) eligParts.push(d.eligibility.branches.join(', '));
        }
        const eligText = eligParts.length > 0 ? eligParts.join(' · ') : 'Open to all';

        const statusClass = d.status === 'upcoming' ? 'status-pending'
            : d.status === 'ongoing' ? 'status-active'
                : 'status-banned';

        return `
            <tr>
                <td><strong>${d.title}</strong></td>
                <td>${date}</td>
                <td style="max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${companyNames}">${companyNames}</td>
                <td><span class="eligibility-tag">${eligText}</span></td>
                <td><span class="status-badge ${statusClass}">${d.status}</span></td>
                <td>
                    <div class="action-btns">
                        <button class="btn-action btn-view" title="View Eligible" onclick="viewEligibleStudents('${d._id}')">👁</button>
                        <button class="btn-action btn-approve" title="Edit" onclick="editDrive('${d._id}')">✏️</button>
                        <button class="btn-action btn-ban" title="Delete" onclick="confirmDeleteDrive('${d._id}')">🗑️</button>
                    </div>
                </td>
            </tr>`;
    }).join('');
}

// ============================================
// DRIVE MODAL
// ============================================
function openDriveModal(drive = null) {
    editingDriveId = drive ? drive._id : null;
    document.getElementById('driveModalTitle').textContent = drive ? 'Edit Campus Drive' : 'Schedule Campus Drive';
    document.getElementById('driveSubmitBtn').textContent = drive ? 'Update Drive' : 'Schedule Drive';

    // Populate form
    document.getElementById('driveTitle').value = drive ? drive.title : '';
    document.getElementById('driveDescription').value = drive ? (drive.description || '') : '';
    document.getElementById('driveDate').value = drive ? new Date(drive.driveDate).toISOString().split('T')[0] : '';
    document.getElementById('driveStatus').value = drive ? drive.status : 'upcoming';
    document.getElementById('driveMinCGPA').value = drive && drive.eligibility ? (drive.eligibility.minCGPA || '') : '';
    document.getElementById('driveBatches').value = drive && drive.eligibility && drive.eligibility.batches
        ? drive.eligibility.batches.join(', ') : '';
    document.getElementById('driveBranches').value = drive && drive.eligibility && drive.eligibility.branches
        ? drive.eligibility.branches.join(', ') : '';

    // Populate company checkboxes
    const selectedIds = drive && drive.companies ? drive.companies.map(c => c._id || c) : [];
    const container = document.getElementById('driveCompanyList');

    if (allCompanies.length === 0) {
        container.innerHTML = '<span style="color:#94a3b8;font-size:13px;">No approved companies available.</span>';
    } else {
        container.innerHTML = allCompanies.map(c => `
            <label class="drive-company-checkbox">
                <input type="checkbox" value="${c._id}" ${selectedIds.includes(c._id) ? 'checked' : ''}>
                <span>${c.companyName}</span>
            </label>
        `).join('');
    }

    document.getElementById('driveModal').classList.add('active');
}

function closeDriveModal() {
    document.getElementById('driveModal').classList.remove('active');
    editingDriveId = null;
}

async function handleDriveSubmit(e) {
    e.preventDefault();

    const selectedCompanies = Array.from(
        document.querySelectorAll('#driveCompanyList input[type=checkbox]:checked')
    ).map(cb => cb.value);

    const batchesRaw = document.getElementById('driveBatches').value;
    const branchesRaw = document.getElementById('driveBranches').value;

    const body = {
        title: document.getElementById('driveTitle').value,
        description: document.getElementById('driveDescription').value,
        driveDate: document.getElementById('driveDate').value,
        status: document.getElementById('driveStatus').value,
        companies: selectedCompanies,
        eligibility: {
            minCGPA: parseFloat(document.getElementById('driveMinCGPA').value) || 0,
            batches: batchesRaw ? batchesRaw.split(',').map(s => s.trim()).filter(Boolean) : [],
            branches: branchesRaw ? branchesRaw.split(',').map(s => s.trim()).filter(Boolean) : [],
        },
    };

    try {
        const url = editingDriveId
            ? `${API_BASE}/college/drives/${editingDriveId}`
            : `${API_BASE}/college/drives`;
        const method = editingDriveId ? 'PUT' : 'POST';

        const res = await fetch(url, {
            method,
            headers: authHeaders(),
            body: JSON.stringify(body),
        });

        if (res.ok) {
            closeDriveModal();
            await loadDrives();
            loadStats();
        } else {
            const err = await res.json();
            alert(err.message || 'Failed to save drive');
        }
    } catch (err) {
        console.error('Drive save error:', err);
        alert('Failed to save drive');
    }
}

function editDrive(driveId) {
    const drive = allDrives.find(d => d._id === driveId);
    if (drive) openDriveModal(drive);
}

// ============================================
// DELETE DRIVE
// ============================================
let pendingDeleteDriveId = null;

function confirmDeleteDrive(driveId) {
    pendingDeleteDriveId = driveId;
    document.getElementById('confirmModalTitle').textContent = 'Delete Campus Drive';
    document.getElementById('confirmModalMsg').textContent = 'Are you sure you want to delete this campus drive? This action cannot be undone.';
    document.getElementById('confirmModalBtn').onclick = executeDeleteDrive;
    document.getElementById('confirmModal').classList.add('active');
}

function closeConfirmModal() {
    document.getElementById('confirmModal').classList.remove('active');
    pendingDeleteDriveId = null;
}

async function executeDeleteDrive() {
    if (!pendingDeleteDriveId) return;

    try {
        const res = await fetch(`${API_BASE}/college/drives/${pendingDeleteDriveId}`, {
            method: 'DELETE',
            headers: authHeaders(),
        });

        if (res.ok) {
            closeConfirmModal();
            await loadDrives();
            loadStats();
        }
    } catch (err) {
        console.error('Delete drive error:', err);
    }
}

// ============================================
// ELIGIBLE STUDENTS MODAL
// ============================================
async function viewEligibleStudents(driveId) {
    const drive = allDrives.find(d => d._id === driveId);

    // Show criteria bar
    const criteriaBar = document.getElementById('eligibleCriteriaBar');
    const parts = [];
    if (drive && drive.eligibility) {
        if (drive.eligibility.minCGPA) parts.push(`CGPA ≥ ${drive.eligibility.minCGPA}`);
        if (drive.eligibility.batches && drive.eligibility.batches.length) parts.push(`Batch: ${drive.eligibility.batches.join(', ')}`);
        if (drive.eligibility.branches && drive.eligibility.branches.length) parts.push(`Branch: ${drive.eligibility.branches.join(', ')}`);
    }
    criteriaBar.innerHTML = parts.length > 0
        ? `<strong>Criteria:</strong> ${parts.join(' · ')}`
        : '<strong>Criteria:</strong> Open to all students';

    document.getElementById('eligibleModalTitle').textContent = drive ? `Eligible — ${drive.title}` : 'Eligible Students';
    document.getElementById('eligibleStudentsBody').innerHTML = '<tr><td colspan="6" class="empty-state">Loading...</td></tr>';
    document.getElementById('eligibleModal').classList.add('active');

    try {
        const res = await fetch(`${API_BASE}/college/drives/${driveId}/eligible-students`, {
            headers: authHeaders(),
        });
        const students = await res.json();

        const tbody = document.getElementById('eligibleStudentsBody');
        if (students.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="empty-state">No eligible students found for this criteria.</td></tr>';
            return;
        }

        tbody.innerHTML = students.map(s => {
            const statusClass = s.placedStatus === 'placed' ? 'status-active'
                : s.placedStatus === 'opted-out' ? 'status-banned'
                    : 'status-pending';
            return `
                <tr>
                    <td><strong>${s.userId ? s.userId.name : 'Unknown'}</strong></td>
                    <td>${s.userId ? s.userId.email : '—'}</td>
                    <td>${s.batch || '—'}</td>
                    <td>${s.branch || '—'}</td>
                    <td><strong>${s.cgpa != null ? s.cgpa.toFixed(1) : '—'}</strong></td>
                    <td><span class="status-badge ${statusClass}">${s.placedStatus || '—'}</span></td>
                </tr>`;
        }).join('');
    } catch (err) {
        console.error('Failed to load eligible students:', err);
        document.getElementById('eligibleStudentsBody').innerHTML =
            '<tr><td colspan="6" class="empty-state">Failed to load eligible students.</td></tr>';
    }
}

function closeEligibleModal() {
    document.getElementById('eligibleModal').classList.remove('active');
}
