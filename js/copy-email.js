document.addEventListener('DOMContentLoaded', () => {
    const emailButtons = document.querySelectorAll('[data-email], [data-user][data-domain]');
    if (!emailButtons.length) return;

    const liveRegion = document.createElement('span');
    liveRegion.className = 'sr-only';
    liveRegion.setAttribute('role', 'status');
    liveRegion.setAttribute('aria-live', 'polite');
    document.body.appendChild(liveRegion);

    emailButtons.forEach((copyEmailBtn) => {
        const emailText = copyEmailBtn.querySelector('span') || copyEmailBtn;
        const user = copyEmailBtn.getAttribute('data-user');
        const domain = copyEmailBtn.getAttribute('data-domain');
        const emailAddress = (user && domain)
            ? `${user}@${domain}`
            : copyEmailBtn.getAttribute('data-email');
        if (!emailAddress) return;

        copyEmailBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            try {
                if (window.copyWithFeedback && emailText !== copyEmailBtn) {
                    await copyWithFeedback(emailText, emailAddress, { copied: 'Copied!' });
                } else if (window.copyWithFeedback) {
                    await copyWithFeedback(copyEmailBtn, emailAddress, { copied: 'Copied!', original: emailAddress });
                } else {
                    await navigator.clipboard.writeText(emailAddress);
                    const originalText = emailText.textContent;
                    emailText.textContent = 'Copied!';
                    setTimeout(() => { emailText.textContent = originalText; }, 2000);
                }
                liveRegion.textContent = 'Email address copied to clipboard';
                setTimeout(() => { liveRegion.textContent = ''; }, 2000);
                copyEmailBtn.classList.add('copied');
                setTimeout(() => copyEmailBtn.classList.remove('copied'), 2000);
            } catch (err) {
                console.error('Failed to copy: ', err);
                liveRegion.textContent = `Could not copy automatically. Email: ${emailAddress}`;
            }
        });
    });
});
