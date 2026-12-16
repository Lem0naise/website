/**
 * Copy text to clipboard with temporary feedback on an element.
 * Uses the async Clipboard API when available and falls back to a
 * hidden textarea + execCommand. If both fail (e.g. Android Firefox),
 * shows a modal with the text so it can be copied manually.
 */
window.copyWithFeedback = function (el, text, labels) {
    labels = labels || {};
    const copied = labels.copied || 'Copied!';
    const failed = labels.failed || 'Copy failed';
    const original = labels.original || el.textContent;

    function show(label) {
        el.textContent = label;
        setTimeout(function () {
            el.textContent = original;
        }, labels.duration || 2000);
    }

    function fallbackCopy() {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.top = '0';
        textarea.style.left = '-9999px';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        textarea.setSelectionRange(0, textarea.value.length);
        let ok = false;
        try {
            ok = document.execCommand('copy');
        } catch (err) {
            ok = false;
        }
        document.body.removeChild(textarea);
        return ok;
    }

    function showManualCopyModal(value) {
        const existing = document.getElementById('copy-fallback-modal');
        if (existing) existing.remove();

        const trigger = document.activeElement;
        const overlay = document.createElement('div');
        overlay.id = 'copy-fallback-modal';
        overlay.className = 'copy-fallback';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-labelledby', 'copy-fallback-title');

        const dialog = document.createElement('div');
        dialog.className = 'copy-fallback-dialog';

        const title = document.createElement('h2');
        title.id = 'copy-fallback-title';
        title.className = 'copy-fallback-title';
        title.textContent = 'Copy manually';

        const note = document.createElement('p');
        note.className = 'copy-fallback-note';
        note.textContent = 'Your browser blocked automatic copying. Select the text below and copy it.';

        const field = document.createElement('textarea');
        field.className = 'copy-fallback-text';
        field.readOnly = true;
        field.value = value;
        field.setAttribute('aria-label', 'Text to copy');

        const actions = document.createElement('div');
        actions.className = 'copy-fallback-actions';

        const closeBtn = document.createElement('button');
        closeBtn.type = 'button';
        closeBtn.className = 'copy-fallback-close';
        closeBtn.textContent = 'Close';

        function close() {
            document.removeEventListener('keydown', onKeyDown);
            overlay.remove();
            if (trigger && typeof trigger.focus === 'function') trigger.focus();
        }

        function onKeyDown(event) {
            if (event.key === 'Escape') close();
        }

        closeBtn.addEventListener('click', close);
        overlay.addEventListener('click', function (event) {
            if (event.target === overlay) close();
        });
        document.addEventListener('keydown', onKeyDown);

        actions.appendChild(closeBtn);
        dialog.appendChild(title);
        dialog.appendChild(note);
        dialog.appendChild(field);
        dialog.appendChild(actions);
        overlay.appendChild(dialog);
        document.body.appendChild(overlay);

        requestAnimationFrame(function () {
            field.focus();
            field.select();
            field.setSelectionRange(0, field.value.length);
        });
    }

    let attempt;
    if (navigator.clipboard && window.isSecureContext) {
        attempt = navigator.clipboard.writeText(text).catch(function () {
            if (!fallbackCopy()) throw new Error('Clipboard copy failed');
        });
    } else {
        attempt = new Promise(function (resolve, reject) {
            if (fallbackCopy()) resolve();
            else reject(new Error('Clipboard copy failed'));
        });
    }

    return attempt.then(function () {
        show(copied);
        return true;
    }).catch(function (err) {
        show(failed);
        showManualCopyModal(text);
        throw err;
    });
};
