from django.db import models
from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin, BaseUserManager
from django.conf import settings
from django.core.exceptions import ValidationError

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
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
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
    is_staff = models.BooleanField(default=False)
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
    EVENT_TYPES = [
        ('formation', 'Formation'),
        ('atelier', 'Atelier'),
        ('club', 'Club'),
        ('soiree', 'Soirée'),
        ('conference', 'Conférence'),
        ('seminaire', 'Séminaire'),
        ('autre', 'Autre'),
    ]
    
    title = models.CharField(max_length=200, verbose_name="Titre")
    type = models.CharField(
        max_length=50, 
        choices=EVENT_TYPES, 
        default='autre',
        verbose_name="Type d'événement"
    )
    description = models.TextField(blank=True, verbose_name="Description")
    date_start = models.DateTimeField(verbose_name="Date et heure de début")
    date_end = models.DateTimeField(null=True, blank=True, verbose_name="Date et heure de fin")
    lieu = models.CharField(max_length=255, verbose_name="Lieu")
    max_participants = models.PositiveIntegerField(
        default=0, 
        verbose_name="Nombre maximum de participants",
        help_text="0 = illimité"
    )
    photo = models.ImageField(upload_to='event_photos/', null=True, blank=True)
    
    organizer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="events_organized",
        null=True,
        blank=True,
        verbose_name="Organisateur"
    )
    
    participants = models.ManyToManyField(
        settings.AUTH_USER_MODEL,
        related_name="events",
        through="Reservation",
        through_fields=('event', 'participant'),
        blank=True
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['date_start']
        indexes = [
            models.Index(fields=['date_start']),
            models.Index(fields=['type']),
            models.Index(fields=['organizer']),
        ]
        verbose_name = "Événement"
        verbose_name_plural = "Événements"

    def __str__(self):
        return f"{self.title} ({self.get_type_display()})"
    
    @property
    def available_places(self):
        """Retourne le nombre de places disponibles"""
        if self.max_participants == 0:
            return None  # Illimité
        
        current_reservations = self.reservations.filter(
            status='confirmed'
        ).count()
        return self.max_participants - current_reservations
    
    @property
    def is_full(self):
        """Vérifie si l'événement est complet"""
        if self.max_participants == 0:
            return False  # Illimité
        
        available = self.available_places
        return available is not None and available <= 0
    
    def clean(self):
        """Validation du modèle"""
        if self.date_end and self.date_end <= self.date_start:
            raise ValidationError(
                "La date de fin doit être après la date de début"
            )


# ==========================
# Reservation Model
# ==========================
class Reservation(models.Model):
    STATUS_CHOICES = [
        ('pending', 'En attente'),
        ('confirmed', 'Confirmée'),
        ('cancelled', 'Annulée'),
    ]
    
    participant = models.ForeignKey(
        settings.AUTH_USER_MODEL, 
        on_delete=models.CASCADE, 
        related_name="reservations"
    )
    event = models.ForeignKey(
        Event, 
        on_delete=models.CASCADE, 
        related_name="reservations"
    )
    status = models.CharField(
        max_length=20, 
        choices=STATUS_CHOICES, 
        default='confirmed'
    )
    date_particip = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("participant", "event")
        ordering = ['-date_particip']

    def __str__(self):
        return f"{self.participant} → {self.event} ({self.get_status_display()})"