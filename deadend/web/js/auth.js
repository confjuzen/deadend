// Authentication utilities for DeadEnd
// T-WEB-501 Piscine Epitech

class Auth {
    static isLoggedIn() {
        return !!localStorage.getItem('token');
    }

    static getCurrentUser() {
        const userStr = localStorage.getItem('user');
        return userStr ? JSON.parse(userStr) : null;
    }

    static isAdmin() {
        const user = this.getCurrentUser();
        return user && user.role === 'admin';
    }

    static isBusiness() {
        const user = this.getCurrentUser();
        return user && user.role === 'business' && user.company_id;
    }

    static logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = 'index.html';
    }

    static async updateUI() {
        const logoutBtn = document.getElementById('logout-btn');
        const adminLink = document.getElementById('admin-link');
        const profileLink = document.getElementById('profile-link');
        const businessLink = document.getElementById('business-link');
        const loginLink = document.getElementById('login-link');
        const signupLink = document.getElementById('signup-link');
        const entrepriseLink = document.querySelector('.entreprise-nav-link');

        if (this.isLoggedIn()) {
            // Show when logged in
            if (logoutBtn) logoutBtn.style.display = 'block';
            
            // Show profile or business link based on user type
            if (this.isBusiness()) {
                if (profileLink) profileLink.style.display = 'none';
                if (businessLink) businessLink.style.display = 'block';
            } else {
                if (profileLink) profileLink.style.display = 'block';
                if (businessLink) businessLink.style.display = 'none';
            }
            
            // Hide when logged in
            if (loginLink) loginLink.style.display = 'none';
            if (signupLink) signupLink.style.display = 'none';
            if (entrepriseLink) entrepriseLink.style.display = 'none';

            if (this.isAdmin()) {
                if (adminLink) adminLink.style.display = 'block';
            }
        } else {
            // Show when logged out
            if (loginLink) loginLink.style.display = 'block';
            if (signupLink) signupLink.style.display = 'block';
            if (entrepriseLink) entrepriseLink.style.display = 'block';
            
            // Hide when logged out
            if (logoutBtn) logoutBtn.style.display = 'none';
            if (adminLink) adminLink.style.display = 'none';
            if (profileLink) profileLink.style.display = 'none';
            if (businessLink) businessLink.style.display = 'none';
        }
    }

    static async requireAuth() {
        if (!this.isLoggedIn()) {
            // Redirect to home page where user can login via modal
            alert('Vous devez être connecté pour accéder à cette page');
            window.location.href = 'index.html';
            return false;
        }
        return true;
    }

    static async requireAdmin() {
        if (!this.isLoggedIn() || !this.isAdmin()) {
            window.location.href = 'admin.html';
            return false;
        }
        return true;
    }
}

// Modal utilities
class Modal {
    static open(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden';
        }
    }

    static close(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('active');
            document.body.style.overflow = '';
        }
    }

    static closeAll() {
        document.querySelectorAll('.modal.active').forEach(modal => {
            modal.classList.remove('active');
        });
        document.body.style.overflow = '';
    }
}

// Login form handler
document.addEventListener('DOMContentLoaded', function() {
    // Modal triggers
    const loginLink = document.getElementById('login-link');
    const signupLink = document.getElementById('signup-link');
    
    if (loginLink) {
        loginLink.addEventListener('click', function(e) {
            e.preventDefault();
            Modal.open('login-modal');
        });
    }
    
    if (signupLink) {
        signupLink.addEventListener('click', function(e) {
            e.preventDefault();
            Modal.open('signup-modal');
        });
    }

    // Modal close buttons
    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', function() {
            const modalId = this.getAttribute('data-modal');
            Modal.close(modalId);
        });
    });

    // Close modal on outside click
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                Modal.close(this.id);
            }
        });
    });

    // Switch between login and signup
    const switchToSignup = document.getElementById('switch-to-signup');
    const switchToLogin = document.getElementById('switch-to-login');
    
    if (switchToSignup) {
        switchToSignup.addEventListener('click', function(e) {
            e.preventDefault();
            Modal.close('login-modal');
            Modal.open('signup-modal');
        });
    }
    
    if (switchToLogin) {
        switchToLogin.addEventListener('click', function(e) {
            e.preventDefault();
            Modal.close('signup-modal');
            Modal.open('login-modal');
        });
    }

    // Login form handler
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();

            const email = document.getElementById('login-email').value;
            const password = document.getElementById('login-password').value;

            try {
                const response = await API.login(email, password);

                // Store token and user data
                localStorage.setItem('token', response.token);
                localStorage.setItem('user', JSON.stringify(response.user));

                Modal.closeAll();
                
                // Check if user was trying to apply for a job
                const wasApplying = sessionStorage.getItem('pendingJobApplication');
                if (wasApplying) {
                    sessionStorage.removeItem('pendingJobApplication');
                    // Update UI and show apply form
                    await Auth.updateUI();
                    if (window.jobBoard && window.jobBoard.currentJobId) {
                        window.jobBoard.showApplyForm();
                    }
                    return;
                }
                
                // Redirect based on user role
                if (response.user.role === 'business' && response.user.company_id) {
                    // Business users go to business dashboard
                    window.location.href = 'business.html';
                } else if (response.user.role === 'admin') {
                    // Admins go to admin panel
                    window.location.href = 'admin.html';
                } else {
                    // Regular users stay on current page or go to home
                    const currentPage = window.location.pathname;
                    if (currentPage.includes('companies.html') || currentPage.includes('business.html')) {
                        // If on business-related pages, redirect to home
                        window.location.href = 'index.html';
                    } else {
                        // Otherwise reload current page
                        window.location.reload();
                    }
                }
            } catch (error) {
                alert('Erreur de connexion: ' + error.message);
            }
        });
    }

    // Signup form handler
    const signupForm = document.getElementById('signup-form');
    if (signupForm) {
        signupForm.addEventListener('submit', async function(e) {
            e.preventDefault();

            const fullName = document.getElementById('signup-fullname').value;
            const email = document.getElementById('signup-email').value;
            const phone = document.getElementById('signup-phone').value;
            const password = document.getElementById('signup-password').value;
            const confirmPassword = document.getElementById('signup-confirm').value;

            if (password !== confirmPassword) {
                alert('Les mots de passe ne correspondent pas');
                return;
            }

            try {
                const response = await API.signup({
                    full_name: fullName,
                    email,
                    phone,
                    password
                });

                // Store token and user data
                localStorage.setItem('token', response.token);
                localStorage.setItem('user', JSON.stringify(response.user));

                Modal.closeAll();
                
                // Redirect based on user role (regular users go to home)
                const currentPage = window.location.pathname;
                if (currentPage.includes('companies.html') || currentPage.includes('business.html')) {
                    // If on business-related pages, redirect to home
                    window.location.href = 'index.html';
                } else {
                    // Otherwise reload current page
                    window.location.reload();
                }
            } catch (error) {
                alert('Erreur d\'inscription: ' + error.message);
            }
        });
    }

    // Logout button handler
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
            Auth.logout();
        });
    }

    // Update UI based on auth status
    Auth.updateUI();
});
