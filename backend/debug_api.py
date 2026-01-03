import os
import django
import sys
import json

sys.path.append(os.getcwd())
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from apps.users.models import User
from apps.employees.models import Profile
from apps.employees.serializers import EmployeeDirectorySerializer

with open('debug_api_response.json', 'w', encoding='utf-8') as f:
    try:
        # Find an Admin user to simulate the request
        admin_user = User.objects.filter(role='ADMIN').first()
        if not admin_user:
            f.write(json.dumps({"error": "No admin found"}))
            sys.exit(0)

        print(f"Simulating request for Admin: {admin_user.email} (Company: {admin_user.company.name})")
        
        # Simulate get_queryset
        queryset = Profile.objects.select_related('user').filter(
            user__company=admin_user.company
        )
        
        # Serialize
        serializer = EmployeeDirectorySerializer(queryset, many=True)
        data = serializer.data
        
        # Dump to file
        json.dump(data, f, indent=2)
        
    except Exception as e:
        f.write(json.dumps({"error": str(e)}))
