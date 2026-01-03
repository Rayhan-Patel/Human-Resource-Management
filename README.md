<p align="center">
  <h1 align="center">🌊 Dayflow HRMS</h1>
  <p align="center">
    A modern, full-stack Human Resource Management System built with Django REST Framework and React.js
  </p>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Django-4.2-092E20?style=for-the-badge&logo=django&logoColor=white" alt="Django">
  <img src="https://img.shields.io/badge/React-18.2-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React">
  <img src="https://img.shields.io/badge/PostgreSQL-15-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/JWT-Auth-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white" alt="JWT">
</p>

---

## ✨ Features

### 🏢 Company Management
- Multi-tenant architecture supporting multiple companies
- Company registration with logo upload
- Customizable company settings

### 👥 Employee Management
- Complete employee profiles with personal and professional details
- HR-only employee creation with auto-generated login credentials
- Profile photo management
- Employee directory with search and filters

### ⏰ Attendance Tracking
- Real-time clock-in/clock-out functionality
- Daily attendance dashboard with status indicators
- Attendance history and reports
- Late arrival and early departure tracking

### 📅 Leave Management
- Multiple leave types (Annual, Sick, Casual, etc.)
- Leave request submission and approval workflow
- Leave balance tracking
- HR approval dashboard

### 💰 Payroll Management
- Comprehensive salary structure with components:
  - **Earnings**: Basic, HRA, Conveyance, Medical, Special Allowances
  - **Deductions**: Provident Fund (PF), Professional Tax, TDS
- Statutory compliance configuration
- Payslip generation and viewing

### 🔐 Authentication & Authorization
- JWT-based secure authentication
- Role-based access control (Admin/HR, Employee)
- Secure password management
- Token refresh mechanism

---

## 🛠️ Tech Stack

### Backend
| Technology | Purpose |
|------------|---------|
| **Django 4.2** | Web framework |
| **Django REST Framework** | RESTful API development |
| **SimpleJWT** | JWT authentication |
| **PostgreSQL** | Primary database |
| **Pillow** | Image processing |

### Frontend
| Technology | Purpose |
|------------|---------|
| **React 18** | UI library |
| **Vite** | Build tool & dev server |
| **React Router v6** | Client-side routing |
| **Axios** | HTTP client |
| **React Hot Toast** | Notifications |
| **date-fns** | Date utilities |

---

## 📁 Project Structure

```
HRMS/
├── backend/                    # Django REST Framework backend
│   ├── apps/
│   │   ├── attendance/        # Attendance management
│   │   ├── companies/         # Company/tenant management
│   │   ├── employees/         # Employee profiles
│   │   ├── leave/             # Leave management
│   │   ├── payroll/           # Payroll & salary
│   │   └── users/             # Authentication & users
│   ├── config/                # Django settings
│   ├── media/                 # User uploads
│   └── requirements.txt       # Python dependencies
│
├── frontend/                   # React.js frontend
│   ├── src/
│   │   ├── components/        # Reusable UI components
│   │   ├── context/           # React context providers
│   │   ├── pages/
│   │   │   ├── Admin/         # HR/Admin dashboard pages
│   │   │   ├── Auth/          # Login, Signup, Password reset
│   │   │   └── Employee/      # Employee self-service pages
│   │   ├── services/          # API service layer
│   │   └── utils/             # Utility functions
│   └── package.json           # Node dependencies
│
└── docs/                       # Documentation
```

---

## 🚀 Getting Started

### Prerequisites
- Python 3.10+
- Node.js 18+
- PostgreSQL 14+

### Backend Setup

```bash
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
.\venv\Scripts\activate      # Windows
source venv/bin/activate     # Linux/Mac

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
# Create a .env file with:
# SECRET_KEY=your-secret-key
# DEBUG=True
# DB_NAME=dayflow_db
# DB_USER=postgres
# DB_PASSWORD=your-password
# DB_HOST=localhost
# DB_PORT=5432

# Run migrations
python manage.py migrate

# Create superuser
python manage.py createsuperuser

# Start development server (on port 8001)
python manage.py runserver 8001
```

### Frontend Setup

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

### Access the Application
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8001
- **Admin Panel**: http://localhost:8001/admin
- **API Documentation**: http://localhost:8001/api/docs/

### 🔧 Troubleshooting

#### Backend Port Issues
The backend is configured to run on port **8001** by default. If you encounter issues or the port is in use:
1. Try running on port 8000:
   ```bash
   python manage.py runserver 8000
   ```
2. If using port 8000, update `frontend/vite.config.js`:
   ```javascript
   target: 'http://localhost:8000'
   ```

#### Database Connection Issues
If you see `operational error` or cannot connect to the database:
1. Check if PostgreSQL is running.
2. Verify the port in your `.env` file. Standard port is **5432**, but some installations (like checking for multiple versions) use **5433**.
   ```env
   # Try changing this if connection fails
   DB_PORT=5433  # or 5432
   ```

---

## 🔑 Environment Variables

### Backend (.env)
| Variable | Description | Default |
|----------|-------------|---------|
| `SECRET_KEY` | Django secret key | - |
| `DEBUG` | Debug mode | `True` |
| `DB_NAME` | PostgreSQL database name | `dayflow_db` |
| `DB_USER` | PostgreSQL username | `postgres` |
| `DB_PASSWORD` | PostgreSQL password | - |
| `DB_HOST` | Database host | `localhost` |
| `DB_PORT` | Database port | `5432` |

---

## 📱 Screenshots

> *Add screenshots of your application here*

---

## 🗺️ Roadmap

- [ ] Email notifications for leave approvals
- [ ] Export reports to PDF/Excel
- [ ] Employee performance reviews
- [ ] Training and certifications tracking
- [ ] Mobile responsive improvements
- [ ] Docker containerization
- [ ] CI/CD pipeline setup

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 👨‍💻 Authors

- [@NilaySanganiProjects](https://github.com/NilaySanganiProjects)
- [@Maman-2805](https://github.com/Maman-2805)
- [@Rayhan-Patel](https://github.com/Rayhan-Patel)

---

<p align="center">
  Made with ❤️ by <a href="https://github.com/NilaySanganiProjects">@NilaySanganiProjects</a>, <a href="https://github.com/Maman-2805">@Maman-2805</a> & <a href="https://github.com/Rayhan-Patel">@Rayhan-Patel</a>
</p>
