from django.contrib.auth.models import User
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class Category(models.Model):
    name = models.CharField(max_length=50)

    class Meta:
        ordering = ("name",)

    def __str__(self) -> str:
        return self.name


class Car(models.Model):
    STATUS_PENDING = "Pending"
    STATUS_APPROVED = "Approved"
    STATUS_REJECTED = "Rejected"
    STATUS_SOLD = "Sold"
    STATUS_CHOICES = (
        (STATUS_PENDING, "Pending"),
        (STATUS_APPROVED, "Approved"),
        (STATUS_REJECTED, "Rejected"),
        (STATUS_SOLD, "Sold"),
    )

    name = models.CharField(max_length=100)
    price = models.IntegerField()
    color = models.CharField(max_length=50)
    fuel_type = models.CharField(max_length=50)
    description = models.TextField()
    image = models.ImageField(upload_to="car_images/")
    image2 = models.ImageField(upload_to="car_images/", null=True, blank=True)
    image3 = models.ImageField(upload_to="car_images/", null=True, blank=True)
    image4 = models.ImageField(upload_to="car_images/", null=True, blank=True)
    image5 = models.ImageField(upload_to="car_images/", null=True, blank=True)
    category = models.ForeignKey(Category, on_delete=models.CASCADE)
    seller = models.ForeignKey(User, on_delete=models.CASCADE)
    is_sold = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    favorites = models.ManyToManyField(User, related_name="favorited_cars", blank=True)
    chassis_number = models.CharField(max_length=17, unique=True, null=True, blank=True)
    registration_number = models.CharField(max_length=15, unique=True, null=True, blank=True)
    purchase_date = models.DateField(null=True, blank=True)
    kms_driven = models.PositiveIntegerField(default=0)
    location = models.CharField(max_length=100, null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_PENDING)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self) -> str:
        return self.name

    def save(self, *args, **kwargs):
        if self.status == self.STATUS_SOLD or self.is_sold:
            self.status = self.STATUS_SOLD
            self.is_sold = True
        else:
            self.is_sold = False
        super().save(*args, **kwargs)

    @property
    def brand(self) -> str:
        return self.name.split()[0] if self.name else ""

    @property
    def gallery_images(self) -> list:
        return [
            image
            for image in (self.image, self.image2, self.image3, self.image4, self.image5)
            if image
        ]

    @property
    def display_location(self) -> str:
        return self.location or "Location not specified"

    @property
    def status_class(self) -> str:
        return {
            self.STATUS_PENDING: "status-pending",
            self.STATUS_APPROVED: "status-success",
            self.STATUS_REJECTED: "status-danger",
            self.STATUS_SOLD: "status-warning",
        }.get(self.status, "status-neutral")


class Report(models.Model):
    car = models.ForeignKey(Car, on_delete=models.CASCADE, related_name="reports")
    reported_by = models.ForeignKey(User, on_delete=models.CASCADE)
    reason = models.CharField(max_length=200)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self) -> str:
        return f"Report for {self.car.name} by {self.reported_by.username}"


class Review(models.Model):
    seller = models.ForeignKey(User, on_delete=models.CASCADE, related_name="reviews_received")
    reviewer = models.ForeignKey(User, on_delete=models.CASCADE, related_name="reviews_written")
    rating = models.IntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    comment = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self) -> str:
        return f"{self.rating}-star review for {self.seller.username}"





class UserProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="profile")
    mobile_number = models.CharField(max_length=15)
    aadhaar_number = models.CharField(max_length=12)
    otp = models.CharField(max_length=6, blank=True, null=True)
    is_verified = models.BooleanField(default=False)
    wishlist = models.ManyToManyField("Car", related_name="wishlisted_by", blank=True)

    def __str__(self) -> str:
        return self.user.username


class Message(models.Model):
    car = models.ForeignKey(Car, on_delete=models.CASCADE, related_name='car_messages')
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sent_messages')
    recipient = models.ForeignKey(User, on_delete=models.CASCADE, related_name='received_messages')
    content = models.TextField()
    is_read = models.BooleanField(default=False)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['timestamp']

    def __str__(self):
        return f"{self.sender.username} -> {self.recipient.username} ({self.car.name})"