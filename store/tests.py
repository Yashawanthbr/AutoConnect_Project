from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from django.urls import reverse

from .models import Car, Category, Message


def tiny_gif(name="car.gif"):
    return SimpleUploadedFile(
        name,
        (
            b"GIF89a\x01\x00\x01\x00\x80\x00\x00"
            b"\x00\x00\x00\xff\xff\xff!\xf9\x04"
            b"\x01\x00\x00\x00\x00,\x00\x00\x00"
            b"\x00\x01\x00\x01\x00\x00\x02\x02"
            b"D\x01\x00;"
        ),
        content_type="image/gif",
    )


class MarketplaceTests(TestCase):
    def setUp(self):
        self.category = Category.objects.create(name="Coupe")
        self.seller = User.objects.create_user(username="seller", password="StrongPass123!")
        self.buyer = User.objects.create_user(username="buyer", password="StrongPass123!")
        self.car = Car.objects.create(
            seller=self.seller,
            category=self.category,
            name="Toyota Camry",
            price=850000,
            color="White",
            fuel_type="Petrol",
            description="Well maintained sedan with a clean service record and premium interior.",
            image=tiny_gif(),
            registration_number="KA01AB1234",
            chassis_number="ABCDEFGH123456789",
            kms_driven=24000,
            status=Car.STATUS_APPROVED,
        )

    def test_home_page_renders(self):
        response = self.client.get(reverse("home"))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Toyota Camry")

    def test_register_and_verify_flow(self):
        response = self.client.post(
            reverse("register"),
            {
                "username": "newuser",
                "email": "new@example.com",
                "mobile_number": "9876543210",
                "aadhaar_number": "123456789012",
                "password1": "BetterPass123!",
                "password2": "BetterPass123!",
            },
        )
        self.assertRedirects(response, reverse("verify_otp"))

        user = User.objects.get(username="newuser")
        self.assertFalse(user.is_active)
        otp = user.profile.otp

        response = self.client.post(reverse("verify_otp"), {"otp": otp})
        user.refresh_from_db()
        self.assertRedirects(response, reverse("login"))
        self.assertTrue(user.is_active)
        self.assertTrue(user.profile.is_verified)

    def test_add_car_requires_login(self):
        response = self.client.get(reverse("add_car"))
        self.assertEqual(response.status_code, 302)
        self.assertIn(reverse("login"), response.url)

    def test_logged_in_user_can_add_listing(self):
        self.client.force_login(self.seller)
        response = self.client.post(
            reverse("add_car"),
            {
                "name": "Hyundai Venue",
                "category": self.category.id,
                "price": 980000,
                "color": "Blue",
                "fuel_type": "Diesel",
                "description": "Compact SUV in great condition with recent servicing and full paperwork.",
                "image": tiny_gif("venue.gif"),
                "chassis_number": "ZXCVBNMASDFGHJKL1",
                "registration_number": "KA02CD4321",
                "purchase_date": "2024-01-15",
                "kms_driven": 12000,
                "location": "Bengaluru",
            },
        )

        self.assertRedirects(response, reverse("dashboard"))
        new_car = Car.objects.get(name="Hyundai Venue")
        self.assertEqual(new_car.status, Car.STATUS_PENDING)
        self.assertEqual(new_car.seller, self.seller)

    def test_wishlist_toggle_works(self):
        self.client.force_login(self.buyer)
        response = self.client.post(
            reverse("toggle_wishlist", args=[self.car.id]),
            {"next": reverse("wishlist")},
        )
        self.assertRedirects(response, reverse("wishlist"))
        self.assertTrue(self.buyer.profile.wishlist.filter(id=self.car.id).exists())

    def test_compare_page_renders_with_two_cars(self):
        second_car = Car.objects.create(
            seller=self.seller,
            category=self.category,
            name="Honda City",
            price=780000,
            color="Silver",
            fuel_type="Petrol",
            description="Trusted city commuter with low mileage and a recent insurance renewal.",
            image=tiny_gif("city.gif"),
            registration_number="KA03EF5678",
            chassis_number="LMNOPQRST12345678",
            kms_driven=18000,
            status=Car.STATUS_APPROVED,
        )
        response = self.client.get(reverse("compare"), {"cars": f"{self.car.id},{second_car.id}"})
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Honda City")

    def test_chat_room_allows_buyer_and_seller(self):
        Message.objects.create(
            sender=self.buyer,
            recipient=self.seller,
            car=self.car,
            content="Is the car still available?",
        )
        self.client.force_login(self.seller)
        response = self.client.get(reverse("chat_room", args=[self.car.id, self.buyer.id]))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Is the car still available?")
