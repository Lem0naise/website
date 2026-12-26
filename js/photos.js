/**
 * Renders the gist-backed /photos grid.
 *
 * Source format (photos.json): either a top-level array of photos, or an
 * object with a "photos" array. Order is preserved, so put newest first.
 * Each photo can be a plain URL string, or an object:
 *
 *   {
 *     "src": "https://.../photo_w.jpg",   // required, image to display
 *     "href": "https://.../photo_o.jpg",  // optional, full-size link
 *     "alt": "The National Theatre",       // optional, alt text
 *     "title": "The National Theatre",     // optional caption
 *     "location": "London, 2026",          // optional caption
 *     "description": "Featured on [X](https://example.com)" // optional caption
 *   }
 *
 * "thumb"/"image"/"url" work as aliases for "src"; "link"/"full" work as
 * aliases for "href". A relative path such as "thumbs/bird.jpg" is resolved
 * from /photos/. Trailing commas in the JSON are tolerated.
 */
(function () {
    var DEFAULT_ALT = 'Photography by Indigo Nolan';

    function firstString() {
        for (var i = 0; i < arguments.length; i++) {
            var value = arguments[i];
            if (typeof value === 'string' && value.trim()) return value.trim();
        }
        return '';
    }

    function firstDimension() {
        for (var i = 0; i < arguments.length; i++) {
            var value = Number(arguments[i]);
            if (isFinite(value) && value > 0) return Math.round(value);
        }
        return 0;
    }

    function safeUrl(value) {
        var url = firstString(value);
        if (!url) return '';
        if (/^(?:javascript|data|vbscript):/i.test(url)) return '';
        return url;
    }

    function flickrPageFromRaw(url) {
        var match = /^https?:\/\/live\.staticflickr\.com\/\d+\/(\d+)_[a-z0-9]+(?:_[a-z0-9]+)?\.(?:jpe?g|png|webp)$/i.exec(url);
        return match ? 'https://www.flickr.com/photos/indigon/' + match[1] + '/' : url;
    }

    function inline(text) {
        var raw = String(text || '');
        var html = '';
        var last = 0;
        var linkPattern = /\[([^\]]+)\]\(([^)]+)\)/g;
        var match;

        while ((match = linkPattern.exec(raw)) !== null) {
            html += GistLoader.escapeHtml(raw.slice(last, match.index));
            var href = safeUrl(match[2]);
            var label = GistLoader.escapeHtml(match[1]);
            if (href) {
                var isExternal = /^https?:\/\//i.test(href);
                html += '<a href="' + GistLoader.escapeAttr(href) + '"' +
                    (isExternal ? ' target="_blank" rel="noopener noreferrer"' : '') +
                    '>' + label + '</a>';
            } else {
                html += label;
            }
            last = linkPattern.lastIndex;
        }

        if (last < raw.length) html += GistLoader.escapeHtml(raw.slice(last));
        return html;
    }

    function normalizePhoto(entry) {
        if (typeof entry === 'string') {
            var url = safeUrl(entry);
            if (!url) return null;
            return { src: url, href: url, alt: DEFAULT_ALT, title: '', location: '', description: '', width: 0, height: 0 };
        }

        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return null;

        var src = safeUrl(entry.src || entry.thumb || entry.thumbnail || entry.image || entry.url);
        if (!src) return null;

        var title = firstString(entry.title);
        return {
            src: src,
            href: flickrPageFromRaw(safeUrl(entry.href || entry.link || entry.full || entry.fullsize) || src),
            alt: firstString(entry.alt, title, DEFAULT_ALT),
            title: title,
            location: firstString(entry.location, entry.place),
            description: firstString(entry.description, entry.caption),
            width: firstDimension(entry.width, entry.imageWidth),
            height: firstDimension(entry.height, entry.imageHeight)
        };
    }

    function normalize(data) {
        var list;
        if (Array.isArray(data)) {
            list = data;
        } else if (data && typeof data === 'object' && Array.isArray(data.photos)) {
            list = data.photos;
        } else if (data && typeof data === 'object') {
            list = [data];
        } else {
            throw new Error('photos.json must be an array of photos');
        }

        return list.map(normalizePhoto).filter(Boolean);
    }

    function renderPhoto(photo, index) {
        var loading = index === 0
            ? 'loading="eager" fetchpriority="high"'
            : 'loading="lazy"';
        var dimensions = photo.width && photo.height
            ? ' width="' + photo.width + '" height="' + photo.height + '"'
            : '';
        var html = '<article class="photo-item featured-photo">' +
            '<div class="photo-container">' +
            '<a href="' + GistLoader.escapeAttr(photo.href) + '" target="_blank" rel="noopener">' +
            '<img src="' + GistLoader.escapeAttr(photo.src) + '" alt="' +
            GistLoader.escapeAttr(photo.alt) + '"' + dimensions + ' class="photo-image" ' + loading +
            ' decoding="async">' +
            '</a></div>';

        if (photo.title || photo.location || photo.description) {
            html += '<div class="photo-content">';
            if (photo.title) html += '<h3>' + inline(photo.title) + '</h3>';
            if (photo.location) html += '<p class="photo-location">' + inline(photo.location) + '</p>';
            if (photo.description) html += '<p class="photo-description">' + inline(photo.description) + '</p>';
            html += '</div>';
        }

        return html + '</article>';
    }

    function photoColumnCount(width) {
        if (width >= 900) return 3;
        if (width >= 560) return 2;
        return 1;
    }

    function layoutMasonry(container) {
        if (!container) return;
        var items = [];
        for (var i = 0; i < container.children.length; i++) {
            if (container.children[i].classList && container.children[i].classList.contains('photo-item')) {
                items.push(container.children[i]);
            }
        }
        if (!items.length) return;

        var width = container.clientWidth;
        if (!width) return;
        var columns = photoColumnCount(width);

        if (columns < 2) {
            container.classList.remove('is-masonry');
            container.style.height = '';
            items.forEach(function (item) {
                item.style.position = '';
                item.style.left = '';
                item.style.top = '';
                item.style.width = '';
                item.style.margin = '';
            });
            return;
        }

        var gapX = 18;
        var gapY = 24;
        var columnWidth = (width - gapX * (columns - 1)) / columns;
        var heights = [];
        for (var c = 0; c < columns; c++) heights.push(0);

        container.classList.add('is-masonry');
        items.forEach(function (item) {
            item.style.position = 'absolute';
            item.style.margin = '0';
            item.style.width = columnWidth + 'px';
            item.style.left = '0px';
            item.style.top = '0px';
        });

        items.forEach(function (item) {
            var itemHeight = item.offsetHeight;
            var col = 0;
            for (var i = 1; i < columns; i++) {
                if (heights[i] < heights[col]) col = i;
            }
            item.style.left = Math.round(col * (columnWidth + gapX)) + 'px';
            item.style.top = Math.round(heights[col]) + 'px';
            heights[col] += itemHeight + gapY;
        });

        container.style.height = Math.round(Math.max.apply(null, heights) - gapY) + 'px';
    }

    function bindPhotoLayout(container) {
        if (container._photoLayoutBound) return;
        container._photoLayoutBound = true;
        var scheduled = null;
        var lastWidth = container.clientWidth;

        function scheduleLayout() {
            if (scheduled) return;
            scheduled = window.requestAnimationFrame(function () {
                scheduled = null;
                layoutMasonry(container);
            });
        }

        window.addEventListener('resize', scheduleLayout);
        if (window.ResizeObserver) {
            new ResizeObserver(function () {
                if (container.clientWidth !== lastWidth) {
                    lastWidth = container.clientWidth;
                    scheduleLayout();
                }
            }).observe(container);
        }
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(scheduleLayout);
        }
        Array.prototype.forEach.call(container.querySelectorAll('.photo-image'), function (image) {
            if (image.complete) return;
            image.addEventListener('load', scheduleLayout, { once: true });
        });
    }

    async function init(containerId, gistUser, gistId, gistFile) {
        var container = document.getElementById(containerId);
        if (!container || !gistId) return;

        // Preserve the static fallback's intrinsic dimensions so the Gist images
        // keep their aspect ratios before they finish loading.
        var knownDimensions = {};
        Array.prototype.forEach.call(container.querySelectorAll('.photo-item img'), function (image) {
            var w = Number(image.getAttribute('width'));
            var h = Number(image.getAttribute('height'));
            if (w > 0 && h > 0) knownDimensions[image.getAttribute('src')] = { width: w, height: h };
        });

        bindPhotoLayout(container);
        layoutMasonry(container);

        try {
            var data = await GistLoader.fetchGistJson(gistUser, gistId, gistFile);
            var photos = normalize(data);

            if (!photos.length) {
                container.innerHTML = '<p class="no-results">No photos yet.</p>';
                return;
            }

            photos.forEach(function (photo) {
                var known = knownDimensions[photo.src];
                if ((!photo.width || !photo.height) && known) {
                    photo.width = known.width;
                    photo.height = known.height;
                }
            });

            container.innerHTML = photos.map(renderPhoto).join('');
            layoutMasonry(container);
            bindPhotoLayout(container);
            Array.prototype.forEach.call(container.querySelectorAll('.photo-image'), function (image) {
                if (!image.complete) image.addEventListener('load', function () {
                    layoutMasonry(container);
                }, { once: true });
            });
        } catch (e) {
            // Keep the server-rendered grid available when the gist cannot load.
            if (window.console && console.warn) {
                console.warn('Photos gist failed to load:', e);
            }
        }
    }

    window.PhotosLoader = {
        init: init,
        normalize: normalize,
        renderPhoto: renderPhoto,
        layout: layoutMasonry
    };
})();
