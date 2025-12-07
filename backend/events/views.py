
# views.py
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, generics, permissions
from rest_framework_simplejwt.tokens import RefreshToken
from .models import User, Event

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, generics
from rest_framework_simplejwt.tokens import RefreshToken

from .models import User
from .serializers import (
    UserSignupSerializer,
    OrganizerSignupSerializer,
    LoginSerializer,
    EventSerializer
)

# ---------------------------
# Signup utilisateur normal
# ---------------------------
class UserSignupView(generics.CreateAPIView):
    serializer_class = UserSignupSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)

        if serializer.is_valid():
            user = serializer.save()

            return Response({
                "message": "Utilisateur créé avec succès",
                "user_id": user.id,
                "roles": ["user"]
            }, status=status.HTTP_201_CREATED)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ---------------------------
# Signup organisateur
# ---------------------------
class OrganizerSignupView(generics.CreateAPIView):
    serializer_class = OrganizerSignupSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)

        if serializer.is_valid():
            user = serializer.save()

            return Response({
                "message": "Organisateur créé avec succès",
                "user_id": user.id,
                "roles": ["organizer", "user"]
            }, status=status.HTTP_201_CREATED)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ---------------------------
# Vérification Email
# ---------------------------
class VerifyEmailView(APIView):
    def post(self, request):
        email = request.data.get("email")
        code = request.data.get("code")

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            return Response({"error": "Utilisateur introuvable"}, status=404)

        if user.verification_code != code:
            return Response({"error": "Code incorrect"}, status=400)

        user.enabled = True
        user.verification_code = None
        user.save()

        return Response({"message": "Compte vérifié avec succès !"}, status=200)


# ---------------------------
# Login
# ---------------------------
class LoginView(APIView):
    def post(self, request):
        serializer = LoginSerializer(data=request.data)

        if serializer.is_valid():
            user = serializer.validated_data["user"]

            if not user.enabled:
                return Response({"error": "Compte non vérifié."}, status=403)

            refresh = RefreshToken.for_user(user)

            return Response({
                "refresh": str(refresh),
                "access": str(refresh.access_token),
                "user": {
                    "id": user.id,
                    "firstname": user.firstname,
                    "lastname": user.lastname,
                    "email": user.email,
                    "roles": [r.name for r in user.roles.all()]
                }
            }, status=200)

        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

# ===========================
# CREATE EVENT
# ===========================
class EventCreateView(generics.CreateAPIView):
    queryset = Event.objects.all()
    serializer_class = EventSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def perform_create(self, serializer):
        serializer.save(organizer=self.request.user)

# ===========================
# LIST EVENTS
# ===========================
class EventListView(generics.ListAPIView):
    queryset = Event.objects.all()
    serializer_class = EventSerializer


# ===========================
# UPDATE EVENT
# ===========================
class EventUpdateView(generics.UpdateAPIView):
    queryset = Event.objects.all()
    serializer_class = EventSerializer
    permission_classes = [permissions.IsAuthenticated]


# ===========================
# DELETE EVENT
# ===========================
class EventDeleteView(generics.DestroyAPIView):
    queryset = Event.objects.all()
    permission_classes = [permissions.IsAuthenticated]


# class EventViewSet(viewsets.ModelViewSet):
#     queryset = Event.objects.all().order_by('-date_start')
#     serializer_class = EventSerializer
#     permission_classes = [IsOrganizerOrReadOnly]
    

#     def get_permissions(self):
#         if self.request.method in permissions.SAFE_METHODS:
#             return [permissions.AllowAny()]
#         return [permissions.IsAuthenticated(), IsOrganizerOrReadOnly()]

#     def perform_create(self, serializer):
#         if self.request.user.is_authenticated:
#             serializer.save(organizer=self.request.user)
# @api_view(['GET'])
# def test_auth(request):
#     return Response({"user": str(request.user)})