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

# Run development server
python manage.py runserver
```

## API Documentation

Access the API documentation at `/api/docs/` when the server is running.
