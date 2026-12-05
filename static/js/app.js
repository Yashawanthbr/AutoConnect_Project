const navToggle = document.querySelector("[data-nav-toggle]");
const navMenu = document.querySelector("[data-nav-menu]");

if (navToggle && navMenu) {
    navToggle.addEventListener("click", () => {
        navMenu.classList.toggle("open");
    });
}

const compareDock = document.querySelector("[data-compare-dock]");
const compareCount = document.querySelector("[data-compare-count]");
const compareButton = document.querySelector("[data-compare-button]");
const compareToggles = Array.from(document.querySelectorAll("[data-compare-toggle]"));

function updateCompareState() {
    if (!compareDock || !compareCount || !compareButton) {
        return;
    }

    const selected = compareToggles.filter((toggle) => toggle.checked).map((toggle) => toggle.value);
    compareCount.textContent = String(selected.length);
    compareDock.classList.toggle("visible", selected.length > 0);

    compareButton.onclick = () => {
        if (selected.length < 2) {
            window.alert("Select at least two cars to compare.");
            return;
        }
        const url = `${compareButton.dataset.compareUrl}?cars=${selected.join(",")}`;
        window.location.href = url;
    };
}

compareToggles.forEach((toggle) => toggle.addEventListener("change", updateCompareState));
updateCompareState();

const featuredImage = document.querySelector("[data-featured-image]");
const galleryThumbs = Array.from(document.querySelectorAll("[data-gallery-thumb]"));

galleryThumbs.forEach((thumb) => {
    thumb.addEventListener("click", () => {
        if (featuredImage) {
            featuredImage.src = thumb.dataset.galleryThumb;
            galleryThumbs.forEach((item) => item.classList.remove("active"));
            thumb.classList.add("active");
        }
    });
});

const voiceButton = document.querySelector("[data-voice-search]");
if (voiceButton) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
        voiceButton.style.display = "none";
    } else {
        const recognition = new SpeechRecognition();
        const searchInput = voiceButton.closest(".input-shell")?.querySelector("input");

        voiceButton.addEventListener("click", () => recognition.start());
        recognition.addEventListener("result", (event) => {
            if (!searchInput) {
                return;
            }
            searchInput.value = event.results[0][0].transcript;
            searchInput.closest("form")?.submit();
        });
    }
}

const emiLoan = document.querySelector("[data-emi-loan]");
const emiRate = document.querySelector("[data-emi-rate]");
const emiTenure = document.querySelector("[data-emi-tenure]");
const emiResult = document.querySelector("[data-emi-result]");
const emiTenureLabel = document.querySelector("[data-emi-tenure-label]");

function updateEmi() {
    if (!emiLoan || !emiRate || !emiTenure || !emiResult || !emiTenureLabel) {
        return;
    }

    const principal = parseFloat(emiLoan.value || "0");
    const annualRate = parseFloat(emiRate.value || "0");
    const years = parseInt(emiTenure.value || "0", 10);
    emiTenureLabel.textContent = `${years} year${years === 1 ? "" : "s"}`;

    if (!principal || !annualRate || !years) {
        emiResult.textContent = "0";
        return;
    }

    const monthlyRate = annualRate / 12 / 100;
    const months = years * 12;
    const emi = (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) / (Math.pow(1 + monthlyRate, months) - 1);
    emiResult.textContent = Math.round(emi).toLocaleString("en-IN");
}

[emiLoan, emiRate, emiTenure].forEach((input) => input?.addEventListener("input", updateEmi));
updateEmi();

const chatScroll = document.querySelector("[data-chat-scroll]");
if (chatScroll) {
    chatScroll.scrollTop = chatScroll.scrollHeight;
}
