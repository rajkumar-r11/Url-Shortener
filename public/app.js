const API_BASE = '/api';

// DOM Elements
const shortenForm = document.getElementById('shortenForm');
const urlInput = document.getElementById('url');
const customCodeInput = document.getElementById('customCode');
const resultDiv = document.getElementById('result');
const linksList = document.getElementById('linksList');
const refreshBtn = document.getElementById('refreshBtn');
const selectAllBtn = document.getElementById('selectAllBtn');
const deleteSelectedBtn = document.getElementById('deleteSelectedBtn');

const existingOriginalUrls = new Set();

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadLinks();
    refreshBtn.addEventListener('click', loadLinks);
    shortenForm.addEventListener('submit', handleShorten);
    if (selectAllBtn) {
        selectAllBtn.addEventListener('click', toggleSelectAll);
    }
    if (deleteSelectedBtn) {
        deleteSelectedBtn.addEventListener('click', handleDeleteSelected);
    }
});

// Handle form submission
async function handleShorten(e) {
    e.preventDefault();
    
    const url = urlInput.value.trim();
    const customCode = customCodeInput.value.trim() || null;

    if (!url) {
        showError('Please enter a URL');
        return;
    }

    if (isDuplicateUrl(url)) {
        showError('Already created a shortened link with this URL');
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/shorten`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ url, customCode }),
        });

        // Check if response is JSON
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
            const text = await response.text();
            throw new Error('Server returned non-JSON response. Please check your database connection.');
        }

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Failed to shorten URL');
        }

        showResult(data);
        urlInput.value = '';
        customCodeInput.value = '';
        loadLinks();
    } catch (error) {
        showError(error.message);
    }
}

// Show result
function showResult(data) {
    const baseUrl = window.location.origin;
    const shortUrl = `${baseUrl}/${data.shortCode}`;

    resultDiv.innerHTML = `
        <div class="result success">
            <h3>✅ Link Created Successfully!</h3>
            <div class="result-url">
                <input type="text" value="${shortUrl}" readonly id="shortUrlInput">
                <button class="btn btn-success copy-btn" onclick="copyToClipboard('${shortUrl}', this)">Copy</button>
            </div>
            <p><strong>Original URL:</strong> ${data.originalUrl}</p>
            <p><strong>Short Code:</strong> ${data.shortCode}</p>
        </div>
    `;
    resultDiv.classList.remove('hidden');
}

// Show error
function showError(message) {
    resultDiv.innerHTML = `
        <div class="result" style="background: #fef2f2; border-color: #fecaca;">
            <h3>❌ Error</h3>
            <p>${message}</p>
        </div>
    `;
    resultDiv.classList.remove('hidden');
}

// Copy to clipboard with fallback
function copyToClipboard(text, buttonElement) {
    // Try modern clipboard API first
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(() => {
            showCopySuccess(buttonElement);
        }).catch(err => {
            console.error('Clipboard API failed, trying fallback:', err);
            fallbackCopyToClipboard(text, buttonElement);
        });
    } else {
        // Use fallback for older browsers or non-secure contexts
        fallbackCopyToClipboard(text, buttonElement);
    }
}

// Fallback copy method using textarea
function fallbackCopyToClipboard(text, buttonElement) {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    try {
        const successful = document.execCommand('copy');
        if (successful) {
            showCopySuccess(buttonElement);
        } else {
            throw new Error('execCommand failed');
        }
    } catch (err) {
        console.error('Fallback copy failed:', err);
        // Last resort: show the URL in a prompt that user can copy from
        const copied = prompt('Copy this URL (Ctrl+C to copy):', text);
        if (buttonElement) {
            showCopySuccess(buttonElement);
        }
    } finally {
        document.body.removeChild(textArea);
    }
}

// Show success feedback
function showCopySuccess(btn) {
    if (!btn) return;
    const originalText = btn.textContent;
    btn.textContent = 'Copied!';
    btn.style.background = '#059669';
    setTimeout(() => {
        btn.textContent = originalText;
        btn.style.background = '';
    }, 2000);
}

// Load all links
async function loadLinks() {
    try {
        linksList.innerHTML = '<p class="loading">Loading links...</p>';
        
        const response = await fetch(`${API_BASE}/links`);
        
        // Check if response is JSON
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
            const text = await response.text();
            throw new Error('Server returned non-JSON response. Please check your database connection.');
        }
        
        const links = await response.json();
        updateExistingOriginalUrls(links);

        if (links.length === 0) {
            linksList.innerHTML = '<p class="empty">No links yet. Create your first short link above!</p>';
            resetBulkSelectionState();
            return;
        }

        linksList.innerHTML = links.map(link => createLinkCard(link)).join('');
        
        // Attach event listeners
        document.querySelectorAll('.btn-stats').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const shortCode = e.target.dataset.code;
                showStats(shortCode);
            });
        });

        document.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const shortCode = e.target.dataset.code;
                if (confirm('Are you sure you want to delete this link?')) {
                    try {
                        await deleteLink(shortCode);
                    } catch (error) {
                        alert('Error deleting link: ' + error.message);
                    }
                }
            });
        });

        document.querySelectorAll('.link-checkbox').forEach(checkbox => {
            checkbox.addEventListener('change', updateBulkActionsState);
        });

        updateBulkActionsState();
    } catch (error) {
        console.error('Error loading links:', error);
        linksList.innerHTML = '<p class="empty">Error loading links. Please try again.</p>';
        resetBulkSelectionState();
    }
}

// Create link card HTML
function createLinkCard(link) {
    const baseUrl = window.location.origin;
    const shortUrl = `${baseUrl}/${link.short_code}`;
    const createdAt = new Date(link.created_at).toLocaleDateString();

    return `
        <div class="link-card">
            <div class="link-select">
                <input type="checkbox" class="link-checkbox" data-code="${link.short_code}" aria-label="Select ${shortUrl}">
            </div>
            <div class="link-content">
                <div class="link-header">
                    <div class="link-info">
                        <div class="link-title">${shortUrl}</div>
                        <div class="link-original">${link.original_url}</div>
                        <div class="link-stats">
                            <div class="stat-item">
                                <span>👆</span>
                                <span>${link.click_count} clicks</span>
                            </div>
                            <div class="stat-item">
                                <span>📅</span>
                                <span>${createdAt}</span>
                            </div>
                        </div>
                    </div>
                    <div class="link-actions">
                        <button class="btn btn-success copy-btn" onclick="copyToClipboard('${shortUrl}', this)">Copy</button>
                        <button class="btn btn-primary btn-stats" data-code="${link.short_code}">Stats</button>
                        <button class="btn btn-danger btn-delete" data-code="${link.short_code}">Delete</button>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Show statistics modal
async function showStats(shortCode) {
    try {
        const response = await fetch(`${API_BASE}/links/${shortCode}/stats`);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Failed to load statistics');
        }

        const modal = createStatsModal(data);
        document.body.appendChild(modal);
        modal.classList.add('active');

        // Close modal handlers
        modal.querySelector('.close-btn').addEventListener('click', () => {
            modal.remove();
        });

        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    } catch (error) {
        alert('Error loading statistics: ' + error.message);
    }
}

// Create statistics modal
function createStatsModal(data) {
    const { link, clicks, totalClicks } = data;
    const baseUrl = window.location.origin;
    const shortUrl = `${baseUrl}/${link.short_code}`;

    const clicksRows = clicks.length > 0
        ? clicks.map(click => {
            const clickedAt = new Date(click.clicked_at).toLocaleString();
            return `
                <tr>
                    <td>${clickedAt}</td>
                    <td>${click.ip_address || 'N/A'}</td>
                    <td>${click.user_agent ? click.user_agent.substring(0, 50) + '...' : 'N/A'}</td>
                </tr>
            `;
        }).join('')
        : '<tr><td colspan="3" style="text-align: center; padding: 20px;">No clicks yet</td></tr>';

    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h2>Link Statistics</h2>
                <button class="close-btn">&times;</button>
            </div>
            <div>
                <p><strong>Short URL:</strong> <a href="${shortUrl}" target="_blank">${shortUrl}</a></p>
                <p><strong>Original URL:</strong> ${link.original_url}</p>
                <p><strong>Total Clicks:</strong> ${totalClicks}</p>
                <p><strong>Created:</strong> ${new Date(link.created_at).toLocaleString()}</p>
            </div>
            <h3 style="margin-top: 30px; margin-bottom: 15px;">Click History</h3>
            <table class="stats-table">
                <thead>
                    <tr>
                        <th>Date & Time</th>
                        <th>IP Address</th>
                        <th>User Agent</th>
                    </tr>
                </thead>
                <tbody>
                    ${clicksRows}
                </tbody>
            </table>
        </div>
    `;
    return modal;
}

// Delete link
async function deleteLink(shortCode, { shouldReload = true } = {}) {
    const response = await fetch(`${API_BASE}/links/${shortCode}`, {
        method: 'DELETE',
    });

    if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete link');
    }

    if (shouldReload) {
        loadLinks();
    }
}

function getLinkCheckboxes() {
    return Array.from(document.querySelectorAll('.link-checkbox'));
}

function getSelectedCodes() {
    return getLinkCheckboxes()
        .filter(checkbox => checkbox.checked)
        .map(checkbox => checkbox.dataset.code);
}

function updateBulkActionsState() {
    if (!selectAllBtn || !deleteSelectedBtn) return;

    const checkboxes = getLinkCheckboxes();
    const selectedCount = getSelectedCodes().length;

    deleteSelectedBtn.disabled = selectedCount === 0;
    deleteSelectedBtn.textContent = selectedCount > 1 ? `Delete Selected (${selectedCount})` : 'Delete Selected';

    const allSelected = checkboxes.length > 0 && selectedCount === checkboxes.length;
    selectAllBtn.textContent = allSelected ? 'Clear Selection' : 'Select All';
}

function resetBulkSelectionState() {
    if (deleteSelectedBtn) {
        deleteSelectedBtn.disabled = true;
        deleteSelectedBtn.textContent = 'Delete Selected';
    }
    if (selectAllBtn) {
        selectAllBtn.textContent = 'Select All';
    }
}

function toggleSelectAll() {
    const checkboxes = getLinkCheckboxes();
    if (checkboxes.length === 0) return;

    const allSelected = checkboxes.every(checkbox => checkbox.checked);
    checkboxes.forEach(checkbox => {
        checkbox.checked = !allSelected;
    });

    updateBulkActionsState();
}

async function handleDeleteSelected() {
    if (!deleteSelectedBtn) return;

    const selectedCodes = getSelectedCodes();
    if (selectedCodes.length === 0) return;

    const confirmationMessage = selectedCodes.length === 1
        ? 'Are you sure you want to delete this link?'
        : `Are you sure you want to delete ${selectedCodes.length} links?`;

    if (!confirm(confirmationMessage)) {
        return;
    }

    const originalText = deleteSelectedBtn.textContent;
    deleteSelectedBtn.disabled = true;
    deleteSelectedBtn.textContent = 'Deleting...';

    try {
        for (const code of selectedCodes) {
            await deleteLink(code, { shouldReload: false });
        }
        loadLinks();
    } catch (error) {
        alert('Error deleting links: ' + error.message);
        loadLinks();
    } finally {
        deleteSelectedBtn.textContent = originalText;
    }
}

function normalizeUrl(input) {
    try {
        const url = new URL(input.trim());
        url.protocol = url.protocol.toLowerCase();
        url.hostname = url.hostname.toLowerCase();

        if ((url.protocol === 'http:' && url.port === '80') || (url.protocol === 'https:' && url.port === '443')) {
            url.port = '';
        }

        url.hash = '';
        url.pathname = url.pathname.replace(/\/{2,}/g, '/');

        if (!url.pathname) {
            url.pathname = '/';
        }

        return url.toString();
    } catch (_) {
        return input.trim();
    }
}

function updateExistingOriginalUrls(links) {
    existingOriginalUrls.clear();
    links.forEach(link => {
        if (link.original_url) {
            existingOriginalUrls.add(normalizeUrl(link.original_url));
        }
    });
}

function isDuplicateUrl(url) {
    if (existingOriginalUrls.size === 0) return false;
    const normalized = normalizeUrl(url);
    return existingOriginalUrls.has(normalized);
}

