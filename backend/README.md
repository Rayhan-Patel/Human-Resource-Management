# Dayflow HRMS - Backend

Django REST Framework backend for the Dayflow Human Resource Management System.

## Setup

```bash
# Create virtual environment
python -m venv venv

# Activate virtual environment
.\venv\Scripts\activate  # Windows
source venv/bin/activate  # Linux/Mac

# Install dependencies
pip install -r requirements.txt

# Run migrations
python manage.py migrate

# Create superuser
python manage.py createsuperuser

# Run development server (on port 8001)
python manage.py runserver 8001
```

## API Documentation

Access the API documentation at `/api/docs/` when the server is running.

## 🔧 Troubleshooting

- **Port Conflicts**: If port 8001 is busy, try `python manage.py runserver 8000`.
- **Database Connection**: If connection fails, check if your PostgreSQL is on port **5432** or **5433** and update `.env` accordingly.
