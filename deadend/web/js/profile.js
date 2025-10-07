// Profile page logic: load user info, show CV, upload new CV, and list applications
// Depends on API, Auth

document.addEventListener('DOMContentLoaded', async () => {
  const authed = await Auth.requireAuth();
  if (!authed) return;
  await Auth.updateUI();

  const profileContainer = document.getElementById('profile-info');
  const profileSpinner = document.getElementById('profile-spinner');
  const cvCurrent = document.getElementById('cv-current');
  const cvForm = document.getElementById('cv-form');
  const cvFile = document.getElementById('cv-file');
  const appsList = document.getElementById('applications-list');
  const appsSpinner = document.getElementById('apps-spinner');

  // Load profile
  try {
    const profile = await API.getProfile();
    if (profileSpinner) profileSpinner.style.display = 'none';
    profileContainer.innerHTML = `
      <div class="profile-row"><strong>Nom:</strong> ${escapeHtml(profile.full_name || '')}</div>
      <div class="profile-row"><strong>Email:</strong> ${escapeHtml(profile.email || '')}</div>
      <div class="profile-row"><strong>Téléphone:</strong> ${escapeHtml(profile.phone || '')}</div>
    `;

    renderCV(profile.cv_url);
  } catch (e) {
    if (profileSpinner) profileSpinner.style.display = 'none';
    profileContainer.innerHTML = `<p class="error">Impossible de charger le profil: ${escapeHtml(e.message)}</p>`;
  }

  function renderCV(cvUrl) {
    if (!cvUrl) {
      cvCurrent.innerHTML = '<p>Aucun CV enregistré.</p>';
      return;
    }
    const absolute = cvUrl.startsWith('http') ? cvUrl : `${location.origin}${cvUrl}`;
    const fileName = cvUrl.split('/').pop();
    cvCurrent.innerHTML = `
      <p>CV actuel: <a href="${absolute}" target="_blank" rel="noopener">${escapeHtml(fileName)}</a></p>
    `;
  }

  // Upload CV handler
  if (cvForm) {
    cvForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const file = cvFile.files && cvFile.files[0];
      if (!file) {
        alert('Veuillez sélectionner un fichier');
        return;
      }
      try {
        const res = await API.uploadCV(file);
        renderCV(res.cv_url);
        alert('CV mis à jour avec succès');
      } catch (err) {
        alert('Erreur lors du téléversement du CV: ' + err.message);
      }
    });
  }

  // Load applications
  try {
    const apps = await API.getApplications();
    if (appsSpinner) appsSpinner.style.display = 'none';
    if (!apps || apps.length === 0) {
      appsList.innerHTML = '<p>Vous n\'avez pas encore postulé à des offres.</p>';
      return;
    }
    appsList.innerHTML = `
      <div class="list">
        ${apps.map(renderApp).join('')}
      </div>
    `;
  } catch (e) {
    if (appsSpinner) appsSpinner.style.display = 'none';
    appsList.innerHTML = `<p class="error">Impossible de charger les candidatures: ${escapeHtml(e.message)}</p>`;
  }

  function renderApp(a) {
    const createdAt = a.created_at ? new Date(a.created_at).toLocaleString('fr-FR') : '';
    return `
      <div class="list-item">
        <div class="list-main">
          <div class="list-title">${escapeHtml(a.ad_title || 'Offre')}</div>
          <div class="list-sub">${escapeHtml(a.company_name || '')}</div>
        </div>
        <div class="list-meta">
          <span class="tag">${escapeHtml(a.status || '')}</span>
          <span class="muted">${escapeHtml(createdAt)}</span>
        </div>
      </div>
    `;
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = String(text == null ? '' : text);
    return div.innerHTML;
  }
});
