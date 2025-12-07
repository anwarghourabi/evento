from django.db import models
from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin, BaseUserManager
from django.conf import settings

User = settings.AUTH_USER_MODEL

# ==========================
# Custom User Manager
# ==========================
class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("Email is required")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save()
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("enabled", True)
        return self.create_user(email, password, **extra_fields)


# ==========================
# Roles Model
# ==========================
class Role(models.Model):
    name = models.CharField(max_length=30, unique=True)

    def __str__(self):
        return self.name


# ==========================
# User Model
# ==========================
class User(AbstractBaseUser, PermissionsMixin):
    firstname = models.CharField(max_length=100)
    lastname = models.CharField(max_length=100)
    email = models.EmailField(unique=True)
    password = models.CharField(max_length=255)
    enabled = models.BooleanField(default=False)
    verification_code = models.CharField(max_length=6, blank=True, null=True)

    phone_number = models.CharField(max_length=20, blank=True, null=True)
    organization_name = models.CharField(max_length=255, blank=True, null=True)
    
    roles = models.ManyToManyField(Role, related_name="users")

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []

    objects = UserManager()

    def __str__(self):
        return f"{self.firstname} {self.lastname}"


# ==========================
# Event Model
# ==========================
class Event(models.Model):
    title = models.CharField(max_length=200)                # nom
    description = models.TextField(blank=True)              # description
    date_start = models.DateTimeField()                     # date + heure début
    date_end = models.DateTimeField(null=True, blank=True)  # date + heure fin 
    lieu = models.CharField(max_length=255)                 # lieu
    photo = models.ImageField(upload_to='event_photos/', null=True, blank=True)
    organizer = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="events_organized",
        null=True,
        blank=True
    )
    participants = models.ManyToManyField(
        User,
        related_name="events",
        through="Reservation",
        through_fields=('event', 'participant'),
        blank=True
    )
    def __str__(self):
        return self.title


# ==========================
# Reservation Model (association table)
# ==========================
class Reservation(models.Model):
    participant = models.ForeignKey(User, on_delete=models.CASCADE, related_name="reservations")
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name="reservations")
    organizer = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="reservations_as_organizer"   
    )   
    date_particip = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("participant", "event")

    def __str__(self):
        return f"{self.participant} → {self.event}"
