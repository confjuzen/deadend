// Admin interface JavaScript for DeadEnd
// T-WEB-501 Piscine Epitech

class Admin {
    constructor() {
        this.currentTab = 'ads';
        this.currentPage = 1;
        this.itemsPerPage = 10;
        this.init();
    }

    async init() {
        // Check authentication and show appropriate interface
        await this.checkAccess();

        // If we reach here, user is authenticated as admin
        await Auth.updateUI();
        this.setupEventListeners();
        this.setupTabs();
        await this.loadTabData();
        this.updateSystemStatus();
    }

    async checkAccess() {
        const adminLoginEl = document.getElementById('admin-login');
        const adminInterfaceEl = document.getElementById('admin-interface');

        if (Auth.isLoggedIn() && Auth.isAdmin()) {
            // Show admin interface
            adminLoginEl.style.display = 'none';
            adminInterfaceEl.style.display = 'block';
        } else {
            // Show admin login form
            adminLoginEl.style.display = 'block';
            adminInterfaceEl.style.display = 'none';

            // Setup admin login form handler
            this.setupAdminLoginForm();
            return; // Stop initialization
        }
    }

    setupAdminLoginForm() {
        const adminLoginForm = document.getElementById('admin-login-form');
        if (adminLoginForm) {
            adminLoginForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.handleAdminLogin();
            });
        }
    }

    async handleAdminLogin() {
        const email = document.getElementById('admin-email').value;
        const password = document.getElementById('admin-password').value;

        try {
            const response = await API.login(email, password);

            // Store token and user data
            localStorage.setItem('token', response.token);
            localStorage.setItem('user', JSON.stringify(response.user));

            // If admin, show admin interface
            if (response.user.role === 'admin') {
                await this.checkAccess(); // This will show the admin interface
                this.init(); // Reinitialize to setup the full admin interface
            } else {
                // Not an admin, show error
                alert('Accès refusé. Vous devez être administrateur pour accéder au back-office.');
                // Clear form
                document.getElementById('admin-email').value = '';
                document.getElementById('admin-password').value = '';
            }
        } catch (error) {
            alert('Erreur de connexion: ' + error.message);
            // Clear password field on error
            document.getElementById('admin-password').value = '';
        }
    }

    updateSystemStatus() {
        // Update server status
        fetch('/api/health')
            .then(response => {
                const statusEl = document.getElementById('server-status');
                if (response.ok) {
                    statusEl.textContent = '🟢 En ligne';
                    statusEl.className = 'status-value online';
                } else {
                    statusEl.textContent = '🔴 Hors ligne';
                    statusEl.className = 'status-value offline';
                }
            })
            .catch(() => {
                document.getElementById('server-status').textContent = '🔴 Erreur';
            });

        // Update database status (simulate for now)
        document.getElementById('db-status').textContent = '🟢 Connectée';

        // Update last activity
        const now = new Date();
        document.getElementById('last-activity').textContent = now.toLocaleTimeString('fr-FR');
    }

    setupEventListeners() {
        // Tab switching
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('tab-btn')) {
                const tab = e.target.dataset.tab;
                this.switchTab(tab);
            }
        });

        // New ad button
        const newAdBtn = document.getElementById('new-ad-btn');
        if (newAdBtn) {
            newAdBtn.addEventListener('click', () => {
                this.showAdForm();
            });
        }

        // Logout button
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => {
                Auth.logout();
                // After logout, show login form again
                this.checkAccess();
            });
        }

        // Refresh system status every 30 seconds
        setInterval(() => {
            this.updateSystemStatus();
        }, 30000);
    }

    setupTabs() {
        // Tab initialization is already handled in switchTab
    }

    async switchTab(tab) {
        this.currentTab = tab;
        this.currentPage = 1;

        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tab}"]`).classList.add('active');

        // Load tab data
        await this.loadTabData();
    }

    async loadTabData() {
        const contentEl = document.getElementById('tab-content');
        const loadingEl = document.getElementById('admin-loading');

        loadingEl.style.display = 'block';
        contentEl.innerHTML = '';

        try {
            switch (this.currentTab) {
                case 'ads':
                    await this.loadAds();
                    break;
                case 'applications':
                    await this.loadApplications();
                    break;
                case 'users':
                    await this.loadUsers();
                    break;
                case 'companies':
                    await this.loadCompanies();
                    break;
                case 'logs':
                    await this.loadLogs();
                    break;
                default:
                    contentEl.innerHTML = '<p>Onglet non trouvé</p>';
            }
        } catch (error) {
            console.error('Error loading tab data:', error);
            contentEl.innerHTML = '<p>Erreur lors du chargement des données</p>';
        }

        loadingEl.style.display = 'none';
    }

    async loadAds() {
        const ads = await API.getAds();
        this.renderTable('ads', ads);
    }

    async loadApplications() {
        const applications = await API.getApplications();
        this.renderTable('applications', applications);
    }

    async loadUsers() {
        const users = await API.getUsers();
        this.renderTable('users', users);
    }

    async loadCompanies() {
        const companies = await API.getCompanies();
        this.renderTable('companies', companies);
    }

    async loadLogs() {
        // Simulate system logs for demo
        const logs = [
            { id: 1, timestamp: new Date().toISOString(), level: 'INFO', message: 'Serveur démarré', user: 'system' },
            { id: 2, timestamp: new Date().toISOString(), level: 'INFO', message: 'Nouvelle annonce créée', user: 'admin@deadend.com' },
            { id: 3, timestamp: new Date().toISOString(), level: 'WARN', message: 'Tentative de connexion échouée', user: 'unknown' },
            { id: 4, timestamp: new Date().toISOString(), level: 'INFO', message: 'Utilisateur connecté', user: 'user@example.com' },
            { id: 5, timestamp: new Date().toISOString(), level: 'ERROR', message: 'Erreur base de données', user: 'system' }
        ];
        this.renderLogsTable(logs);
    }

    renderLogsTable(logs) {
        const contentEl = document.getElementById('tab-content');

        let html = `
            <div class="logs-container">
                <div class="logs-header">
                    <h3>📜 Logs Système</h3>
                    <button class="btn btn-secondary" onclick="admin.refreshLogs()">Actualiser</button>
                </div>
                <div class="logs-table-container">
                    <table class="data-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Timestamp</th>
                                <th>Niveau</th>
                                <th>Message</th>
                                <th>Utilisateur</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        logs.forEach(log => {
            const levelClass = log.level.toLowerCase();
            const timestamp = new Date(log.timestamp).toLocaleString('fr-FR');

            html += `
                <tr>
                    <td>${log.id}</td>
                    <td>${timestamp}</td>
                    <td><span class="log-level ${levelClass}">${log.level}</span></td>
                    <td>${log.message}</td>
                    <td>${log.user}</td>
                    <td>
                        <button class="btn btn-small btn-info" onclick="admin.viewLogDetails(${log.id})">Détails</button>
                    </td>
                </tr>
            `;
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        contentEl.innerHTML = html;
    }

    renderTable(type, data) {
        const contentEl = document.getElementById('tab-content');

        // Create table headers based on type
        const headers = this.getTableHeaders(type);
        const filters = this.getTableFilters(type);

        let html = `
            <div class="table-container">
                <div class="table-header">
                    <h3>${this.getTableTitle(type)}</h3>
                    <div class="table-actions">
                        ${filters}
                        <input type="text" id="${type}-search" placeholder="Rechercher..." class="search-input">
                    </div>
                </div>
                <div class="table-responsive">
                    <table class="data-table">
                        <thead>
                            <tr>
        `;

        headers.forEach(header => {
            html += `<th>${header.label}</th>`;
        });

        html += `
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody id="${type}-table-body">
        `;

        // Render data rows (simplified for now)
        data.forEach(item => {
            html += this.renderTableRow(type, item);
        });

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        contentEl.innerHTML = html;
        this.setupTableSearch(type);
    }

    renderTableRow(type, item) {
        // Simplified row rendering - in a real app this would be more sophisticated
        let row = '<tr>';

        switch (type) {
            case 'ads':
                row += `
                    <td>${item.title}</td>
                    <td>${item.company_name || 'N/A'}</td>
                    <td>${item.location}</td>
                    <td>${item.created_at ? new Date(item.created_at).toLocaleDateString('fr-FR') : 'N/A'}</td>
                `;
                break;
            case 'applications':
                row += `
                    <td>${item.id}</td>
                    <td>${item.ad_title || 'N/A'}</td>
                    <td>${item.status}</td>
                    <td>${item.created_at ? new Date(item.created_at).toLocaleDateString('fr-FR') : 'N/A'}</td>
                `;
                break;
            case 'users':
                row += `
                    <td>${item.full_name}</td>
                    <td>${item.email}</td>
                    <td>${item.role}</td>
                    <td>${item.created_at ? new Date(item.created_at).toLocaleDateString('fr-FR') : 'N/A'}</td>
                `;
                break;
            case 'companies':
                row += `
                    <td>${item.name}</td>
                    <td>${item.sector}</td>
                    <td>${item.location}</td>
                    <td>${item.created_at ? new Date(item.created_at).toLocaleDateString('fr-FR') : 'N/A'}</td>
                `;
                break;
        }

        row += `
                <td>
                    <button class="btn btn-small btn-primary" onclick="admin.editItem('${type}', ${item.id})">Modifier</button>
                    <button class="btn btn-small btn-danger" onclick="admin.deleteItem('${type}', ${item.id})">Supprimer</button>
                </td>
            </tr>
        `;

        return row;
    }

    getTableHeaders(type) {
        switch (type) {
            case 'ads':
                return [
                    { key: 'title', label: 'Titre' },
                    { key: 'company', label: 'Entreprise' },
                    { key: 'location', label: 'Lieu' },
                    { key: 'created_at', label: 'Date de création' }
                ];
            case 'applications':
                return [
                    { key: 'id', label: 'ID' },
                    { key: 'ad_title', label: 'Annonce' },
                    { key: 'status', label: 'Statut' },
                    { key: 'created_at', label: 'Date' }
                ];
            case 'users':
                return [
                    { key: 'full_name', label: 'Nom' },
                    { key: 'email', label: 'Email' },
                    { key: 'role', label: 'Rôle' },
                    { key: 'created_at', label: 'Date de création' }
                ];
            case 'companies':
                return [
                    { key: 'name', label: 'Nom' },
                    { key: 'sector', label: 'Secteur' },
                    { key: 'location', label: 'Localisation' },
                    { key: 'created_at', label: 'Date de création' }
                ];
        }
    }

    getTableFilters(type) {
        // Return filter HTML based on type
        return `
            <select id="${type}-filter" class="filter-select">
                <option value="">Tous</option>
            </select>
        `;
    }

    getTableTitle(type) {
        switch (type) {
            case 'ads': return '📋 Gestion des Annonces';
            case 'applications': return '📝 Gestion des Candidatures';
            case 'users': return '👥 Gestion des Utilisateurs';
            case 'companies': return '🏢 Gestion des Entreprises';
        }
    }

    setupTableSearch(type) {
        const searchInput = document.getElementById(`${type}-search`);
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.filterTable(type, e.target.value);
            });
        }
    }

    filterTable(type, searchTerm) {
        const tableBody = document.getElementById(`${type}-table-body`);
        const rows = tableBody.querySelectorAll('tr');

        rows.forEach(row => {
            const text = row.textContent.toLowerCase();
            const matches = text.includes(searchTerm.toLowerCase());
            row.style.display = matches ? '' : 'none';
        });
    }

    // Placeholder methods for future implementation
    refreshLogs() {
        this.loadTabData();
    }

    viewLogDetails(id) {
        alert(`Détails du log ${id} - Fonctionnalité à implémenter`);
    }

    editItem(type, id) {
        alert(`Modification de l'élément ${id} de type ${type} - Fonctionnalité à implémenter`);
    }

    deleteItem(type, id) {
        if (confirm(`Êtes-vous sûr de vouloir supprimer cet élément ?`)) {
            alert(`Suppression de l'élément ${id} de type ${type} - Fonctionnalité à implémenter`);
        }
    }

    showAdForm(item = null) {
        const modal = document.getElementById('ad-form-container');
        const title = document.getElementById('form-title');

        if (item) {
            title.textContent = 'Modifier l\'annonce';
            // Populate form with item data
        } else {
            title.textContent = 'Nouvelle annonce';
            // Reset form
            document.getElementById('ad-form').reset();
        }

        modal.style.display = 'flex';
    }
}

// Initialize admin interface when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    window.admin = new Admin();
});
