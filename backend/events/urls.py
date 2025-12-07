from rest_framework.routers import DefaultRouter
from django.urls import path
from .views import EventCreateView, EventDeleteView, EventListView, EventUpdateView, OrganizerSignupView, LoginView, UserSignupView, VerifyEmailView

# router = DefaultRouter()
# router.register(r'events', EventViewSet, basename='event')

urlpatterns = [
    path("signup/user/", UserSignupView.as_view(), name="signup-user"),
    path("signup/organizer/", OrganizerSignupView.as_view(), name="signup-organizer"),
    path("login/", LoginView.as_view(), name="login"),
    path("verify-email/", VerifyEmailView.as_view(), name="verify-email"),
    path("events/", EventListView.as_view(), name="event-list"),
    path("events/create/", EventCreateView.as_view(), name="event-create"),
    path("events/<int:pk>/update/", EventUpdateView.as_view(), name="event-update"),
    path("events/<int:pk>/delete/", EventDeleteView.as_view(), name="event-delete"),
]