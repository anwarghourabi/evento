
#permissions.py
from rest_framework import permissions
from rest_framework.permissions import BasePermission

class IsOrganizerOrReadOnly(permissions.BasePermission):
    """
    Allow creation for authenticated users.
    Only organizer (or superuser) can modify/delete.
    Read-only for others.
    """

    def has_permission(self, request, view):
        # Tout utilisateur authentifié peut créer
        if request.method == 'POST':
            return request.user and request.user.is_authenticated
        # GET, HEAD, OPTIONS autorisés pour tous
        if request.method in permissions.SAFE_METHODS:
            return True
        return True

    def has_object_permission(self, request, view, obj):
        # Lecture autorisée pour tous
        if request.method in permissions.SAFE_METHODS:
            return True
        # Modification autorisée seulement pour superuser ou organisateur
        if request.user and request.user.is_superuser:
            return True
        return obj.organizer == request.user


class IsOrganizer(BasePermission):
    def has_object_permission(self, request, view, obj):
        return obj.organizer == request.user
