from django.shortcuts import render, get_object_or_404
from .models import Car
from django.contrib.auth.forms import UserCreationForm
from django.shortcuts import redirect
from django.contrib.auth.decorators import login_required
from .forms import CarForm
from .models import Category, Car, Report
from django.db.models import Avg
from .models import Category, Car, Report, Review
from django.contrib.auth.models import User
from django.db.models import Avg, Count
from .models import Category, Car, Report, Review
from .models import Category, Car, Report, Review, Message
from .models import Category, Car, Report, Review, Message, UserProfile
from django.contrib import messages
from deep_translator import GoogleTranslator
from django.db.models import Q
from django.db import IntegrityError
from PIL import Image
from django.contrib.auth.views import LoginView
from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.contrib.auth.models import User
from .models import Car, Message  # Assuming your models are named this
from django.db.models import Q

class CustomLoginView(LoginView):
    template_name = 'login.html'

def home(request):
    cars = Car.objects.all()
    categories = Category.objects.all()

    # Get the raw search query
    q = request.GET.get('q')
    original_query = q # Save what they actually typed
    
    # ... (Keep your other filter variables like category_id, brand, color, etc. here) ...

    # --- THE MULTI-LANGUAGE SEARCH ENGINE ---
    if q:
        try:
            # 1. Translate from any language ('auto') to English ('en')
            translated_q = GoogleTranslator(source='auto', target='en').translate(q)
            translated_q = GoogleTranslator(source='auto', target='en').translate(q)
            
            # X-RAY DEBUG: Let's see what the database actually has!
            all_cars = Car.objects.all()
            print("\n--- SEARCH DEBUG ---")
            for c in all_cars:
                print(f"Car in DB: Name='{c.name}', Brand='{c.brand}', Color='{c.color}'")
            print(f"We are searching for: '{translated_q}'")
            print("--------------------\n")
            
            # 2. DEMO TRICK: Print it to the terminal to show your guide!
            print(f"\n[SEARCH ENGINE] Detected input: '{original_query}'")
            print(f"[SEARCH ENGINE] Translated to English: '{translated_q}'\n")
            
            # 3. Search the database using the English translation
            # We use 'Q' to search the name OR the brand OR the color!
            cars = cars.filter(
                Q(name__icontains=translated_q) | 
                Q(brand__icontains=translated_q) | 
                Q(color__icontains=translated_q)
            )
        except Exception as e:
            print(f"Translation error: {e}")
            # Fallback: if no internet or translation fails, just search what they typed
            cars = cars.filter(name__icontains=q)
            
    # ... (Keep your other 'if' statements for category, brand, etc. here) ...

    return render(request, 'home.html', {
        'cars': cars,
        'categories': categories,
        'original_query': original_query, # Pass this to HTML
        'translated_query': translated_q if q else None # Pass this to HTML
    })

from django.shortcuts import render, get_object_or_404, redirect

def car_detail(request, id):
    car = get_object_or_404(Car, id=id)

    # Fetch all reviews for this specific seller
    seller_reviews = Review.objects.filter(seller=car.seller).order_by('-created_at')

    # Calculate the average rating (out of 5)
    avg_rating_dict = seller_reviews.aggregate(Avg('rating'))
    avg_rating = avg_rating_dict['rating__avg']

    # Round it to 1 decimal place (e.g., 4.5 stars)
    if avg_rating is not None:
        avg_rating = round(avg_rating, 1)
    else:
        avg_rating = 0

    return render(request, 'car_detail.html', {
        'car': car, 
        'seller_reviews': seller_reviews, 
        'avg_rating': avg_rating
    })


import random # Make sure this is at the VERY top of views.py
from django.contrib import messages
from django.contrib.auth.models import User
from .models import UserProfile # and your other models

def register(request):
    # ONLY run this if the user clicks "Submit"
    if request.method == 'POST':
        username = request.POST.get('username')
        email = request.POST.get('email')
        password = request.POST.get('password')
        password_confirm = request.POST.get('password_confirm')
        mobile = request.POST.get('mobile')
        aadhaar = request.POST.get('aadhaar')

        # 2. VALIDATION
        if password != password_confirm:
            messages.error(request, 'Passwords do not match!')
            return redirect('register')

        if len(aadhaar) != 12 or not aadhaar.isdigit():
            messages.error(request, 'Invalid Aadhaar! Must be 12 numeric digits.')
            return redirect('register')

        if User.objects.filter(username=username).exists():
            messages.error(request, 'Username already taken!')
            return redirect('register')

        # 3. GENERATE THE SECURE OTP
        import random
        generated_otp = str(random.randint(100000, 999999))

        # 4. CREATE THE USER (Keep inactive until OTP is verified)
        user = User.objects.create_user(username=username, email=email, password=password)
        user.is_active = False
        user.save()

        # 5. SAVE PROFILE WITH OTP
        profile, created = UserProfile.objects.get_or_create(user=user)
        profile.mobile_number = mobile
        profile.aadhaar_number = aadhaar
        profile.otp = generated_otp
        profile.save()

        # 6. THE DEMO TRICK: Print OTP to terminal so you can see it
        print(f"\n******************************************")
        print(f"SECURITY ALERT: OTP for {username} is: {generated_otp}")
        print(f"******************************************\n")

        # Store username in session so verify_otp knows who is trying to verify
        request.session['unverified_user'] = username
        return redirect('verify_otp')

    # If they are just opening the page (GET request), show them the blank form
    return render(request, 'register.html')


        # 3. GENERATE THE SECURE OTP
    generated_otp = str(random.randint(100000, 999999))
        
        # 4. CREATE THE USER (Keep inactive until OTP is verified)
    user = User.objects.create_user(username=username, email=email, password=password)
    user.is_active = False 
    user.save()
        
        # 5. SAVE PROFILE WITH OTP
       # 5. SAVE PROFILE WITH OTP
    profile, created = UserProfile.objects.get_or_create(user=user)
    profile.mobile_number = mobile
    profile.aadhaar_number = aadhaar
    profile.otp = generated_otp
    profile.save()
        
        # 6. THE DEMO TRICK: Print OTP to terminal so you can see it
    print(f"\n*****************************************")
    print(f"SECURITY ALERT: OTP for {username} is: {generated_otp}")
    print(f"*****************************************\n")
        
        # Store username in session so verify_otp knows which user is trying to verify
    request.session['unverified_user'] = username
    return redirect('verify_otp')

    return render(request, 'register.html')

def verify_otp(request):
    username = request.session.get('unverified_user')
    if not username:
        return redirect('register')
        
    if request.method == 'POST':
        user_otp = request.POST.get('otp')
        
        try:
            user = User.objects.get(username=username)
            profile = user.profile
            
            if profile.otp == user_otp:
                user.is_active = True # ACTIVATE THE ACCOUNT
                user.save()
                profile.is_verified = True
                profile.save()
                
                # Cleanup the session
                del request.session['unverified_user']
                
                messages.success(request, "Account verified! You can now login.")
                return redirect('login')
            else:
                messages.error(request, "Invalid OTP. Please check your terminal and try again.")
        except User.DoesNotExist:
            return redirect('register')
            
    return render(request, 'otp_verify.html')
def verify_otp(request):
    username = request.session.get('unverified_user')
    if not username:
        return redirect('register')
        
    if request.method == 'POST':
        user_otp = request.POST.get('otp')
        user = User.objects.get(username=username)
        profile = user.profile
        
        if profile.otp == user_otp:
            user.is_active = True # Unlock the account!
            user.save()
            profile.is_verified = True
            profile.save()
            messages.success(request, "Account verified! You can now login.")
            return redirect('login')
        else:
            messages.error(request, "Invalid OTP. Please try again.")
            
    return render(request, 'otp_verify.html')
# The @login_required decorator forces users to log in before they can sell a car!
@login_required(login_url='login')
def add_car(request):
    if request.method == 'POST':
        # Grab all the data from the form
        name = request.POST.get('name')
        price = request.POST.get('price')
        category_id = request.POST.get('category')
        description = request.POST.get('description')
        image = request.FILES.get('image')
        image2 = request.FILES.get('image2')
        image3 = request.FILES.get('image3')
        image4 = request.FILES.get('image4')
        image5 = request.FILES.get('image5')
        color = request.POST.get('color')
        fuel_type = request.POST.get('fuel_type')

        chassis_no = request.POST.get('chassis_number')
        reg_no = request.POST.get('registration_number')
        p_date = request.POST.get('purchase_date')
        kms = request.POST.get('kms_driven')
        

        # ... your existing code ...
        description = request.POST.get('description')
        image = request.FILES.get('image')
        color = request.POST.get('color')
        # ... your existing code ...

        # # 🚨 THE IMAGE DETECTIVE LOGIC 🚨
        # if image:
        #     try:
        #         # Open the image using Pillow
        #         img = Image.open(image)
                
        #         # Check for hidden EXIF metadata
        #         exif_data = img.getexif()
                
        #         # If there is no EXIF data, it's likely a screenshot or downloaded image!
        #         if not exif_data:
        #             messages.error(request, "Security Alert: Please upload an original camera photo. Downloaded images or screenshots are not allowed!")
        #             categories = Category.objects.all()
        #             return render(request, 'add_car.html', {'categories': categories})
                
        #         # IMPORTANT: Reset the file pointer so Django can still save the image normally
        #         image.seek(0)
                
        #     except Exception:
        #         messages.error(request, "Error: Invalid image file format.")
        #         categories = Category.objects.all()
        #         return render(request, 'add_car.html', {'categories': categories})
        # Find the category object
        category = get_object_or_404(Category, id=category_id)
        


        # ... (Your Image Detective code is right above this) ...

        # 🚨 FAKE AD DETECTOR 🚨
        # 1. Price Check: Block prices that are impossibly low (e.g., under ₹10,000)
        if int(price) < 10000:
            messages.error(request, "Security Alert: The price entered is suspiciously low. Please enter a realistic market price.")
            categories = Category.objects.all()
            return render(request, 'add_car.html', {'categories': categories})

        # 2. Spam Word Check: Block descriptions containing scam words
        spam_keywords = ['lottery', 'free money', 'click here', 'crypto', 'giveaway', 'wire transfer']
        description_lower = description.lower()
        
        for word in spam_keywords:
            if word in description_lower:
                messages.error(request, f"Security Alert: Your listing contains flagged spam words ('{word}'). Please revise your description.")
                categories = Category.objects.all()
                return render(request, 'add_car.html', {'categories': categories})
        # 🚨 (End of Fake Ad Detector) 🚨

        # Find the category object
        category = get_object_or_404(Category, id=category_id)
        
       


        try:
            # Try to create and save the new car
            Car.objects.create(
                seller=request.user,
                name=name,
                price=price,
                category=category,
                description=description,
                image=image,
                image2=image2,
                image3=image3,
                image4=image4,
                image5=image5,
                color=color,
                fuel_type=fuel_type,
                chassis_number=chassis_no,
                registration_number=reg_no,
                purchase_date=p_date,
                kms_driven=kms,
                # ... your other fields ...
                location=request.session.get('user_location', 'Not Specified') # 📍 AUTO-GRABS GPS CITY!
            )
            messages.success(request, "Car listed successfully!")
            return redirect('dashboard')
            
        except IntegrityError:
            # If the database rejects it because of a duplicate chassis/registration!
            messages.error(request, "Error: A car with this Chassis Number or Registration Number is already listed in the system.")
            categories = Category.objects.all()
            return render(request, 'add_car.html', {'categories': categories})

    # === THIS IS WHAT WAS MISSING ===
    # If it is just a normal GET request (user clicking the 'Sell a Car' button)
    # Just show them the blank form!
    categories = Category.objects.all()
    return render(request, 'add_car.html', {'categories': categories})

@login_required(login_url='login')
def dashboard(request):
    # 1. Grab the cars for the table
    user_cars = Car.objects.filter(seller=request.user)
    
    # 2. BULLETPROOF CHART LOGIC (Pure Python)
    category_counts = {}
    for car in user_cars:
        # Safely get the name, or label it "Uncategorized" if it is missing
        try:
            if car.category:
                cat_name = car.category.name
            else:
                cat_name = "Uncategorized"
        except AttributeError:
            cat_name = "Uncategorized"
            
        # Add it to our counting dictionary
        category_counts[cat_name] = category_counts.get(cat_name, 0) + 1

    # Convert the dictionary into lists for the chart
    chart_labels = list(category_counts.keys())
    chart_counts = list(category_counts.values())

    # 3. Send the cars AND the chart data to the HTML page
    return render(request, 'dashboard.html', {
        'user_cars': user_cars,
        'chart_labels': chart_labels,
        'chart_counts': chart_counts
    })

@login_required(login_url='login')
def edit_car(request, id):
    # Find the exact car
    car = get_object_or_404(Car, id=id)
    
    # Security Check: Only the owner can edit their car!
    if request.user != car.seller:
        return redirect('dashboard')

    if request.method == 'POST':
        # Grab the updated data from the form
        car.name = request.POST.get('name')
        car.price = request.POST.get('price')
        car.color = request.POST.get('color')
        car.fuel_type = request.POST.get('fuel_type')
        car.description = request.POST.get('description')
        # ... your existing fields ...
        car.chassis_number = request.POST.get('chassis_number')
        car.registration_number = request.POST.get('registration_number')
        car.purchase_date = request.POST.get('purchase_date')
        car.kms_driven = request.POST.get('kms_driven')
        # Check for new extra images in the request
        img2 = request.FILES.get('image2')
        img3 = request.FILES.get('image3')
        img4 = request.FILES.get('image4')
        img5 = request.FILES.get('image5')

        # ONLY overwrite if a new file was actually selected
        if img2:
            car.image2 = img2
        if img3:
            car.image3 = img3
        if img4:
            car.image4 = img4
        if img5:
            car.image5 = img5

        # ... existing car.save() ...
        
        # If they uploaded a new image, save it. Otherwise, keep the old one.
        if request.FILES.get('image'):
            car.image = request.FILES.get('image')
            
        car.save()
        return redirect('dashboard')

    # If it's a GET request, show the form pre-filled with the car's current data
    return render(request, 'edit_car.html', {'car': car})

@login_required(login_url='login')
def toggle_wishlist(request, car_id):
    if not request.user.is_authenticated:
        messages.error(request, "Please login to add cars to your wishlist!")
        return redirect('login')
    
    car = get_object_or_404(Car, id=car_id)
    
    # THIS IS THE MAGIC LINE: It gets the profile, or creates a blank one if it's missing!
    profile, created = UserProfile.objects.get_or_create(user=request.user)
    
    if car in profile.wishlist.all():
        profile.wishlist.remove(car)
        messages.info(request, f"{car.name} removed from wishlist.")
    else:
        profile.wishlist.add(car)
        messages.success(request, f"{car.name} added to wishlist! ❤️")
    
    return redirect(request.META.get('HTTP_REFERER', 'home'))

@login_required(login_url='login')
def wishlist_view(request):
    if not request.user.is_authenticated:
        return redirect('login')
        
    # THE BULLETPROOF FIX: Safely get the profile, or create it if missing!
    profile, created = UserProfile.objects.get_or_create(user=request.user)
    user_wishlist = profile.wishlist.all()
    
    return render(request, 'wishlist.html', {'wishlist': user_wishlist})


@login_required(login_url='login')
def report_car(request, id):
    # Find the car being reported
    car = get_object_or_404(Car, id=id)
    
    if request.method == 'POST':
        # Grab the reason they typed in the form
        reason = request.POST.get('reason')
        
        # Save it to the database!
        Report.objects.create(car=car, reported_by=request.user, reason=reason)
        
    # Send them right back to the car details page
    return redirect(request.META.get('HTTP_REFERER', 'home'))

@login_required(login_url='login')
def add_review(request, seller_id):
    seller = get_object_or_404(User, id=seller_id)

    if request.method == 'POST':
        rating = request.POST.get('rating')
        comment = request.POST.get('comment')

        # Make sure users can't review themselves!
        if request.user != seller:
            Review.objects.create(seller=seller, reviewer=request.user, rating=rating, comment=comment)

    return redirect(request.META.get('HTTP_REFERER', 'home'))

# --- DASHBOARD ACTIONS ---

@login_required(login_url='login')
def delete_car(request, id):
    # Find the exact car they want to delete
    car = get_object_or_404(Car, id=id)
    
    # Security Check: Make sure the person deleting it is actually the owner!
    if request.user == car.seller:
        car.delete()
        
    # Send them back to the dashboard
    return redirect('dashboard')


def compare(request):
    # Grab the 'cars' variable from the URL (which is '1,8' right now)
    car_ids_string = request.GET.get('cars', '')
    
    selected_cars = [] # Start with an empty list
    
    if car_ids_string:
        # Split the string into a list: ['1', '8']
        car_ids_list = car_ids_string.split(',')
        
        # Ask the database for only the cars with those IDs
        selected_cars = Car.objects.filter(id__in=car_ids_list)

# Send the data using the exact name your HTML is looking for: 'cars'
    return render(request, 'compare.html', {'cars': selected_cars})




def set_location(request):
    if request.method == 'POST':
        # Get the city they selected
        selected_city = request.POST.get('location')
        
        # Save it into the Django Session (acts like a temporary cookie)
        request.session['user_location'] = selected_city
        
        messages.success(request, f"📍 Location updated to {selected_city}")
        
        # Reload whatever page they are currently on
        return redirect(request.META.get('HTTP_REFERER', 'home'))
    
    return redirect('home')

def home(request): # Or whatever your view name is
    # Only show cars that the admin has approved, or cars that have been sold
    cars = Car.objects.filter(status__in=['Approved', 'Sold'])

    # 2. Catch the EXACT variable names coming from your URL bar
    search_query = request.GET.get('q', '').strip()
    car_number = request.GET.get('car_number', '').strip()
    category_query = request.GET.get('category', '').strip()
    brand_query = request.GET.get('brand', '').strip()
    color_query = request.GET.get('color', '').strip()
    fuel_query = request.GET.get('fuel_type', '').strip()

    # 3. Apply Filters ONLY if the user actually typed or selected something
    
    # Main Search Bar (q)
    if search_query:
        cars = cars.filter(name__icontains=search_query)

    # Car Number Search
    if car_number:
        # Assuming you want to search by the registration_number from your models
        cars = cars.filter(registration_number__icontains=car_number)

    # Category Dropdown
    if category_query and category_query.lower() not in ['', 'all categories']:
        cars = cars.filter(category__name__iexact=category_query)

    # Brand Dropdown (Searching inside the car's name, e.g., "Toyota")
    if brand_query and brand_query.lower() not in ['', 'all brands']:
        cars = cars.filter(name__icontains=brand_query)

    # Color Dropdown
    if color_query and color_query.lower() not in ['', 'all colors']:
        cars = cars.filter(color__iexact=color_query)

    # Fuel Type Dropdown
    if fuel_query and fuel_query.lower() not in ['', 'fuel type', 'all fuel types']:
        cars = cars.filter(fuel_type__iexact=fuel_query)

   # ... your existing filter logic from earlier ...

    # Grab all categories to populate the dropdown menu
    categories = Category.objects.all()

    context = {
        'cars': cars,
        'categories': categories, # Add this line!
    }
    return render(request, 'home.html', context) # Update 'home.html' if your template has a different name


class UserLoginView(LoginView):
    template_name = 'login.html'





@login_required
def inbox(request):
    # Shows all messages sent TO the logged-in user
    messages = Message.objects.filter(recipient=request.user).order_by('-timestamp')
    return render(request, 'inbox.html', {'messages': messages})

@login_required
# The names here MUST match the names in urls.py
def chat_room(request, car_id, other_user_id):
    car = get_object_or_404(Car, id=car_id)
    other_user = get_object_or_404(User, id=other_user_id)
    # ... rest of your code ...
    
    # Get the conversation history between these two specific users
    chat_history = Message.objects.filter(car=car).filter(
        Q(sender=request.user, recipient=other_user) | 
        Q(sender=other_user, recipient=request.user)
    )

    if request.method == 'POST':
        content = request.POST.get('content')
        if content:
            Message.objects.create(
                car=car,
                sender=request.user,
                recipient=other_user,
                content=content
            )
            return redirect('chat_room', car_id=car.id, other_user_id=other_user.id)

    return render(request, 'chat_room.html', {
        'car': car,
        'chat_history': chat_history,
        'other_user': other_user
    })




from django.db.models import Q

@login_required
def inbox(request):
    received_messages = Message.objects.filter(recipient=request.user).order_by('-timestamp')
    return render(request, 'inbox.html', {'received_messages': received_messages})

@login_required
def chat_room(request, car_id, other_user_id):
    car = get_object_or_404(Car, id=car_id)
    other_user = get_object_or_404(User, id=other_user_id)
    
    messages = Message.objects.filter(car=car).filter(
        Q(sender=request.user, recipient=other_user) | 
        Q(sender=other_user, recipient=request.user)
    )

    if request.method == "POST":
        content = request.POST.get('content')
        if content:
            Message.objects.create(
                car=car,
                sender=request.user,
                recipient=other_user,
                content=content
            )
            return redirect('chat_room', car_id=car.id, other_user_id=other_user.id)

    return render(request, 'chat_room.html', {
        'car': car,
        'other_user': other_user,
        'messages': messages 
    })


def showroom_view(request):
    # 1. Start by fetching ALL cars that are NOT sold
    cars = Car.objects.filter(is_sold=False)

    # 2. Capture whatever the user typed into the text/search boxes
    search_query = request.GET.get('q')
    category_query = request.GET.get('category')
    brand_query = request.GET.get('brand')
    color_query = request.GET.get('color')
    fuel_query = request.GET.get('fuel_type')

    # 3. Apply filters dynamically (only if the user actually typed something)
    
    if search_query:
        # Searches the name field for whatever they typed
        cars = cars.filter(name__icontains=search_query)
        
    if category_query:
        # Because Category is a ForeignKey in your models, we search the category's name
        cars = cars.filter(category__name__icontains=category_query)
        
    if brand_query:
        # Since you don't have a specific 'brand' field, we search the car's 'name' for the brand
        cars = cars.filter(name__icontains=brand_query)
        
    if color_query:
        cars = cars.filter(color__icontains=color_query)
        
    if fuel_query:
        cars = cars.filter(fuel_type__icontains=fuel_query)

    # 4. Pass the final filtered list to the template
    context = {
        'cars': cars,
    }
    return render(request, 'your_showroom_template.html', context)