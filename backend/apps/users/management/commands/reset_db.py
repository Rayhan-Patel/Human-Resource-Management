"""
Management command to reset the database.
Clears all data and optionally re-seeds with sample data.
"""

from django.core.management.base import BaseCommand
from django.core.management import call_command
from django.db import connection
from django.conf import settings
import os


class Command(BaseCommand):
    help = 'Reset the database by clearing all data and optionally re-seeding'

    def add_arguments(self, parser):
        parser.add_argument(
            '--seed',
            action='store_true',
            help='Re-seed the database with sample data after reset',
        )
        parser.add_argument(
            '--no-confirm',
            action='store_true',
            help='Skip confirmation prompt',
        )

    def handle(self, *args, **options):
        seed = options.get('seed', False)
        no_confirm = options.get('no_confirm', False)

        if not no_confirm:
            self.stdout.write(self.style.WARNING('=' * 60))
            self.stdout.write(self.style.WARNING('WARNING: This will delete ALL data in the database!'))
            self.stdout.write(self.style.WARNING('=' * 60))
            confirm = input('\nAre you sure you want to continue? (yes/no): ')
            if confirm.lower() != 'yes':
                self.stdout.write(self.style.NOTICE('Operation cancelled.'))
                return

        self.stdout.write(self.style.NOTICE('\nResetting database...'))

        # Get all app models to flush
        from django.apps import apps
        
        # List of apps to clear (in order to handle foreign keys)
        apps_to_clear = [
            'leave',
            'attendance',
            'payroll',
            'employees',
            'users',
            'companies',
        ]

        # Delete data from each app
        for app_name in apps_to_clear:
            try:
                app_config = apps.get_app_config(app_name)
                models = app_config.get_models()
                for model in models:
                    count = model.objects.count()
                    if count > 0:
                        model.objects.all().delete()
                        self.stdout.write(
                            self.style.SUCCESS(f'✓ Cleared {count} records from {model.__name__}')
                        )
            except LookupError:
                self.stdout.write(
                    self.style.WARNING(f'→ App {app_name} not found, skipping...')
                )

        # Clear media files (leave certificates, profile pics, etc.)
        media_folders = ['leave_certificates', 'profile_pics', 'company_logos']
        media_root = settings.MEDIA_ROOT
        
        for folder in media_folders:
            folder_path = os.path.join(media_root, folder)
            if os.path.exists(folder_path):
                for filename in os.listdir(folder_path):
                    file_path = os.path.join(folder_path, filename)
                    if os.path.isfile(file_path):
                        os.remove(file_path)
                self.stdout.write(
                    self.style.SUCCESS(f'✓ Cleared media folder: {folder}')
                )

        self.stdout.write(self.style.SUCCESS('\nDatabase reset completed!'))

        # Re-seed if requested
        if seed:
            self.stdout.write(self.style.NOTICE('\nRe-seeding database...'))
            call_command('seed_data', '--force')
        else:
            self.stdout.write('')
            self.stdout.write(self.style.NOTICE('Run "python manage.py seed_data" to add sample data.'))
