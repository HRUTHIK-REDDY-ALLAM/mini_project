const API_URL = '/api';
let token = localStorage.getItem('token');
let currentUser = null;
let pollInterval = null;

// DOM Elements
const sections = {
    login: document.getElementById('loginSection'),
    upload: document.getElementById('uploadSection'),
    review: document.getElementById('reviewSection'),
    status: document.getElementById('statusSection')
};

const nav = {
    bar: document.getElementById('navbar'),
    facultyName: document.getElementById('facultyName'),
    logoutBtn: document.getElementById('logoutBtn')
};

// --- AUTH & NAVIGATION ---

function showSection(sectionId) {
    Object.values(sections).forEach(sec => sec.classList.add('hidden'));
    sections[sectionId].classList.remove('hidden');

    // Toggle Navbar
    if (sectionId === 'login') {
        nav.bar.classList.add('hidden');
    } else {
        nav.bar.classList.remove('hidden');
    }
}

async function apiCall(endpoint, options = {}) {
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    // Handle FormData (don't set Content-Type)
    if (options.body instanceof FormData) {
        delete headers['Content-Type'];
    }

    const response = await fetch(API_URL + endpoint, { ...options, headers });

    if (response.status === 401) {
        logout();
        throw new Error('Unauthorized');
    }

    return response;
}

function logout() {
    token = null;
    localStorage.removeItem('token');
    showSection('login');
}

// Check Login Status on Load
document.addEventListener('DOMContentLoaded', () => {
    // Set default date
    document.getElementById('date').valueAsDate = new Date();

    if (token) {
        // Verify token (optional: call /auth/me if exists, or just show upload)
        // Since we don't have /auth/me implemented, we'll assume valid and show upload.
        // We can decode token to get faculty name if needed, but for now just show upload.
        nav.facultyName.textContent = 'Faculty'; // Placeholder or decode JWT
        showSection('upload');
    } else {
        showSection('login');
    }
});

// Login Form Submit
document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const errorMsg = document.getElementById('loginError');

    try {
        const res = await apiCall('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        });

        if (res.ok) {
            const data = await res.json();
            token = data.token;
            localStorage.setItem('token', token);
            nav.facultyName.textContent = data.faculty.name;
            showSection('upload');
            errorMsg.classList.add('hidden');
        } else {
            // Server may return non-JSON (error pages, auth redirects) — parse safely.
            // err.error may be a string (our API) or an object (Vercel edge errors).
            let err = null;
            try { err = await res.json(); } catch (_) { /* not JSON */ }
            const msg = err && (
                (typeof err.error === 'string' && err.error) ||
                (err.error && err.error.message) ||
                err.message
            );
            errorMsg.textContent = msg || `Login failed (server error ${res.status})`;
            errorMsg.classList.remove('hidden');
        }
    } catch (err) {
        console.error('Login request failed:', err);
        console.error('Hint for admin: if this app is hosted on Vercel and every login fails here, Deployment Protection (Vercel Authentication) is likely intercepting /api requests. Disable it in Vercel → Project Settings → Deployment Protection.');
        errorMsg.textContent = 'Unable to reach the server. Please try again or contact the administrator.';
        errorMsg.classList.remove('hidden');
    }
});

nav.logoutBtn.addEventListener('click', logout);


// --- UPLOAD LOGIC ---

const dropZone = document.getElementById('dropZone');
const imageInput = document.getElementById('imageInput');
const selectFileBtn = document.getElementById('selectFileBtn');
const fileNameDisplay = document.getElementById('fileName');
const uploadBtn = document.getElementById('uploadBtn');

selectFileBtn.addEventListener('click', () => imageInput.click());

imageInput.addEventListener('change', handleFileSelect);

dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    if (e.dataTransfer.files.length) {
        imageInput.files = e.dataTransfer.files;
        handleFileSelect();
    }
});

function handleFileSelect() {
    const file = imageInput.files[0];
    if (file) {
        fileNameDisplay.textContent = file.name;
        uploadBtn.disabled = false;
    } else {
        fileNameDisplay.textContent = '';
        uploadBtn.disabled = true;
    }
}

let uploadedData = null; // Store data for review

uploadBtn.addEventListener('click', async () => {
    const file = imageInput.files[0];
    const subject = document.getElementById('subject').value;
    const date = document.getElementById('date').value;
    const period = document.getElementById('period').value;

    if (!subject || !date || !period) {
        showToast('Please verify date and configuration', 'error');
        return;
    }

    const formData = new FormData();
    formData.append('image', file);

    document.getElementById('uploadLoader').classList.remove('hidden');
    uploadBtn.disabled = true;

    try {
        const res = await apiCall('/attendance/upload', {
            method: 'POST',
            body: formData
        });

        if (res.ok) {
            uploadedData = await res.json();
            renderReview(uploadedData);
            showSection('review');
            showToast('File processed successfully', 'success');
        } else {
            const body = await res.json().catch(() => ({}));
            showToast(body.error ? `Upload failed: ${body.error}` : 'Upload failed', 'error');
        }
    } catch (err) {
        console.error(err);
        showToast('Error uploading file', 'error');
    } finally {
        document.getElementById('uploadLoader').classList.add('hidden');
        uploadBtn.disabled = false;
    }
});


// --- REVIEW LOGIC ---

function renderReview(data) {
    document.getElementById('rawTextDisplay').textContent = data.rawText;

    // Build a name lookup from OCR-extracted data
    const ocrNameMap = {};
    if (data.studentsFromImage) {
        data.studentsFromImage.forEach(s => {
            ocrNameMap[s.rollNumber] = s.name;
        });
    }

    // Unmatched (not in DB)
    if (data.unmatchedRollNumbers.length > 0) {
        document.getElementById('unmatchedWarning').classList.remove('hidden');
        // Show unmatched with their OCR-extracted names
        const unmatchedDetails = data.unmatchedRollNumbers.map(roll => {
            const name = ocrNameMap[roll];
            return name ? `${roll} (${name})` : roll;
        });
        document.getElementById('unmatchedList').textContent = unmatchedDetails.join(', ');
    } else {
        document.getElementById('unmatchedWarning').classList.add('hidden');
    }

    // Build unified student list: matched from DB + unmatched with OCR names
    const list = document.getElementById('studentsCheckboxList');
    list.innerHTML = '';

    // First: DB-matched students
    data.matchedStudents.forEach(student => {
        const ocrName = ocrNameMap[student.roll_number];
        const li = document.createElement('li');
        li.innerHTML = `
            <input type="checkbox" class="student-checkbox" value="${student.roll_number}" checked>
            <div>
                <strong>${student.roll_number}</strong> - ${student.name} <br>
                <small>Parent: ${student.parent_phone} (${student.parent_language})</small>
                ${ocrName ? `<br><small style="color:#0ea5e9;">📝 OCR Name: ${ocrName}</small>` : ''}
            </div>
        `;
        list.appendChild(li);
    });

    // Second: Unmatched students (from image only, not in DB)
    data.unmatchedRollNumbers.forEach(roll => {
        const ocrName = ocrNameMap[roll] || 'Unknown';
        const li = document.createElement('li');
        li.style.opacity = '0.85';
        li.innerHTML = `
            <input type="checkbox" class="student-checkbox" value="${roll}" checked>
            <div>
                <strong>${roll}</strong> - ${ocrName} <br>
                <small style="color:#f59e0b;">⚠️ Not in database — extracted from image</small>
            </div>
        `;
        list.appendChild(li);
    });

    updateMatchCount();

    // Checkbox listeners
    document.querySelectorAll('.student-checkbox').forEach(cb => {
        cb.addEventListener('change', updateMatchCount);
    });
}

document.getElementById('selectAll').addEventListener('change', (e) => {
    const checked = e.target.checked;
    document.querySelectorAll('.student-checkbox').forEach(cb => cb.checked = checked);
    updateMatchCount();
});

function updateMatchCount() {
    const count = document.querySelectorAll('.student-checkbox:checked').length;
    document.getElementById('matchCount').textContent = count;
}

document.getElementById('cancelReviewBtn').addEventListener('click', () => {
    showSection('upload');
});


// --- CALL TRIGGER ---

document.getElementById('triggerCallBtn').addEventListener('click', async () => {
    const selectedRolls = Array.from(document.querySelectorAll('.student-checkbox:checked'))
        .map(cb => cb.value);

    if (selectedRolls.length === 0) {
        showToast('No students selected', 'warning');
        return;
    }

    if (!confirm(`Trigger calls for ${selectedRolls.length} students?`)) return;

    const subject = document.getElementById('subject').value || 'N/A';
    const date = document.getElementById('date').value;
    const period = document.getElementById('period').value || 1;

    const btn = document.getElementById('triggerCallBtn');
    btn.disabled = true;
    btn.textContent = 'Initiating Calls...';

    try {
        const res = await apiCall('/attendance/call', {
            method: 'POST',
            body: JSON.stringify({
                rollNumbers: selectedRolls,
                subject,
                date,
                period
            })
        });

        if (res.ok) {
            startPollingStatus();
            showSection('status');
            showToast('Calls initiated successfully', 'success');
        } else {
            showToast('Failed to trigger calls', 'error');
        }
    } catch (err) {
        console.error(err);
        showToast('Error triggering calls', 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Call Parents';
    }
});


// --- STATUS POLLING ---

function startPollingStatus() {
    fetchStatus();
    if (pollInterval) clearInterval(pollInterval);
    pollInterval = setInterval(fetchStatus, 5000);

    // Stop after 5 mins
    setTimeout(() => clearInterval(pollInterval), 5 * 60 * 1000);
}

async function fetchStatus() {
    const date = document.getElementById('date').value || new Date().toISOString().split('T')[0];

    try {
        const res = await apiCall(`/attendance/status?date=${date}`);
        if (res.ok) {
            const data = await res.json();
            updateDashboard(data);
        }
    } catch (err) {
        console.error('Polling error', err);
    }
}

function updateDashboard(data) {
    // Summary
    document.getElementById('summaryTotal').textContent = data.summary.total;
    document.getElementById('summaryCompleted').textContent = data.summary.completed;
    document.getElementById('summaryPending').textContent = data.summary.pending;
    document.getElementById('summaryFailed').textContent = data.summary.failed;

    // Table
    const tbody = document.getElementById('statusTableBody');
    tbody.innerHTML = '';

    data.records.forEach(record => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${record.roll_number}</td>
            <td>${record.student_name}</td>
            <td>${record.parent_phone}</td>
            <td class="status-${record.call_status}">${record.call_status || 'pending'}</td>
            <td>${record.attempt_number || 0}</td>
            <td>${record.called_at ? new Date(record.called_at).toLocaleTimeString() : '-'}</td>
        `;
        tbody.appendChild(row);
    });
}

document.getElementById('refreshStatusBtn').addEventListener('click', fetchStatus);

document.getElementById('newUploadBtn').addEventListener('click', () => {
    showSection('upload');
});
// --- TOAST NOTIFICATIONS ---

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    // Icons based on type
    const icons = {
        success: '✅',
        error: '❌',
        info: 'ℹ️'
    };

    toast.innerHTML = `
        <span class="toast-icon">${icons[type]}</span>
        <span class="toast-msg">${message}</span>
    `;

    container.appendChild(toast);

    // Remove after 3 seconds
    setTimeout(() => {
        toast.style.animation = 'fadeOut 0.5s forwards';
        setTimeout(() => toast.remove(), 500);
    }, 3000);
}

// Replace alerts with showToast in logic below...
// (I will do this by replacing specific alert calls in subsequent steps or here if possible)
// But for now, just adding the function at the end needed helper.

// ... existing status code ...
// --- PARTICLES REMOVED (CSS Animation Used) ---

