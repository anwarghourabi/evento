from django.urls import path
from .views import (
    CancelReservationView,
    EventReservationsView,
    IsReservedView,
    MyReservationsView,
    ReserveEventView,
    UserReservationDetailView,
    
    UserSignupView,
    OrganizerSignupView,
    VerifyEmailView,
    LoginView,
    
    EventCreateView,
    EventListView,
    EventDetailView,
    EventUpdateView,
    EventDeleteView,
    MyEventsView,
    EventsByTypeView,
    SearchEventsView,
)

urlpatterns = [
    # ========================================
    # AUTHENTICATION ROUTES
    # ========================================
    path('auth/signup/user/', UserSignupView.as_view(), name='signup-user'),
    path('auth/signup/organizer/', OrganizerSignupView.as_view(), name='signup-organizer'),
    path('auth/verify-email/', VerifyEmailView.as_view(), name='verify-email'),
    path('auth/login/', LoginView.as_view(), name='login'),
    
    # ========================================
    # EVENT ROUTES
    # ========================================
    
    # CRUD événements
    path('events/', EventListView.as_view(), name='event-list'),
    path('events/create/', EventCreateView.as_view(), name='event-create'),
    path('events/<int:pk>/', EventDetailView.as_view(), name='event-detail'),
    path('events/<int:pk>/update/', EventUpdateView.as_view(), name='event-update'),
    path('events/<int:pk>/delete/', EventDeleteView.as_view(), name='event-delete'),
    
    # Événements de l'organisateur
    path('events/my-events/', MyEventsView.as_view(), name='my-events'),
    
    # Filtrage par type
    path('events/type/<str:type>/', EventsByTypeView.as_view(), name='events-by-type'),
    
    # Recherche
    path('events/search/', SearchEventsView.as_view(), name='events-search'),

    # ========================================
    # RESERVATION ROUTES
    # ========================================
            
    # Réserver un événement
    # POST /api/events/{eventId}/reserve/
    path('events/<int:event_id>/reserve/', ReserveEventView.as_view(), name='reserve-event'),
    
    # Annuler une réservation
    # DELETE /api/events/{eventId}/cancel-reservation/
    path('events/<int:event_id>/cancel-reservation/', CancelReservationView.as_view(), name='cancel-reservation'),
    
    # Vérifier si réservé
    # GET /api/events/{eventId}/is-reserved/
    path('events/<int:event_id>/is-reserved/',IsReservedView.as_view(),name='is-reserved'),
    
    # Mes réservations
    # GET /api/my-reservations/
    path('my-reservations/', MyReservationsView.as_view(), name='my-reservations'),
    
    # Détail d'une réservation
    # GET /api/reservations/{reservationId}/
    path('reservations/<int:pk>/', UserReservationDetailView.as_view(), name='reservation-detail'),
    
    # ========== RÉSERVATIONS ORGANISATEUR ==========
    
    # Lister les réservations d'un événement (organisateur)
    # GET /api/events/{eventId}/reservations/
    path('events/<int:event_id>/reservations/',EventReservationsView.as_view(), name='event-reservations'),
]
