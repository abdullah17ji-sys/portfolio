const sections = [...document.querySelectorAll('main section[id]')];
const navigationLinks = document.querySelectorAll('.nav-links a');
const siteHeader = document.querySelector('.site-header');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let sectionObserver;
let navigationLine = 0;
let footerVisible = false;

const setActiveNavigation = (sectionId) => {
	navigationLinks.forEach((link) => {
		const active = link.hash === `#${sectionId}`;
		link.classList.toggle('active', active);
		if (active) link.setAttribute('aria-current', 'location');
		else link.removeAttribute('aria-current');
	});
};

// Read the complete section list rather than relying on observer callback order.
const updateActiveNavigation = () => {
	const current = sections.filter((section) =>
		section.getBoundingClientRect().top <= navigationLine + 1
	).at(-1);
	setActiveNavigation(footerVisible ? sections.at(-1).id : current?.id);
};

const updateNavigationClearance = () => {
	const top = parseFloat(getComputedStyle(siteHeader).top) || 0;
	const clearance = siteHeader.getBoundingClientRect().height + top + 16;
	document.documentElement.style.setProperty('--nav-clearance', `${clearance}px`);
	navigationLine = Math.min(window.innerHeight - 2, Math.max(clearance, window.innerHeight * 0.25));
	if ('IntersectionObserver' in window) {
		sectionObserver?.disconnect();
		// A narrow reading line works for long projects and short sections alike.
		sectionObserver = new IntersectionObserver(updateActiveNavigation, {
			rootMargin: `-${navigationLine}px 0px -${window.innerHeight - navigationLine - 1}px 0px`
		});
		sections.forEach((section) => sectionObserver.observe(section));
	}
	updateActiveNavigation();
};

updateNavigationClearance();
if ('ResizeObserver' in window) new ResizeObserver(updateNavigationClearance).observe(siteHeader);
window.addEventListener('resize', updateNavigationClearance);

// Only the actual page end selects Contact early; merely seeing the footer
// must not override Certification. Coalesce this small boundary check per frame.
let scrollCheckScheduled = false;
window.addEventListener('scroll', () => {
	if (scrollCheckScheduled) return;
	scrollCheckScheduled = true;
	requestAnimationFrame(() => {
		scrollCheckScheduled = false;
		const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
		if (atEnd !== footerVisible || !('IntersectionObserver' in window)) {
			footerVisible = atEnd;
			updateActiveNavigation();
		}
	});
}, { passive: true });

// Animate only when observed: there is no hidden CSS state that can strand content.
if ('IntersectionObserver' in window && Element.prototype.animate && !reducedMotion.matches) {
	const animations = new Map();
	const revealObserver = new IntersectionObserver((entries) => {
		entries.forEach(({ target, isIntersecting }) => {
			if (!isIntersecting) return;
			revealObserver.unobserve(target);
			if (reducedMotion.matches || target.contains(document.activeElement)) return;
			const grid = target.parentElement;
			const delay = grid.matches('.project-grid, .skills-grid')
				? Math.min([...grid.children].indexOf(target) % 2, 1) * 40 : 0;
			const animation = target.animate([
				{ opacity: 0, translate: '0 14px' },
				{ opacity: 1, translate: '0 0' }
			], { duration: 450, delay, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'backwards' });
			animations.set(target, animation);
			animation.onfinish = () => animations.delete(target);
		});
	}, { threshold: 0, rootMargin: '0px 0px -24px 0px' });

	document.querySelectorAll(
		'.content-section h2, .education-entry, .project-card, .research-details, ' +
		'.skill-group, #certification > p:not(.eyebrow), .contact-list'
	).forEach((element) => revealObserver.observe(element));

	document.addEventListener('focusin', (event) => {
		animations.forEach((animation, element) => {
			if (element.contains(event.target)) {
				animation.cancel();
				animations.delete(element);
			}
		});
	});
	reducedMotion.addEventListener('change', () => {
		if (!reducedMotion.matches) return;
		revealObserver.disconnect();
		animations.forEach((animation) => animation.cancel());
		animations.clear();
	});
}

// Name entrance: each word rises out of its own slot. The words are wrapped
// here, not in the HTML, so the page text stays exactly as written.
const heroName = document.querySelector('.hero h1');
if (heroName && Element.prototype.animate && !reducedMotion.matches) {
	const parts = heroName.textContent.split(/(\s+)/).map((part) => {
		if (!part.trim()) return document.createTextNode(part);
		const word = document.createElement('span');
		const inner = document.createElement('span');
		word.className = 'word';
		inner.textContent = part;
		word.append(inner);
		return word;
	});
	heroName.replaceChildren(...parts);
	heroName.querySelectorAll('.word > span').forEach((inner, index) => {
		inner.animate(
			[{ transform: 'translateY(125%) rotate(4deg)' }, { transform: 'none' }],
			{ duration: 950, delay: 150 + index * 120, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'backwards' }
		);
	});
}

// Research metrics count up from zero once, when they come into view. The real
// numbers live in the HTML, so they are right without the script too.
const metricValues = [...document.querySelectorAll('.publication-metric dd')];
if ('IntersectionObserver' in window && metricValues.length && !reducedMotion.matches) {
	const metricList = metricValues[0].closest('dl');
	const targets = metricValues.map((value) => value.textContent);
	const finish = () => metricValues.forEach((value, index) => { value.textContent = targets[index]; });
	const countUp = () => {
		const start = performance.now();
		const step = (now) => {
			let running = false;
			metricValues.forEach((value, index) => {
				const progress = Math.min(Math.max((now - start - index * 120) / 1700, 0), 1);
				const eased = 1 - (1 - progress) ** 3;
				value.textContent = progress === 1 ? targets[index] : String(Math.floor(Number(targets[index]) * eased));
				if (progress < 1) running = true;
			});
			if (running && !reducedMotion.matches) requestAnimationFrame(step);
			else finish();
		};
		requestAnimationFrame(step);
	};
	const metricObserver = new IntersectionObserver(([entry]) => {
		if (!entry.isIntersecting) return;
		metricObserver.disconnect();
		countUp();
	}, { threshold: 0.6 });
	// Reset only when the numbers are still off screen, so nobody sees them jump.
	if (metricList.getBoundingClientRect().top > window.innerHeight) {
		metricValues.forEach((value) => { value.textContent = '0'; });
		metricObserver.observe(metricList);
		window.addEventListener('beforeprint', finish);
	}
}
