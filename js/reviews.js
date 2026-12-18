(function () {
    "use strict";

    var WORKER_URL = "https://indigo-worker.soft-resonance-63c0.workers.dev/reviews";

    var listEl = document.getElementById("reviews-list");
    var archiveEl = document.getElementById("reviews-archive-link");
    var emptyEl = document.getElementById("reviews-empty");

    if (!listEl) return;

    function safeUrl(value) {
        if (typeof value !== "string") return "";
        try {
            var url = new URL(value, window.location.href);
            return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
        } catch (_) {
            return "";
        }
    }

    function createSpan(className, text) {
        var span = document.createElement("span");
        span.className = className;
        span.textContent = text;
        return span;
    }

    function ratingText(review) {
        if (review.headRating != null && review.heartRating != null) {
            return "Head " + review.headRating + "/5 · Heart " + review.heartRating + "/5";
        }
        if (review.ratingSystem === "stars_5" && review.rating != null) {
            return review.rating + "/5 stars";
        }
        if (review.ratingSystem === "thumbs" && review.rating != null) {
            return review.rating === 1 ? "Thumbs up" : "Thumbs down";
        }
        return "";
    }

    function renderCard(review) {
        var card = document.createElement("a");
        card.className = "review-card" + (review.posterUrl ? "" : " review-card--no-poster");
        card.href = safeUrl(review.url) || "https://headandheart.app/u/indigo/reviews";
        card.target = "_blank";
        card.rel = "noopener";

        if (review.posterUrl) {
            var posterUrl = safeUrl(review.posterUrl);
            if (posterUrl) {
                var poster = document.createElement("span");
                poster.className = "review-card-poster";
                var img = document.createElement("img");
                img.src = posterUrl;
                img.alt = "";
                img.decoding = "async";
                poster.appendChild(img);
                card.appendChild(poster);
            }
        }

        var body = document.createElement("span");
        body.className = "review-card-body";
        body.appendChild(createSpan("review-card-title", review.title || ""));

        var metaParts = [];
        if (review.type) metaParts.push(String(review.type).toUpperCase());
        if (review.releaseYear) metaParts.push(String(review.releaseYear));
        if (review.creator) metaParts.push(String(review.creator));
        if (metaParts.length) {
            body.appendChild(createSpan("review-card-meta", metaParts.join(" · ")));
        }

        var rating = ratingText(review);
        if (rating) {
            body.appendChild(createSpan("review-card-rating", rating));
        }

        var excerpt = review.notesSpoiler
            ? "Contains spoilers — read on Head & Heart."
            : (typeof review.excerpt === "string" ? review.excerpt : "");
        if (excerpt) {
            body.appendChild(createSpan("review-card-excerpt", excerpt));
        }

        body.appendChild(createSpan("review-card-cta", "Read on Head & Heart →"));
        card.appendChild(body);
        return card;
    }

    function render(reviews) {
        listEl.textContent = "";

        if (!Array.isArray(reviews) || reviews.length === 0) {
            listEl.hidden = true;
            if (archiveEl) archiveEl.hidden = true;
            if (emptyEl) emptyEl.hidden = false;
            return;
        }

        if (emptyEl) emptyEl.hidden = true;
        if (archiveEl) archiveEl.hidden = false;
        listEl.hidden = false;

        var fragment = document.createDocumentFragment();
        reviews.forEach(function (review) {
            if (review && typeof review === "object") {
                fragment.appendChild(renderCard(review));
            }
        });
        listEl.appendChild(fragment);
    }

    fetch(WORKER_URL, { headers: { Accept: "application/json" } })
        .then(function (response) {
            if (!response.ok) throw new Error("Reviews request failed: " + response.status);
            return response.json();
        })
        .then(function (data) {
            render(data && data.reviews);
        })
        .catch(function () {
            // Keep the server-rendered fallback cards if the worker is unavailable.
        });
}());
