import os
import django
import sys

# Add the project root to the python path
sys.path.append(os.getcwd())

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from apps.users.models import User
from apps.employees.models import Profile

with open('debug_output.txt', 'w', encoding='utf-8') as f:
    f.write('---Users---\n')
    for u in User.objects.all():
        try:
            has_profile = hasattr(u, 'profile')
            company_name = u.company.name if u.company else "None"
            f.write(f'Email: {u.email} | Role: {u.role} | Co: {company_name} | HasProfile: {has_profile}\n')
            if has_profile:
                f.write(f'  Profile Dept: {u.profile.department}\n')
            else:
                f.write('  NO PROFILE\n')
        except Exception as e:
            f.write(f"Error printing user {u.email}: {e}\n")

    f.write('\n---Profiles---\n')
    for p in Profile.objects.select_related('user').all():
        f.write(f'User: {p.user.email} | Dept: {p.department} | Company: {p.user.company.name if p.user.company else "None"}\n')
