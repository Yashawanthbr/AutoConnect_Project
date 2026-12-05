import { cars, cities, featuredCollections, sellerBenefits } from "/assets/js/data.js";
import { store } from "/assets/js/store.js";

const page = document.body.dataset.page || "home";
const carMap = new Map(cars.map((car) => [car.id, car]));
const categoryOptions = Array.from(new Set(cars.map((car) => car.category))).sort();
const brandOptions = Array.from(new Set(cars.map((car) => car.brand))).sort();
const fuelOptions = Array.from(new Set(cars.map((car) => car.fuel))).sort();

const currencyFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("en-IN");
const dateFormatter = new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
});

const pageRenderers = {
    home: renderHomePage,
    car: renderCarPage,
    compare: renderComparePage,
    wishlist: renderWishlistPage,
    sell: renderSellPage,
    dashboard: renderDashboardPage,
    login: renderProfilePage,
};

document.addEventListener("DOMContentLoaded", () => {
    renderChrome();
    bindGlobalEvents();
    fillGlobalCityLists();

    const renderPage = pageRenderers[page];
    if (renderPage) {
        renderPage();
    }

    syncInteractiveState();
    initScrollAnimations();
    initImageFallbacks();
});

function renderChrome() {
    const headerTarget = document.querySelector("[data-app-header]");
    const footerTarget = document.querySelector("[data-app-footer]");
    const profile = store.getProfile();
    const location = store.getLocation() || profile.city;
    const greeting = profile.name ? escapeHtml(profile.name.split(" ")[0]) : "Guest";
    const wishCount = store.getWishlist().length;
    const compareCount = store.getCompare().length;

    if (headerTarget) {
        headerTarget.innerHTML = `
            <header class="site-header">
                <div class="container nav-row">
                    <a href="/" class="brand">
                        <span class="brand-mark">A</span>
                        <span>
                            <strong>AutoConnect</strong>
                            <small>Premium Car Marketplace</small>
                        </span>
                    </a>

                    <button class="nav-toggle" type="button" aria-label="Toggle navigation" data-nav-toggle>
                        <span></span>
                        <span></span>
                        <span></span>
                    </button>

                    <nav class="site-nav" data-nav-menu>
                        ${navLink("/", "Marketplace", "home")}
                        ${navLink("/compare/", "Compare", "compare")}
                        ${navLink("/wishlist/", "Wishlist", "wishlist")}
                        ${navLink("/sell/", "Sell", "sell")}
                        ${navLink("/dashboard/", "Dashboard", "dashboard")}
                        ${navLink("/login/", "Profile", "login")}

                        <div class="nav-actions">
                            ${location ? `<span class="nav-pill">📍 ${escapeHtml(location)}</span>` : ""}
                            ${wishCount ? `<span class="nav-pill subtle" data-chrome-wishlist>♥ ${wishCount}</span>` : ""}
                            ${compareCount ? `<span class="nav-pill subtle" data-chrome-compare>⚖ ${compareCount}</span>` : ""}
                            <a href="/sell/" class="button small">List a car</a>
                        </div>
                    </nav>
                </div>
            </header>
        `;
    }

    if (footerTarget) {
        footerTarget.innerHTML = `
            <footer class="site-footer">
                <div class="container footer-grid">
                    <div>
                        <h3>AutoConnect</h3>
                        <p>India's premium pre-owned car marketplace. Browse verified listings, compare side-by-side, and connect with trusted sellers.</p>
                    </div>
                    <div>
                        <p class="footer-note">Your shortlist, compare workspace, and profile are stored locally for a fast and private browsing experience.</p>
                        <p class="footer-note" style="margin-top:0.5rem">&copy; ${new Date().getFullYear()} AutoConnect. All rights reserved.</p>
                    </div>
                </div>
            </footer>
        `;
    }
}

function navLink(href, label, key) {
    return `<a href="${href}" class="nav-link ${page === key ? "active" : ""}">${label}</a>`;
}

function bindGlobalEvents() {
    if (document.body.dataset.eventsBound === "true") {
        return;
    }

    document.addEventListener("click", (event) => {
        const navToggle = event.target.closest("[data-nav-toggle]");
        if (navToggle) {
            const menu = document.querySelector("[data-nav-menu]");
            if (menu) {
                menu.classList.toggle("open");
            }
            return;
        }

        const wishButton = event.target.closest("[data-wishlist-toggle]");
        if (wishButton) {
            const { active } = store.toggleWishlist(wishButton.dataset.wishlistToggle);
            showFlash(active ? "Saved to your shortlist." : "Removed from your shortlist.", "success");
            syncInteractiveState();

            if (page === "wishlist" || page === "dashboard") {
                const renderPage = pageRenderers[page];
                if (renderPage) {
                    renderPage();
                }
            }

            return;
        }

        const compareButton = event.target.closest("[data-compare-action]");
        if (compareButton) {
            toggleCompare(compareButton.dataset.compareAction);
            return;
        }

        const compareOpen = event.target.closest("[data-open-compare]");
        if (compareOpen) {
            const ids = store.getCompare();

            if (ids.length < 2) {
                showFlash("Select at least two cars before comparing.", "warning");
                return;
            }

            window.location.href = `/compare/?ids=${encodeURIComponent(ids.join(","))}`;
            return;
        }

        const clearCompare = event.target.closest("[data-clear-compare]");
        if (clearCompare) {
            store.clearCompare();
            syncInteractiveState();

            if (page === "compare" || page === "dashboard") {
                const renderPage = pageRenderers[page];
                if (renderPage) {
                    renderPage();
                }
            }

            showFlash("Comparison workspace cleared.", "info");
            return;
        }

        const loadDraft = event.target.closest("[data-load-draft]");
        if (loadDraft) {
            loadDraftIntoSellForm(loadDraft.dataset.loadDraft);
            return;
        }

        const deleteDraft = event.target.closest("[data-delete-draft]");
        if (deleteDraft) {
            store.removeDraft(deleteDraft.dataset.deleteDraft);
            showFlash("Draft removed.", "info");

            if (page === "sell" || page === "dashboard") {
                const renderPage = pageRenderers[page];
                if (renderPage) {
                    renderPage();
                }
            }

            return;
        }

        const clearProfile = event.target.closest("[data-clear-profile]");
        if (clearProfile) {
            store.clearProfile();
            store.saveLocation("");

            const profileForm = document.querySelector("[data-profile-form]");
            if (profileForm) {
                profileForm.reset();
            }
            renderChrome();
            fillGlobalCityLists();
            if (pageRenderers.login) {
                pageRenderers.login();
            }
            syncInteractiveState();
            showFlash("Local workspace profile cleared from this browser.", "info");
            return;
        }

        const galleryThumb = event.target.closest("[data-gallery-thumb]");
        if (galleryThumb) {
            const featuredImage = document.querySelector("[data-featured-image]");
            const nextSource = galleryThumb.dataset.galleryThumb;

            if (featuredImage && nextSource) {
                featuredImage.src = nextSource;
                featuredImage.alt = galleryThumb.dataset.galleryAlt || "Selected car view";
            }

            document.querySelectorAll("[data-gallery-thumb]").forEach((button) => {
                button.classList.toggle("active", button === galleryThumb);
            });
        }
    });

    document.addEventListener("change", (event) => {
        const compareToggle = event.target.closest("[data-compare-toggle]");
        if (compareToggle) {
            toggleCompare(compareToggle.value, compareToggle.checked);
        }
    });

    document.body.dataset.eventsBound = "true";
}

function toggleCompare(id, desiredState) {
    const currentIds = store.getCompare();
    const isActive = currentIds.includes(id);
    let result;

    if (typeof desiredState === "boolean") {
        if (desiredState && !isActive) {
            result = store.toggleCompare(id);
        } else if (!desiredState && isActive) {
            result = store.toggleCompare(id);
        } else {
            result = { ids: currentIds, active: isActive, limitReached: false };
        }
    } else {
        result = store.toggleCompare(id);
    }

    if (result.limitReached) {
        showFlash("You can compare up to three cars at a time.", "warning");
    } else {
        showFlash(result.active ? "Car added to compare." : "Car removed from compare.", "success");
    }

    syncInteractiveState();

    if (page === "compare" || page === "dashboard") {
        const renderPage = pageRenderers[page];
        if (renderPage) {
            renderPage();
        }
    }
}

function fillGlobalCityLists() {
    document.querySelectorAll("[data-city-options]").forEach((target) => {
        target.innerHTML = cities.map((city) => `<option value="${escapeHtml(city)}"></option>`).join("");
    });
}

function syncInteractiveState() {
    const compareIds = store.getCompare();
    const wishlistIds = store.getWishlist();

    document.querySelectorAll("[data-wishlist-toggle]").forEach((button) => {
        const isActive = wishlistIds.includes(button.dataset.wishlistToggle);
        button.classList.toggle("active", isActive);
        button.setAttribute("aria-pressed", String(isActive));

        if (button.classList.contains("icon-button")) {
            button.innerHTML = isActive ? "&#9829;" : "&#9825;";
        } else {
            button.textContent = isActive ? "Remove from shortlist" : "Save to shortlist";
        }
    });

    document.querySelectorAll("[data-compare-toggle]").forEach((input) => {
        input.checked = compareIds.includes(input.value);
    });

    document.querySelectorAll("[data-compare-action]").forEach((button) => {
        const isActive = compareIds.includes(button.dataset.compareAction);
        button.classList.toggle("active", isActive);
        button.textContent = isActive ? "Selected for compare" : "Add to compare";
    });

    document.querySelectorAll("[data-chrome-wishlist]").forEach((target) => {
        target.textContent = `Shortlist ${wishlistIds.length}`;
    });

    document.querySelectorAll("[data-chrome-compare]").forEach((target) => {
        target.textContent = `Compare ${compareIds.length}`;
    });

    const compareDock = document.querySelector("[data-compare-dock]");
    if (compareDock) {
        const compareNames = compareIds
            .map((id) => {
                const car = carMap.get(id);
                return car ? car.name : "";
            })
            .filter(Boolean)
            .join(" / ");

        compareDock.classList.toggle("visible", compareIds.length > 0);
        const countTarget = compareDock.querySelector("[data-compare-count]");
        const summaryTarget = compareDock.querySelector("[data-compare-summary]");
        const actionButton = compareDock.querySelector("[data-open-compare]");

        if (countTarget) {
            countTarget.textContent = String(compareIds.length);
        }

        if (summaryTarget) {
            summaryTarget.textContent = compareNames || "Pick cars from the catalogue to compare them side by side.";
        }

        if (actionButton) {
            actionButton.disabled = compareIds.length < 2;
        }
    }
}

function showFlash(message, type = "info") {
    const stack = document.querySelector("[data-flash-stack]");
    if (!stack) {
        return;
    }

    stack.hidden = false;

    const item = document.createElement("div");
    item.className = `flash ${type}`;
    item.textContent = message;
    stack.appendChild(item);

    window.setTimeout(() => {
        item.remove();

        if (!stack.children.length) {
            stack.hidden = true;
        }
    }, 3200);
}

function renderHomePage() {
    const statTargets = {
        live: document.querySelector("[data-stat-live]"),
        sellers: document.querySelector("[data-stat-sellers]"),
        sold: document.querySelector("[data-stat-sold]"),
        categories: document.querySelector("[data-stat-categories]"),
    };

    if (statTargets.live) {
        statTargets.live.textContent = String(cars.length);
    }

    if (statTargets.sellers) {
        statTargets.sellers.textContent = String(new Set(cars.map((car) => car.seller.name)).size);
    }

    if (statTargets.sold) {
        statTargets.sold.textContent = "124";
    }

    if (statTargets.categories) {
        statTargets.categories.textContent = String(categoryOptions.length);
    }

    renderHeroSpotlight();
    renderFeaturedCollections();
    renderSellerBenefits();
    setupHomeFilters();
}

function renderHeroSpotlight() {
    const featuredCar = cars.find((car) => car.id === "elantra-signature") || cars[0];
    const imageTarget = document.querySelector("[data-hero-image]");
    const titleTarget = document.querySelector("[data-hero-title]");
    const copyTarget = document.querySelector("[data-hero-copy]");
    const tagsTarget = document.querySelector("[data-hero-tags]");
    const priceTarget = document.querySelector("[data-hero-price]");
    const linkTarget = document.querySelector("[data-hero-link]");

    if (!featuredCar) {
        return;
    }

    if (imageTarget) {
        imageTarget.src = featuredCar.image;
        imageTarget.alt = featuredCar.name;
    }

    if (titleTarget) {
        titleTarget.textContent = featuredCar.name;
    }

    if (copyTarget) {
        copyTarget.textContent = featuredCar.description;
    }

    if (tagsTarget) {
        tagsTarget.innerHTML = [
            featuredCar.badge,
            featuredCar.location,
            featuredCar.fuel,
            featuredCar.transmission,
        ]
            .filter(Boolean)
            .map((item) => `<span>${escapeHtml(item)}</span>`)
            .join("");
    }

    if (priceTarget) {
        priceTarget.textContent = formatCurrency(featuredCar.price);
    }

    if (linkTarget) {
        linkTarget.href = `/car/?id=${encodeURIComponent(featuredCar.id)}`;
    }
}

function renderFeaturedCollections() {
    const target = document.querySelector("[data-collections-grid]");
    if (!target) {
        return;
    }

    target.innerHTML = featuredCollections
        .map(
            (item, index) => `
                <article class="metric-card">
                    <span>0${index + 1}</span>
                    <strong>${escapeHtml(item.title)}</strong>
                    <p class="section-text">${escapeHtml(item.description)}</p>
                </article>
            `,
        )
        .join("");
}

function renderSellerBenefits() {
    const target = document.querySelector("[data-benefits-list]");
    if (!target) {
        return;
    }

    target.innerHTML = sellerBenefits
        .map(
            (benefit, index) => `
                <li class="mini-card">
                    <strong>0${index + 1} / Marketplace edge</strong>
                    <p class="section-text">${escapeHtml(benefit)}</p>
                </li>
            `,
        )
        .join("");
}

function setupHomeFilters() {
    const form = document.querySelector("[data-search-form]");
    const grid = document.querySelector("[data-listing-grid]");
    const activeFilters = document.querySelector("[data-active-filters]");
    const resultSummary = document.querySelector("[data-result-summary]");
    const locationForm = document.querySelector("[data-location-form]");
    const cityInput = form ? form.querySelector('input[name="city"]') : null;

    if (!form || !grid) {
        return;
    }

    hydrateSelect(form.querySelector('select[name="category"]'), categoryOptions, "All categories");
    hydrateSelect(form.querySelector('select[name="brand"]'), brandOptions, "All brands");
    hydrateSelect(form.querySelector('select[name="fuel"]'), fuelOptions, "All fuel types");

    const params = new URLSearchParams(window.location.search);
    const savedLocation = store.getLocation();

    setControlValue(form, "q", params.get("q") || "");
    setControlValue(form, "category", params.get("category") || "");
    setControlValue(form, "brand", params.get("brand") || "");
    setControlValue(form, "fuel", params.get("fuel") || "");
    setControlValue(form, "city", params.get("city") || savedLocation || "");
    setControlValue(form, "sort", params.get("sort") || "featured");

    renderHomeListings();

    if (form.dataset.bound !== "true") {
        form.addEventListener("submit", (event) => {
            event.preventDefault();
            renderHomeListings(true);
        });

        form.addEventListener("change", (event) => {
            if (event.target.matches('select[name="sort"]')) {
                renderHomeListings(true);
            }
        });

        const clearSearchButton = form.querySelector("[data-clear-search]");
        if (clearSearchButton) {
            clearSearchButton.addEventListener("click", () => {
                form.reset();
                setControlValue(form, "sort", "featured");
                setControlValue(form, "city", store.getLocation() || "");
                renderHomeListings(true);
            });
        }

        initialiseVoiceSearch(form.querySelector("[data-voice-search]"), form);
        form.dataset.bound = "true";
    }

    if (locationForm && locationForm.dataset.bound !== "true") {
        const locationInput = locationForm.querySelector('input[name="location"]');

        if (locationInput) {
            locationInput.value = savedLocation;
        }

        locationForm.addEventListener("submit", (event) => {
            event.preventDefault();
            const nextLocation = locationInput ? locationInput.value.trim() : "";
            store.saveLocation(nextLocation);
            showFlash(nextLocation ? `Saved browsing location: ${nextLocation}.` : "Browsing location cleared.", "success");
            renderChrome();
            fillGlobalCityLists();
            renderHomePage();
            syncInteractiveState();
        });

        locationForm.dataset.bound = "true";
    }

    if (cityInput && !cityInput.value && savedLocation) {
        cityInput.value = savedLocation;
    }

    function renderHomeListings(updateUrl = false) {
        const filters = readHomeFilters(form);
        const results = filterCars(filters);

        if (updateUrl) {
            updateHomeUrl(filters);
        }

        if (activeFilters) {
            const tags = buildFilterTags(filters);
            activeFilters.innerHTML = tags.length ? tags.map((tag) => `<span class="nav-pill">${escapeHtml(tag)}</span>`).join("") : "";
        }

        if (resultSummary) {
            resultSummary.textContent = `${results.length} curated cars matched your search.`;
        }

        grid.innerHTML = results.length
            ? results.map((car) => listingCardTemplate(car)).join("")
            : `
                <div class="empty-state">
                    <h3>No cars matched those filters</h3>
                    <p>Broaden one or two filters, change the city, or reset the query to reopen the full catalogue.</p>
                    <button type="button" class="button" data-empty-reset>Reset and view all cars</button>
                </div>
            `;

        const emptyResetButton = grid.querySelector("[data-empty-reset]");
        if (emptyResetButton) {
            emptyResetButton.addEventListener("click", () => {
                form.reset();
                setControlValue(form, "sort", "featured");
                renderHomeListings(true);
            });
        }

        syncInteractiveState();
    }
}

function initialiseVoiceSearch(button, form) {
    if (!button || button.dataset.bound === "true") {
        return;
    }

    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!Recognition) {
        button.disabled = true;
        button.title = "Voice search is not available in this browser.";
        button.dataset.bound = "true";
        return;
    }

    const recognition = new Recognition();
    recognition.lang = "en-IN";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    button.addEventListener("click", () => {
        recognition.start();
    });

    recognition.addEventListener("result", (event) => {
        const transcript = event.results[0][0].transcript;
        const queryInput = form.querySelector('input[name="q"]');

        if (queryInput) {
            queryInput.value = transcript;
            form.requestSubmit();
        }
    });

    recognition.addEventListener("error", () => {
        showFlash("Voice search could not capture your input. Try typing the search instead.", "warning");
    });

    button.dataset.bound = "true";
}

function listingCardTemplate(car) {
    const shortSummary = car.summary.length > 90 ? car.summary.slice(0, 90) + "…" : car.summary;
    return `
        <article class="listing-card">
            <div class="listing-media">
                <img src="${car.image}" alt="${escapeHtml(car.name)}" class="listing-image" loading="lazy" onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22400%22 height=%22250%22%3E%3Crect fill=%22%23111827%22 width=%22400%22 height=%22250%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 dominant-baseline=%22middle%22 text-anchor=%22middle%22 fill=%22%2364748b%22 font-size=%2216%22%3EImage unavailable%3C/text%3E%3C/svg%3E'">
                <div class="listing-media-gradient"></div>
                <div class="listing-badge-row">
                    <span class="status-chip status-success">${escapeHtml(car.badge || car.status)}</span>
                    <button
                        type="button"
                        class="icon-button listing-heart"
                        data-wishlist-toggle="${car.id}"
                        aria-label="Toggle wishlist"
                        aria-pressed="false"
                    >&#9825;</button>
                </div>
                <label class="compare-chip">
                    <input type="checkbox" value="${car.id}" data-compare-toggle>
                    Compare
                </label>
            </div>

            <div class="listing-content">
                <div class="listing-kicker">
                    <div>
                        <p class="eyebrow">${escapeHtml(car.category)}</p>
                        <h3 class="listing-title">${escapeHtml(car.name)}</h3>
                    </div>
                    <span class="rating-chip">★ ${car.rating.toFixed(1)}</span>
                </div>

                <p class="price-tag">${formatCurrency(car.price)}</p>
                <div class="listing-meta-grid">
                    <span>${escapeHtml(car.fuel)}</span>
                    <span>${escapeHtml(car.transmission)}</span>
                    <span>${escapeHtml(car.location)}</span>
                    <span>${numberFormatter.format(car.mileage)} km</span>
                </div>
                <p class="listing-summary">${escapeHtml(shortSummary)}</p>

                <div class="listing-footer">
                    <div class="seller-line">
                        <strong>${escapeHtml(car.seller.name)}</strong>
                        <small>${escapeHtml(car.seller.title)}</small>
                    </div>
                    <div class="card-actions wrap">
                        <a href="/car/?id=${encodeURIComponent(car.id)}" class="button secondary">View details</a>
                        <button type="button" class="button ghost" data-compare-action="${car.id}">Add to compare</button>
                    </div>
                </div>
            </div>
        </article>
    `;
}

function renderCarPage() {
    const carId = new URLSearchParams(window.location.search).get("id");
    const car = carMap.get(carId);
    const emptyState = document.querySelector("[data-car-empty]");
    const shell = document.querySelector("[data-car-shell]");

    if (!car || !shell) {
        if (emptyState) {
            emptyState.hidden = false;
        }

        if (shell) {
            shell.setAttribute("hidden", "hidden");
        }
        return;
    }

    if (emptyState) {
        emptyState.setAttribute("hidden", "hidden");
    }
    shell.removeAttribute("hidden");

    setText("[data-car-category]", car.category);
    setText("[data-car-name]", car.name);
    setText("[data-car-status]", car.status);
    setText("[data-car-price]", formatCurrency(car.price));
    setText("[data-car-summary]", car.description);
    setText("[data-seller-name]", car.seller.name);
    setText("[data-seller-title]", car.seller.title);
    setText("[data-seller-response]", car.seller.responseTime);
    setText("[data-seller-rating]", `${car.rating} / 5.0 from ${car.reviewsCount} buyers`);

    const statusTarget = document.querySelector("[data-car-status]");
    if (statusTarget) {
        statusTarget.classList.add("status-chip", "status-success");
    }

    const featuredImage = document.querySelector("[data-featured-image]");
    if (featuredImage) {
        featuredImage.src = car.gallery[0];
        featuredImage.alt = car.name;
    }

    const galleryTarget = document.querySelector("[data-gallery-thumbs]");
    if (galleryTarget) {
        galleryTarget.innerHTML = car.gallery
            .map(
                (image, index) => `
                    <button
                        type="button"
                        class="thumb-button ${index === 0 ? "active" : ""}"
                        data-gallery-thumb="${image}"
                        data-gallery-alt="${escapeHtml(car.name)} photo ${index + 1}"
                    >
                        <img src="${image}" alt="${escapeHtml(car.name)} photo ${index + 1}">
                    </button>
                `,
            )
            .join("");
    }

    const specTarget = document.querySelector("[data-car-specs]");
    if (specTarget) {
        specTarget.innerHTML = [
            ["Brand", car.brand],
            ["Fuel", car.fuel],
            ["Transmission", car.transmission],
            ["Year", String(car.year)],
            ["Mileage", `${numberFormatter.format(car.mileage)} km`],
            ["Location", car.location],
            ["Colour", car.color],
            ["Ownership", car.ownership],
            ["Seats", String(car.seats)],
            ["Status", car.status],
        ]
            .map(
                ([label, value]) => `
                    <div class="info-block">
                        <span>${escapeHtml(label)}</span>
                        <strong>${escapeHtml(value)}</strong>
                    </div>
                `,
            )
            .join("");
    }

    const reviewTarget = document.querySelector("[data-review-list]");
    if (reviewTarget) {
        reviewTarget.innerHTML = car.reviews
            .map(
                (review) => `
                    <article class="review-item">
                        <div class="review-head">
                            <strong>${escapeHtml(review.name)}</strong>
                            <span>${renderStars(review.rating)}</span>
                        </div>
                        <p>${escapeHtml(review.comment)}</p>
                    </article>
                `,
            )
            .join("");
    }

    const featureTarget = document.querySelector("[data-feature-list]");
    if (featureTarget) {
        featureTarget.innerHTML = car.features
            .map((feature) => `<span>${escapeHtml(feature)}</span>`)
            .join("");
    }

    const relatedTarget = document.querySelector("[data-related-grid]");
    if (relatedTarget) {
        relatedTarget.innerHTML = cars
            .filter((item) => item.id !== car.id && item.category === car.category)
            .slice(0, 3)
            .map((item) => listingCardTemplate(item))
            .join("");
    }

    const wishlistButton = document.querySelector("[data-car-wishlist]");
    if (wishlistButton) {
        wishlistButton.dataset.wishlistToggle = car.id;
    }

    const compareButton = document.querySelector("[data-car-compare]");
    if (compareButton) {
        compareButton.dataset.compareAction = car.id;
    }

    setupEmiCalculator(car.price);
    setupInquiryForm(car);
    syncInteractiveState();
}

function setupEmiCalculator(price) {
    const loanInput = document.querySelector("[data-emi-loan]");
    const rateInput = document.querySelector("[data-emi-rate]");
    const tenureInput = document.querySelector("[data-emi-tenure]");
    const tenureLabel = document.querySelector("[data-emi-tenure-label]");
    const result = document.querySelector("[data-emi-result]");

    if (!loanInput || !rateInput || !tenureInput || !tenureLabel || !result) {
        return;
    }

    loanInput.value = String(price);

    const updateEmi = () => {
        const principal = Number(loanInput.value) || 0;
        const annualRate = Number(rateInput.value) || 0;
        const years = Number(tenureInput.value) || 1;
        const months = years * 12;
        const monthlyRate = annualRate / 12 / 100;
        let emi = 0;

        if (!monthlyRate) {
            emi = principal / Math.max(months, 1);
        } else {
            const multiplier = (1 + monthlyRate) ** months;
            emi = (principal * monthlyRate * multiplier) / (multiplier - 1);
        }

        tenureLabel.textContent = `${years} year${years > 1 ? "s" : ""}`;
        result.textContent = numberFormatter.format(Math.round(emi || 0));
    };

    [loanInput, rateInput, tenureInput].forEach((field) => {
        if (field.dataset.bound === "true") {
            return;
        }

        field.addEventListener("input", updateEmi);
        field.dataset.bound = "true";
    });

    updateEmi();
}

function setupInquiryForm(car) {
    const form = document.querySelector("[data-inquiry-form]");
    if (!form) {
        return;
    }

    const profile = store.getProfile();
    setNamedInputValue(form, "carId", car.id);
    setNamedInputValue(form, "carName", car.name);
    setNamedInputValue(form, "buyerName", profile.name);
    setNamedInputValue(form, "buyerEmail", profile.email);
    setNamedInputValue(form, "buyerPhone", profile.phone);
    setNamedInputValue(form, "buyerCity", profile.city || store.getLocation());
    setNamedInputValue(form, "budget", profile.budget);

    if (form.dataset.bound === "true") {
        return;
    }

    form.addEventListener("submit", () => {
        const data = Object.fromEntries(new FormData(form).entries());

        store.addInquiry({
            carId: data.carId,
            carName: data.carName,
            buyerName: data.buyerName,
            buyerEmail: data.buyerEmail,
            buyerPhone: data.buyerPhone,
            buyerCity: data.buyerCity,
            budget: data.budget,
            note: data.note,
        });

        store.saveProfile({
            name: data.buyerName,
            email: data.buyerEmail,
            phone: data.buyerPhone,
            city: data.buyerCity,
            budget: data.budget,
            buyerType: store.getProfile().buyerType || "Buyer",
        });

        if (data.buyerCity) {
            store.saveLocation(data.buyerCity);
        }
    });

    form.dataset.bound = "true";
}

function renderComparePage() {
    const params = new URLSearchParams(window.location.search);
    const idsFromUrl = params.get("ids");

    if (idsFromUrl) {
        store.setCompare(idsFromUrl.split(","));
    }

    const compareCars = getSelectedCars(store.getCompare());
    const target = document.querySelector("[data-compare-grid]");
    const summary = document.querySelector("[data-compare-summary-page]");

    if (!target) {
        return;
    }

    if (summary) {
        summary.textContent = compareCars.length
            ? `Comparing ${compareCars.length} cars across price, fuel, transmission, ownership, and comfort features.`
            : "Choose at least two cars from the marketplace to start a side-by-side review.";
    }

    if (compareCars.length < 2) {
        target.innerHTML = `
            <div class="empty-state">
                <h3>Select at least two cars to compare</h3>
                <p>Go back to the marketplace, mark a few vehicles for comparison, and this page will build a cleaner side-by-side analysis.</p>
                <div class="card-actions wrap">
                    <a href="/" class="button">Open marketplace</a>
                    <button type="button" class="button ghost" data-clear-compare>Clear compare</button>
                </div>
            </div>
        `;

        return;
    }

    target.innerHTML = compareCars
        .map(
            (car) => `
                <article class="surface-panel compare-card">
                    <img src="${car.image}" alt="${escapeHtml(car.name)}" class="listing-image">
                    <div class="compare-body">
                        <p class="eyebrow">${escapeHtml(car.category)}</p>
                        <h2>${escapeHtml(car.name)}</h2>
                        <p class="price-tag">${formatCurrency(car.price)}</p>
                        <div class="compare-specs">
                            ${compareSpec("Brand", car.brand)}
                            ${compareSpec("Fuel", car.fuel)}
                            ${compareSpec("Transmission", car.transmission)}
                            ${compareSpec("Year", String(car.year))}
                            ${compareSpec("Mileage", `${numberFormatter.format(car.mileage)} km`)}
                            ${compareSpec("Location", car.location)}
                            ${compareSpec("Ownership", car.ownership)}
                            ${compareSpec("Seats", String(car.seats))}
                        </div>
                        <div class="detail-list">
                            ${car.features.map((feature) => `<span>${escapeHtml(feature)}</span>`).join("")}
                        </div>
                        <div class="card-actions wrap">
                            <a href="/car/?id=${encodeURIComponent(car.id)}" class="button secondary">View details</a>
                            <button type="button" class="button ghost" data-compare-action="${car.id}">Add to compare</button>
                        </div>
                    </div>
                </article>
            `,
        )
        .join("");

    syncInteractiveState();
}

function compareSpec(label, value) {
    return `
        <div>
            <span>${escapeHtml(label)}</span>
            <strong>${escapeHtml(value)}</strong>
        </div>
    `;
}

function renderWishlistPage() {
    const wishlistCars = getSelectedCars(store.getWishlist());
    const target = document.querySelector("[data-wishlist-grid]");

    if (!target) {
        return;
    }

    target.innerHTML = wishlistCars.length
        ? wishlistCars.map((car) => listingCardTemplate(car)).join("")
        : `
            <div class="empty-state">
                <h3>Your shortlist is empty</h3>
                <p>Save promising cars from the marketplace to revisit them quickly and compare them later.</p>
                <a href="/" class="button">Browse cars</a>
            </div>
        `;

    syncInteractiveState();
}

function renderSellPage() {
    const form = document.querySelector("[data-sell-form]");
    const draftList = document.querySelector("[data-draft-list]");
    const profile = store.getProfile();

    if (!form) {
        return;
    }

    setNamedInputValue(form, "sellerName", profile.name);
    setNamedInputValue(form, "sellerEmail", profile.email);
    setNamedInputValue(form, "sellerPhone", profile.phone);
    setNamedInputValue(form, "city", profile.city || store.getLocation());

    if (form.dataset.bound !== "true") {
        form.addEventListener("submit", () => {
            const data = Object.fromEntries(new FormData(form).entries());
            const nextDraft = saveDraftFromForm(form, true);

            store.saveProfile({
                name: data.sellerName,
                email: data.sellerEmail,
                phone: data.sellerPhone,
                city: data.city,
                buyerType: data.role || profile.buyerType || "Seller",
                budget: profile.budget,
            });

            if (data.city) {
                store.saveLocation(data.city);
            }

            setNamedInputValue(form, "draftId", nextDraft.id);
        });

        const saveDraftButton = form.querySelector("[data-save-draft]");
        if (saveDraftButton) {
            saveDraftButton.addEventListener("click", () => {
                const nextDraft = saveDraftFromForm(form, false);
                setNamedInputValue(form, "draftId", nextDraft.id);
                renderDrafts(draftList);
                showFlash("Draft saved locally in this browser.", "success");
            });
        }

        form.dataset.bound = "true";
    }

    renderDrafts(draftList);
}

function saveDraftFromForm(form, markSubmitted) {
    const data = Object.fromEntries(new FormData(form).entries());
    return store.saveDraft({
        id: data.draftId || undefined,
        sellerName: data.sellerName,
        sellerEmail: data.sellerEmail,
        sellerPhone: data.sellerPhone,
        role: data.role,
        city: data.city,
        carName: data.carName,
        brand: data.brand,
        category: data.category,
        modelYear: data.modelYear,
        price: data.price,
        mileage: data.mileage,
        fuel: data.fuel,
        transmission: data.transmission,
        imageUrl: data.imageUrl,
        urgency: data.urgency,
        description: data.description,
        status: markSubmitted ? "Submitted to Netlify form" : "Draft saved locally",
        submittedAt: markSubmitted ? new Date().toISOString() : "",
    });
}

function renderDrafts(target) {
    if (!target) {
        return;
    }

    const drafts = store.getDrafts();
    target.innerHTML = drafts.length
        ? drafts
              .map(
                  (draft) => `
                      <article class="inventory-item">
                          <div class="inventory-media">
                              ${draft.imageUrl ? `<img src="${escapeHtml(draft.imageUrl)}" alt="${escapeHtml(draft.carName || "Draft car")}">` : `<div class="image-placeholder">Draft</div>`}
                          </div>
                          <div class="inventory-body">
                              <div class="inventory-head">
                                  <div>
                                      <p class="eyebrow">${escapeHtml(draft.category || "Listing draft")}</p>
                                      <h3>${escapeHtml(draft.carName || "Untitled draft")}</h3>
                                  </div>
                                  <span class="status-chip status-neutral">${escapeHtml(draft.status || "Draft")}</span>
                              </div>
                              <p class="price-tag">${draft.price ? formatCurrency(Number(draft.price)) : "Price pending"}</p>
                              <div class="detail-list compact">
                                  <span>${escapeHtml(draft.brand || "Brand")}</span>
                                  <span>${escapeHtml(draft.city || "City")}</span>
                                  <span>${escapeHtml(draft.fuel || "Fuel")}</span>
                              </div>
                              <p class="muted">Updated ${formatDate(draft.updatedAt)}</p>
                              <div class="card-actions wrap">
                                  <button type="button" class="button secondary" data-load-draft="${draft.id}">Load draft</button>
                                  <button type="button" class="button danger" data-delete-draft="${draft.id}">Delete</button>
                              </div>
                          </div>
                      </article>
                  `,
              )
              .join("")
        : `<div class="empty-inline">No local seller drafts yet. Save a draft here before you submit it through Netlify Forms.</div>`;
}

function loadDraftIntoSellForm(draftId) {
    if (page !== "sell") {
        window.location.href = "/sell/";
        return;
    }

    const draft = store.getDrafts().find((item) => item.id === draftId);
    const form = document.querySelector("[data-sell-form]");

    if (!draft || !form) {
        return;
    }

    setNamedInputValue(form, "draftId", draft.id);
    setNamedInputValue(form, "sellerName", draft.sellerName);
    setNamedInputValue(form, "sellerEmail", draft.sellerEmail);
    setNamedInputValue(form, "sellerPhone", draft.sellerPhone);
    setNamedInputValue(form, "role", draft.role);
    setNamedInputValue(form, "city", draft.city);
    setNamedInputValue(form, "carName", draft.carName);
    setNamedInputValue(form, "brand", draft.brand);
    setNamedInputValue(form, "category", draft.category);
    setNamedInputValue(form, "modelYear", draft.modelYear);
    setNamedInputValue(form, "price", draft.price);
    setNamedInputValue(form, "mileage", draft.mileage);
    setNamedInputValue(form, "fuel", draft.fuel);
    setNamedInputValue(form, "transmission", draft.transmission);
    setNamedInputValue(form, "imageUrl", draft.imageUrl);
    setNamedInputValue(form, "urgency", draft.urgency);
    setNamedInputValue(form, "description", draft.description);
    showFlash(`Loaded draft: ${draft.carName || "Untitled draft"}.`, "success");
}

function renderDashboardPage() {
    const profile = store.getProfile();
    const drafts = store.getDrafts();
    const inquiries = store.getInquiries();
    const wishlistCars = getSelectedCars(store.getWishlist());
    const compareCars = getSelectedCars(store.getCompare());

    setText('[data-dashboard-metric="shortlist"]', String(wishlistCars.length));
    setText('[data-dashboard-metric="compare"]', String(compareCars.length));
    setText('[data-dashboard-metric="drafts"]', String(drafts.length));
    setText('[data-dashboard-metric="inquiries"]', String(inquiries.length));
    setText('[data-dashboard-metric="city"]', store.getLocation() || profile.city || "Not set");
    setText('[data-dashboard-metric="role"]', profile.buyerType || "Buyer");

    const profileTarget = document.querySelector("[data-dashboard-profile]");
    if (profileTarget) {
        profileTarget.innerHTML = profile.name
            ? `
                <div class="mini-card accent">
                    <span>${escapeHtml(profile.name)}</span>
                    <strong>${escapeHtml(profile.email || "Email not set")}</strong>
                    <p class="muted">${escapeHtml(profile.phone || "Phone not set")}</p>
                    <p class="muted">${escapeHtml(profile.city || "City not set")} / ${escapeHtml(profile.buyerType || "Buyer")}</p>
                </div>
            `
            : `<div class="empty-inline">Create a local workspace profile to personalise forms and dashboard summaries.</div>`;
    }

    renderDashboardInquiries(inquiries);
    renderDashboardDrafts(drafts);
    renderDashboardShortlist(wishlistCars);
    renderDashboardBreakdown(drafts);
    syncInteractiveState();
}

function renderDashboardInquiries(inquiries) {
    const target = document.querySelector("[data-dashboard-inquiries]");
    if (!target) {
        return;
    }

    target.innerHTML = inquiries.length
        ? inquiries
              .map(
                  (inquiry) => `
                      <article class="review-item">
                          <div class="review-head">
                              <strong>${escapeHtml(inquiry.carName || "Listing inquiry")}</strong>
                              <span>${formatDate(inquiry.createdAt)}</span>
                          </div>
                          <p>${escapeHtml(inquiry.buyerName || "Buyer")} / ${escapeHtml(inquiry.buyerCity || "City not set")} / ${escapeHtml(inquiry.budget || "Budget pending")}</p>
                          <small>${escapeHtml(inquiry.note || "No additional note shared.")}</small>
                      </article>
                  `,
              )
              .join("")
        : `<div class="empty-inline">Buyer inquiries captured from the car detail form will appear here.</div>`;
}

function renderDashboardDrafts(drafts) {
    const target = document.querySelector("[data-dashboard-drafts]");
    if (!target) {
        return;
    }

    target.innerHTML = drafts.length
        ? drafts
              .slice(0, 3)
              .map(
                  (draft) => `
                      <a href="/sell/" class="message-item">
                          <div>
                              <strong>${escapeHtml(draft.carName || "Untitled draft")}</strong>
                              <p>${escapeHtml(draft.category || "Listing draft")} / ${escapeHtml(draft.city || "City not set")}</p>
                          </div>
                          <div class="message-meta">
                              <span>${formatDate(draft.updatedAt)}</span>
                              <small>${escapeHtml(draft.status || "Draft")}</small>
                          </div>
                      </a>
                  `,
              )
              .join("")
        : `<div class="empty-inline">Seller drafts you save on the Sell page will appear here.</div>`;
}

function renderDashboardShortlist(wishlistCars) {
    const target = document.querySelector("[data-dashboard-shortlist]");
    if (!target) {
        return;
    }

    target.innerHTML = wishlistCars.length
        ? wishlistCars
              .slice(0, 3)
              .map(
                  (car) => `
                      <article class="message-item">
                          <div>
                              <strong>${escapeHtml(car.name)}</strong>
                              <p>${escapeHtml(car.location)} / ${escapeHtml(car.fuel)}</p>
                          </div>
                          <div class="message-meta">
                              <span>${formatCurrency(car.price)}</span>
                              <small>${escapeHtml(car.seller.name)}</small>
                          </div>
                      </article>
                  `,
              )
              .join("")
        : `<div class="empty-inline">Save cars to your shortlist and they will surface here for quick return visits.</div>`;
}

function renderDashboardBreakdown(drafts) {
    const target = document.querySelector("[data-category-breakdown]");
    if (!target) {
        return;
    }

    const total = drafts.length || 1;
    const breakdown = categoryOptions
        .map((category) => ({
            category,
            count: drafts.filter((draft) => draft.category === category).length,
        }))
        .filter((item) => item.count > 0);

    target.innerHTML = breakdown.length
        ? breakdown
              .map(
                  (item) => `
                      <div class="progress-row">
                          <div class="progress-meta">
                              <span>${escapeHtml(item.category)}</span>
                              <strong>${item.count}</strong>
                          </div>
                          <div class="progress-bar">
                              <div class="progress-fill" style="width: ${(item.count / total) * 100}%"></div>
                          </div>
                      </div>
                  `,
              )
              .join("")
        : `<div class="empty-inline">Draft category mix will appear once you start saving listings.</div>`;
}

function renderProfilePage() {
    const form = document.querySelector("[data-profile-form]");
    const profile = store.getProfile();
    const stateTarget = document.querySelector("[data-profile-state]");

    if (!form) {
        return;
    }

    setNamedInputValue(form, "name", profile.name);
    setNamedInputValue(form, "email", profile.email);
    setNamedInputValue(form, "phone", profile.phone);
    setNamedInputValue(form, "city", profile.city || store.getLocation());
    setNamedInputValue(form, "buyerType", profile.buyerType);
    setNamedInputValue(form, "budget", profile.budget);

    if (form.dataset.bound !== "true") {
        form.addEventListener("submit", (event) => {
            event.preventDefault();
            const data = Object.fromEntries(new FormData(form).entries());
            store.saveProfile(data);

            if (data.city) {
                store.saveLocation(data.city);
            }

            renderChrome();
            fillGlobalCityLists();
            syncInteractiveState();
            renderProfilePage();
            showFlash("Workspace profile saved in this browser.", "success");
        });

        form.dataset.bound = "true";
    }

    if (stateTarget) {
        stateTarget.innerHTML = profile.name
            ? `
                <div class="mini-card accent">
                    <span>${escapeHtml(profile.name)}</span>
                    <strong>${escapeHtml(profile.buyerType || "Buyer")}</strong>
                    <p class="muted">${escapeHtml(profile.email || "Email not set")} / ${escapeHtml(profile.city || "City not set")}</p>
                    <p class="muted">${profile.updatedAt ? `Updated ${formatDate(profile.updatedAt)}` : "Saved locally in this browser"}</p>
                </div>
            `
            : `<div class="empty-inline">Nothing is saved yet. Complete the profile form to personalise forms and browsing on this device.</div>`;
    }
}

function hydrateSelect(select, values, placeholder) {
    if (!select || select.dataset.hydrated === "true") {
        return;
    }

    select.innerHTML = [`<option value="">${escapeHtml(placeholder)}</option>`]
        .concat(values.map((value) => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`))
        .join("");

    select.dataset.hydrated = "true";
}

function readHomeFilters(form) {
    return {
        q: getControlValue(form, "q"),
        category: getControlValue(form, "category"),
        brand: getControlValue(form, "brand"),
        fuel: getControlValue(form, "fuel"),
        city: getControlValue(form, "city"),
        sort: getControlValue(form, "sort") || "featured",
    };
}

function filterCars(filters) {
    const query = filters.q.trim().toLowerCase();
    const nextCars = cars.filter((car) => {
        const matchesQuery = !query
            || [car.name, car.brand, car.category, car.location, car.fuel, car.transmission, car.summary]
                .join(" ")
                .toLowerCase()
                .includes(query);

        const matchesCategory = !filters.category || car.category === filters.category;
        const matchesBrand = !filters.brand || car.brand === filters.brand;
        const matchesFuel = !filters.fuel || car.fuel === filters.fuel;
        const matchesCity = !filters.city || car.location.toLowerCase().includes(filters.city.toLowerCase());

        return matchesQuery && matchesCategory && matchesBrand && matchesFuel && matchesCity;
    });

    return nextCars.sort((left, right) => sortCars(left, right, filters.sort));
}

function sortCars(left, right, sort) {
    switch (sort) {
        case "price-low":
            return left.price - right.price;
        case "price-high":
            return right.price - left.price;
        case "newest":
            return right.year - left.year;
        case "rating":
            return right.rating - left.rating;
        case "mileage":
            return left.mileage - right.mileage;
        default:
            return right.rating - left.rating || left.price - right.price;
    }
}

function updateHomeUrl(filters) {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
        if (value) {
            params.set(key, value);
        }
    });

    const nextUrl = params.toString() ? `/?${params.toString()}` : "/";
    window.history.replaceState({}, "", nextUrl);
}

function buildFilterTags(filters) {
    return [
        filters.q ? `Search: ${filters.q}` : "",
        filters.category ? `Category: ${filters.category}` : "",
        filters.brand ? `Brand: ${filters.brand}` : "",
        filters.fuel ? `Fuel: ${filters.fuel}` : "",
        filters.city ? `City: ${filters.city}` : "",
    ].filter(Boolean);
}

function getSelectedCars(ids) {
    return ids.map((id) => carMap.get(id)).filter(Boolean);
}

function setText(selector, value) {
    const target = document.querySelector(selector);
    if (target) {
        target.textContent = value;
    }
}

function setControlValue(form, name, value) {
    const control = form && form.elements ? form.elements.namedItem(name) : null;
    if (control) {
        control.value = value;
    }
}

function getControlValue(form, name) {
    const control = form && form.elements ? form.elements.namedItem(name) : null;
    return control ? control.value.trim() : "";
}

function setNamedInputValue(form, name, value) {
    const control = form && form.elements ? form.elements.namedItem(name) : null;
    if (control && value !== undefined && value !== null) {
        control.value = value;
    }
}

function formatCurrency(value) {
    return currencyFormatter.format(Number(value) || 0);
}

function formatDate(value) {
    if (!value) {
        return "Recently";
    }

    return dateFormatter.format(new Date(value));
}

function renderStars(rating) {
    const rounded = Math.round(rating);
    return `${"&#9733;".repeat(rounded)}${"&#9734;".repeat(Math.max(5 - rounded, 0))}`;
}

function escapeHtml(value) {
    return String(value === undefined || value === null ? "" : value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

/* ============================================================
   Scroll Animations
   ============================================================ */
function initScrollAnimations() {
    const targets = document.querySelectorAll(
        ".section-block, .hero-section, .surface-panel, .listing-card, .empty-state, .auth-shell, .hero-showcase"
    );

    if (!targets.length) return;

    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("animate-in", "visible");
                    observer.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
    );

    targets.forEach((target) => {
        target.classList.add("animate-in");
        observer.observe(target);
    });

    // Animate stat counters
    const statNumbers = document.querySelectorAll("[data-stat-live], [data-stat-sellers], [data-stat-sold], [data-stat-categories]");
    if (statNumbers.length) {
        const counterObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        animateCounter(entry.target);
                        counterObserver.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.5 }
        );
        statNumbers.forEach((el) => counterObserver.observe(el));
    }

    // Stagger listing grid children
    const grids = document.querySelectorAll(".listing-grid, .metrics-grid, .stat-grid, .compare-grid");
    if (grids.length) {
        const gridObserver = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("animate-stagger", "visible");
                        gridObserver.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.05 }
        );
        grids.forEach((grid) => gridObserver.observe(grid));
    }
}

function animateCounter(element) {
    const finalValue = parseInt(element.textContent, 10);
    if (isNaN(finalValue) || finalValue <= 0) return;

    const duration = 1200;
    const startTime = performance.now();

    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const currentValue = Math.round(eased * finalValue);
        element.textContent = String(currentValue);

        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }

    element.textContent = "0";
    requestAnimationFrame(update);
}

/* ============================================================
   Image Fallbacks
   ============================================================ */
function initImageFallbacks() {
    document.addEventListener("error", (event) => {
        if (event.target.tagName === "IMG" && !event.target.dataset.fallbackApplied) {
            event.target.dataset.fallbackApplied = "true";
            event.target.src =
                "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='250'%3E%3Crect fill='%23111827' width='400' height='250'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' fill='%2364748b' font-size='14'%3EImage unavailable%3C/text%3E%3C/svg%3E";
        }
    }, true);
}
