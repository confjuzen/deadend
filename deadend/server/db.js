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
									// Ensure cv_file_path column exists on applications
									db.run(
										"ALTER TABLE applications ADD COLUMN cv_file_path TEXT",
										(cvErr) => {
											if (
												cvErr &&
												!/duplicate column name/i.test(
													cvErr.message,
												)
											) {
												console.warn(
													"cv_file_path column add warning:",
													cvErr.message,
												);
											}
											console.log(
												"Database initialization complete",
											);
										},
									);
								},
							);
						},
					);
				}
			}
		});
	});
}
module.exports = db;
