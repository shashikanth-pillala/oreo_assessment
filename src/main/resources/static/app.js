const API_BASE = '/api/tickets';

// Status color and label map
const STATUS_META = {
    'OPEN': { label: 'Open', color: 'OPEN', stepIndex: 0 },
    'ASSIGNED': { label: 'Assigned', color: 'ASSIGNED', stepIndex: 1 },
    'IN_PROGRESS': { label: 'In Progress', color: 'IN_PROGRESS', stepIndex: 2 },
    'RESOLVED': { label: 'Resolved', color: 'RESOLVED', stepIndex: 3 },
    'CLOSED': { label: 'Closed', color: 'CLOSED', stepIndex: 4 }
};

const PRIORITY_META = {
    'HIGH': { label: 'High Priority', class: 'badge-priority-HIGH' },
    'MEDIUM': { label: 'Medium Priority', class: 'badge-priority-MEDIUM' },
    'LOW': { label: 'Low Priority', class: 'badge-priority-LOW' }
};

// UI Notification helper
function showMessage(msg, isError = false) {
    const el = document.getElementById('message');
    if (!el) return;
    
    if (!msg) {
        el.style.display = 'none';
        el.textContent = '';
        return;
    }
    
    el.style.display = 'flex';
    el.className = `alert ${isError ? 'alert-error' : 'alert-success'}`;
    el.innerHTML = `<span>${isError ? '⚠️' : '✅'}</span> <div>${escapeHtml(msg)}</div>`;
}

function escapeHtml(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function formatDate(dateString) {
    if (!dateString) return '-';
    try {
        const d = new Date(dateString);
        return d.toLocaleDateString(undefined, { 
            month: 'short', 
            day: 'numeric', 
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch {
        return dateString;
    }
}

// ----------------------------------------------------
// DASHBOARD
// ----------------------------------------------------
async function loadDashboardStats() {
    try {
        const response = await fetch(API_BASE);
        if (!response.ok) throw new Error('Could not connect to server or load tickets.');
        const tickets = await response.json();
        
        const openCount = tickets.filter(t => t.status === 'OPEN').length;
        const assignedCount = tickets.filter(t => t.status === 'ASSIGNED').length;
        const inProgressCount = tickets.filter(t => t.status === 'IN_PROGRESS').length;
        const resolvedCount = tickets.filter(t => t.status === 'RESOLVED').length;
        const closedCount = tickets.filter(t => t.status === 'CLOSED').length;
        const totalCount = tickets.length;
        
        const setEl = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.textContent = val;
        };

        setEl('count-total', totalCount);
        setEl('count-open', openCount);
        setEl('count-assigned', assignedCount);
        setEl('count-inprogress', inProgressCount);
        setEl('count-resolved', resolvedCount);
        setEl('count-closed', closedCount);
        setEl('count-active', openCount + assignedCount + inProgressCount);

        // Render Recent Tickets Preview on Dashboard if table body exists
        const recentTbody = document.getElementById('recentTicketsBody');
        if (recentTbody) {
            if (tickets.length === 0) {
                recentTbody.innerHTML = `<tr><td colspan="6" class="empty-state">No tickets created yet. Click "Create Ticket" to get started!</td></tr>`;
            } else {
                const sortedRecent = [...tickets].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);
                recentTbody.innerHTML = sortedRecent.map(t => `
                    <tr>
                        <td><span class="ticket-id">#${t.id}</span></td>
                        <td><a href="ticket.html?id=${t.id}" class="ticket-title-link">${escapeHtml(t.title)}</a></td>
                        <td><span class="badge ${PRIORITY_META[t.priority]?.class || ''}">${t.priority}</span></td>
                        <td><span class="badge badge-status-${t.status}">${t.status}</span></td>
                        <td>${t.customer ? escapeHtml(t.customer.name) : '<span style="color:var(--text-muted)">Unknown</span>'}</td>
                        <td>${t.agent ? escapeHtml(t.agent.name) : '<span style="color:var(--text-muted)">Unassigned</span>'}</td>
                        <td><a href="ticket.html?id=${t.id}" class="btn btn-secondary btn-sm">View &rarr;</a></td>
                    </tr>
                `).join('');
            }
        }
    } catch (err) {
        showMessage(err.message, true);
    }
}

// ----------------------------------------------------
// DROPDOWNS LOADER
// ----------------------------------------------------
async function loadCustomersForDropdown() {
    const select = document.getElementById('customerId');
    if (!select) return;
    try {
        const response = await fetch('/api/customers');
        if (!response.ok) throw new Error('Failed to fetch customers');
        const customers = await response.json();
        select.innerHTML = '<option value="">Select a Customer...</option>';
        customers.forEach(c => {
            const option = document.createElement('option');
            option.value = c.id;
            option.textContent = c.name;
            select.appendChild(option);
        });
    } catch (err) {
        console.error('Error loading customers:', err);
    }
}

async function loadAgentsForDropdown(selectedAgentId = null) {
    const select = document.getElementById('agentId');
    if (!select) return;
    try {
        const response = await fetch('/api/agents');
        if (!response.ok) throw new Error('Failed to fetch agents');
        const agents = await response.json();
        select.innerHTML = '<option value="">-- Choose an Agent --</option>';
        agents.forEach(a => {
            const option = document.createElement('option');
            option.value = a.id;
            option.textContent = a.name;
            if (selectedAgentId && a.id === selectedAgentId) {
                option.selected = true;
            }
            select.appendChild(option);
        });
    } catch (err) {
        console.error('Error loading agents:', err);
    }
}

async function loadAgentsFilterDropdown() {
    const select = document.getElementById('filterAgent');
    if (!select) return;
    try {
        const response = await fetch('/api/agents');
        if (!response.ok) return;
        const agents = await response.json();
        agents.forEach(a => {
            const option = document.createElement('option');
            option.value = a.id;
            option.textContent = a.name;
            select.appendChild(option);
        });
    } catch (err) {
        console.error('Error loading agents filter:', err);
    }
}

// ----------------------------------------------------
// CREATE TICKET
// ----------------------------------------------------
async function handleCreateTicket(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    if (btn) btn.disabled = true;

    const payload = {
        title: document.getElementById('title').value.trim(),
        description: document.getElementById('description').value.trim(),
        priority: document.getElementById('priority').value,
        customerId: parseInt(document.getElementById('customerId').value, 10)
    };

    if (!payload.title || !payload.description || !payload.priority || isNaN(payload.customerId)) {
        showMessage('Please fill in all required fields.', true);
        if (btn) btn.disabled = false;
        return;
    }

    try {
        const response = await fetch(API_BASE, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        
        if (!response.ok) {
            const errBody = await response.json().catch(() => ({}));
            throw new Error(errBody.error || errBody.message || 'Failed to create ticket.');
        }
        
        const created = await response.json();
        showMessage(`Ticket #${created.id} ("${created.title}") created successfully! Status is OPEN.`, false);
        document.getElementById('createTicketForm').reset();
    } catch (err) {
        showMessage(err.message, true);
    } finally {
        if (btn) btn.disabled = false;
    }
}

// ----------------------------------------------------
// VIEW TICKETS LIST
// ----------------------------------------------------
async function loadTicketsList() {
    const status = document.getElementById('filterStatus')?.value || '';
    const priority = document.getElementById('filterPriority')?.value || '';
    const title = document.getElementById('filterTitle')?.value || '';
    const agentId = document.getElementById('filterAgent')?.value || '';
    
    let queryParts = [];
    if (status) queryParts.push(`status=${encodeURIComponent(status)}`);
    if (priority) queryParts.push(`priority=${encodeURIComponent(priority)}`);
    if (title.trim()) queryParts.push(`title=${encodeURIComponent(title.trim())}`);
    if (agentId) queryParts.push(`agentId=${encodeURIComponent(agentId)}`);

    const url = `${API_BASE}/search?${queryParts.join('&')}`;

    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch tickets list.');
        const tickets = await response.json();
        
        const tbody = document.getElementById('ticketsTableBody');
        const emptyState = document.getElementById('emptyState');
        const countBadge = document.getElementById('filteredCountBadge');

        if (countBadge) {
            countBadge.textContent = `${tickets.length} ticket${tickets.length === 1 ? '' : 's'}`;
        }
        
        if (!tbody) return;
        
        tbody.innerHTML = '';

        if (tickets.length === 0) {
            if (emptyState) emptyState.style.display = 'block';
            return;
        }

        if (emptyState) emptyState.style.display = 'none';

        tickets.forEach(t => {
            let actionBtn = '';
            if (t.status === 'OPEN') {
                actionBtn = `<a href="ticket.html?id=${t.id}" class="btn btn-primary btn-sm">Assign &rarr;</a>`;
            } else if (t.status === 'ASSIGNED') {
                actionBtn = `<a href="ticket.html?id=${t.id}" class="btn btn-warning btn-sm">Start &rarr;</a>`;
            } else if (t.status === 'IN_PROGRESS') {
                actionBtn = `<a href="ticket.html?id=${t.id}" class="btn btn-success btn-sm">Resolve &rarr;</a>`;
            } else if (t.status === 'RESOLVED') {
                actionBtn = `<a href="ticket.html?id=${t.id}" class="btn btn-secondary btn-sm">Close &rarr;</a>`;
            } else {
                actionBtn = `<a href="ticket.html?id=${t.id}" class="btn btn-secondary btn-sm">View &rarr;</a>`;
            }

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><span class="ticket-id">#${t.id}</span></td>
                <td><a href="ticket.html?id=${t.id}" class="ticket-title-link">${escapeHtml(t.title)}</a></td>
                <td><span class="badge ${PRIORITY_META[t.priority]?.class || ''}">${t.priority}</span></td>
                <td><span class="badge badge-status-${t.status}">${t.status}</span></td>
                <td>${t.customer ? escapeHtml(t.customer.name) : '<span style="color:var(--text-muted)">Unknown</span>'}</td>
                <td>${t.agent ? escapeHtml(t.agent.name) : '<span style="color:var(--text-muted)">Unassigned</span>'}</td>
                <td><span style="font-size:0.82rem; color:var(--text-secondary)">${formatDate(t.createdAt)}</span></td>
                <td>${actionBtn}</td>
            `;
            tbody.appendChild(tr);
        });
    } catch (err) {
        showMessage(err.message, true);
    }
}

function resetFilters() {
    const status = document.getElementById('filterStatus');
    const priority = document.getElementById('filterPriority');
    const title = document.getElementById('filterTitle');
    const agent = document.getElementById('filterAgent');
    
    if (status) status.value = '';
    if (priority) priority.value = '';
    if (title) title.value = '';
    if (agent) agent.value = '';
    
    loadTicketsList();
}

// ----------------------------------------------------
// TICKET DETAILS & WORKFLOW STEPPER
// ----------------------------------------------------
async function loadSingleTicket() {
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('id');
    if (!id) {
        showMessage('No ticket ID provided.', true);
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/${id}`);
        if (!response.ok) throw new Error(`Ticket #${id} was not found.`);
        const ticket = await response.json();
        
        const infoEl = document.getElementById('ticketContent');
        if (infoEl) infoEl.style.display = 'block';
        
        document.getElementById('t-id').textContent = `#${ticket.id}`;
        document.getElementById('t-title').textContent = ticket.title;
        document.getElementById('t-desc').textContent = ticket.description;
        
        // Priority
        const prioBadge = document.getElementById('t-priority-badge');
        if (prioBadge) {
            prioBadge.className = `badge ${PRIORITY_META[ticket.priority]?.class || ''}`;
            prioBadge.textContent = ticket.priority;
        }

        // Status
        const statusBadge = document.getElementById('t-status-badge');
        if (statusBadge) {
            statusBadge.className = `badge badge-status-${ticket.status}`;
            statusBadge.textContent = ticket.status;
        }

        document.getElementById('t-customer').textContent = ticket.customer ? ticket.customer.name : 'Unknown';
        document.getElementById('t-agent').textContent = ticket.agent ? ticket.agent.name : 'Unassigned';
        document.getElementById('t-created').textContent = formatDate(ticket.createdAt);
        document.getElementById('t-updated').textContent = ticket.updatedAt ? formatDate(ticket.updatedAt) : 'Not updated yet';
        
        // Stepper Progress
        updateWorkflowStepper(ticket.status);

        // Action Section Setup
        setupWorkflowActions(ticket);

    } catch (err) {
        showMessage(err.message, true);
    }
}

function updateWorkflowStepper(status) {
    const steps = ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
    const currentIdx = steps.indexOf(status);

    steps.forEach((step, idx) => {
        const stepEl = document.getElementById(`step-${step.toLowerCase()}`);
        if (!stepEl) return;

        stepEl.classList.remove('completed', 'active');
        const circle = stepEl.querySelector('.step-circle');

        if (idx < currentIdx) {
            stepEl.classList.add('completed');
            if (circle) circle.innerHTML = '✓';
        } else if (idx === currentIdx) {
            stepEl.classList.add('active');
            if (circle) circle.innerHTML = idx + 1;
        } else {
            if (circle) circle.innerHTML = idx + 1;
        }
    });

    const progressLine = document.getElementById('stepperProgressLine');
    if (progressLine) {
        const pct = currentIdx >= 0 ? (currentIdx / (steps.length - 1)) * 100 : 0;
        progressLine.style.width = `${pct}%`;
    }
}

function setupWorkflowActions(ticket) {
    const actionsCard = document.getElementById('actionsCard');
    const assignBox = document.getElementById('assignSection');
    const statusPrompt = document.getElementById('actionPrompt');
    const btnProgress = document.getElementById('btnInProgress');
    const btnResolve = document.getElementById('btnResolve');
    const btnClose = document.getElementById('btnClose');
    
    if (!actionsCard) return;

    // Reset visibility
    if (assignBox) assignBox.style.display = 'none';
    if (btnProgress) btnProgress.style.display = 'none';
    if (btnResolve) btnResolve.style.display = 'none';
    if (btnClose) btnClose.style.display = 'none';

    switch (ticket.status) {
        case 'OPEN':
            if (statusPrompt) statusPrompt.textContent = 'Step 1: Assign this open ticket to a support agent to begin handling.';
            if (assignBox) {
                assignBox.style.display = 'block';
                loadAgentsForDropdown();
            }
            break;
            
        case 'ASSIGNED':
            if (statusPrompt) statusPrompt.textContent = `Assigned to ${ticket.agent?.name || 'Agent'}. Ready to begin working on the ticket.`;
            if (btnProgress) btnProgress.style.display = 'inline-flex';
            break;

        case 'IN_PROGRESS':
            if (statusPrompt) statusPrompt.textContent = 'Work is actively in progress. Once the customer issue is resolved, mark it as Resolved.';
            if (btnResolve) btnResolve.style.display = 'inline-flex';
            break;

        case 'RESOLVED':
            if (statusPrompt) statusPrompt.textContent = 'Issue has been marked resolved. After customer confirmation, permanently close this ticket.';
            if (btnClose) btnClose.style.display = 'inline-flex';
            break;

        case 'CLOSED':
            if (statusPrompt) statusPrompt.innerHTML = '<strong>Ticket Closed.</strong> This ticket is permanently completed and archived.';
            break;
    }
}

async function assignTicket() {
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('id');
    const agentSelect = document.getElementById('agentId');
    const agentId = agentSelect ? agentSelect.value : null;
    
    if (!agentId) {
        showMessage('Please choose an Agent from the dropdown list.', true);
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/${id}/assign`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ agentId: parseInt(agentId, 10) })
        });
        
        if (!response.ok) {
            const errBody = await response.json().catch(() => ({}));
            throw new Error(errBody.error || errBody.message || 'Failed to assign agent.');
        }
        
        showMessage('Agent assigned successfully! Status updated to ASSIGNED.', false);
        loadSingleTicket();
    } catch (err) {
        showMessage(err.message, true);
    }
}

async function updateStatus(action) {
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('id');

    try {
        const response = await fetch(`${API_BASE}/${id}/${action}`, {
            method: 'PUT'
        });
        
        if (!response.ok) {
            const errBody = await response.json().catch(() => ({}));
            throw new Error(errBody.error || errBody.message || 'Failed to advance ticket status.');
        }
        
        showMessage('Ticket status successfully updated!', false);
        loadSingleTicket();
    } catch (err) {
        showMessage(err.message, true);
    }
}
