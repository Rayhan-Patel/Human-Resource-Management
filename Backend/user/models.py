from django.contrib.auth.base_user import AbstractBaseUser
from django.db import models

from user.manager import UserManager


# Create your models here.
class User(AbstractBaseUser):
    email = models.EmailField(unique=True)
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    last_login = models.DateTimeField(auto_now=True)
    is_staff = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    is_superuser = models.BooleanField(default=False)
    date_created = models.DateTimeField(auto_now_add=True)

    objects = UserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['email']
    class Meta:
        db_table = 'user'
        verbose_name = 'user'
        verbose_name_plural = 'user'

    def __str__(self):
        return self.email