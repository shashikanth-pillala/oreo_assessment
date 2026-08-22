const API_BASE = '/api/tickets';

function showMessage(msg, isError = false) {
    const el = document.getElementById('message');
    if (!el) return;
    el.textContent = msg;
    el.className = isError ? 'error' : 'success';
}

async function loadDashboardStats() {
    try {
        const response = await fetch(API_BASE);
        if (!response.ok) throw new Error('Failed to fetch tickets');
        const tickets = await response.json();
        
        document.getElementById('count-total').textContent = tickets.length;
        document.getElementById('count-open').textContent = tickets.filter(t => t.status === 'OPEN').length;
        document.getElementById('count-inprogress').textContent = tickets.filter(t => t.status === 'IN_PROGRESS').length;
        document.getElementById('count-resolved').textContent = tickets.filter(t => t.status === 'RESOLVED').length;
        document.getElementById('count-closed').textContent = tickets.filter(t => t.status === 'CLOSED').length;
    } catch (err) {
        showMessage(err.message, true);
    }
}

async function loadCustomersForDropdown() {
    const select = document.getElementById('customerId');
    if (!select) return;
    try {
        const response = await fetch('/api/customers');
        if (!response.ok) throw new Error('Failed to fetch customers');
        const customers = await response.json();
        customers.forEach(c => {
            const option = document.createElement('option');
            option.value = c.id;
            option.textContent = c.name;
            select.appendChild(option);
        });
    } catch (err) {
        console.error(err);
    }
}

async function loadAgentsForDropdown() {
    const select = document.getElementById('agentId');
    if (!select) return;
    try {
        const response = await fetch('/api/agents');
        if (!response.ok) throw new Error('Failed to fetch agents');
        const agents = await response.json();
        select.innerHTML = '<option value="">Select an Agent</option>';
        agents.forEach(a => {
            const option = document.createElement('option');
            option.value = a.id;
            option.textContent = a.name;
            select.appendChild(option);
        });
    } catch (err) {
        console.error(err);
    }
}

async function handleCreateTicket(e) {
    e.preventDefault();
    const payload = {
        title: document.getElementById('title').value,
        description: document.getElementById('description').value,
        priority: document.getElementById('priority').value,
        customerId: parseInt(document.getElementById('customerId').value)
    };

    try {
        const response = await fetch(API_BASE, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        
        if (!response.ok) {
            const errBody = await response.json();
            throw new Error(errBody.error || JSON.stringify(errBody));
        }
        
        showMessage('Ticket created successfully!', false);
        document.getElementById('createTicketForm').reset();
    } catch (err) {
        showMessage(err.message, true);
    }
}

async function loadTicketsList() {
    const status = document.getElementById('filterStatus')?.value || '';
    const priority = document.getElementById('filterPriority')?.value || '';
    const title = document.getElementById('filterTitle')?.value || '';
    
    let url = `${API_BASE}/search?`;
    if (status) url += `status=${status}&`;
    if (priority) url += `priority=${priority}&`;
    if (title) url += `title=${encodeURIComponent(title)}&`;

    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error('Failed to fetch tickets');
        const tickets = await response.json();
        
        const tbody = document.getElementById('ticketsTableBody');
        if (!tbody) return;
        
        tbody.innerHTML = '';
        tickets.forEach(t => {
            let actionHtml = '';
            if (t.status === 'CLOSED') {
                actionHtml = `<a href="ticket.html?id=${t.id}"><button>View</button></a>`;
            } else if (t.status === 'OPEN') {
                actionHtml = `<a href="ticket.html?id=${t.id}"><button>Assign Ticket</button></a>`;
            } else {
                actionHtml = `<a href="ticket.html?id=${t.id}"><button>Manage</button></a>`;
            }

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${t.id}</td>
                <td><a href="ticket.html?id=${t.id}">${t.title}</a></td>
                <td>${t.priority}</td>
                <td>${t.status}</td>
                <td>${t.customer ? t.customer.name : 'Unknown'}</td>
                <td>${t.agent ? t.agent.name : 'Unassigned'}</td>
                <td>${new Date(t.createdAt).toLocaleString()}</td>
                <td>${actionHtml}</td>
            `;
            tbody.appendChild(tr);
        });
    } catch (err) {
        showMessage(err.message, true);
    }
}

async function loadSingleTicket() {
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('id');
    if (!id) {
        showMessage('No ticket ID provided.', true);
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/${id}`);
        if (!response.ok) throw new Error('Failed to fetch ticket details');
        const ticket = await response.json();
        
        document.getElementById('ticketInfo').style.display = 'block';
        document.getElementById('actions').style.display = 'block';
        
        document.getElementById('t-id').textContent = ticket.id;
        document.getElementById('t-title').textContent = ticket.title;
        document.getElementById('t-desc').textContent = ticket.description;
        document.getElementById('t-priority').textContent = ticket.priority;
        document.getElementById('t-status').textContent = ticket.status;
        document.getElementById('t-customer').textContent = ticket.customer ? ticket.customer.name : 'Unknown';
        document.getElementById('t-agent').textContent = ticket.agent ? ticket.agent.name : 'Unassigned';
        document.getElementById('t-created').textContent = new Date(ticket.createdAt).toLocaleString();
        
        // Setup UI logic based on state machine
        const s = ticket.status;
        if (s === 'CLOSED') {
            document.getElementById('actions').style.display = 'none';
        } else {
            document.getElementById('actions').style.display = 'block';
            document.getElementById('assignSection').style.display = (s === 'OPEN') ? 'block' : 'none';
            document.getElementById('btnInProgress').disabled = (s !== 'ASSIGNED');
            document.getElementById('btnResolve').disabled = (s !== 'IN_PROGRESS');
            document.getElementById('btnClose').disabled = (s !== 'RESOLVED');

            if (s === 'OPEN') {
                loadAgentsForDropdown();
            }
        }

    } catch (err) {
        showMessage(err.message, true);
    }
}

async function assignTicket() {
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('id');
    const agentId = document.getElementById('agentId').value;
    
    if (!agentId) {
        showMessage('Please enter an Agent ID', true);
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/${id}/assign`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ agentId: parseInt(agentId) })
        });
        
        if (!response.ok) {
            const errBody = await response.json();
            throw new Error(errBody.error || JSON.stringify(errBody));
        }
        
        showMessage('Ticket assigned successfully!', false);
        loadSingleTicket(); // Refresh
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
            const errBody = await response.json();
            throw new Error(errBody.error || JSON.stringify(errBody));
        }
        
        showMessage(`Ticket status updated!`, false);
        loadSingleTicket(); // Refresh
    } catch (err) {
        showMessage(err.message, true);
    }
}
