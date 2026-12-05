from django.contrib import admin

from .models import Car, Category, Message, Report, Review, UserProfile


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name",)
    search_fields = ("name",)


@admin.register(Car)
class CarAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "seller",
        "category",
        "registration_number",
        "price",
        "status",
        "created_at",
    )
    list_filter = ("status", "category", "fuel_type", "created_at")
    list_editable = ("status",)
    search_fields = ("name", "registration_number", "chassis_number", "seller__username")
    autocomplete_fields = ("seller", "category")


@admin.register(Report)
class ReportAdmin(admin.ModelAdmin):
    list_display = ("car", "reported_by", "reason", "created_at")
    search_fields = ("car__name", "reported_by__username", "reason")
    autocomplete_fields = ("car", "reported_by")


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ("seller", "reviewer", "rating", "created_at")
    search_fields = ("seller__username", "reviewer__username", "comment")
    autocomplete_fields = ("seller", "reviewer")


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ("car", "sender", "recipient", "timestamp")
    list_filter = ["timestamp"]
    search_fields = ("car__name", "sender__username", "recipient__username", "content")
    autocomplete_fields = ("car", "sender", "recipient")


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = ("user", "mobile_number", "is_verified")
    search_fields = ("user__username", "mobile_number", "aadhaar_number")
    autocomplete_fields = ("user",)
