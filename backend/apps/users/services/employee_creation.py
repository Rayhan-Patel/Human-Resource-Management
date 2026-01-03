import secrets
import string

from django.db import transaction

from apps.payroll.models import Payroll
from apps.users.models import User


class EmployeeCreationService:
    """
    Business logic for employee creation.
    """

    def __init__(self, creator, validated_data):
        self.creator = creator
        self.data = validated_data

    def _generate_employee_id(self):
        first_name = self.data["first_name"]
        last_name = self.data["last_name"]
        joining_date = self.data["joining_date"]

        company = self.creator.company
        prefix = company.code.upper()

        year = str(joining_date.year)
        name_part = (first_name[:2] + last_name[:2]).upper()

        existing_count = User.objects.filter(
            employee_id__startswith=f"{prefix}{name_part}{year}",
            company=company,
        ).count()

        serial = str(existing_count + 1).zfill(4)
        employee_id = f"{prefix}{name_part}{year}{serial}"

        while User.objects.filter(employee_id=employee_id).exists():
            existing_count += 1
            serial = str(existing_count).zfill(4)
            employee_id = f"{prefix}{name_part}{year}{serial}"

        return employee_id

    def _generate_temp_password(self):
        alphabet = string.ascii_letters + string.digits + "!@#$%"
        return "Temp" + "".join(secrets.choice(alphabet) for _ in range(8))

    @transaction.atomic
    def execute(self):
        data = self.data

        requested_role = data.get("role", "EMPLOYEE")

        # Role enforcement
        if requested_role == "HR" and not self.creator.is_admin:
            requested_role = "EMPLOYEE"

        employee_id = self._generate_employee_id()
        temp_password = self._generate_temp_password()

        user = User.objects.create_user(
            email=data["email"],
            employee_id=employee_id,
            password=temp_password,
            role=requested_role,
            company=self.creator.company,
            must_change_password=True,
        )

        profile = user.profile
        profile.first_name = data["first_name"]
        profile.last_name = data["last_name"]
        profile.department = data["department"]
        profile.designation = data.get("designation", "")
        profile.joining_date = data["joining_date"]
        profile.phone = data.get("phone", "")
        profile.save()

        basic_salary = float(data.get("basic_salary", 0))
        if basic_salary > 0:
            Payroll.objects.create(
                user=user,
                basic_salary=basic_salary * 0.5,
                hra=basic_salary * 0.25,
                transport_allowance=4167,
                medical_allowance=basic_salary * 0.0833,
                other_allowances=basic_salary * 0.08333,
                provident_fund=basic_salary * 0.06,
                tax_deduction=200,
            )

        return {
            "user": user,
            "employee_id": employee_id,
            "temp_password": temp_password,
        }

