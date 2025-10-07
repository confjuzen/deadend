# DeadEnd - Job Board Application
![Alt Text](./public/landscape.gif)
[deadend.confjuzen.com](https://deadend.confjuzen.com)

## T-WEB-501 Piscine Epitech

DeadEnd is a modern job board application built with vanilla HTML, CSS, JavaScript, Node.js, Express, and PostgreSQL, following the Epitech Piscine WEB requirements.

## 🚀 Features

- **Job Listings**: Browse available job offers with pagination
- **Job Details**: AJAX-powered detailed view without page reload
- **User Authentication**: Login/signup with JWT tokens
- **Job Applications**: Submit applications to job offers
- **Admin Panel**: Full CRUD operations for jobs, users, companies, and applications
- **Responsive Design**: Mobile-friendly interface

## 📋 Prerequisites

- Node.js (v14 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

## 🛠️ Installation & Setup

### 1. Database Setup

```bash
# Create PostgreSQL database
createdb deadend

# Run schema
psql -d deadend -f server/sql/schema.sql

# Seed with sample data
psql -d deadend -f server/sql/seed.sql
```

### 2. Backend Setup

```bash
# Navigate to server directory
cd deadend/server

# Install dependencies
npm install

# Start the server
npm start
```

The server will run on `http://localhost:3001`

### 3. Frontend Setup

The frontend files are static and can be served by any web server. You can:

- Open `web/index.html` directly in a browser (for development)
- Use a local server like Live Server in VS Code
- Host the files on any web server

## 🔧 Configuration

### Environment Variables (.env)

```env
DATABASE_URL=postgres://postgres:postgres@localhost:5432/deadend
JWT_SECRET=change-this-secret
PORT=3001
```

### Default Admin Account

- **Email**: admin@deadend.com
- **Password**: admin123

## 📁 Project Structure

```
deadend/
├── server/
│   ├── .env
│   ├── package.json
│   ├── app.js                 # Main server file
│   ├── db.js                  # Database connection
│   ├── auth.js                # Authentication utilities
│   ├── middleware.js          # Auth middleware
│   ├── sql/
│   │   ├── schema.sql         # Database schema
│   │   └── seed.sql           # Sample data
│   └── routes/
│       ├── ads.js             # Job ads routes
│       ├── applications.js    # Applications routes
│       ├── auth.js            # Auth routes
│       ├── companies.js       # Companies routes
│       └── users.js           # Users routes
└── web/
    ├── index.html             # Main job listings page
    ├── login.html             # Login page
    ├── signup.html            # Registration page
    ├── admin.html             # Admin panel
    ├── css/
    │   └── styles.css         # Main stylesheet
    └── js/
        ├── api.js             # API communication
        ├── auth.js            # Authentication handling
        ├── main.js            # Main page logic
        └── admin.js           # Admin panel logic
```

## 🔗 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/signup` - User registration

### Job Ads
- `GET /api/ads` - Get all ads (paginated)
- `GET /api/ads/:id` - Get specific ad
- `POST /api/ads` - Create ad (admin only)
- `PUT /api/ads/:id` - Update ad (admin only)
- `DELETE /api/ads/:id` - Delete ad (admin only)

### Applications
- `GET /api/applications` - Get applications
- `POST /api/applications` - Create application
- `PUT /api/applications/:id` - Update application status (admin only)
- `DELETE /api/applications/:id` - Delete application (admin only)

### Users
- `GET /api/users` - Get all users (admin only)
- `GET /api/users/profile` - Get current user profile
- `PUT /api/users/:id` - Update user (admin only)
- `DELETE /api/users/:id` - Delete user (admin only)

### Companies
- `GET /api/companies` - Get all companies
- `GET /api/companies/:id` - Get specific company
- `POST /api/companies` - Create company (admin only)
- `PUT /api/companies/:id` - Update company (admin only)
- `DELETE /api/companies/:id` - Delete company (admin only)

### Health Check
- `GET /api/health` - Database connection status

## 🎯 Usage

### For Users

1. **Browse Jobs**: Visit the main page to see available job offers
2. **View Details**: Click "Learn more" for detailed job information
3. **Apply**: Click "Apply" and fill out the application form
4. **Authentication**: Create an account or login to apply for jobs

### For Admins

1. **Login**: Use admin credentials or login as admin user
2. **Admin Panel**: Access the admin panel via the "Admin" link
3. **Manage Content**:
   - Create, edit, and delete job ads
   - Review and update application statuses
   - Manage users and companies
4. **Pagination**: Navigate through large datasets with pagination

## 🔐 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Role-based access control (user/admin)
- Input validation and sanitization
- CORS enabled for cross-origin requests

## 🚀 Development

### Testing the Application

1. **Manual Testing**:
   - Create test user accounts
   - Post job applications
   - Test admin functionality
   - Verify responsive design

2. **API Testing**:
   ```bash
   # Test health endpoint
   curl http://localhost:3001/api/health

   # Get job ads
   curl http://localhost:3001/api/ads

   # Test authentication (replace with actual token)
   curl -H "Authorization: Bearer YOUR_TOKEN" http://localhost:3001/api/users/profile
   ```

### Code Quality

- **Clean Code**: No comments, proper indentation
- **Error Handling**: Comprehensive error management
- **Responsive Design**: Mobile-first approach
- **Accessibility**: Semantic HTML and proper ARIA labels

## 📊 Database Schema

### Tables
- **companies**: Company information
- **users**: User accounts and profiles
- **ads**: Job advertisements
- **applications**: Job applications
- **application_emails**: Application logs

## 🤝 Contributing

This project follows Epitech Piscine WEB (T-WEB-501) guidelines and is designed to be a complete, functional job board application.

## 📄 License

MIT License - see LICENSE file for details
