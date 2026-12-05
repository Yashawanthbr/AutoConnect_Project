const STORAGE_PREFIX = "autoconnect-static:";

const storageKeys = {
    compare: `${STORAGE_PREFIX}compare`,
    wishlist: `${STORAGE_PREFIX}wishlist`,
    profile: `${STORAGE_PREFIX}profile`,
    location: `${STORAGE_PREFIX}location`,
    drafts: `${STORAGE_PREFIX}drafts`,
    inquiries: `${STORAGE_PREFIX}inquiries`,
};

const defaultProfile = {
    name: "",
    email: "",
    phone: "",
    city: "",
    buyerType: "Buyer",
    budget: "",
    updatedAt: "",
};

function read(key, fallback) {
    try {
        const rawValue = window.localStorage.getItem(key);
        return rawValue ? JSON.parse(rawValue) : fallback;
    } catch (error) {
        console.warn(`Unable to read local state for ${key}`, error);
        return fallback;
    }
}

function write(key, value) {
    window.localStorage.setItem(key, JSON.stringify(value));
    return value;
}

function uniqueList(values, maxLength = Infinity) {
    return Array.from(new Set(values.filter(Boolean))).slice(0, maxLength);
}

function createId(prefix = "item") {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
        return `${prefix}-${window.crypto.randomUUID()}`;
    }

    return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

function mergeProfile(profile) {
    const nextProfile = {
        ...defaultProfile,
        ...profile,
        updatedAt: new Date().toISOString(),
    };

    return write(storageKeys.profile, nextProfile);
}

export const store = {
    getProfile() {
        return {
            ...defaultProfile,
            ...read(storageKeys.profile, defaultProfile),
        };
    },

    saveProfile(profile) {
        return mergeProfile(profile);
    },

    clearProfile() {
        window.localStorage.removeItem(storageKeys.profile);
    },

    getLocation() {
        return read(storageKeys.location, "");
    },

    saveLocation(location) {
        return write(storageKeys.location, location || "");
    },

    getCompare() {
        return uniqueList(read(storageKeys.compare, []), 3);
    },

    setCompare(ids) {
        return write(storageKeys.compare, uniqueList(ids, 3));
    },

    toggleCompare(id) {
        const ids = this.getCompare();
        const isActive = ids.includes(id);

        if (isActive) {
            const nextIds = ids.filter((item) => item !== id);
            this.setCompare(nextIds);
            return { ids: nextIds, active: false, limitReached: false };
        }

        if (ids.length >= 3) {
            return { ids, active: false, limitReached: true };
        }

        const nextIds = [...ids, id];
        this.setCompare(nextIds);
        return { ids: nextIds, active: true, limitReached: false };
    },

    clearCompare() {
        window.localStorage.removeItem(storageKeys.compare);
    },

    getWishlist() {
        return uniqueList(read(storageKeys.wishlist, []));
    },

    hasWishlisted(id) {
        return this.getWishlist().includes(id);
    },

    toggleWishlist(id) {
        const ids = this.getWishlist();
        const isActive = ids.includes(id);
        const nextIds = isActive ? ids.filter((item) => item !== id) : [...ids, id];

        write(storageKeys.wishlist, uniqueList(nextIds));
        return { ids: nextIds, active: !isActive };
    },

    getDrafts() {
        return read(storageKeys.drafts, []);
    },

    saveDraft(draft) {
        const drafts = this.getDrafts();
        const nextDraft = {
            ...draft,
            id: draft.id || createId("draft"),
            updatedAt: new Date().toISOString(),
        };
        const draftIndex = drafts.findIndex((item) => item.id === nextDraft.id);
        const nextDrafts = [...drafts];

        if (draftIndex >= 0) {
            nextDrafts[draftIndex] = nextDraft;
        } else {
            nextDrafts.unshift(nextDraft);
        }

        nextDrafts.sort((left, right) => new Date(right.updatedAt) - new Date(left.updatedAt));
        write(storageKeys.drafts, nextDrafts);
        return nextDraft;
    },

    removeDraft(id) {
        const nextDrafts = this.getDrafts().filter((draft) => draft.id !== id);
        write(storageKeys.drafts, nextDrafts);
        return nextDrafts;
    },

    getInquiries() {
        return read(storageKeys.inquiries, []);
    },

    addInquiry(inquiry) {
        const nextInquiry = {
            ...inquiry,
            id: createId("inquiry"),
            createdAt: new Date().toISOString(),
        };
        const nextInquiries = [nextInquiry, ...this.getInquiries()].slice(0, 24);
        write(storageKeys.inquiries, nextInquiries);
        return nextInquiry;
    },

    clearAll() {
        Object.values(storageKeys).forEach((key) => window.localStorage.removeItem(key));
    },
};
