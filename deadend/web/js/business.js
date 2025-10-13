// Business dashboard logic
// Handles company job postings and applications

document.addEventListener('DOMContentLoaded', async () => {
  // Check if user is a business user
  if (!Auth.isBusiness()) {
    alert('Accès réservé aux entreprises');
    window.location.href = 'index.html';
    return;
  }

  await Auth.updateUI();

  const user = Auth.getCurrentUser();
  const companyId = user.company_id;

  const companyContainer = document.getElementById('company-info');
  const companySpinner = document.getElementById('company-spinner');
  const jobPostingsList = document.getElementById('job-postings-list');
  const jobsSpinner = document.getElementById('jobs-spinner');
  const createAdBtn = document.getElementById('create-ad-btn');
  const createJobModal = document.getElementById('create-job-modal');
  const createJobForm = document.getElementById('create-job-form');
  const cancelJobBtn = document.getElementById('cancel-job-btn');

  let currentJobs = [];
  let currentJobId = null;

  // Load company info
  try {
    const company = await API.getCompany(companyId);
    if (companySpinner) companySpinner.style.display = 'none';
    companyContainer.innerHTML = `
      <div class="profile-row"><strong>Nom:</strong> ${escapeHtml(company.name)}</div>
      <div class="profile-row"><strong>Ville:</strong> ${escapeHtml(company.city || '')}</div>
      <div class="profile-row"><strong>Site web:</strong> ${company.website ? `<a href="${escapeHtml(company.website)}" target="_blank">${escapeHtml(company.website)}</a>` : 'Non renseigné'}</div>
    `;
  } catch (e) {
    if (companySpinner) companySpinner.style.display = 'none';
    companyContainer.innerHTML = `<p class="error">Impossible de charger les informations: ${escapeHtml(e.message)}</p>`;
  }

  // Load company job postings
  async function loadJobs() {
    try {
      const allAds = await API.getAds(1, 1000); // Get all ads
      currentJobs = allAds.ads.filter(ad => ad.company_id === companyId);
      
      if (jobsSpinner) jobsSpinner.style.display = 'none';
      
      if (currentJobs.length === 0) {
        jobPostingsList.innerHTML = '<p>Aucune offre d\'emploi publiée.</p>';
        return;
      }

      jobPostingsList.innerHTML = `
        <div class="list">
          ${currentJobs.map(renderJobPosting).join('')}
        </div>
      `;
    } catch (e) {
      if (jobsSpinner) jobsSpinner.style.display = 'none';
      jobPostingsList.innerHTML = `<p class="error">Impossible de charger les offres: ${escapeHtml(e.message)}</p>`;
    }
  }

  function renderJobPosting(job) {
    const createdAt = job.created_at ? new Date(job.created_at).toLocaleDateString('fr-FR') : '';
    return `
      <div class="list-item job-posting-item" data-job-id="${job.id}">
        <div class="list-main">
          <div class="list-title">${escapeHtml(job.title)}</div>
          <div class="list-sub">${escapeHtml(job.location)} • ${escapeHtml(job.working_time || '')}</div>
        </div>
        <div class="list-meta">
          <span class="muted">${createdAt}</span>
          <button class="btn btn-primary btn-sm view-job-btn" data-job-id="${job.id}">Voir les candidatures</button>
        </div>
      </div>
    `;
  }

  // View job details and applications
  document.addEventListener('click', async (e) => {
    if (e.target.classList.contains('view-job-btn')) {
      const jobId = e.target.getAttribute('data-job-id');
      await showJobApplications(jobId);
    } else if (e.target.classList.contains('view-cv-btn')) {
      const cvPath = e.target.getAttribute('data-cv-path');
      if (cvPath) {
        window.open(cvPath, '_blank');
      }
    }
  });

  async function showJobApplications(jobId) {
    currentJobId = jobId;
    const job = currentJobs.find(j => j.id === jobId);
    if (!job) return;

    document.getElementById('job-modal-title').textContent = job.title;
    document.getElementById('job-modal-content').innerHTML = `
      <div class="profile-row"><strong>Description:</strong> ${escapeHtml(job.short_desc)}</div>
      <div class="profile-row"><strong>Lieu:</strong> ${escapeHtml(job.location)}</div>
      <div class="profile-row"><strong>Salaire:</strong> ${job.wage ? `${job.wage.toLocaleString('fr-FR')} €` : 'Non spécifié'}</div>
    `;

    Modal.open('job-detail-modal');

    // Load applications for this job
    const appsSpinner = document.getElementById('job-apps-spinner');
    const appsList = document.getElementById('job-applications-list');
    
    if (appsSpinner) appsSpinner.style.display = 'block';

    try {
      const allApplications = await API.getApplications();
      const jobApplications = allApplications.filter(app => app.ad_id === jobId);

      if (appsSpinner) appsSpinner.style.display = 'none';

      if (jobApplications.length === 0) {
        appsList.innerHTML = '<p>Aucune candidature reçue pour cette offre.</p>';
        return;
      }

      appsList.innerHTML = `
        <div class="list">
          ${jobApplications.map(renderApplication).join('')}
        </div>
      `;
    } catch (e) {
      if (appsSpinner) appsSpinner.style.display = 'none';
      appsList.innerHTML = `<p class="error">Impossible de charger les candidatures: ${escapeHtml(e.message)}</p>`;
    }
  }

  function renderApplication(app) {
    const createdAt = app.created_at ? new Date(app.created_at).toLocaleString('fr-FR') : '';
    const statusColors = {
      'submitted': '#007bff',
      'reviewed': '#ffc107',
      'accepted': '#28a745',
      'rejected': '#dc3545'
    };
    const statusColor = statusColors[app.status] || '#666';
    const hasCv = app.cv_file_path && app.cv_file_path.trim() !== '';

    return `
      <div class="list-item application-item">
        <div class="list-main">
          <div class="list-title">${escapeHtml(app.applicant_name || 'Candidat')}</div>
          <div class="list-sub">${escapeHtml(app.applicant_email || '')}</div>
          <div class="list-sub" style="margin-top:0.5rem;font-style:italic;">"${escapeHtml(app.message || '')}"</div>
        </div>
        <div class="list-meta">
          <span class="tag" style="background:${statusColor};color:white;">${escapeHtml(app.status || '')}</span>
          <span class="muted">${createdAt}</span>
          ${hasCv ? `<button class="btn btn-secondary btn-sm view-cv-btn" data-cv-path="${escapeHtml(app.cv_file_path)}">Voir CV</button>` : ''}
        </div>
      </div>
    `;
  }

  // Create new job posting
  if (createAdBtn) {
    createAdBtn.addEventListener('click', () => {
      document.getElementById('create-job-title').textContent = 'Créer une offre d\'emploi';
      createJobForm.reset();
      Modal.open('create-job-modal');
    });
  }

  if (cancelJobBtn) {
    cancelJobBtn.addEventListener('click', () => {
      Modal.close('create-job-modal');
    });
  }

  if (createJobForm) {
    createJobForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const jobData = {
        company_id: companyId,
        title: document.getElementById('job-title').value,
        short_desc: document.getElementById('job-short-desc').value,
        full_desc: document.getElementById('job-full-desc').value,
        location: document.getElementById('job-location').value,
        wage: parseFloat(document.getElementById('job-wage').value) || null,
        working_time: document.getElementById('job-working-time').value,
        soft_skills: document.getElementById('job-soft-skills').value,
        hard_skills: document.getElementById('job-hard-skills').value
      };

      try {
        await API.createAd(jobData);
        alert('Offre d\'emploi créée avec succès!');
        Modal.close('create-job-modal');
        await loadJobs();
      } catch (err) {
        alert('Erreur lors de la création de l\'offre: ' + err.message);
      }
    });
  }

  // Modal close handlers
  document.querySelectorAll('.modal-close').forEach(btn => {
    btn.addEventListener('click', function() {
      const modalId = this.getAttribute('data-modal');
      Modal.close(modalId);
    });
  });

  document.querySelectorAll('.modal').forEach(modal => {
    modal.addEventListener('click', function(e) {
      if (e.target === this) {
        Modal.close(this.id);
      }
    });
  });

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = String(text == null ? '' : text);
    return div.innerHTML;
  }

  // Initial load
  await loadJobs();
});
