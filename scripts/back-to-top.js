const btn = document.getElementById('BackToTop');

// Show/Hide on scroll
window.addEventListener('scroll', () => {
    if (window.scrollY > 150) {
        btn.classList.add('show');
    } else {
        btn.classList.remove('show');
    }
});

// Smooth scroll to top
btn.addEventListener('click', () => {
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
});
