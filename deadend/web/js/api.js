// API communication utilities for DeadEnd
// T-WEB-501 Piscine Epitech

const API_BASE_URL = "http://localhost:3001/api";

class API {
	static async request(endpoint, options = {}) {
		const url = `${API_BASE_URL}${endpoint}`;
		const config = {
			headers: {
				...options.headers,
			},
			...options,
		};

		// If body is not FormData and method implies body, default to JSON content-type
		const hasBody = config.method && !/^GET|HEAD$/i.test(config.method);
		if (hasBody && config.body && !(config.body instanceof FormData)) {
			config.headers["Content-Type"] =
				config.headers["Content-Type"] || "application/json";
		}

		// Add auth token if available
		const token = localStorage.getItem("token");
		if (token) {
			config.headers["Authorization"] = `Bearer ${token}`;
		}

		try {
			const response = await fetch(url, config);
			const data = await response.json();

			if (!response.ok) {
				throw new Error(data.error || `HTTP ${response.status}`);
			}

			return data;
		} catch (error) {
			console.error("API request failed:", error);
			throw error;
		}
	}

	static async login(email, password) {
		return this.request("/auth/login", {
			method: "POST",
			body: JSON.stringify({ email, password }),
		});
	}

	static async signup(userData) {
		return this.request("/auth/signup", {
			method: "POST",
			body: JSON.stringify(userData),
		});
	}

	static async getAds(page = 1, limit = 10) {
		return this.request(`/ads?page=${page}&limit=${limit}`);
	}

	static async getAd(id) {
		return this.request(`/ads/${id}`);
	}

	static async createAd(adData) {
		return this.request("/ads", {
			method: "POST",
			body: JSON.stringify(adData),
		});
	}

	static async updateAd(id, adData) {
		return this.request(`/ads/${id}`, {
			method: "PUT",
			body: JSON.stringify(adData),
		});
	}

	static async deleteAd(id) {
		return this.request(`/ads/${id}`, {
			method: "DELETE",
		});
	}

	// Applications
	static async getApplications() {
		return this.request("/applications");
	}

	static async createApplication(applicationData) {
		if (applicationData instanceof FormData) {
			return this.request("/applications", {
				method: "POST",
				body: applicationData,
			});
		} else {
			return this.request("/applications", {
				method: "POST",
				body: JSON.stringify(applicationData),
			});
		}
	}

	static async createApplicationWithoutAccount(applicationData) {
		// For applications without account - no auth token needed
		const url = `${API_BASE_URL}/applications/without-account`;
		const config = {
			method: "POST",
			body: applicationData,
			// Let the browser set Content-Type for multipart boundaries
		};

		try {
			const response = await fetch(url, config);
			const data = await response.json();

			if (!response.ok) {
				throw new Error(data.error || `HTTP ${response.status}`);
			}

			return data;
		} catch (error) {
			console.error("API request failed:", error);
			throw error;
		}
	}

	static async updateApplication(id, status) {
		return this.request(`/applications/${id}`, {
			method: "PUT",
			body: JSON.stringify({ status }),
		});
	}

	static async deleteApplication(id) {
		return this.request(`/applications/${id}`, {
			method: "DELETE",
		});
	}

	static async getUsers() {
		return this.request("/users");
	}

	static async getProfile() {
		return this.request("/users/profile");
	}

	static async updateUser(id, userData) {
		return this.request(`/users/${id}`, {
			method: "PUT",
			body: JSON.stringify(userData),
		});
	}

	static async deleteUser(id) {
		return this.request(`/users/${id}`, {
			method: "DELETE",
		});
	}

	static async uploadCV(file) {
		const form = new FormData();
		form.append("cv", file);
		return this.request("/users/cv", {
			method: "POST",
			body: form,
		});
	}

	static async getCompanies() {
		return this.request("/companies");
	}

	static async getCompany(id) {
		return this.request(`/companies/${id}`);
	}

	static async createCompany(companyData) {
		return this.request("/companies", {
			method: "POST",
			body: JSON.stringify(companyData),
		});
	}

	static async updateCompany(id, companyData) {
		return this.request(`/companies/${id}`, {
			method: "PUT",
			body: JSON.stringify(companyData),
		});
	}

	static async deleteCompany(id) {
		return this.request(`/companies/${id}`, {
			method: "DELETE",
		});
	}

	static async healthCheck() {
		return this.request("/health");
	}

	static async createBusinessAccount(businessData) {
		return this.request("/auth/business-signup", {
			method: "POST",
			body: JSON.stringify(businessData),
		});
	}
}

// Keywords API helper
API.getKeywords = async function () {
	// No backend endpoint; read from seeded list via ads as a fallback
	// This function can be extended to call /keywords when available
	return [];
};
