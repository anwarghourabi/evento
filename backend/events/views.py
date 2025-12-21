from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, generics, permissions
from rest_framework_simplejwt.tokens import RefreshToken
from django.db.models import Q

from .permissions import IsOrganizer, IsOrganizerOrReadOnly
from .models import Reservation, User, Event
from .serializers import (
    ReservationSerializer,
    UserReservationsSerializer,
    UserSignupSerializer,
    OrganizerSignupSerializer,
    LoginSerializer,
    EventSerializer,
    EventCreateSerializer,
    EventListSerializer
)


# ========================================
# AUTHENTICATION VIEWS
# ========================================

class UserSignupView(generics.CreateAPIView):
    """Inscription utilisateur normal"""
    serializer_class = UserSignupSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)

        if serializer.is_valid():
            user = serializer.save()

            return Response({
                "message": "Utilisateur créé avec succès. Vérifiez votre email.",
                "user_id": user.id,
                "roles": ["user"]
            }, status=status.HTTP_201_CREATED)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class OrganizerSignupView(generics.CreateAPIView):
    """Inscription organisateur"""
    serializer_class = OrganizerSignupSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)

        if serializer.is_valid():
            user = serializer.save()

            return Response({
                "message": "Organisateur créé avec succès. Vérifiez votre email.",
                "user_id": user.id,
                "roles": ["organizer", "user"]
            }, status=status.HTTP_201_CREATED)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class VerifyEmailView(APIView):
    """Vérification de l'email avec code"""
    def post(self, request):
        email = request.data.get("email")
        code = request.data.get("code")

        if not email or not code:
            return Response(
                {"error": "Email et code sont requis"}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            return Response(
                {"error": "Utilisateur introuvable"}, 
                status=status.HTTP_404_NOT_FOUND
            )

        if user.verification_code != code:
            return Response(
                {"error": "Code incorrect"}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        user.enabled = True
        user.verification_code = None
        user.save()

        return Response(
            {"message": "Compte vérifié avec succès !"}, 
            status=status.HTTP_200_OK
        )


class LoginView(APIView):
    """Connexion utilisateur"""
    def post(self, request):
        serializer = LoginSerializer(data=request.data)

        if serializer.is_valid():
            user = serializer.validated_data["user"]

            if not user.enabled:
                return Response(
                    {"error": "Compte non vérifié. Vérifiez votre email."}, 
                    status=status.HTTP_403_FORBIDDEN
                )

            refresh = RefreshToken.for_user(user)

            return Response({
                "refresh": str(refresh),
                "access": str(refresh.access_token),
                "user": {
                    "id": user.id,
                    "firstname": user.firstname,
                    "lastname": user.lastname,
                    "email": user.email,
                    "roles": [{"id": r.id, "name": r.name} for r in user.roles.all()]
                }
            }, status=status.HTTP_200_OK)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

# ========================================
# EVENT VIEWS
# ========================================

class EventCreateView(generics.CreateAPIView):
    """Création d'un événement (organisateurs uniquement)"""
    queryset = Event.objects.all()
    serializer_class = EventCreateSerializer
    permission_classes = [permissions.IsAuthenticated, IsOrganizer]

    def perform_create(self, serializer):
        """Assigner automatiquement l'organisateur"""
        return serializer.save(organizer=self.request.user)

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        
        if serializer.is_valid():
            event = self.perform_create(serializer)
            
            # Utiliser EventSerializer pour la réponse avec tous les champs
            response_serializer = EventSerializer(event)
            return Response(
                response_serializer.data, 
                status=status.HTTP_201_CREATED
            )
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class EventListView(generics.ListAPIView):
    """Liste de tous les événements (public)"""
    queryset = Event.objects.select_related('organizer').all()
    serializer_class = EventListSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        """Filtrage optionnel par type d'événement"""
        queryset = super().get_queryset()
        event_type = self.request.query_params.get('type', None)
        
        if event_type:
            queryset = queryset.filter(type=event_type)
        
        return queryset


class EventDetailView(generics.RetrieveAPIView):
    """Détail d'un événement"""
    queryset = Event.objects.select_related('organizer').all()
    serializer_class = EventSerializer
    permission_classes = [permissions.AllowAny]


class EventUpdateView(generics.UpdateAPIView):
    """Modification d'un événement (propriétaire uniquement)"""
    queryset = Event.objects.all()
    serializer_class = EventSerializer
    permission_classes = [permissions.IsAuthenticated, IsOrganizerOrReadOnly]

    def get_queryset(self):
        """L'utilisateur ne peut modifier que ses propres événements"""
        return Event.objects.filter(organizer=self.request.user)


class EventDeleteView(generics.DestroyAPIView):
    """Suppression d'un événement (propriétaire uniquement)"""
    queryset = Event.objects.all()
    permission_classes = [permissions.IsAuthenticated, IsOrganizerOrReadOnly]

    def get_queryset(self):
        """L'utilisateur ne peut supprimer que ses propres événements"""
        return Event.objects.filter(organizer=self.request.user)


class MyEventsView(generics.ListAPIView):
    """Liste des événements créés par l'organisateur connecté"""
    serializer_class = EventListSerializer
    permission_classes = [permissions.IsAuthenticated, IsOrganizer]

    def get_queryset(self):
        return Event.objects.filter(
            organizer=self.request.user
        ).select_related('organizer')


class EventsByTypeView(generics.ListAPIView):
    """Récupérer les événements par type (ateliers, formations, clubs, etc.)"""
    serializer_class = EventListSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        event_type = self.kwargs.get('type')
        return Event.objects.filter(
            type=event_type
        ).select_related('organizer')


class SearchEventsView(generics.ListAPIView):
    """Recherche d'événements par titre ou description"""
    serializer_class = EventListSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        query = self.request.query_params.get('q', '')
        
        if query:
            return Event.objects.filter(
                Q(title__icontains=query) | 
                Q(description__icontains=query)
            ).select_related('organizer')
        
        return Event.objects.all().select_related('organizer')

# ========================================
# RESERVATION VIEWS
# ========================================

class ReserveEventView(APIView):
    """
    Réserver une place à un événement
    POST /api/events/{eventId}/reserve/
    """
    permission_classes = [permissions.IsAuthenticated]
    
    def post(self, request, event_id):
        try:
            event = Event.objects.get(id=event_id)
        except Event.DoesNotExist:
            return Response(
                {"error": "Événement non trouvé"},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Vérifier si l'utilisateur est déjà inscrit
        if Reservation.objects.filter(
            event=event,
            participant=request.user,
            status='confirmed'
        ).exists():
            return Response(
                {"message": "Vous êtes déjà inscrit à cet événement."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Vérifier si l'événement est complet
        if event.is_full:
            return Response(
                {"message": "Cet événement est complet."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Créer la réservation
        reservation = Reservation.objects.create(
            participant=request.user,
            event=event,
            status='confirmed'
        )
        
        serializer = ReservationSerializer(reservation)
        return Response(
            {
                "message": "Réservation réussie!",
                "reservation": serializer.data
            },
            status=status.HTTP_201_CREATED
        )


class CancelReservationView(APIView):
    """
    Annuler une réservation
    DELETE /api/events/{eventId}/cancel-reservation/
    """
    permission_classes = [permissions.IsAuthenticated]
    
    def delete(self, request, event_id):
        try:
            event = Event.objects.get(id=event_id)
        except Event.DoesNotExist:
            return Response(
                {"error": "Événement non trouvé"},
                status=status.HTTP_404_NOT_FOUND
            )
        
        try:
            reservation = Reservation.objects.get(
                event=event,
                participant=request.user,
                status='confirmed'
            )
        except Reservation.DoesNotExist:
            return Response(
                {"error": "Réservation non trouvée"},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Vérifier le délai d'annulation (48h avant l'événement)
        from django.utils import timezone
        from datetime import timedelta
        
        now = timezone.now()
        cancel_deadline = event.date_start - timedelta(hours=48)
        
        if now >= cancel_deadline:
            return Response(
                {"message": "Vous ne pouvez plus annuler votre réservation (délai de 48h requis)."},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Annuler la réservation
        reservation.status = 'cancelled'
        reservation.save()
        
        return Response(
            {"message": "Réservation annulée avec succès."},
            status=status.HTTP_200_OK
        )


class MyReservationsView(generics.ListAPIView):
    """
    Récupérer toutes les réservations de l'utilisateur connecté
    GET /api/my-reservations/
    """
    serializer_class = UserReservationsSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return Reservation.objects.filter(
            participant=self.request.user,
            status='confirmed'
        ).select_related('event', 'event__organizer')


class UserReservationDetailView(generics.RetrieveAPIView):
    """
    Détail d'une réservation de l'utilisateur
    GET /api/reservations/{reservationId}/
    """
    serializer_class = ReservationSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return Reservation.objects.filter(
            participant=self.request.user
        )


class EventReservationsView(generics.ListAPIView):
    """
    Récupérer toutes les réservations d'un événement (organisateur uniquement)
    GET /api/events/{eventId}/reservations/
    """
    serializer_class = ReservationSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        event_id = self.kwargs.get('event_id')
        
        try:
            event = Event.objects.get(id=event_id)
        except Event.DoesNotExist:
            return Reservation.objects.none()
        
        # Vérifier si l'utilisateur est l'organisateur
        if event.organizer != self.request.user:
            return Reservation.objects.none()
        
        return Reservation.objects.filter(
            event=event,
            status='confirmed'
        ).select_related('participant')


class IsReservedView(APIView):
    """
    Vérifier si l'utilisateur est réservé à un événement
    GET /api/events/{eventId}/is-reserved/
    """
    permission_classes = [permissions.IsAuthenticated]
    
    def get(self, request, event_id):
        try:
            event = Event.objects.get(id=event_id)
        except Event.DoesNotExist:
            return Response(
                {"error": "Événement non trouvé"},
                status=status.HTTP_404_NOT_FOUND
            )
        
        is_reserved = Reservation.objects.filter(
            event=event,
            participant=request.user,
            status='confirmed'
        ).exists()
        
        return Response({
            "is_reserved": is_reserved,
            "event_id": event_id
        }, status=status.HTTP_200_OK)