from django.contrib.auth.views import LogoutView
from django.urls import path
from django.contrib.auth import views as auth_views
from . import views

urlpatterns = [
    # Core Pages
    path('', views.home, name='home'),
    path('car/<int:id>/', views.car_detail, name='car_detail'),
    
    # User Authentication
    path('register/', views.register, name='register'),
    path('login/', auth_views.LoginView.as_view(template_name='login.html'), name='login'),
    path('logout/', auth_views.LogoutView.as_view(next_page='home'), name='logout'),
    
    # Seller Dashboard & Actions
    path('dashboard/', views.dashboard, name='dashboard'),
    path('sell/', views.add_car, name='add_car'),
    path('edit/<int:id>/', views.edit_car, name='edit_car'),
    path('delete/<int:id>/', views.delete_car, name='delete_car'),
    
   # CORRECT WISHLIST PATHS:
    path('wishlist/toggle/<int:car_id>/', views.toggle_wishlist, name='toggle_wishlist'),
    path('wishlist/', views.wishlist_view, name='wishlist'),
    
    # Moderation and Reviews
    path('report/<int:id>/', views.report_car, name='report_car'),
    path('review/<int:seller_id>/', views.add_review, name='add_review'),

    # NEW: Car Comparison Tool
    path('compare/', views.compare, name='compare'),

    

    path('verify-otp/', views.verify_otp, name='verify_otp'),

    path('wishlist/toggle/<int:car_id>/', views.toggle_wishlist, name='toggle_wishlist'),
    path('wishlist/', views.wishlist_view, name='wishlist'),

    path('set-location/', views.set_location, name='set_location'),

    path('chat/<int:car_id>/<int:other_user_id>/', views.chat_room, name='chat_room'),
    path('inbox/', views.inbox, name='inbox'),
]

