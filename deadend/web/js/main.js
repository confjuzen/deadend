// Main JavaScript for DeadEnd job listings
// T-WEB-501 Piscine Epitech

class JobBoard {
    constructor() {
        this.currentPage = 1;
        this.jobsPerPage = 10;
        this._currentJobId = null;
        this.latestAds = [];
        this.userApplications = [];
        this.isLoading = false;
        console.log('JobBoard constructor initialized, currentJobId:', this.currentJobId);
        this.init();
    }

    set currentJobId(value) {
        console.log('currentJobId changing from:', this._currentJobId, 'to:', value);
        this._currentJobId = value;
    }

    get currentJobId() {
        return this._currentJobId;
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

        // Apply button - general handler for all apply buttons
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('apply-btn')) {
                e.preventDefault();
                console.log('🎯 Apply button clicked!');
                console.log('Button element:', e.target);
                console.log('Button dataset:', e.target.dataset);
                console.log('Job ID from button:', e.target.dataset.jobId);

                if (e.target.dataset.jobId) {
                    console.log('✅ Setting currentJobId to:', e.target.dataset.jobId);
                    this.currentJobId = e.target.dataset.jobId;
                    console.log('✅ currentJobId is now:', this.currentJobId);
                } else {
                    console.error('❌ No jobId found on button!');
                }

                console.log('🔄 Calling showApplyForm()');
                this.showApplyForm();
            }
        });

        // Card click opens details
        document.addEventListener('click', (e) => {
            // Don't handle card clicks if clicking on apply/learn-more buttons (they have their own handlers)
            const applyClick = e.target.closest && e.target.closest('.apply-btn');
            const learnMoreClick = e.target.closest && e.target.closest('.learn-more-btn');
            if (applyClick || learnMoreClick) return;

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
            const panel = document.getElementById('job-details-panel');
            const content = document.getElementById('job-details-content');

            if (panel && panel.classList.contains('open')) {
                // Close if clicking on the overlay (but not on the content)
                if (e.target === panel || (content && !content.contains(e.target) && e.target !== content)) {
                    this.hideJobDetails();
                }
            }
        });
    }

    // Debug method to log current state
    logCurrentState() {
        console.log('🔍 Current JobBoard state:');
        console.log('  - currentJobId:', this.currentJobId);
        console.log('  - latestAds length:', this.latestAds.length);
        console.log('  - userApplications length:', this.userApplications.length);
        console.log('  - isLoading:', this.isLoading);
    }

    async loadUserApplications() {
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

    async showJobDetails(jobId) {
        try {
            this.showDetailsSpinner();
            console.log('showJobDetails called with jobId:', jobId);

            // Get the specific job details
            const job = await API.getAd(jobId);
            console.log('Retrieved job:', job);

            // Set current job ID for application form
            this.currentJobId = jobId;
            console.log('Set currentJobId to:', this.currentJobId);

            // Show the job details panel
            const panel = document.getElementById('job-details-panel');
            panel.classList.add('open');

            // Add event listener for apply button in job details
            const applyBtn = panel.querySelector('.apply-btn');
            if (applyBtn) {
                applyBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    console.log('Apply button in job details clicked via direct listener, jobId:', e.target.dataset.jobId);
                    this.currentJobId = e.target.dataset.jobId;
                    console.log('Set currentJobId to:', this.currentJobId);
                    this.showApplyForm();
                });
            }

            // Render the job details
            this.renderJobDetails(job);

        } catch (error) {
            console.error('Error loading job details:', error);
            alert('Erreur lors du chargement des détails de l\'offre: ' + error.message);
            this.hideDetailsSpinner();
        }
    }

    hideJobDetails() {
        const panel = document.getElementById('job-details-panel');
        if (panel) {
            panel.classList.remove('open');
        }
        // Don't clear currentJobId here - it should persist for the current application process
        console.log('hideJobDetails called - keeping currentJobId:', this.currentJobId);
    }

    async showApplyForm() {
        const user = Auth.getCurrentUser();
        if (!user) {
            // Show options: login or apply without account
            this.showApplyOptions();
            return;
        }

        console.log('showApplyForm called, currentJobId:', this.currentJobId);

        // Pre-fill form if user is logged in
        if (user) {
            document.getElementById('applicant-name').value = user.full_name || '';
            document.getElementById('applicant-email').value = user.email || '';
            document.getElementById('applicant-phone').value = user.phone || '';
        }

        // Load user profile to check for existing CV
        try {
            const profile = await API.getProfile();
            this.renderExistingCV(profile.cv_url);
        } catch (error) {
            console.error('Error loading profile:', error);
            // Continue without CV info if profile loading fails
            this.renderExistingCV(null);
        }

        document.getElementById('apply-form-container').style.display = 'flex';
    }

    showApplyOptions() {
        // Create a modal to show options: login or apply without account
        const existingModal = document.getElementById('apply-options-modal');
        if (existingModal) {
            existingModal.remove();
        }

        const modal = document.createElement('div');
        modal.id = 'apply-options-modal';
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content">
                <span class="modal-close" data-modal="apply-options-modal">&times;</span>
                <h2>Postuler à cette offre</h2>
                <p>Pour postuler à cette offre, vous avez deux options :</p>
                <div class="apply-options">
                    <button class="btn btn-primary" id="login-to-apply">
                        Se connecter
                        <small>Vos informations seront sauvegardées</small>
                    </button>
                    <button class="btn btn-secondary" id="apply-without-account">
                        Postuler sans compte
                    </button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Add event listeners
        const closeBtn = modal.querySelector('.modal-close');
        closeBtn.addEventListener('click', () => {
            modal.remove();
        });

        const loginBtn = modal.querySelector('#login-to-apply');
        loginBtn.addEventListener('click', () => {
            modal.remove();
            // Mark that user was trying to apply
            sessionStorage.setItem('pendingJobApplication', 'true');
            Modal.open('login-modal');
        });

        const applyWithoutBtn = modal.querySelector('#apply-without-account');
        applyWithoutBtn.addEventListener('click', () => {
            modal.remove();
            this.showApplyFormWithoutAccount();
        });

        // Close on outside click
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }

    showApplyFormWithoutAccount() {
        console.log('showApplyFormWithoutAccount called, currentJobId:', this.currentJobId);

        // Clear form fields since user is not logged in
        document.getElementById('applicant-name').value = '';
        document.getElementById('applicant-email').value = '';
        document.getElementById('applicant-phone').value = '';
        document.getElementById('application-message').value = '';

        // For users without account, always show CV upload section
        this.renderExistingCV(null);

        // Mark the form as "without account" mode
        const form = document.getElementById('apply-form');
        form.dataset.withoutAccount = 'true';

        document.getElementById('apply-form-container').style.display = 'flex';
    }

    renderExistingCV(cvUrl) {
        const cvSection = document.getElementById('cv-section');
        const cvUploadSection = document.getElementById('cv-upload-section');
        if (!cvSection || !cvUploadSection) return;

        if (!cvUrl) {
            cvSection.innerHTML = `
                <p>Aucun CV enregistré dans votre profil.</p>
                <p>Vous pouvez en télécharger un ci-dessous pour cette candidature.</p>
            `;
            cvUploadSection.style.display = 'block';
            return;
        }

        const absolute = cvUrl.startsWith('http') ? cvUrl : `${location.origin}${cvUrl}`;
        const fileName = cvUrl.split('/').pop();
        cvSection.innerHTML = `
            <div class="cv-existing">
                <p><strong>CV actuel dans votre profil:</strong> <a href="${absolute}" target="_blank" rel="noopener">${this.escapeHtml(fileName)}</a></p>
                <div class="cv-options">
                    <label class="cv-option">
                        <input type="radio" name="cv-choice" value="existing" checked>
                        <span>Utiliser mon CV existant</span>
                    </label>
                    <label class="cv-option">
                        <input type="radio" name="cv-choice" value="new">
                        <span>Télécharger un nouveau CV pour cette candidature</span>
                    </label>
                </div>
            </div>
        `;

        // Show upload section initially (for new CV option)
        cvUploadSection.style.display = 'none';

        // Add event listeners for CV choice
        const existingRadio = cvSection.querySelector('input[value="existing"]');
        const newRadio = cvSection.querySelector('input[value="new"]');

        if (existingRadio && newRadio) {
            existingRadio.addEventListener('change', () => {
                if (existingRadio.checked) {
                    cvUploadSection.style.display = 'none';
                }
            });

            newRadio.addEventListener('change', () => {
                if (newRadio.checked) {
                    cvUploadSection.style.display = 'block';
                }
            });
        }
    }

    hideApplyForm() {
        console.log('hideApplyForm called, currentJobId before:', this.currentJobId);
        document.getElementById('apply-form-container').style.display = 'none';
        document.getElementById('apply-form').reset();
        document.getElementById('cv-upload').value = ''; // Clear file input
        
        // Clear the "without account" flag
        const form = document.getElementById('apply-form');
        delete form.dataset.withoutAccount;
        
        // Don't clear currentJobId - it should persist for the current job being applied to
        console.log('hideApplyForm kept currentJobId:', this.currentJobId);
    }

    async submitApplication() {
        console.log('🚀 submitApplication called');
        const user = Auth.getCurrentUser();
        const form = document.getElementById('apply-form');
        const isWithoutAccount = form.dataset.withoutAccount === 'true';
        
        if (!user && !isWithoutAccount) {
            alert('Vous devez être connecté pour postuler');
            return;
        }

        if (user) {
            console.log('👤 User is logged in:', user.email);
        } else {
            console.log('👤 Applying without account');
        }

        const message = document.getElementById('application-message').value;
        const cvChoice = document.querySelector('input[name="cv-choice"]:checked');
        const cvFile = document.getElementById('cv-upload').files[0];

        // Debug logging
        console.log('📋 Form state:');
        console.log('  - Message:', message ? 'has content' : 'empty');
        console.log('  - CV Choice:', cvChoice ? cvChoice.value : 'none');
        console.log('  - CV File:', cvFile ? 'selected' : 'none');

        console.log('🔍 Current job ID:', this.currentJobId);
        console.log('🔍 Current job ID type:', typeof this.currentJobId);
        console.log('🔍 Current job ID length:', this.currentJobId ? this.currentJobId.length : 'N/A');

        if (!this.currentJobId) {
            console.log('❌ currentJobId is null/undefined!');
            this.logCurrentState();
            // Try to get job ID from other sources as fallback
            console.log('🔄 Trying to find job ID from other sources...');
            // Check if we're in a job details context
            const jobDetailsPanel = document.getElementById('job-details-panel');
            if (jobDetailsPanel && jobDetailsPanel.classList.contains('open')) {
                const applyBtn = jobDetailsPanel.querySelector('.apply-btn');
                if (applyBtn && applyBtn.dataset.jobId) {
                    console.log('✅ Found job ID from job details apply button:', applyBtn.dataset.jobId);
                    this.currentJobId = applyBtn.dataset.jobId;
                }
            }

            // Also check if there are any apply buttons in the DOM with job IDs
            const allApplyButtons = document.querySelectorAll('.apply-btn');
            console.log('🔍 Found', allApplyButtons.length, 'apply buttons in DOM');
            allApplyButtons.forEach((btn, index) => {
                console.log(`  Button ${index}:`, btn.dataset.jobId);
            });
        }

        if (!this.currentJobId) {
            console.log('❌ Still no currentJobId found!');
            alert('Erreur: Aucun ID d\'offre trouvé. Veuillez réessayer.');
            return;
        }

        console.log('✅ Proceeding with currentJobId:', this.currentJobId);

        // For applications without account, validate required fields
        if (isWithoutAccount) {
            const name = document.getElementById('applicant-name').value.trim();
            const email = document.getElementById('applicant-email').value.trim();
            
            if (!name || !email) {
                alert('Veuillez remplir au minimum votre nom et votre email');
                return;
            }
            
            // Validate email format
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                alert('Veuillez saisir un email valide');
                return;
            }
            
            // For applications without account, CV is required
            if (!cvFile) {
                alert('Un CV est requis pour postuler sans compte');
                return;
            }
        }

        // Determine CV handling
        let useExistingCV = false;
        if (cvChoice) {
            useExistingCV = cvChoice.value === 'existing';
        }

        // If user chose to upload new CV, validate the file
        if (!useExistingCV && cvFile) {
            // Validate file size (5MB limit)
            if (cvFile.size > 5 * 1024 * 1024) {
                alert('Le fichier CV ne doit pas dépasser 5MB');
                return;
            }

            // Validate file type
            const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
            if (!allowedTypes.includes(cvFile.type)) {
                alert('Seuls les fichiers PDF, DOC et DOCX sont acceptés pour le CV');
                return;
            }
        }

        // If user chose new CV but didn't select a file (only for logged in users)
        if (!isWithoutAccount && !useExistingCV && !cvFile) {
            alert('Veuillez sélectionner un fichier CV ou choisir d\'utiliser votre CV existant');
            return;
        }

        try {
            // Create FormData for file upload
            const formData = new FormData();
            formData.append('ad_id', this.currentJobId);
            formData.append('message', message);
            console.log('Sending application for ad_id:', this.currentJobId);

            // Add applicant information for applications without account
            if (isWithoutAccount) {
                formData.append('applicant_name', document.getElementById('applicant-name').value);
                formData.append('applicant_email', document.getElementById('applicant-email').value);
                formData.append('applicant_phone', document.getElementById('applicant-phone').value);
                formData.append('without_account', 'true');
            }

            if (useExistingCV && !isWithoutAccount) {
                // Use existing CV - only for logged in users
                formData.append('use_existing_cv', 'true');
            } else if (cvFile) {
                formData.append('cv', cvFile);
            }

            // Use different API endpoint for applications without account
            if (isWithoutAccount) {
                await API.createApplicationWithoutAccount(formData);
            } else {
                await API.createApplication(formData);
            }

            alert('Votre candidature a été envoyée avec succès!');
            this.hideApplyForm();

            // Reload applications to update UI (only for logged in users)
            if (!isWithoutAccount) {
                await this.loadUserApplications();
                // Re-render jobs to update button states
                this.renderJobs(this.latestAds);
            }

            // Don't close job details panel here - let user close it manually if they want
            // this.hideJobDetails();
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
    window.jobBoard = new JobBoard();
});
