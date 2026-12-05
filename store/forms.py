from __future__ import annotations

import random
from datetime import date

from django import forms
from django.contrib.auth.forms import AuthenticationForm
from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError

from .models import Car, Message, Report, Review, UserProfile


class StyledAuthenticationForm(AuthenticationForm):
    username = forms.CharField(
        widget=forms.TextInput(
            attrs={
                "placeholder": "Enter your username",
                "autocomplete": "username",
            }
        )
    )
    password = forms.CharField(
        widget=forms.PasswordInput(
            attrs={
                "placeholder": "Enter your password",
                "autocomplete": "current-password",
            }
        )
    )


class RegistrationForm(forms.Form):
    username = forms.CharField(
        max_length=150,
        widget=forms.TextInput(attrs={"placeholder": "Choose a username"}),
    )
    email = forms.EmailField(
        widget=forms.EmailInput(attrs={"placeholder": "you@example.com"}),
    )
    mobile_number = forms.CharField(
        max_length=10,
        widget=forms.TextInput(attrs={"placeholder": "10-digit mobile number", "inputmode": "numeric"}),
    )
    aadhaar_number = forms.CharField(
        max_length=12,
        widget=forms.TextInput(attrs={"placeholder": "12-digit Aadhaar number", "inputmode": "numeric"}),
    )
    password1 = forms.CharField(
        widget=forms.PasswordInput(attrs={"placeholder": "Create a strong password"}),
    )
    password2 = forms.CharField(
        widget=forms.PasswordInput(attrs={"placeholder": "Repeat your password"}),
    )

    def clean_username(self) -> str:
        username = self.cleaned_data["username"].strip()
        if User.objects.filter(username__iexact=username).exists():
            raise ValidationError("That username is already in use.")
        return username

    def clean_mobile_number(self) -> str:
        mobile_number = "".join(filter(str.isdigit, self.cleaned_data["mobile_number"]))
        if len(mobile_number) != 10:
            raise ValidationError("Enter a valid 10-digit mobile number.")
        return mobile_number

    def clean_aadhaar_number(self) -> str:
        aadhaar_number = "".join(filter(str.isdigit, self.cleaned_data["aadhaar_number"]))
        if len(aadhaar_number) != 12:
            raise ValidationError("Enter a valid 12-digit Aadhaar number.")
        return aadhaar_number

    def clean(self) -> dict:
        cleaned_data = super().clean()
        password1 = cleaned_data.get("password1")
        password2 = cleaned_data.get("password2")

        if password1 and password2 and password1 != password2:
            raise ValidationError("Passwords do not match.")

        if password1:
            validate_password(password1)

        return cleaned_data

    def save(self) -> tuple[User, str]:
        generated_otp = f"{random.randint(100000, 999999):06d}"
        user = User.objects.create_user(
            username=self.cleaned_data["username"],
            email=self.cleaned_data["email"],
            password=self.cleaned_data["password1"],
            is_active=False,
        )
        UserProfile.objects.update_or_create(
            user=user,
            defaults={
                "mobile_number": self.cleaned_data["mobile_number"],
                "aadhaar_number": self.cleaned_data["aadhaar_number"],
                "otp": generated_otp,
                "is_verified": False,
            },
        )
        return user, generated_otp


class OTPVerificationForm(forms.Form):
    otp = forms.CharField(
        max_length=6,
        min_length=6,
        widget=forms.TextInput(attrs={"placeholder": "Enter the 6-digit OTP", "inputmode": "numeric"}),
    )


class CarForm(forms.ModelForm):
    fuel_type = forms.ChoiceField(
        choices=[
            ("Petrol", "Petrol"),
            ("Diesel", "Diesel"),
            ("Electric", "Electric"),
            ("Hybrid", "Hybrid"),
            ("CNG", "CNG"),
        ]
    )

    class Meta:
        model = Car
        fields = [
            "name",
            "category",
            "price",
            "color",
            "fuel_type",
            "chassis_number",
            "registration_number",
            "purchase_date",
            "kms_driven",
            "location",
            "description",
            "image",
            "image2",
            "image3",
            "image4",
            "image5",
        ]
        widgets = {
            "name": forms.TextInput(attrs={"placeholder": "e.g. Honda City ZX"}),
            "price": forms.NumberInput(attrs={"placeholder": "e.g. 850000"}),
            "color": forms.TextInput(attrs={"placeholder": "e.g. Pearl White"}),
            "chassis_number": forms.TextInput(attrs={"placeholder": "17-character VIN"}),
            "registration_number": forms.TextInput(attrs={"placeholder": "e.g. KA-01-AB-1234"}),
            "kms_driven": forms.NumberInput(attrs={"placeholder": "e.g. 32000"}),
            "location": forms.TextInput(attrs={"placeholder": "e.g. Bengaluru"}),
            "purchase_date": forms.DateInput(attrs={"type": "date"}),
            "description": forms.Textarea(
                attrs={"rows": 5, "placeholder": "Describe condition, ownership history, features, and service details"}
            ),
        }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.fields["location"].widget.attrs["list"] = "city-options"

    def clean_price(self) -> int:
        price = self.cleaned_data["price"]
        if price < 10000:
            raise ValidationError("Please enter a realistic market price above Rs. 10,000.")
        return price

    def clean_description(self) -> str:
        description = self.cleaned_data["description"].strip()
        if len(description) < 20:
            raise ValidationError("Add a fuller description so buyers understand the car condition.")

        spam_keywords = ["lottery", "free money", "click here", "crypto", "giveaway", "wire transfer"]
        lowered = description.lower()
        for keyword in spam_keywords:
            if keyword in lowered:
                raise ValidationError(f"The description contains blocked spam wording: '{keyword}'.")
        return description

    def clean_chassis_number(self) -> str:
        chassis_number = self.cleaned_data.get("chassis_number", "")
        if chassis_number:
            chassis_number = chassis_number.upper().strip()
            if len(chassis_number) != 17:
                raise ValidationError("Chassis number must be exactly 17 characters.")
        return chassis_number

    def clean_registration_number(self) -> str:
        registration_number = self.cleaned_data.get("registration_number", "")
        return registration_number.upper().strip()

    def clean_purchase_date(self):
        purchase_date = self.cleaned_data.get("purchase_date")
        if purchase_date and purchase_date > date.today():
            raise ValidationError("Purchase date cannot be in the future.")
        return purchase_date

    def clean(self) -> dict:
        cleaned_data = super().clean()
        image = cleaned_data.get("image")
        if not self.instance.pk and not image:
            self.add_error("image", "A main car image is required.")
        return cleaned_data


class ReviewForm(forms.ModelForm):
    class Meta:
        model = Review
        fields = ["rating", "comment"]
        widgets = {
            "rating": forms.Select(
                choices=[(5, "5 stars"), (4, "4 stars"), (3, "3 stars"), (2, "2 stars"), (1, "1 star")]
            ),
            "comment": forms.Textarea(attrs={"rows": 4, "placeholder": "Share your buying experience"}),
        }


class ReportForm(forms.ModelForm):
    reason = forms.ChoiceField(
        choices=[
            ("Fake or misleading information", "Fake or misleading information"),
            ("Suspicious pricing", "Suspicious pricing"),
            ("Inappropriate content", "Inappropriate content"),
            ("Seller seems fraudulent", "Seller seems fraudulent"),
        ]
    )

    class Meta:
        model = Report
        fields = ["reason"]


class ChatMessageForm(forms.ModelForm):
    class Meta:
        model = Message
        fields = ["content"]
        widgets = {
            "content": forms.TextInput(
                attrs={
                    "placeholder": "Type your message",
                    "autocomplete": "off",
                }
            )
        }


class LocationForm(forms.Form):
    location = forms.CharField(max_length=100)
