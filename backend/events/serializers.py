from rest_framework import serializers
from django.contrib.auth import authenticate
from .models import Reservation, User, Role, Event
from django.core.mail import send_mail
import random
import logging

logger = logging.getLogger(__name__)


# ==========================
# USER SERIALIZERS
# ==========================

class OrganizerSignupSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "firstname",
            "lastname",
            "email",
            "password",
            "organization_name",
            "phone_number",
        ]
        extra_kwargs = {"password": {"write_only": True}}

    def create(self, validated_data):
        password = validated_data.pop("password")
        verification_code = str(random.randint(100000, 999999))
        
        user = User.objects.create(
            enabled=False,
            verification_code=verification_code,
            **validated_data
        )
        user.set_password(password)
        user.save()

        # Assigner roles ORGANIZER + USER
        role_user, _ = Role.objects.get_or_create(name="user")
        role_org, _ = Role.objects.get_or_create(name="organizer")

        user.roles.add(role_user)
        user.roles.add(role_org)

        # Envoyer email de vérification
        try:
            send_mail(
                subject="Votre code de vérification",
                message=f"Votre code de vérification est : {verification_code}",
                from_email="noreply@votreapp.com",
                recipient_list=[user.email],
                fail_silently=False,
            )
        except Exception as e:
            logger.error(f"Erreur envoi email pour {user.email}: {e}")

        return user


class UserSignupSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["firstname", "lastname", "email", "password"]
        extra_kwargs = {"password": {"write_only": True}}

    def create(self, validated_data):
        password = validated_data.pop("password")
        verification_code = str(random.randint(100000, 999999))

        user = User.objects.create(
            enabled=False,  # Changé à False pour cohérence
            verification_code=verification_code,
            **validated_data
        )
        user.set_password(password)
        user.save()

        # Assigner rôle USER
        role_user, _ = Role.objects.get_or_create(name="user")
        user.roles.add(role_user)

        # Envoyer email de vérification
        try:
            send_mail(
                subject="Votre code de vérification",
                message=f"Votre code de vérification est : {verification_code}",
                from_email="noreply@votreapp.com",
                recipient_list=[user.email],
                fail_silently=False,
            )
        except Exception as e:
            logger.error(f"Erreur envoi email pour {user.email}: {e}")

        return user


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField()

    def validate(self, data):
        user = authenticate(
            email=data.get("email"),
            password=data.get("password")
        )
        if not user:
            raise serializers.ValidationError("Email ou mot de passe incorrect.")

        if not user.enabled:
            raise serializers.ValidationError("Votre compte n'est pas encore activé.")

        data["user"] = user
        return data


# ==========================
# EVENT SERIALIZERS
# ==========================

class EventSerializer(serializers.ModelSerializer):
    """Serializer complet pour les événements"""
    organizer_name = serializers.SerializerMethodField()
    available_places = serializers.ReadOnlyField()
    is_full = serializers.ReadOnlyField()
    type_display = serializers.CharField(source='get_type_display', read_only=True)
    
    class Meta:
        model = Event
        fields = [
            'id',
            'title',
            'type',
            'type_display',
            'description',
            'date_start',
            'date_end',
            'lieu',
            'max_participants',
            'available_places',
            'is_full',
            'photo',
            'organizer',
            'organizer_name',
            'created_at',
            'updated_at',
        ]
        read_only_fields = ['organizer', 'created_at', 'updated_at']
    
    def get_organizer_name(self, obj):
        """Retourne le nom complet de l'organisateur"""
        if obj.organizer:
            return f"{obj.organizer.firstname} {obj.organizer.lastname}"
        return None
    
    def validate(self, data):
        """Validation personnalisée"""
        # Vérifier que date_end > date_start
        if data.get('date_end') and data.get('date_start'):
            if data['date_end'] <= data['date_start']:
                raise serializers.ValidationError({
                    "date_end": "La date de fin doit être après la date de début"
                })
        
        # Vérifier que max_participants est positif ou zéro
        max_participants = data.get('max_participants')
        if max_participants is not None and max_participants < 0:
            raise serializers.ValidationError({
                "max_participants": "Le nombre de participants ne peut pas être négatif"
            })
        
        return data


class EventCreateSerializer(serializers.ModelSerializer):
    """Serializer spécifique pour la création d'événements"""
    
    class Meta:
        model = Event
        fields = [
            'title',
            'type',
            'description',
            'date_start',
            'date_end',
            'lieu',
            'max_participants',
            'photo',
        ]
    
    def validate(self, data):
        """Validation des données"""
        if data.get('date_end') and data.get('date_start'):
            if data['date_end'] <= data['date_start']:
                raise serializers.ValidationError({
                    "date_end": "La date de fin doit être après la date de début"
                })
        
        max_participants = data.get('max_participants', 0)
        if max_participants < 0:
            raise serializers.ValidationError({
                "max_participants": "Le nombre de participants ne peut pas être négatif"
            })
        
        return data


class EventListSerializer(serializers.ModelSerializer):
    """Serializer optimisé pour la liste d'événements"""
    organizer_name = serializers.SerializerMethodField()
    type_display = serializers.CharField(source='get_type_display', read_only=True)
    available_places = serializers.ReadOnlyField()
    is_full = serializers.ReadOnlyField()
    
    class Meta:
        model = Event
        fields = [
            'id',
            'title',
            'type',
            'type_display',
            'date_start',
            'date_end',
            'lieu',
            'max_participants',
            'available_places',
            'is_full',
            'photo',
            'organizer_name',
        ]
    
    def get_organizer_name(self, obj):
        if obj.organizer:
            return f"{obj.organizer.firstname} {obj.organizer.lastname}"
        return None
    
class ReservationSerializer(serializers.ModelSerializer):
    """Sérialiser une réservation complète"""
    participant_name = serializers.CharField(
        source='participant.get_full_name', 
        read_only=True
    )
    event_title = serializers.CharField(
        source='event.title', 
        read_only=True
    )
    event_date = serializers.DateTimeField(
        source='event.date_start', 
        read_only=True
    )

    class Meta:
        model = Reservation
        fields = [
            'id',
            'participant',
            'participant_name',
            'event',
            'event_title',
            'event_date',
            'status',
            'date_particip'
        ]
        read_only_fields = ['id', 'date_particip', 'participant']


class ReservationCreateSerializer(serializers.ModelSerializer):
    """Sérialiser la création d'une réservation"""
    
    class Meta:
        model = Reservation
        fields = ['event']
    
    def validate(self, data):
        """Valider la réservation"""
        event = data['event']
        user = self.context['request'].user
        
        # Vérifier si l'utilisateur est déjà inscrit
        if Reservation.objects.filter(
            event=event, 
            participant=user,
            status='confirmed'
        ).exists():
            raise serializers.ValidationError(
                "Vous êtes déjà inscrit à cet événement."
            )
        
        # Vérifier si l'événement est complet
        if event.is_full:
            raise serializers.ValidationError(
                "Cet événement est complet."
            )
        
        return data
    
    def create(self, validated_data):
        """Créer la réservation"""
        user = self.context['request'].user
        validated_data['participant'] = user
        validated_data['status'] = 'confirmed'
        return super().create(validated_data)


class UserReservationsSerializer(serializers.ModelSerializer):
    """Sérialiser les réservations d'un utilisateur avec détails de l'événement"""
    event_details = serializers.SerializerMethodField()
    
    class Meta:
        model = Reservation
        fields = ['id', 'participant', 'event', 'event_details', 'status', 'date_particip']
        read_only_fields = ['id', 'date_particip', 'participant']
    
    def get_event_details(self, obj):
        """Retourner les détails complets de l'événement"""
        event = obj.event
        organizer_name = 'Non assigné'
        
        if event.organizer:
            organizer_name = f"{event.organizer.firstname} {event.organizer.lastname}"
        
        return {
            'id': event.id,
            'title': event.title,
            'type': event.type,
            'type_display': event.get_type_display(),
            'date_start': event.date_start,
            'date_end': event.date_end,
            'lieu': event.lieu,
            'max_participants': event.max_participants,
            'available_places': event.available_places,
            'organizer_name': organizer_name
        }
