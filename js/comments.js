(function () {
    'use strict';

    var COMMENTS_API = 'https://indigo-worker.soft-resonance-63c0.workers.dev/comments';

    function formatDate(isoUtc) {
        if (!isoUtc) return '';
        var normalized = isoUtc.indexOf('T') === -1 ? isoUtc.replace(' ', 'T') + 'Z' : isoUtc;
        var date = new Date(normalized);
        if (isNaN(date.getTime())) return isoUtc;
        return new Intl.DateTimeFormat('en-GB', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        }).format(date);
    }

    function renderComments(listEl, comments) {
        listEl.textContent = '';
        if (!comments || comments.length === 0) {
            listEl.hidden = true;
            return;
        }
        var ordered = comments.slice().sort(function (a, b) {
            return (Number(b.id) || 0) - (Number(a.id) || 0);
        });
        ordered.forEach(function (comment) {
            var item = document.createElement('article');
            item.className = 'post-comment';

            var meta = document.createElement('div');
            meta.className = 'post-comment-meta';

            var author = document.createElement('strong');
            author.className = 'post-comment-author';
            author.textContent = comment.author || 'Anonymous';

            var date = document.createElement('span');
            date.className = 'post-comment-date';
            date.textContent = formatDate(comment.created_at);

            meta.appendChild(author);
            if (date.textContent) {
                var sep = document.createElement('span');
                sep.setAttribute('aria-hidden', 'true');
                sep.textContent = ' · ';
                meta.appendChild(sep);
                meta.appendChild(date);
            }

            var body = document.createElement('p');
            body.className = 'post-comment-body';
            body.textContent = comment.body || '';

            item.appendChild(meta);
            item.appendChild(body);
            listEl.appendChild(item);
        });
        listEl.hidden = false;
    }

    function loadComments(section, listEl) {
        var path = section.getAttribute('data-path') || window.location.pathname;
        fetch(COMMENTS_API + '?path=' + encodeURIComponent(path))
            .then(function (resp) {
                if (!resp.ok) throw new Error('Failed to load comments');
                return resp.json();
            })
            .then(function (data) {
                renderComments(listEl, data.comments || []);
            })
            .catch(function () {
                // Keep the form usable even if loading comments fails
            });
    }

    document.addEventListener('DOMContentLoaded', function () {
        var section = document.getElementById('post-comments');
        var listEl = document.getElementById('post-comments-list');
        var form = document.getElementById('post-comments-form');
        var authorInput = document.getElementById('comment-author');
        var bodyInput = document.getElementById('comment-body');
        var hpInput = document.getElementById('comment-website');
        var submitBtn = document.getElementById('post-comments-submit');
        var statusEl = document.getElementById('post-comments-status');

        if (!section || !listEl || !form) return;

        if ('IntersectionObserver' in window) {
            var observer = new IntersectionObserver(function (entries) {
                if (entries.some(function (e) { return e.isIntersecting; })) {
                    observer.disconnect();
                    loadComments(section, listEl);
                }
            }, { rootMargin: '300px 0px' });
            observer.observe(section);
        } else {
            loadComments(section, listEl);
        }

        form.addEventListener('submit', function (event) {
            event.preventDefault();
            var author = (authorInput.value || '').trim();
            var body = (bodyInput.value || '').trim();
            var website = hpInput ? hpInput.value : '';
            var path = section.getAttribute('data-path') || window.location.pathname;

            if (!author) {
                statusEl.textContent = 'Please enter your name.';
                statusEl.classList.add('is-error');
                authorInput.focus();
                return;
            }
            if (body.length < 2) {
                statusEl.textContent = 'Please write a comment first.';
                statusEl.classList.add('is-error');
                bodyInput.focus();
                return;
            }

            submitBtn.disabled = true;
            submitBtn.textContent = 'Posting…';
            statusEl.classList.remove('is-error', 'is-ok');
            statusEl.textContent = 'Posting comment…';

            fetch(COMMENTS_API, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    path: path,
                    author: author,
                    body: body,
                    website: website
                })
            })
                .then(function (resp) {
                    return resp.json().catch(function () { return {}; }).then(function (data) {
                        if (!resp.ok) throw new Error(data.error || 'Could not post comment.');
                        return data;
                    });
                })
                .then(function () {
                    authorInput.value = '';
                    bodyInput.value = '';
                    statusEl.classList.remove('is-error');
                    statusEl.classList.add('is-ok');
                    statusEl.textContent = 'Thanks — your comment is awaiting approval.';
                })
                .catch(function (err) {
                    statusEl.classList.remove('is-ok');
                    statusEl.classList.add('is-error');
                    statusEl.textContent = err.message || 'Could not post comment.';
                })
                .finally(function () {
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Post comment';
                });
        });
    });
}());
