from rest_framework import permissions


class IsOrganizer(permissions.BasePermission):
    """
    Permission personnalisée pour vérifier si l'utilisateur a le rôle "organizer"
    """
    message = "Vous devez être organisateur pour effectuer cette action."

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        
        # Vérifier si l'utilisateur a le rôle "organizer"
        return request.user.roles.filter(name='organizer').exists()


class IsOrganizerOrReadOnly(permissions.BasePermission):
    """
    Permission personnalisée :
    - Lecture autorisée pour tous
    - Modification/Suppression uniquement pour l'organisateur propriétaire
    """
    message = "Vous devez être le propriétaire de cet événement pour le modifier."

    def has_permission(self, request, view):
        # Lecture autorisée pour tous
        if request.method in permissions.SAFE_METHODS:
            return True
        
        # Modification nécessite l'authentification
        return request.user and request.user.is_authenticated

    def has_object_permission(self, request, view, obj):
        # Lecture autorisée pour tous
        if request.method in permissions.SAFE_METHODS:
            return True
        
        # Vérifier que l'utilisateur est l'organisateur de l'événement
        return obj.organizer == request.user


class IsOwnerOrReadOnly(permissions.BasePermission):
    """
    Permission générique pour propriétaire
    """
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        
        return obj.user == request.user or obj == request.user