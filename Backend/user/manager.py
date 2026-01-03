from django.contrib.auth.base_user import BaseUserManager
from django.forms import model_to_dict


class UserManager(BaseUserManager):
    def _create_user(self, email, first_name, last_name, password, is_active, is_staff, is_superuser,
                     **extra_fields):
        """
        Create and save a user with the given username, email, and password.
        """
        if not email:
            raise ValueError("Email is required")

        email = self.normalize_email(email)
        user = self.model(
            email=email,
            first_name=first_name,
            last_name=last_name,
            is_staff=is_staff,
            is_active=is_active,
            is_superuser=is_superuser,
            **extra_fields
        )
        user_details = model_to_dict(user)
        user_details['password'] = password
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, email, password, first_name=None, last_name=None, **extra_fields):
        """
        This method is used to create normal user
        """
        user = self._create_user(
            email=email,
            first_name=first_name,
            last_name=last_name,
            password=password,
            is_active=True,
            is_staff=True,
            is_superuser=True,
            **extra_fields
        )
        return user

    def create_superuser(self, email, password, first_name=None, last_name=None, **extra_fields):
        """
        This method is used to create super/admin user
        """
        user = self._create_user(
            email=email,
            first_name=first_name,
            last_name=last_name,
            password=password,
            is_active=True,
            is_staff=True,
            is_superuser=True,
            **extra_fields
        )
        return user
