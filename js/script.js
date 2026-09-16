const sections = document.querySelectorAll('main section[id]');
const navigationLinks = document.querySelectorAll('.nav-links a');

const setActiveNavigation = (sectionId) => {
	navigationLinks.forEach((link) => {
		link.classList.toggle('active', link.getAttribute('href') === `#${sectionId}`);
	});
};

const sectionObserver = new IntersectionObserver((entries) => {
	entries.forEach((entry) => {
		if (entry.isIntersecting) {
			setActiveNavigation(entry.target.id);
		}
	});
}, { rootMargin: '-25% 0px -65% 0px' });

sections.forEach((section) => sectionObserver.observe(section));
