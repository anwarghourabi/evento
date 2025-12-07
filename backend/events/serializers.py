
#serializers.py
from rest_framework import serializers
from django.contrib.auth import authenticate
from .models import User, Role,Event
from django.core.mail import send_mail
import random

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

        # assigner roles ORGANIZER + USER
        role_user, _ = Role.objects.get_or_create(name="user")
        role_org, _ = Role.objects.get_or_create(name="organizer")

        user.roles.add(role_user)
        user.roles.add(role_org)

        # 🔥 envoyer email
        send_mail(
            subject="Votre code de vérification",
            message=f"Votre code de vérification est : {verification_code}",
            from_email="noreply@votreapp.com",
            recipient_list=[user.email],
            fail_silently=False,
        )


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
            enabled=True,  
            verification_code=verification_code,
            **validated_data
        )
        user.set_password(password)
        user.save()

        # assigner rôle USER
        role_user, _ = Role.objects.get_or_create(name="user")
        user.roles.add(role_user)

        # 🔥 envoyer email
        send_mail(
            subject="Votre code de vérification",
            message=f"Votre code de vérification est : {verification_code}",
            from_email="noreply@votreapp.com",
            recipient_list=[user.email],
            fail_silently=False,
        )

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
    
    
class EventSerializer(serializers.ModelSerializer):

    class Meta:
        model = Event
        fields = [
            "id",
            "title",
            "description",
            "date_start",
            "date_end",
            "lieu",
            "photo",
            "organizer"
        ]
        read_only_fields = ["organizer"]

# class EventSerializer(serializers.ModelSerializer):
#     organizer = serializers.ReadOnlyField(source='organizer.email')  # ou 'organizer.id' selon préférence
#     photo = serializers.ImageField(required=False, allow_null=True)

#     class Meta:
#         model = Event
#         fields = [
#             'id', 'title', 'description', 'date_start', 'date_end',
#             'lieu', 'photo', 'organizer'
#         ]
