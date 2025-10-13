// Admin interface JavaScript for DeadEnd
// T-WEB-501 Piscine Epitech

class Admin {
    constructor() {
        this.currentTab = 'overview';
        this.currentPage = 1;
        this.itemsPerPage = 10;
        this.init();
    }

    async init() {
        // Check authentication and show appropriate interface
        const hasAccess = await this.checkAccess();
        if (!hasAccess) return; // Stop if not authenticated

        // If we reach here, user is authenticated as admin
        await Auth.updateUI();
        this.setupEventListeners();
        this.setupTabs();
        await this.loadTabData(this.currentTab);
        this.updateSystemStatus();
    }

    async checkAccess() {
        // Vérifier si l'utilisateur est connecté et admin
        if (!Auth.isLoggedIn() || !Auth.isAdmin()) {
            // Rediriger vers la page de login admin
            window.location.href = 'index.html';
            return false;
        }
        return true;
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

        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        const activeBtn = document.querySelector(`[data-tab="${tab}"]`);
        if (activeBtn) activeBtn.classList.add('active');

        // Load tab data
        await this.loadTabData(tab);
    }

    // Helper pour les appels API sécurisés
    authHeaders() {
        return { 'Authorization': `Bearer ${localStorage.getItem('token') || ''}` };
    }

    async apiGet(url) {
        const res = await fetch(url, { headers: this.authHeaders() });
        const isJson = (res.headers.get('content-type') || '').includes('application/json');
        const payload = isJson ? await res.json() : await res.text();

        if (!res.ok) {
            const msg = typeof payload === 'string' ? payload : payload?.message || 'Unknown error';
            throw new Error(`${url} -> ${res.status} ${msg}`);
        }
        return payload;
    }

    // Normalise n'importe quelle forme vers un Array
    toRows(data) {
        if (Array.isArray(data)) return data;
        if (data && typeof data === 'object') {
            if (Array.isArray(data.items)) return data.items;
            if (Array.isArray(data.results)) return data.results;
            if (Array.isArray(data.data)) return data.data;
            if (Array.isArray(data.ads)) return data.ads;
            if (Array.isArray(data.users)) return data.users;
            if (Array.isArray(data.companies)) return data.companies;
            if (Array.isArray(data.applications)) return data.applications;
        }
        console.warn('API returned non-array; falling back to []:', data);
        return [];
    }

    // Utilitaires DOM sécurisés
    $(sel) { return document.querySelector(sel); }
    $id(id) { return document.getElementById(id); }
    safe(el, cb) { if (el) cb(el); }

    async loadTabData(tab) {
        const loader = document.getElementById('loader');
        if (loader) loader.style.display = 'flex';

        const contentEl = this.$id('tab-content');
        if (!contentEl) {
            console.error('Content element not found');
            return;
        }

        try {
            if (tab === 'overview') {
                this.renderOverview();
            } else if (tab === 'ads') {
                await this.loadAds();
            } else if (tab === 'users') {
                await this.loadUsers();
            } else if (tab === 'companies') {
                await this.loadCompanies();
            } else if (tab === 'applications') {
                await this.loadApplications();
            } else if (tab === 'logs' && this.loadLogs) {
                await this.loadLogs();
            }
        } catch (err) {
            console.error('Error loading tab data:', err);
            this.safe(contentEl, el => el.innerHTML = '<p>Erreur lors du chargement des données</p>');
        } finally {
            if (loader) loader.style.display = 'none';
        }
    }

    renderOverview() {
        const contentEl = this.$id('tab-content');
        this.safe(contentEl, el => {
            el.innerHTML = `
                <div class="overview-container">
                    <h2>📊 Vue d'ensemble</h2>
                    <div class="stats-grid">
                        <div class="stat-card">
                            <h3>Utilisateurs</h3>
                            <p class="stat-number" id="stat-users">-</p>
                        </div>
                        <div class="stat-card">
                            <h3>Entreprises</h3>
                            <p class="stat-number" id="stat-companies">-</p>
                        </div>
                        <div class="stat-card">
                            <h3>Offres d'emploi</h3>
                            <p class="stat-number" id="stat-ads">-</p>
                        </div>
                        <div class="stat-card">
                            <h3>Candidatures</h3>
                            <p class="stat-number" id="stat-applications">-</p>
                        </div>
                    </div>
                    <p style="margin-top: 20px; color: #666;">Sélectionnez un onglet ci-dessus pour gérer les données.</p>
                </div>
            `;
        });

        // Load stats
        this.loadOverviewStats();
    }

    async loadOverviewStats() {
        try {
            const [users, companies, ads, applications] = await Promise.all([
                this.apiGet('/api/users').catch(() => []),
                this.apiGet('/api/companies').catch(() => []),
                this.apiGet('/api/ads').catch(() => ({ ads: [] })),
                this.apiGet('/api/applications').catch(() => [])
            ]);

            this.safe(this.$id('stat-users'), el => el.textContent = this.toRows(users).length);
            this.safe(this.$id('stat-companies'), el => el.textContent = this.toRows(companies).length);
            this.safe(this.$id('stat-ads'), el => el.textContent = this.toRows(ads).length);
            this.safe(this.$id('stat-applications'), el => el.textContent = this.toRows(applications).length);
        } catch (error) {
            console.error('Error loading overview stats:', error);
        }
    }

    async loadAds() {
        try {
            const data = await this.apiGet('/api/ads');
            const rows = this.toRows(data);
            this.renderTable('ads', rows);
        } catch (error) {
            console.error('Error loading ads:', error);
            this.renderTable('ads', []);
        }
    }

    async loadApplications() {
        try {
            const data = await this.apiGet('/api/applications');
            const rows = this.toRows(data);
            this.renderTable('applications', rows);
        } catch (error) {
            console.error('Error loading applications:', error);
            this.renderTable('applications', []);
        }
    }

    async loadUsers() {
        try {
            const data = await this.apiGet('/api/users');
            const rows = this.toRows(data);
            this.renderTable('users', rows);
        } catch (error) {
            console.error('Error loading users:', error);
            this.renderTable('users', []);
        }
    }

    async loadCompanies() {
        try {
            const data = await this.apiGet('/api/companies');
            const rows = this.toRows(data);
            this.renderTable('companies', rows);
        } catch (error) {
            console.error('Error loading companies:', error);
            this.renderTable('companies', []);
        }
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

    renderTable(entity, data) {
        const contentEl = this.$id('tab-content');

        if (!contentEl) {
            console.error('Content element not found in renderTable');
            return;
        }

        if (!Array.isArray(data)) {
            console.error('renderTable expects array, got:', data);
            data = [];
        }

        // Create table headers based on type
        const headers = this.getTableHeaders(entity);

        if (!headers || !Array.isArray(headers) || headers.length === 0) {
            console.error('Headers not found or invalid for type:', entity);
            this.safe(contentEl, el => el.innerHTML = '<p>Erreur: Configuration du tableau invalide</p>');
            return;
        }

        let html = `
            <div class="table-container">
                <div class="table-header">
                    <h3>${this.getTableTitle(entity)}</h3>
                    <div class="table-actions">
                        <input type="text" id="${entity}-search" placeholder="Rechercher..." class="search-input">
                    </div>
                </div>
                <div class="table-responsive">
                    <table class="data-table">
                        <thead>
                            <tr>
        `;

        headers.forEach(header => {
            if (header && header.label) {
                html += `<th>${header.label}</th>`;
            }
        });

        html += `
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody id="${entity}-table-body">
        `;

        // Render data rows
        if (data.length === 0) {
            html += `<tr><td colspan="${headers.length + 1}" class="no-data">Aucune donnée disponible</td></tr>`;
        } else {
            data.forEach(item => {
                if (item && typeof item === 'object') {
                    html += this.renderTableRow(entity, item);
                }
            });
        }

        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        this.safe(contentEl, el => el.innerHTML = html);
        this.setupTableSearch(entity);
    }

    renderTableRow(type, item) {
        // Simplified row rendering - in a real app this would be more sophisticated
        let row = '<tr>';

        switch (type) {
            case 'ads':
                row += `
                    <td>${item.title || 'N/A'}</td>
                    <td>${item.company_name || item.company_id || 'N/A'}</td>
                    <td>${item.location || 'N/A'}</td>
                    <td>${item.created_at ? new Date(item.created_at).toLocaleDateString('fr-FR') : 'N/A'}</td>
                `;
                break;
            case 'applications':
                row += `
                    <td>${item.id || 'N/A'}</td>
                    <td>${item.ad_title || item.ad_id || 'N/A'}</td>
                    <td>${item.status || 'N/A'}</td>
                    <td>${item.created_at ? new Date(item.created_at).toLocaleDateString('fr-FR') : 'N/A'}</td>
                `;
                break;
            case 'users':
                row += `
                    <td>${item.full_name || item.name || 'N/A'}</td>
                    <td>${item.email || 'N/A'}</td>
                    <td>${item.role || 'N/A'}</td>
                    <td>${item.created_at ? new Date(item.created_at).toLocaleDateString('fr-FR') : 'N/A'}</td>
                `;
                break;
            case 'companies':
                row += `
                    <td>${item.name || 'N/A'}</td>
                    <td>${item.sector || item.industry || 'N/A'}</td>
                    <td>${item.city || item.location || 'N/A'}</td>
                    <td>${item.created_at ? new Date(item.created_at).toLocaleDateString('fr-FR') : 'N/A'}</td>
                `;
                break;
        }

        row += `
                <td>
                    <button class="btn btn-small btn-primary" onclick="admin.editItem('${type}', '${item.id || ''}')">Modifier</button>
                    <button class="btn btn-small btn-danger" onclick="admin.deleteItem('${type}', '${item.id || ''}')">Supprimer</button>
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
            default:
                console.error('Unknown table type:', type);
                return [];
        }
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

    async editItem(type, id) {
        try {
            // Récupérer les données de l'élément
            let item;
            if (type === 'ads') {
                const data = await this.apiGet('/api/ads');
                const rows = this.toRows(data);
                item = rows.find(row => row.id === id);
            } else if (type === 'users') {
                const data = await this.apiGet('/api/users');
                const rows = this.toRows(data);
                item = rows.find(row => row.id === id);
            } else if (type === 'companies') {
                const data = await this.apiGet('/api/companies');
                const rows = this.toRows(data);
                item = rows.find(row => row.id === id);
            } else if (type === 'applications') {
                const data = await this.apiGet('/api/applications');
                const rows = this.toRows(data);
                item = rows.find(row => row.id === id);
            }

            if (!item) {
                alert('Élément non trouvé');
                return;
            }

            // Afficher le formulaire de modification
            this.showEditForm(type, item);
        } catch (error) {
            console.error('Error editing item:', error);
            alert('Erreur lors de la récupération des données');
        }
    }

    async deleteItem(type, id) {
        if (!confirm(`Êtes-vous sûr de vouloir supprimer cet élément ?`)) {
            return;
        }

        try {
            const loader = document.getElementById('loader');
            if (loader) loader.style.display = 'flex';

            let endpoint;
            if (type === 'ads') endpoint = `/api/ads/${id}`;
            else if (type === 'users') endpoint = `/api/users/${id}`;
            else if (type === 'companies') endpoint = `/api/companies/${id}`;
            else if (type === 'applications') endpoint = `/api/applications/${id}`;

            const res = await fetch(endpoint, {
                method: 'DELETE',
                headers: this.authHeaders()
            });

            if (!res.ok) {
                throw new Error('Erreur lors de la suppression');
            }

            alert('Élément supprimé avec succès');
            
            // Recharger les données
            await this.loadTabData(this.currentTab);
        } catch (error) {
            console.error('Error deleting item:', error);
            alert('Erreur lors de la suppression: ' + error.message);
        } finally {
            const loader = document.getElementById('loader');
            if (loader) loader.style.display = 'none';
        }
    }

    showEditForm(type, item) {
        const modal = this.$id('formModal');
        const title = this.$id('formTitle');
        const form = this.$id('entityForm');

        if (!modal || !title || !form) return;

        // Définir le titre
        const titles = {
            'ads': 'Modifier l\'annonce',
            'users': 'Modifier l\'utilisateur',
            'companies': 'Modifier l\'entreprise',
            'applications': 'Modifier la candidature'
        };
        title.textContent = titles[type] || 'Modifier';

        // Générer le formulaire selon le type
        form.innerHTML = this.getEditFormHTML(type, item);

        // Afficher le modal
        modal.style.display = 'block';

        // Gérer la soumission
        form.onsubmit = async (e) => {
            e.preventDefault();
            await this.submitEdit(type, item.id, form);
        };
    }

    getEditFormHTML(type, item) {
        if (type === 'ads') {
            return `
                <div class="form-group">
                    <label>Titre</label>
                    <input type="text" name="title" value="${item.title || ''}" required>
                </div>
                <div class="form-group">
                    <label>Localisation</label>
                    <input type="text" name="location" value="${item.location || ''}" required>
                </div>
                <div class="form-group">
                    <label>Temps de travail</label>
                    <input type="text" name="working_time" value="${item.working_time || ''}" placeholder="Ex: Temps plein">
                </div>
                <div class="form-group">
                    <label>Salaire (€)</label>
                    <input type="number" name="wage" value="${item.wage || ''}" step="0.01">
                </div>
                <div class="form-group">
                    <label>Description courte</label>
                    <textarea name="short_desc" rows="2" required>${item.short_desc || ''}</textarea>
                </div>
                <div class="form-group">
                    <label>Description complète</label>
                    <textarea name="full_desc" rows="5" required>${item.full_desc || ''}</textarea>
                </div>
                <div class="form-group">
                    <label>Compétences techniques (séparées par des virgules)</label>
                    <textarea name="hard_skills" rows="2">${item.hard_skills || ''}</textarea>
                </div>
                <div class="form-group">
                    <label>Compétences comportementales (séparées par des virgules)</label>
                    <textarea name="soft_skills" rows="2">${item.soft_skills || ''}</textarea>
                </div>
                <div class="form-actions">
                    <button type="submit" class="btn btn-primary">Enregistrer</button>
                    <button type="button" class="btn btn-secondary" onclick="admin.closeModal()">Annuler</button>
                </div>
            `;
        } else if (type === 'users') {
            return `
                <div class="form-group">
                    <label>Email</label>
                    <input type="email" name="email" value="${item.email || ''}" required>
                </div>
                <div class="form-group">
                    <label>Nom complet</label>
                    <input type="text" name="full_name" value="${item.full_name || ''}" required>
                </div>
                <div class="form-group">
                    <label>Téléphone</label>
                    <input type="tel" name="phone" value="${item.phone || ''}">
                </div>
                <div class="form-group">
                    <label>Rôle</label>
                    <select name="role" required>
                        <option value="user" ${item.role === 'user' ? 'selected' : ''}>Utilisateur</option>
                        <option value="business" ${item.role === 'business' ? 'selected' : ''}>Entreprise</option>
                        <option value="admin" ${item.role === 'admin' ? 'selected' : ''}>Administrateur</option>
                    </select>
                </div>
                <div class="form-actions">
                    <button type="submit" class="btn btn-primary">Enregistrer</button>
                    <button type="button" class="btn btn-secondary" onclick="admin.closeModal()">Annuler</button>
                </div>
            `;
        } else if (type === 'companies') {
            return `
                <div class="form-group">
                    <label>Nom</label>
                    <input type="text" name="name" value="${item.name || ''}" required>
                </div>
                <div class="form-group">
                    <label>Description</label>
                    <textarea name="description" rows="3">${item.description || ''}</textarea>
                </div>
                <div class="form-group">
                    <label>Site web</label>
                    <input type="url" name="website" value="${item.website || ''}">
                </div>
                <div class="form-group">
                    <label>URL du logo</label>
                    <input type="url" name="logo_url" value="${item.logo_url || ''}">
                </div>
                <div class="form-actions">
                    <button type="submit" class="btn btn-primary">Enregistrer</button>
                    <button type="button" class="btn btn-secondary" onclick="admin.closeModal()">Annuler</button>
                </div>
            `;
        } else if (type === 'applications') {
            return `
                <div class="form-group">
                    <label>Statut</label>
                    <select name="status" required>
                        <option value="pending" ${item.status === 'pending' ? 'selected' : ''}>En attente</option>
                        <option value="accepted" ${item.status === 'accepted' ? 'selected' : ''}>Acceptée</option>
                        <option value="rejected" ${item.status === 'rejected' ? 'selected' : ''}>Rejetée</option>
                    </select>
                </div>
                <div class="form-actions">
                    <button type="submit" class="btn btn-primary">Enregistrer</button>
                    <button type="button" class="btn btn-secondary" onclick="admin.closeModal()">Annuler</button>
                </div>
            `;
        }
        return '';
    }

    async submitEdit(type, id, form) {
        try {
            const loader = document.getElementById('loader');
            if (loader) loader.style.display = 'flex';

            const formData = new FormData(form);
            const data = Object.fromEntries(formData.entries());

            let endpoint;
            if (type === 'ads') endpoint = `/api/ads/${id}`;
            else if (type === 'users') endpoint = `/api/users/${id}`;
            else if (type === 'companies') endpoint = `/api/companies/${id}`;
            else if (type === 'applications') endpoint = `/api/applications/${id}`;

            const res = await fetch(endpoint, {
                method: 'PUT',
                headers: {
                    ...this.authHeaders(),
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            if (!res.ok) {
                throw new Error('Erreur lors de la mise à jour');
            }

            alert('Élément mis à jour avec succès');
            this.closeModal();
            
            // Recharger les données
            await this.loadTabData(this.currentTab);
        } catch (error) {
            console.error('Error submitting edit:', error);
            alert('Erreur lors de la mise à jour: ' + error.message);
        } finally {
            const loader = document.getElementById('loader');
            if (loader) loader.style.display = 'none';
        }
    }

    showAdForm(item = null) {
        const modal = this.$id('formModal');
        const title = this.$id('formTitle');

        this.safe(title, el => {
            el.textContent = item ? 'Modifier l\'annonce' : 'Nouvelle annonce';
        });

        this.safe(modal, el => {
            el.style.display = 'block';
        });
    }

    closeModal() {
        const modal = this.$id('formModal');
        this.safe(modal, el => el.style.display = 'none');
    }
}

// Initialize admin interface when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    try {
        window.admin = new Admin();
    } catch (e) {
        console.error('Error initializing admin:', e);
    }
});
