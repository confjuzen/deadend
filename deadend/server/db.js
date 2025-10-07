const sqlite3 = require("sqlite3").verbose();
require("dotenv").config();

const db = new sqlite3.Database("./deadend.db", (err) => {
	if (err) {
		console.error("Error opening database:", err.message);
	} else {
		console.log("Connected to SQLite database");
		initializeDatabase();
	}
});

function initializeDatabase() {
	// Enable foreign keys
	db.run("PRAGMA foreign_keys = ON");

	// Create tables
	const tables = [
		`CREATE TABLE IF NOT EXISTS companies (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            city TEXT NOT NULL,
            website TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`,
		`CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            full_name TEXT NOT NULL,
            phone TEXT,
            role TEXT DEFAULT 'user',
            company_id TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE SET NULL
        )`,
		`CREATE TABLE IF NOT EXISTS ads (
            id TEXT PRIMARY KEY,
            company_id TEXT,
            title TEXT NOT NULL,
            short_desc TEXT NOT NULL,
            full_desc TEXT NOT NULL,
            wage REAL,
            location TEXT NOT NULL,
            working_time TEXT,
            soft_skills TEXT,
            hard_skills TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (company_id) REFERENCES companies (id) ON DELETE CASCADE
        )`,
		`CREATE TABLE IF NOT EXISTS applications (
            id TEXT PRIMARY KEY,
            ad_id TEXT,
            applicant_id TEXT,
            message TEXT,
            status TEXT DEFAULT 'submitted',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (ad_id) REFERENCES ads (id) ON DELETE CASCADE,
            FOREIGN KEY (applicant_id) REFERENCES users (id) ON DELETE CASCADE
        )`,
		`CREATE TABLE IF NOT EXISTS application_emails (
            id TEXT PRIMARY KEY,
            application_id TEXT,
            email_type TEXT NOT NULL,
            content TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (application_id) REFERENCES applications (id) ON DELETE CASCADE
        )`,
	];

	let completed = 0;
	tables.forEach((sql, index) => {
		db.run(sql, (err) => {
			if (err) {
				console.error("Error creating table:", err.message);
			} else {
				completed++;
				if (completed === tables.length) {
					// Ensure cv_url column exists on users
					db.run(
						"ALTER TABLE users ADD COLUMN cv_url TEXT",
						(alterErr) => {
							if (
								alterErr &&
								!/duplicate column name/i.test(alterErr.message)
							) {
								console.warn(
									"cv_url column add warning:",
									alterErr.message,
								);
							}
							// Ensure company_id column exists on users
							db.run(
								"ALTER TABLE users ADD COLUMN company_id TEXT",
								(companyErr) => {
									if (
										companyErr &&
										!/duplicate column name/i.test(
											companyErr.message,
										)
									) {
										console.warn(
											"company_id column add warning:",
											companyErr.message,
										);
									}
									seedDatabase();
								},
							);
						},
					);
				}
			}
		});
	});
}

function seedDatabase() {
	// Insert companies
	// Generate 100 random companies for testing
	const namesLeft = [
		"Tech",
		"Data",
		"Cloud",
		"Web",
		"Dev",
		"Cyber",
		"AI",
		"Pixel",
		"Nova",
		"Quantum",
		"Blue",
		"Green",
		"Red",
		"Orange",
		"Silver",
		"Golden",
		"Aero",
		"Hyper",
		"Logic",
		"Code",
	];
	const namesRight = [
		"Corp",
		"Works",
		"Labs",
		"Systems",
		"Solutions",
		"Dynamics",
		"Studio",
		"Soft",
		"Net",
		"Ware",
		"Hive",
		"Forge",
		"Pulse",
		"Edge",
		"Spark",
		"Bridge",
	];
	const cities = [
		"Paris",
		"Lyon",
		"Marseille",
		"Toulouse",
		"Nice",
		"Nantes",
		"Strasbourg",
		"Montpellier",
		"Bordeaux",
		"Lille",
		"Rennes",
		"Reims",
		"Le Havre",
		"Saint-Étienne",
		"Toulon",
	];

	const randomCompanies = [];
	for (let i = 1; i <= 100; i++) {
		const name = `${namesLeft[Math.floor(Math.random() * namesLeft.length)]}${namesRight[Math.floor(Math.random() * namesRight.length)]}`;
		const city = cities[Math.floor(Math.random() * cities.length)];
		randomCompanies.push({
			id: `seed-co-${i}`,
			name,
			city,
			website: `https://company${i}.example.com`,
		});
	}

	const companies = randomCompanies;

	let companyCount = 0;
	companies.forEach((company) => {
		db.run(
			`INSERT OR IGNORE INTO companies (id, name, city, website) VALUES (?, ?, ?, ?)`,
			[company.id, company.name, company.city, company.website],
			function (err) {
				if (err) console.error("Error inserting company:", err.message);
				companyCount++;
				if (companyCount === companies.length) {
					insertUsers();
					seedKeywords();
				}
			},
		);
	});
}

// Create keywords table and seed some useful multi-word keywords
function seedKeywords() {
	db.run(`CREATE TABLE IF NOT EXISTS keywords (
        keyword TEXT PRIMARY KEY,
        weight INTEGER DEFAULT 1
    )`);

	const keywords = [
		["full stack", 5],
		["front end", 3],
		["back end", 3],
		["data science", 4],
		["machine learning", 4],
		["project manager", 3],
		["remote", 2],
		["junior", 1],
		["senior", 1],
	];

	keywords.forEach(([kw, weight]) => {
		db.run(
			`INSERT OR IGNORE INTO keywords (keyword, weight) VALUES (?, ?)`,
			[kw, weight],
		);
	});
}

function insertUsers() {
	// Insert admin user (password: admin123 - hashed with bcrypt)
	const passwordHash =
		"$2b$10$rEuVtJEmB4rW6z9wK8z8GeO4P5Y7nJzK8z8z8z8z8z8z8z8z8z8";

	db.run(
		`INSERT OR IGNORE INTO users (id, email, password_hash, full_name, phone, role)
            VALUES (?, ?, ?, ?, ?, ?)`,
		[
			"admin-1",
			"admin@deadend.com",
			passwordHash,
			"Admin User",
			"+33123456789",
			"admin",
		],
		function (err) {
			if (err) console.error("Error inserting admin user:", err.message);
			insertRegularUsers();
		},
	);
}

function insertRegularUsers() {
	const passwordHash =
		"$2b$10$rEuVtJEmB4rW6z9wK8z8GeO4P5Y7nJzK8z8z8z8z8z8z8z8z8z8";

	let userCount = 0;
	const users = [
		[
			"user-1",
			"user1@example.com",
			passwordHash,
			"Jean Dupont",
			"+33111111111",
			"user",
		],
		[
			"user-2",
			"user2@example.com",
			passwordHash,
			"Marie Martin",
			"+33222222222",
			"user",
		],
	];

	users.forEach((user) => {
		db.run(
			`INSERT OR IGNORE INTO users (id, email, password_hash, full_name, phone, role)
                VALUES (?, ?, ?, ?, ?, ?)`,
			user,
			function (err) {
				if (err) console.error("Error inserting user:", err.message);
				userCount++;
				if (userCount === users.length) {
					insertAds();
				}
			},
		);
	});
}

function insertAds() {
    const ads = [
        { id: 'ad-1', company_id: 'seed-co-1', title: 'Développeur Full Stack Senior', short_desc: 'Rejoignez notre équipe technique', full_desc: 'Nous recherchons un développeur expérimenté...', wage: 45000, location: 'Lyon', working_time: 'Temps plein', soft_skills: 'communication, leadership, problem solving', hard_skills: 'Node.js, React, SQL' },
        { id: 'ad-2', company_id: 'seed-co-2', title: 'Data Scientist', short_desc: 'Analyse de données et ML', full_desc: 'Vous serez responsable de l\'analyse...', wage: 55000, location: 'Paris', working_time: 'Temps plein', soft_skills: 'critical thinking, collaboration', hard_skills: 'Python, Pandas, scikit-learn' },
        { id: 'ad-3', company_id: 'seed-co-3', title: 'Chef de Projet Web', short_desc: 'Management de projets web', full_desc: 'Coordination de projets complexes...', wage: 48000, location: 'Marseille', working_time: 'Temps plein', soft_skills: 'organisation, communication', hard_skills: 'Agile, Jira, Web fundamentals' },

        {
            id: 'ad-nowhere-1',
            company_id: 'seed-co-1',
            title: 'Junior Senior Executive Intern',
            short_desc: 'Vague title, clearer coffee responsibilities.',
            full_desc: 'Nous recherchons un profil à la fois junior et senior avec un esprit d\'exécutif... et parfois des missions de stage. Responsabilités variables et indéfinies. Capable de gérer des réunions… et d\'aller chercher le café.',
            wage: null,
            location: 'Paris',
            working_time: 'Temps plein',
            soft_skills: 'ambiguity tolerance, multitasking',
            hard_skills: 'calendar wrangling, coffee logistics'
        },
        {
            id: 'ad-nowhere-2',
            company_id: 'seed-co-2',
            title: 'Full-Stack Coffee Fetcher',
            short_desc: 'Du front au back… de la machine à café au bureau.',
            full_desc: 'Poste polyvalent: livrer des espressos, déboguer des lattes. Bonus si 3+ ans d\'expérience dans une techno sortie le mois dernier.',
            wage: null,
            location: 'Lyon',
            working_time: 'Temps partiel',
            soft_skills: 'humour, proactivité',
            hard_skills: 'JavaScript, latte art 101'
        }
    ];

    let adCount = 0;
    ads.forEach(ad => {
        db.run(`INSERT OR IGNORE INTO ads (id, company_id, title, short_desc, full_desc, wage, location, working_time, soft_skills, hard_skills)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [ad.id, ad.company_id, ad.title, ad.short_desc, ad.full_desc, ad.wage, ad.location, ad.working_time, ad.soft_skills, ad.hard_skills], function(err) {
            if (err) console.error('Error inserting ad:', err.message);
            adCount++;
            if (adCount === ads.length) {
                console.log('Database seeded successfully');
            }
        });
    });
}

module.exports = db;
