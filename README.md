# DeadEnd - Modern Job Board Platform


[![DeadEnd](./public/add.gif)](https://deadend.confjuzen.com)


## 📋 Overview

DeadEnd is a comprehensive job board application developed as part of the **T-WEB-501 Epitech Piscine** project. This full-stack web platform connects job seekers with employers through an intuitive interface, featuring robust user management, job listings, application tracking, and a complete administrative backend.

## ✨ Key Features

### 🔐 **User Authentication & Authorization**
- Secure JWT-based authentication system
- User registration and login
- Role-based access control (User/Admin)
- Password encryption and security

### 🏢 **Company Management**
- Partner company profiles
- Company information management
- Logo and branding support
- Contact information management

### 📋 **Job Listings & Applications**
- Comprehensive job posting system
- Advanced job search and filtering
- AJAX-powered job details (no page reload)
- Application submission with CV upload
- Application status tracking (Pending/Accepted/Rejected)

### 👨‍💼 **Administrative Dashboard**
- Complete admin panel with tabbed interface
- User management (CRUD operations)
- Company management (CRUD operations)
- Job advertisement management (CRUD operations)
- Application management and status updates
- Real-time statistics and metrics

### 📊 **Admin Logging System**
- Comprehensive audit trail for all admin actions
- Real-time activity monitoring
- Advanced filtering and search capabilities
- Statistical reports and analytics
- Individual log entry management

### 📱 **Responsive Design**
- Mobile-first responsive design
- Modern, clean user interface
- Intuitive navigation and user experience
- Cross-browser compatibility

## 🛠 Technology Stack

### **Backend**
- **Node.js** - Runtime environment
- **Express.js** - Web application framework
- **SQLite** - Database (with PostgreSQL compatibility)
- **JWT** - Authentication tokens
- **Bcrypt** - Password hashing
- **Multer** - File upload handling

### **Frontend**
- **Vanilla HTML5, CSS3, JavaScript** - No framework dependencies
- **AJAX** - Dynamic content loading
- **CSS Grid & Flexbox** - Responsive layouts
- **Modern ES6+** - JavaScript features

### **Development Tools**
- **npm** - Package management
- **Git** - Version control
- **RESTful API** - Clean API design

## 🚀 Installation & Setup

### **Prerequisites**
- Node.js (v14 or higher)
- npm or yarn package manager
- Git (for version control)

### **1. Clone the Repository**
```bash
git clone <repository-url>
cd T-WEB-501-NCE_15
```

### **2. Install Dependencies**
```bash
npm install
```

This will install all required packages including:
- Express.js for the web server
- SQLite3 for database operations
- JWT for authentication
- Multer for file uploads
- bcryptjs for password hashing

### **3. Database Setup**
The SQLite database (`deadend.db`) is automatically created with all necessary tables:
- `users` - User accounts and profiles
- `companies` - Company information
- `ads` - Job advertisements
- `applications` - Job applications
- `admin_logs` - Administrative action logs

### **4. Start the Server**
```bash
npm start
```

The server will start on **http://localhost:3000**

## 🔑 Admin Access

### **Default Administrator Credentials**
- **Email:** `admin@deadend.com`
- **Password:** `kali`

### **How to Access Admin Panel**
1. Login with the admin credentials above
2. Click the orange **"Admin"** button in the navigation bar
3. You'll be redirected to the administrative dashboard

## 📊 Administrative Dashboard

### **Dashboard Sections**

#### 📈 **Overview Tab**
- System-wide statistics and metrics
- Recent activity summary
- Key performance indicators

#### 👥 **Users Management**
- View all registered users
- Create new user accounts
- Edit user information and roles
- Delete user accounts
- Role management (User/Admin)

#### 🏢 **Companies Management**
- Manage partner companies
- Add new companies
- Edit company information
- Remove companies from the platform

#### 📋 **Job Advertisements**
- Create new job postings
- Edit existing advertisements
- Delete job listings
- Manage job details and requirements

#### 📝 **Applications Management**
- View all job applications
- Change application status (Pending → Accepted/Rejected)
- Download submitted CVs
- Track application history

#### 🔍 **System Logs**
- Access via "Logs Système" section
- Real-time search and filtering
- Admin activity statistics
- Individual log management

## 🏗 Project Structure

```
T-WEB-501-NCE_15/
├── server/                 # Backend server code
│   ├── routes/            # API route handlers
│   │   ├── admin-logs.js  # Admin logging endpoints
│   │   ├── auth.js        # Authentication routes
│   │   ├── ads.js         # Job advertisement routes
│   │   ├── applications.js # Application management
│   │   ├── companies.js   # Company management
│   │   └── users.js       # User management
│   ├── middleware/        # Custom middleware
│   ├── db.js             # Database configuration
│   ├── logger.js         # Admin logging system
│   └── app.js            # Main server application
├── public/               # Frontend static files
│   ├── css/             # Stylesheets
│   ├── js/              # Client-side JavaScript
│   ├── images/          # Static images
│   └── *.html           # HTML pages
├── deadend.db           # SQLite database
├── package.json         # Project dependencies
├── test-logs.js         # Admin logs testing script
└── README.md           # Project documentation
```

## 🔧 Configuration

### **Server Configuration**
- **Port:** 3000 (default, configurable in code)
- **Database:** SQLite (local file-based)
- **JWT Secret:** Configured in server code
- **File Upload:** CV and document storage

### **Database Schema**
The database includes:
- Foreign key relationships
- Performance indexes
- Data integrity constraints
- Automatic table creation on startup

## 🔒 Security Features

- **JWT Authentication** - Secure token-based authentication
- **Password Hashing** - bcrypt encryption for passwords
- **Admin Middleware** - Protection for admin-only endpoints
- **Input Validation** - Server-side data validation
- **Audit Logging** - Complete admin action tracking
- **Role-Based Access** - User/Admin permission system

## 🐛 Development & Debugging

### **Server Logs**
Detailed logs are displayed in the server console:
- Service startup information
- Database errors and warnings
- API request logging
- Admin action tracking

### **Database Inspection**
```bash
# Access SQLite database directly
sqlite3 deadend.db

# View database schema
.schema

# List all tables
.tables

# Query specific data
SELECT * FROM users LIMIT 10;
```

### **Testing**
```bash
# Run admin logs test script
node test-logs.js
```

## 📝 API Documentation

### **Public Endpoints**
- `POST /api/auth/login` - User authentication
- `POST /api/auth/register` - User registration
- `GET /api/ads` - Retrieve job listings

### **Admin Endpoints** (Protected)
- `GET /api/admin/users` - List all users
- `POST /api/admin/users` - Create new user
- `PUT /api/admin/users/:id` - Update user
- `DELETE /api/admin/users/:id` - Delete user
- `GET /api/admin/companies` - List companies
- `POST /api/admin/companies` - Create company
- `PUT /api/admin/companies/:id` - Update company
- `DELETE /api/admin/companies/:id` - Delete company
- `GET /api/admin/ads` - List job advertisements
- `POST /api/admin/ads` - Create job ad
- `PUT /api/admin/ads/:id` - Update job ad
- `DELETE /api/admin/ads/:id` - Delete job ad
- `GET /api/admin/applications` - List applications
- `PUT /api/admin/applications/:id` - Update application status
- `GET /api/admin/logs` - Retrieve admin logs
- `DELETE /api/admin/logs/:id` - Delete log entry

## 🎯 Usage Guide

### **For Regular Users**
1. Register/Login to your account
2. Browse available job listings
3. View detailed job information
4. Submit applications with your CV
5. Track your application status

### **For Administrators**
1. Login with admin credentials
2. Access the admin dashboard via the orange "Admin" button
3. Manage users, companies, and job listings
4. Review and update job applications
5. Monitor system activity through logs

## 🚨 Troubleshooting

### **Common Issues**

**Server won't start:**
- Check if port 3000 is available
- Verify Node.js installation
- Check for missing dependencies with `npm install`

**Database connection errors:**
- Ensure SQLite database file exists
- Check file permissions on `deadend.db`
- Verify database schema creation

**Admin access issues:**
- Confirm admin credentials (`admin@deadend.com` / `kali`)
- Check browser console for JavaScript errors
- Verify JWT token validity

**File upload problems:**
- Check server file permissions
- Verify upload directory exists
- Ensure sufficient disk space

## 🔄 Recent Updates

- ✅ Complete administrative system implementation
- ✅ Comprehensive admin logging and audit system
- ✅ Modern responsive dashboard interface
- ✅ Enhanced security with JWT authentication
- ✅ Complete application lifecycle management
- ✅ Real-time statistics and reporting

## 📞 Support & Contact

For technical issues or questions:
1. Check server console logs for error messages
2. Inspect the SQLite database with a database browser
3. Verify file permissions and paths
4. Restart the server if needed

## 📄 License

This project was developed as part of the **T-WEB-501 Epitech Piscine** curriculum.

---

**Built with ❤️ for modern job matching**
*Epitech Piscine T-WEB-501 Project*
