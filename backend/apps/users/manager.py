from django.contrib.auth.base_user import BaseUserManager


class UserManager(BaseUserManager):
    """Custom User Manager"""

    def create_user(self, email, employee_id, password=None, **extra_fields):
        if not email:
            raise ValueError("Users must have an email address")
        if not employee_id:
            raise ValueError("Users must have an employee ID")

        email = self.normalize_email(email)

        user = self.model(
            email=email,
            employee_id=employee_id,
            **extra_fields
        )
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, employee_id, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("role", "ADMIN")

        if extra_fields.get("is_staff") is not True:
            raise ValueError("Superuser must have is_staff=True.")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Superuser must have is_superuser=True.")

        return self.create_user(email, employee_id, password, **extra_fields)
