// Main JavaScript for DeadEnd job listings
// T-WEB-501 Piscine Epitech

class JobBoard {
    constructor() {
        this.currentPage = 1;
        this.jobsPerPage = 10;
        this.currentJobId = null;
        this.latestAds = [];
        this.userApplications = [];
        this.isLoading = false;
        this.init();
    }

    async init() {
        await Auth.updateUI();
        await this.loadUserApplications();
        this.setupEventListeners();
        await this.loadJobs();

        // Show cookie policy modal if not already accepted
        this.showCookieModal();
        this.setupCookieEventListeners();

        // Results mode via query param: show results full-page and hide big logo
        const params = new URLSearchParams(window.location.search);
        if (params.get('results') === '1') {
            const heroLogo = document.querySelector('.home-logo');
            if (heroLogo) heroLogo.style.display = 'none';
            const hero = document.getElementById('home-hero');
            if (hero) hero.classList.add('results-mode');
            document.getElementById('search-input')?.focus();
        }

        // Hide results if no search term is present
        const initialInput = document.getElementById('search-input');
        if (initialInput && !initialInput.value.trim()) {
            this.toggleListingsVisibility(false);
            const jobs = document.getElementById('jobs-container');
            const pagination = document.getElementById('pagination-container');
            if (jobs) jobs.innerHTML = '';
            if (pagination) pagination.innerHTML = '';
            const tagCont = document.getElementById('suggested-tags');
            if (tagCont) tagCont.style.display = 'none';

            // Show the "I'm feeling unlucky" button initially
            const unluckyBtn = document.getElementById('unlucky-btn');
            if (unluckyBtn) {
                unluckyBtn.style.display = 'inline-block';
            }
        }

        // Search input listener
        const searchInput = document.getElementById('search-input');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                const term = e.target.value.trim().toLowerCase();
                this.currentSearchTerm = term;

                // Show/hide the "I'm feeling unlucky" button
                const unluckyBtn = document.getElementById('unlucky-btn');
                if (unluckyBtn) {
                    // Only show button if we have ads loaded OR if we're loading ads
                    unluckyBtn.style.display = (!term && (this.latestAds.length > 0 || this.isLoading)) ? 'inline-block' : 'none';
                }

                if (!term) {
                    this.toggleListingsVisibility(false);
                    const jobs = document.getElementById('jobs-container');
                    const pagination = document.getElementById('pagination-container');
                    if (jobs) jobs.innerHTML = '';
                    if (pagination) pagination.innerHTML = '';
                    const tagCont = document.getElementById('suggested-tags');
                    if (tagCont) tagCont.style.display = 'none';
                    return;
                }

                // Derive suggestions from the currently matching results
                // so tags feel relevant to what the user is seeing

                const filtered = this.latestAds.filter((job) => {
                    const haystack = [
                        job.title,
                        job.company_name,
                        job.company_city,
                        job.location,
                        job.short_desc,
                        job.soft_skills,
                        job.hard_skills
                    ].filter(Boolean).map((t) => this.normalizeForSearch(String(t))).join(' ');
                    return haystack.includes(this.normalizeForSearch(term));
                });

                this.currentFilteredAds = filtered;

                // Render filtered results without pagination (client-side)
                this.renderJobs(filtered);
                this.renderPagination({ page: 1, pages: 1 });
                this.toggleListingsVisibility(true);

                // Update suggestions under the search input using filtered set
                this.renderSuggestedTags(true);
            });
            // Keep listings visible at all times
            searchInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    const heroLogo = document.querySelector('.home-logo');
                    if (heroLogo) heroLogo.style.display = 'none';
                    const hero = document.getElementById('home-hero');
                    if (hero) hero.classList.add('results-mode');
                    // Ensure current filter applied
                    searchInput.dispatchEvent(new Event('input'));
                }
            });
        }
    }

    setupEventListeners() {
        // Hamburger menu toggle
        const hamburgerBtn = document.getElementById('hamburger-btn');
        const navMenu = document.getElementById('nav-menu');

        if (hamburgerBtn && navMenu) {
            hamburgerBtn.addEventListener('click', () => {
                navMenu.classList.toggle('active');
                hamburgerBtn.classList.toggle('active');
            });
        }

        // Close menu when clicking outside
        document.addEventListener('click', (e) => {
            if (navMenu && navMenu.classList.contains('active')) {
                if (!navMenu.contains(e.target) && !hamburgerBtn.contains(e.target)) {
                    navMenu.classList.remove('active');
                    hamburgerBtn.classList.remove('active');
                }
            }
        });

        // Close menu when clicking on a menu item (for mobile UX)
        if (navMenu) {
            navMenu.addEventListener('click', (e) => {
                if (e.target.tagName === 'A' || e.target.tagName === 'BUTTON') {
                    navMenu.classList.remove('active');
                    hamburgerBtn.classList.remove('active');
                }
            });
        }

        // I'm feeling unlucky button
        document.addEventListener('click', (e) => {
            if (e.target.id === 'unlucky-btn') {
                e.preventDefault();
                this.redirectToRandomAd();
            }
        });

        // Job details
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('learn-more-btn')) {
                e.preventDefault();
                const jobId = e.target.dataset.jobId;
                this.showJobDetails(jobId);
            }
        });

        // Close job details
        const closeDetails = document.getElementById('close-details');
        if (closeDetails) {
            closeDetails.addEventListener('click', () => {
                this.hideJobDetails();
            });
        }

        // Apply button
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('apply-btn')) {
                e.preventDefault();
                this.currentJobId = e.target.dataset.jobId;
                this.showApplyForm();
            }
        });

        // Card click opens details
        document.addEventListener('click', (e) => {
            const applyClick = e.target.closest && e.target.closest('.apply-btn');
            const learnMoreClick = e.target.closest && e.target.closest('.learn-more-btn');
            if (applyClick || learnMoreClick) return; // buttons have own handlers

            const card = e.target.closest && e.target.closest('.job-card[data-job-id]');
            if (card) {
                const jobId = card.getAttribute('data-job-id');
                if (jobId) {
                    e.preventDefault();
                    this.showJobDetails(jobId);
                }
            }
        });

        // Apply form
        const applyForm = document.getElementById('apply-form');
        if (applyForm) {
            applyForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.submitApplication();
            });
        }

        // Cancel apply
        const cancelApply = document.getElementById('cancel-apply');
        if (cancelApply) {
            cancelApply.addEventListener('click', () => {
                this.hideApplyForm();
            });
        }

        // Close modals on outside click
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('apply-form-container')) {
                this.hideApplyForm();
            }
        });

        // Close job details when clicking outside the dialog (on overlay)
        document.addEventListener('click', (e) => {
            if (e.target && e.target.id === 'job-details-panel') {
                this.hideJobDetails();
            }
        });
    }

    async loadUserApplications() {
        // Load user's applications if logged in
        if (Auth.isLoggedIn()) {
            try {
                this.userApplications = await API.getApplications();
            } catch (error) {
                console.error('Error loading user applications:', error);
                this.userApplications = [];
            }
        } else {
            this.userApplications = [];
        }
    }

    hasApplied(jobId) {
        return this.userApplications.some(app => app.ad_id === jobId);
    }

    async redirectToRandomAd() {
        try {
            if (this.latestAds && this.latestAds.length > 0) {
                // Pick a random ad from the loaded ads
                const randomIndex = Math.floor(Math.random() * this.latestAds.length);
                const randomAd = this.latestAds[randomIndex];

                console.log('Redirecting to random ad:', randomAd);

                // Store the random ad in sessionStorage and redirect to a simple job details view
                sessionStorage.setItem('randomJob', JSON.stringify(randomAd));
                window.location.href = 'random-job.html';

            } else {
                // If no ads are loaded, try to load some first
                console.log('No ads loaded, loading jobs first...');
                await this.loadJobs();

                if (this.latestAds && this.latestAds.length > 0) {
                    const randomIndex = Math.floor(Math.random() * this.latestAds.length);
                    const randomAd = this.latestAds[randomIndex];

                    console.log('Loaded ads, redirecting to random ad:', randomAd);
                    sessionStorage.setItem('randomJob', JSON.stringify(randomAd));
                    window.location.href = 'random-job.html';
                } else {
                    console.log('No ads available after loading');
                    alert("Aucune offre disponible pour le moment.");
                }
            }
        } catch (error) {
            console.error('Error redirecting to random ad:', error);
            alert("Erreur lors de la redirection vers une offre aléatoire.");
        }
    }

    renderJobs(jobs) {
        const container = document.getElementById('jobs-container');

        if (jobs.length === 0) {
            container.innerHTML = '<p class="no-jobs">Aucune offre d\'emploi disponible pour le moment.</p>';
            return;
        }

        container.innerHTML = jobs.map(job => {
            const alreadyApplied = this.hasApplied(job.id);
            return `
                <div class="job-card" data-job-id="${job.id}">
                    <div class="job-header">
                        <div>
                            <h3 class="job-title">${this.maybeHighlight(job.title)}</h3>
                            <div class="job-company">${this.maybeHighlight(job.company_name)} - ${this.maybeHighlight(job.company_city)}</div>
                        </div>
                        <div class="job-location">${this.maybeHighlight(job.location)}</div>
                    </div>
                    <div class="job-desc">${this.maybeHighlight(job.short_desc)}</div>
                    ${this.renderTags(job)}
                    <div class="job-footer">
                        <div class="job-wage">
                            ${job.wage ? `${job.wage.toLocaleString('fr-FR')} €` : 'Salaire non spécifié'}
                        </div>
                        <div>
                            <button class="btn btn-primary learn-more-btn" data-job-id="${job.id}">
                                En savoir plus
                            </button>
                            ${alreadyApplied ? 
                                `<span class="btn btn-disabled" style="background:#ccc;cursor:not-allowed;">Déjà postulé</span>` :
                                `<button class="btn btn-secondary apply-btn" data-job-id="${job.id}">Postuler</button>`
                            }
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    renderPagination(pagination) {
        const container = document.getElementById('pagination-container');

        if (pagination.pages <= 1) {
            container.innerHTML = '';
            return;
        }

        let paginationHtml = '';

        // Previous button
        if (pagination.page > 1) {
            paginationHtml += `<a href="#" class="pagination-btn" data-page="${pagination.page - 1}">Précédent</a>`;
        }

        // Page numbers
        for (let i = 1; i <= pagination.pages; i++) {
            if (i === pagination.page) {
                paginationHtml += `<span class="pagination-btn active">${i}</span>`;
            } else if (i <= 3 || i >= pagination.pages - 2 || Math.abs(i - pagination.page) <= 1) {
                paginationHtml += `<a href="#" class="pagination-btn" data-page="${i}">${i}</a>`;
            } else if (paginationHtml.includes('...')) {
                // Already added ellipsis
            } else {
                paginationHtml += '<span class="pagination-btn">...</span>';
            }
        }

        // Next button
        if (pagination.page < pagination.pages) {
            paginationHtml += `<a href="#" class="pagination-btn" data-page="${pagination.page + 1}">Suivant</a>`;
        }

        container.innerHTML = paginationHtml;
    }

    async loadJobs() {
        try {
            this.isLoading = true;
            this.showLoadingSpinner();

            const response = await API.getAds(this.currentPage, this.jobsPerPage);
            const { ads, pagination } = response;

            this.latestAds = ads;
            this.latestPagination = pagination;
            this.renderJobs(ads);
            this.renderPagination(pagination);
            this.renderSuggestedTags(false);

            this.hideLoadingSpinner();
        } catch (error) {
            console.error('Error loading jobs:', error);
            this.showError('Erreur lors du chargement des offres');
            this.hideLoadingSpinner();
        } finally {
            this.isLoading = false;
        }
    }

    renderJobDetails(job) {
        const container = document.getElementById('job-details-content');
        const alreadyApplied = this.hasApplied(job.id);

        container.innerHTML = `
            <h2 class="job-details-title">${this.maybeHighlight(job.title)}</h2>
            <div class="job-details-company">
                <strong>${this.maybeHighlight(job.company_name)}</strong> - ${this.maybeHighlight(job.company_city)}
                ${job.company_website ? `<br><a href="${this.escapeHtml(job.company_website)}" target="_blank">${this.escapeHtml(job.company_website)}</a>` : ''}
            </div>
            ${this.renderTags(job)}

            <div class="job-details-section">
                <h3>Description du poste</h3>
                <div class="job-details-desc">${this.maybeHighlight(job.full_desc)}</div>
            </div>

            <div class="job-details-section">
                <h3>Informations</h3>
                <p><strong>Lieu:</strong> ${this.escapeHtml(job.location)}</p>
                <p><strong>Temps de travail:</strong> ${this.escapeHtml(job.working_time)}</p>
                ${job.wage ? `<p><strong>Salaire:</strong> ${job.wage.toLocaleString('fr-FR')} €</p>` : ''}
            </div>

            <div class="job-details-section">
                ${alreadyApplied ? 
                    `<div class="btn btn-disabled" style="background:#ccc;cursor:not-allowed;display:inline-block;padding:0.75rem 1.5rem;">Vous avez déjà postulé à cette offre</div>` :
                    `<button class="btn btn-primary apply-btn" data-job-id="${job.id}">Postuler à cette offre</button>`
                }
            </div>
        `;

        this.hideDetailsSpinner();
    }

    hideJobDetails() {
        const panel = document.getElementById('job-details-panel');
        panel.classList.remove('open');
    }

    showApplyForm() {
        const user = Auth.getCurrentUser();
        if (!user) {
            alert('Vous devez être connecté pour postuler');
            window.location.href = 'login.html';
            return;
        }

        // Pre-fill form if user is logged in
        if (user) {
            document.getElementById('applicant-name').value = user.full_name || '';
            document.getElementById('applicant-email').value = user.email || '';
            document.getElementById('applicant-phone').value = user.phone || '';
        }

        document.getElementById('apply-form-container').style.display = 'flex';
    }

    hideApplyForm() {
        document.getElementById('apply-form-container').style.display = 'none';
        document.getElementById('apply-form').reset();
        this.currentJobId = null;
    }

    async submitApplication() {
        const user = Auth.getCurrentUser();
        if (!user) {
            alert('Vous devez être connecté pour postuler');
            return;
        }

        const message = document.getElementById('application-message').value;

        try {
            await API.createApplication({
                ad_id: this.currentJobId,
                message: message
            });

            alert('Votre candidature a été envoyée avec succès!');
            this.hideApplyForm();
            
            // Reload applications to update UI
            await this.loadUserApplications();
            
            // Re-render jobs to update button states
            this.renderJobs(this.latestAds);
            
            // Close job details panel if open
            this.hideJobDetails();
        } catch (error) {
            console.error('Error submitting application:', error);
            alert('Erreur lors de l\'envoi de la candidature: ' + error.message);
        }
    }

    showLoadingSpinner() {
        const spinner = document.getElementById('loading-spinner');
        if (spinner) spinner.style.display = 'block';
    }

    hideLoadingSpinner() {
        const spinner = document.getElementById('loading-spinner');
        if (spinner) spinner.style.display = 'none';
    }

    showDetailsSpinner() {
        const spinner = document.getElementById('details-spinner');
        if (spinner) spinner.style.display = 'block';
    }

    hideDetailsSpinner() {
        const spinner = document.getElementById('details-spinner');
        if (spinner) spinner.style.display = 'none';
    }

    showError(message) {
        const container = document.getElementById('jobs-container');
        container.innerHTML = `<p class="error">${message}</p>`;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    renderTags(job) {
        const soft = (job.soft_skills || '').split(',').map(s => s.trim()).filter(Boolean);
        const hard = (job.hard_skills || '').split(',').map(s => s.trim()).filter(Boolean);
        if (soft.length === 0 && hard.length === 0) return '';
        const softHtml = soft.map(tag => `<span class="tag tag-soft">${this.maybeHighlight(tag)}</span>`).join('');
        const hardHtml = hard.map(tag => `<span class="tag tag-hard">${this.maybeHighlight(tag)}</span>`).join('');
        return `<div class="tags">${softHtml}${hardHtml}</div>`;
    }

    renderSuggestedTags(show) {
        const searchWrap = document.querySelector('.home-search');
        if (!searchWrap) return;
        let container = document.getElementById('suggested-tags');
        if (!container) {
            container = document.createElement('div');
            container.id = 'suggested-tags';
            container.className = 'tags';
            container.style.marginTop = '0.5rem';
            searchWrap.appendChild(container);
        }
        if (show === false) {
            container.style.display = 'none';
            return;
        }
        container.style.display = 'flex';

        // Build relevant tags from current ads' soft/hard skills and fused keywords
        const countMap = new Map();
        const addTag = (t) => {
            const key = this.normalizeForSearch(t);
            if (!key || key.length < 2) return;
            countMap.set(key, (countMap.get(key) || 0) + 1);
        };
        const source = (this.currentFilteredAds && this.currentFilteredAds.length ? this.currentFilteredAds : this.latestAds) || [];
        source.forEach((ad) => {
            const soft = (ad.soft_skills || '').split(',').map(s => s.trim()).filter(Boolean);
            const hard = (ad.hard_skills || '').split(',').map(s => s.trim()).filter(Boolean);
            soft.forEach(addTag);
            hard.forEach(addTag);
            // Also index title keywords (first two words)
            const title = this.normalizeForSearch(String(ad.title || ''));
            // Fuse common bigrams
            const fused = title
                .replace(/\bfull\s+stack\b/g, 'full stack')
                .replace(/\bfront\s+end\b/g, 'front end')
                .replace(/\bback\s+end\b/g, 'back end')
                .replace(/\bdata\s+science\b/g, 'data science');
            fused.split(/\s+/).slice(0, 5).forEach(addTag);
            // Add whole fused bigrams explicitly if present
            ['full stack','front end','back end','data science'].forEach((k)=>{
                if (fused.includes(k)) addTag(k);
            });
        });

        let tags = Array.from(countMap.entries())
            .sort((a, b) => b[1] - a[1])
            .map(([k]) => k)
            .slice(0, 12);

        // Filter tags by current token being typed
        const input = document.getElementById('search-input');
        const tokenInfo = this.getCurrentTokenInfo(input);
        const frag = this.normalizeForSearch(tokenInfo.token || '');
        if (frag) {
            tags = tags.filter(t => this.normalizeForSearch(t).includes(frag));
        }

        // Do not suggest tags that are already present in the input
        const normalizedInputAll = this.normalizeForSearch(input ? input.value : '');
        tags = tags.filter(t => !normalizedInputAll.includes(this.normalizeForSearch(t)));
        tags = tags.slice(0, 12);

        if (tags.length === 0) {
            tags = ['remote', 'junior', 'senior', 'react', 'node', 'python', 'data', 'design', 'marketing', 'product'];
        }

        container.innerHTML = tags.map(t => `<button type=\"button\" class=\"tag tag-soft tag-chip\" data-tag=\"${t}\">${t}</button>`).join('');

        container.onclick = (e) => {
            const btn = e.target.closest && e.target.closest('.tag-chip');
            if (!btn) return;
            const value = btn.getAttribute('data-tag');
            const input = document.getElementById('search-input');
            if (!input) return;
            // Replace the current token with the selected tag
            this.replaceCurrentToken(input, value);
            input.dispatchEvent(new Event('input'));
            input.focus();
        };
    }

    getCurrentTokenInfo(input) {
        if (!input) return { start: 0, end: 0, token: '' };
        const value = input.value;
        const caret = typeof input.selectionStart === 'number' ? input.selectionStart : value.length;
        // Find token boundaries around caret
        let start = caret;
        while (start > 0 && !/\s/.test(value[start - 1])) start--;
        let end = caret;
        while (end < value.length && !/\s/.test(value[end])) end++;
        const token = value.slice(start, end);
        return { start, end, token };
    }

    replaceCurrentToken(input, replacement) {
        const value = input.value;
        const caret = typeof input.selectionStart === 'number' ? input.selectionStart : value.length;
        const { start, end } = this.getCurrentTokenInfo(input);
        const before = value.slice(0, start);
        const after = value.slice(end);
        // Ensure single space separation
        const left = before.replace(/\s+$/, ' ');
        const right = after.replace(/^\s+/, ' ');
        let next = (left + replacement + right).trimStart();
        input.value = next;
        // Set caret to end of inserted replacement
        const newPos = (left + replacement).length;
        input.setSelectionRange(newPos, newPos);
    }

    maybeHighlight(text) {
        if (text == null) return '';
        const raw = String(text);
        const safe = this.escapeHtml(raw);
        const term = (this.currentSearchTerm || '').trim();
        if (!term) return safe;
        try {
            const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
            const escaped = norm(term).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const re = new RegExp(escaped, 'gi');
            const normalizedSafe = norm(safe);
            let result = '';
            let lastIndex = 0;
            let match;
            while ((match = re.exec(normalizedSafe)) !== null) {
                const start = match.index;
                const end = start + match[0].length;
                result += safe.slice(lastIndex, start) + `<mark class=\"hl\">` + safe.slice(start, end) + `</mark>`;
                lastIndex = end;
            }
            if (lastIndex === 0) return safe;
            result += safe.slice(lastIndex);
            return result;
        } catch (e) {
            return safe;
        }
    }

    normalizeForSearch(s) {
        return s
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase();
    }

    toggleListingsVisibility(show) {
        const jobs = document.getElementById('jobs-container');
        const pagination = document.getElementById('pagination-container');
        const hero = document.getElementById('home-hero');
        if (jobs) jobs.style.display = show ? '' : 'none';
        if (pagination) pagination.style.display = show ? '' : 'none';
        if (hero) hero.style.paddingBottom = show ? '1rem' : '6rem';
    }

    showCookieModal() {
        // Check if user has already accepted cookies
        const cookieAccepted = localStorage.getItem('cookiesAccepted');

        if (!cookieAccepted) {
            // Show cookie modal after a short delay
            setTimeout(() => {
                Modal.open('cookie-modal');
            }, 1000);
        }
    }

    setupCookieEventListeners() {
        // Accept cookies button
        const acceptBtn = document.getElementById('accept-cookies');
        if (acceptBtn) {
            acceptBtn.addEventListener('click', () => {
                localStorage.setItem('cookiesAccepted', 'true');
                Modal.close('cookie-modal');
            });
        }

        // Decline cookies button - moves on hover
        const declineBtn = document.getElementById('decline-cookies');
        if (declineBtn) {
            declineBtn.addEventListener('mouseenter', () => {
                // Random position change on hover
                declineBtn.style.setProperty('--random', Math.random());
                declineBtn.style.setProperty('--random2', Math.random());
            });
            
            declineBtn.addEventListener('click', () => {
                // Still close if they somehow manage to click it
                Modal.close('cookie-modal');
            });
        }

        // Auto-close after 30 seconds
        setTimeout(() => {
            Modal.close('cookie-modal');
        }, 30000);
    }
}
// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    new JobBoard();
});
