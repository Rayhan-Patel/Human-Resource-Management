"""
Management command to seed the database with initial data.
Creates 1 Admin (with company), 1 HR, and 1 Employee.
"""

from django.core.management.base import BaseCommand
from django.utils import timezone
from django.utils.text import slugify
from django.db import transaction
from apps.users.models import User
from apps.companies.models import Company
from apps.employees.models import Profile
from apps.leave.models import LeaveBalance, LeavePolicy
from apps.payroll.models import Payroll
from datetime import date
from decimal import Decimal


class Command(BaseCommand):
    help = 'Seed the database with sample data: 1 Admin, 1 HR, 1 Employee'

    def add_arguments(self, parser):
        parser.add_argument(
            '--force',
            action='store_true',
            help='Force seed even if data already exists',
        )

    @transaction.atomic
    def handle(self, *args, **options):
        force = options.get('force', False)

        # Check if data already exists
        if User.objects.exists() and not force:
            self.stdout.write(
                self.style.WARNING('Data already exists. Use --force to override.')
            )
            return

        self.stdout.write(self.style.NOTICE('Starting database seeding...'))

        # Create Company
        company, created = Company.objects.get_or_create(
            slug='demo-company',
            defaults={
                'name': 'Demo Company Pvt. Ltd.',
                'email': 'info@democompany.com',
                'phone': '+1-234-567-8900',
                'ceo_name': 'John Smith',
                'address': '123 Business Street, Tech Park, Silicon Valley, CA 94000',
                'is_active': True,
            }
        )
        if created:
            self.stdout.write(self.style.SUCCESS(f'✓ Created company: {company.name}'))
        else:
            self.stdout.write(self.style.WARNING(f'→ Company already exists: {company.name}'))

        # Create Leave Policy for current year
        current_year = timezone.now().year
        policy, created = LeavePolicy.objects.get_or_create(
            company=company,
            year=current_year,
            defaults={
                'paid_leave_days': 12,
                'sick_leave_days': 6,
            }
        )
        if created:
            self.stdout.write(self.style.SUCCESS(f'✓ Created leave policy for {current_year}'))

        # Create next year policy
        LeavePolicy.objects.get_or_create(
            company=company,
            year=current_year + 1,
            defaults={
                'paid_leave_days': 12,
                'sick_leave_days': 6,
            }
        )

        # User data
        users_data = [
            {
                'email': 'admin@democompany.com',
                'employee_id': 'EMP001',
                'password': 'Admin@123',
                'role': User.Role.ADMIN,
                'is_staff': True,
                'is_superuser': True,
                'must_change_password': False,
                'profile': {
                    'first_name': 'John',
                    'last_name': 'Smith',
                    'phone': '+1-234-567-8901',
                    'department': 'ADMIN',
                    'designation': 'CEO & Admin',
                    'joining_date': date(2020, 1, 1),
                },
                'payroll': {
                    'basic_salary': Decimal('100000.00'),
                    'hra': Decimal('40000.00'),
                    'transport_allowance': Decimal('5000.00'),
                    'medical_allowance': Decimal('5000.00'),
                    'other_allowances': Decimal('10000.00'),
                    'tax_deduction': Decimal('15000.00'),
                    'provident_fund': Decimal('12000.00'),
                }
            },
            {
                'email': 'hr@democompany.com',
                'employee_id': 'EMP002',
                'password': 'Hr@12345',
                'role': User.Role.HR,
                'is_staff': False,
                'is_superuser': False,
                'must_change_password': False,
                'profile': {
                    'first_name': 'Sarah',
                    'last_name': 'Johnson',
                    'phone': '+1-234-567-8902',
                    'department': 'HR',
                    'designation': 'HR Manager',
                    'joining_date': date(2021, 3, 15),
                },
                'payroll': {
                    'basic_salary': Decimal('60000.00'),
                    'hra': Decimal('24000.00'),
                    'transport_allowance': Decimal('3000.00'),
                    'medical_allowance': Decimal('3000.00'),
                    'other_allowances': Decimal('5000.00'),
                    'tax_deduction': Decimal('8000.00'),
                    'provident_fund': Decimal('7200.00'),
                }
            },
            {
                'email': 'employee@democompany.com',
                'employee_id': 'EMP003',
                'password': 'Employee@123',
                'role': User.Role.EMPLOYEE,
                'is_staff': False,
                'is_superuser': False,
                'must_change_password': False,
                'profile': {
                    'first_name': 'Mike',
                    'last_name': 'Williams',
                    'phone': '+1-234-567-8903',
                    'department': 'ENGINEERING',
                    'designation': 'Software Engineer',
                    'joining_date': date(2023, 6, 1),
                },
                'payroll': {
                    'basic_salary': Decimal('50000.00'),
                    'hra': Decimal('20000.00'),
                    'transport_allowance': Decimal('2500.00'),
                    'medical_allowance': Decimal('2500.00'),
                    'other_allowances': Decimal('5000.00'),
                    'tax_deduction': Decimal('6000.00'),
                    'provident_fund': Decimal('6000.00'),
                }
            },
        ]

        for user_data in users_data:
            profile_data = user_data.pop('profile')
            payroll_data = user_data.pop('payroll')
            password = user_data.pop('password')

            # Check if user already exists
            user, created = User.objects.get_or_create(
                email=user_data['email'],
                defaults={
                    **user_data,
                    'company': company,
                    'is_active': True,
                    'is_email_verified': True,
                }
            )

            if created:
                user.set_password(password)
                user.save()
                self.stdout.write(
                    self.style.SUCCESS(
                        f'✓ Created {user_data["role"]} user: {user.email} (password: {password})'
                    )
                )

                # Update Profile (created automatically by signal)
                # Use update instead of create to avoid duplicate
                Profile.objects.filter(user=user).update(**profile_data)
                self.stdout.write(
                    self.style.SUCCESS(
                        f'  → Updated profile: {profile_data["first_name"]} {profile_data["last_name"]}'
                    )
                )

                # Create Leave Balance (for HR and Employee)
                if user.role in [User.Role.HR, User.Role.EMPLOYEE]:
                    LeaveBalance.objects.get_or_create(
                        user=user,
                        year=current_year,
                        defaults={
                            'paid_leave': 12,
                            'sick_leave': 6,
                        }
                    )
                    self.stdout.write(self.style.SUCCESS(f'  → Created leave balance'))

                # Create Payroll record
                Payroll.objects.get_or_create(
                    user=user,
                    defaults=payroll_data
                )
                self.stdout.write(self.style.SUCCESS(f'  → Created payroll with basic salary: ₹{payroll_data["basic_salary"]}'))
            else:
                self.stdout.write(
                    self.style.WARNING(f'→ User already exists: {user.email}')
                )

        self.stdout.write('')
        self.stdout.write(self.style.SUCCESS('=' * 50))
        self.stdout.write(self.style.SUCCESS('Database seeding completed successfully!'))
        self.stdout.write(self.style.SUCCESS('=' * 50))
        self.stdout.write('')
        self.stdout.write(self.style.NOTICE('Login Credentials:'))
        self.stdout.write(self.style.NOTICE('-' * 50))
        self.stdout.write(f'Admin:    admin@democompany.com    / Admin@123')
        self.stdout.write(f'HR:       hr@democompany.com       / Hr@12345')
        self.stdout.write(f'Employee: employee@democompany.com / Employee@123')
        self.stdout.write(self.style.NOTICE('-' * 50))
