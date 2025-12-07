import os
import django
from django.conf import settings

# Configure Django settings
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from events.serializers import EventSerializer

# Test data
data = {'title': 'Test Event', 'date_start': '2025-11-20T10:00:00Z', 'lieu': 'Test Location'}

# Create serializer
serializer = EventSerializer(data=data)

print('Valid:', serializer.is_valid())
if not serializer.is_valid():
    print('Errors:', serializer.errors)
else:
    event = serializer.save()
    print('Saved event:', event)
    print('Event ID:', event.id)
