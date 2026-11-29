// Layout Manager - Loads navbar and footer components

// Korean-only root pages: links to them keep no language prefix.
// Must match KO_ONLY_PAGES in scripts/lib/site.mjs.
const KO_ONLY_PAGES = [
  '404.html',
  'harborproof.html',
  'harborproof-pricing.html',
  'harborproof-addon-intelligence.html',
  'harborproof-addon-storage.html',
  'harborproof-addon-premium-support.html',
  'harborproof-addon-api.html',
  'harborproof-addon-sso.html',
  'harborproof-addon-custom-templates.html',
  'harborproof-addon-dedicated.html',
  'harborproof-addon-air-gapped.html',
  'harborproof-addon-customer-keys.html',
  'harborproof-addon-expert-services.html',
  'harborproof-addon-partners.html',
];

class LayoutManager {
  constructor() {
    this.init();
  }

  async init() {
    await Promise.all([
      this.loadComponent('navbar-placeholder', 'components/navbar.html'),
      this.loadComponent('footer-placeholder', 'components/footer.html'),
      this.loadComponent('country-modal-placeholder', 'components/country-modal.html'),
      this.appendComponent('components/contact-modal.html')
    ]);

    // After components are loaded, initialize other scripts
    this.onComponentsLoaded();
  }

  async loadComponent(placeholderId, componentPath) {
    const placeholder = document.getElementById(placeholderId);
    if (!placeholder) return;

    try {
      const response = await fetch(componentPath);
      if (!response.ok) throw new Error(`Failed to load ${componentPath}`);

      const html = await response.text();
      placeholder.innerHTML = html;
    } catch (error) {
      console.error(`Error loading component: ${error.message}`);
    }
  }

  // Like loadComponent, but appends to <body> so pages need no placeholder
  async appendComponent(componentPath) {
    try {
      const response = await fetch(componentPath);
      if (!response.ok) throw new Error(`Failed to load ${componentPath}`);

      document.body.insertAdjacentHTML('beforeend', await response.text());
    } catch (error) {
      console.error(`Error loading component: ${error.message}`);
    }
  }

  // Language of the page as built (ko at the root, en/zh/ja under their
  // directory). Pages without data-page-lang (404) are Korean.
  pageLang() {
    return document.documentElement.dataset.pageLang || 'ko';
  }

  // Same rule as localizeHref() in scripts/lib/site.mjs: on an English page,
  // "about.html" becomes "en/about.html". External, absolute, anchor and
  // mailto links stay, and so do the Korean-only pages. The privacy policy
  // exists only in Korean and English, so every other language links to en/.
  localizeHref(href) {
    const lang = this.pageLang();
    if (!href || lang === 'ko') return href;
    if (/^(https?:|mailto:|tel:|\/|#|data:)/i.test(href)) return href;
    if (/^(en|zh|ja)\//.test(href)) return href;
    const file = href.split(/[?#]/)[0];
    if (!/\.html$/.test(file)) return href;
    if (KO_ONLY_PAGES.includes(file)) return href;
    if (file === 'privacy-policy.html') return `en/${href}`;
    return `${lang}/${href}`;
  }

  // The navbar, footer and modals are shared Korean fragments; point their
  // page links at this page's language.
  localizeComponentLinks() {
    if (this.pageLang() === 'ko') return;
    // Items that lead to Korean-only pages stay off the translated pages
    // (build-pages does the same for page content).
    document.querySelectorAll('#navbar-placeholder [data-ko-only], #footer-placeholder [data-ko-only]')
      .forEach((el) => el.remove());
    ['navbar-placeholder', 'footer-placeholder', 'country-modal-placeholder', 'contact-modal']
      .map((id) => document.getElementById(id))
      .filter(Boolean)
      .forEach((root) => {
        root.querySelectorAll('a[href]').forEach((a) => {
          a.setAttribute('href', this.localizeHref(a.getAttribute('href')));
        });
      });
  }

  // Static pages under /en/, /zh/, /ja/ and /articles/ carry <base href="/">
  // so the components' relative links resolve from the root. That also makes
  // a bare "#fragment" link (the skip link) point at the home page, so pin
  // such links to the current document.
  fixFragmentLinksForBase() {
    if (!document.querySelector('base[href]')) return;
    const here = window.location.pathname + window.location.search;
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.setAttribute('href', here + a.getAttribute('href'));
    });
  }

  updateFooterYear() {
    document.querySelectorAll('[data-footer-year]').forEach((el) => {
      el.textContent = new Date().getFullYear();
    });
  }

  onComponentsLoaded() {
    this.updateFooterYear();
    this.localizeComponentLinks();
    this.fixFragmentLinksForBase();

    // Reinitialize Lucide icons
    if (window.lucide) {
      lucide.createIcons();
    }

    // Reinitialize i18n if available
    if (window.i18nManager) {
      window.i18nManager.applyTranslations();
    }

    // Initialize mobile menu
    this.initMobileMenu();

    // Initialize navbar scroll behavior
    this.initNavbarScroll();

    // Highlight the active page/section in the navbar
    this.initActiveState();

    // Keyboard support for the Services dropdown
    this.initDropdown();

    // Open the contact form in a modal from any "#contact" link
    this.initContactModal();

    // Keep index.html#section arrivals aligned while content loads
    this.initHashAnchor();

    // Dispatch custom event for other scripts
    document.dispatchEvent(new CustomEvent('layoutLoaded'));
  }

  // Every Contact link points at index.html#contact. Jumping there from
  // another page lands in the wrong place because content above the form
  // loads asynchronously, so the links open this modal instead. The href
  // stays as a fallback when JS is unavailable.
  initContactModal() {
    const dialog = document.getElementById('contact-modal');
    if (!dialog || typeof dialog.showModal !== 'function') return;

    const open = (source, mode = 'default') => {
      dialog.dataset.source = source;
      if (dialog.open) return;
      this.setContactMode(dialog, mode);
      dialog.showModal();
      document.documentElement.classList.add('overflow-hidden');
      dialog.querySelector('input:not([type="hidden"])')?.focus();
    };

    dialog.addEventListener('close', () => {
      document.documentElement.classList.remove('overflow-hidden');
    });

    dialog.addEventListener('click', (e) => {
      // A click on the dialog element itself is a click on the backdrop
      if (e.target === dialog || e.target.closest('[data-contact-close]')) {
        dialog.close();
      }
    });

    document.addEventListener('click', (e) => {
      const link = e.target.closest('a[href$="#contact"]');
      if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      open(this.contactSource(link), link.dataset.contactMode);
    });

    // Direct visits to index.html#contact (e.g. shared links)
    if (window.location.hash === '#contact') open('direct-link');
  }

  // Product pages open the modal as a product inquiry or a pilot request
  // (data-contact-mode on the link). The pilot fields stay disabled in every
  // other mode, so they are neither validated nor sent.
  setContactMode(dialog, mode) {
    const MODES = {
      harborproof: { subject: 'HarborProof 문의', title: 'HarborProof 문의' },
      pilot: { subject: 'HarborProof 파일럿 신청', title: '유료 파일럿 신청' },
    };
    const subject = dialog.querySelector('input[name="subject"]');
    const title = dialog.querySelector('#contact-modal-title');
    const pilotFields = dialog.querySelector('[data-pilot-fields]');
    if (subject && subject.dataset.default === undefined) subject.dataset.default = subject.value;

    const config = MODES[mode];
    dialog.dataset.mode = config ? mode : 'default';
    if (subject) subject.value = config ? config.subject : subject.dataset.default;
    if (title) {
      if (config && title.dataset.default === undefined) title.dataset.default = title.textContent;
      if (config) title.textContent = config.title;
      else if (title.dataset.default !== undefined) title.textContent = title.dataset.default;
    }
    if (pilotFields) {
      const on = mode === 'pilot';
      pilotFields.hidden = !on;
      pilotFields.disabled = !on;
    }
  }

  // Arriving from another page (e.g. about.html#journey), the browser jumps to
  // the section once, then the navbar, translations, article list and images
  // load above it and push it down. Re-align on every layout change until
  // the page has settled or the visitor scrolls on their own.
  initHashAnchor() {
    // Old homepage deep links now live on other pages
    if (/(^|\/)(index\.html)?$/.test(window.location.pathname)) {
      const moved = {
        '#services': 'maritime.html#services',
        '#why': 'maritime.html#why',
        '#about': 'about.html#journey',
        '#journey': 'about.html#journey',
        '#articles': 'articles.html'
      }[window.location.hash];
      if (moved) {
        window.location.replace(this.localizeHref(moved));
        return;
      }
    }
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id || id === 'contact') return;
    const target = document.getElementById(id);
    if (!target) return;

    const align = () => target.scrollIntoView({ block: 'start', behavior: 'instant' });
    const observer = new ResizeObserver(align);
    const userEvents = ['wheel', 'touchstart', 'keydown', 'mousedown'];
    const stop = () => {
      observer.disconnect();
      userEvents.forEach(type => window.removeEventListener(type, stop));
    };

    userEvents.forEach(type => window.addEventListener(type, stop, { passive: true }));
    observer.observe(document.body);
    align();

    const settle = () => setTimeout(stop, 1500);
    if (document.readyState === 'complete') settle();
    else window.addEventListener('load', settle, { once: true });
  }

  // Where the visitor clicked Contact, recorded with the enquiry
  contactSource(link) {
    if (link.closest('#mobile-menu')) return 'mobile-menu';
    if (link.closest('#navbar')) return 'navbar';
    if (link.closest('#article-cta')) return 'article-cta';
    if (link.closest('#footer-placeholder')) return 'footer';
    // Service pages have unnamed sections: name them hero / section-N
    const section = link.closest('section');
    if (!section) return 'page-cta';
    const index = Array.from(document.querySelectorAll('section')).indexOf(section);
    return `page-cta#${section.id || (index === 0 ? 'hero' : `section-${index + 1}`)}`;
  }

  initDropdown() {
    const wrapper = document.querySelector('[data-dropdown]');
    if (!wrapper) return;
    const toggle = wrapper.querySelector('[data-dropdown-toggle]');
    const menu = wrapper.querySelector('[data-dropdown-menu]');
    if (!toggle || !menu) return;

    const items = () => Array.from(menu.querySelectorAll('a'));

    // CSS group-hover / group-focus-within handles show/hide.
    // JS keeps aria-expanded in sync and adds arrow-key navigation for
    // keyboard users once focus enters the menu.
    const setExpanded = (v) => toggle.setAttribute('aria-expanded', v ? 'true' : 'false');

    wrapper.addEventListener('focusin', () => setExpanded(true));
    wrapper.addEventListener('focusout', (e) => {
      if (!wrapper.contains(e.relatedTarget)) setExpanded(false);
    });
    wrapper.addEventListener('mouseenter', () => setExpanded(true));
    wrapper.addEventListener('mouseleave', () => setExpanded(false));

    menu.addEventListener('keydown', (e) => {
      const list = items();
      const idx = list.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        list[(idx + 1) % list.length]?.focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        list[(idx - 1 + list.length) % list.length]?.focus();
      } else if (e.key === 'Escape') {
        toggle.focus();
      }
    });
  }

  initActiveState() {
    const links = document.querySelectorAll('#navbar .nav-link, #mobile-menu .mobile-link');
    if (!links.length) return;

    const currentPath = window.location.pathname.replace(/\/index\.html$/, '/');
    const currentHash = window.location.hash;
    const isIndex = currentPath === '/' || currentPath.endsWith('/');

    const servicesToggle = document.querySelector('[data-dropdown-toggle]');
    // The services hub, the maritime field page and the five service pages light the Services toggle
    const isServicesPage = /\/(services|maritime|system-integration|maritime-cybersecurity|compliance|ai-cybersecurity-consulting|zero-trust)\.html$/.test(window.location.pathname);
    // The list page and the static article pages (articles/<slug>.html) highlight Insights
    const isArticlesPage = /\/articles\.html$|\/articles\//.test(window.location.pathname);

    // Component links carry the language prefix (en/about.html); compare without it
    const bare = (href) => (href || '').replace(/^(en|zh|ja)\//, '');

    const setActive = (linkHref) => {
      links.forEach(l => {
        const match = bare(l.getAttribute('href')) === linkHref;
        l.classList.toggle('is-active', match);
      });
      if (servicesToggle) servicesToggle.classList.toggle('is-active', isServicesPage);
      // The mobile menu's Services link stands in for the toggle there
      if (isServicesPage) document.querySelector('#mobile-menu .mobile-link[href$="services.html"]')?.classList.add('is-active');
    };

    if (!isIndex) {
      // Sub-page: highlight the matching link (about.html → About,
      // articles.html / article.html → Insights) and, on services.html,
      // maritime.html and the five service pages, the dropdown toggle
      const fileName = window.location.pathname.split('/').pop();
      const isHarborProofPage = /^harborproof(-pricing|-addon-[a-z-]+)?\.html$/.test(fileName);
      setActive(isArticlesPage ? 'articles.html' : isHarborProofPage ? 'harborproof.html' : fileName);
      return;
    }

    // Index page: track section in view. Sections are listed in DOM order;
    // navFor maps each one to the nav item it lights: Home for the hero,
    // business areas, class band, enterprise field and the insights teaser,
    // Contact for the form.
    const sections = ['home', 'business', 'classes', 'enterprise', 'insights', 'contact']
      .map(id => document.getElementById(id))
      .filter(Boolean);
    if (!sections.length) return;

    const navFor = {
      home: 'index.html', business: 'index.html', classes: 'index.html', enterprise: 'index.html',
      insights: 'index.html',
      contact: 'index.html#contact'
    };

    const highlight = (id) => {
      const targetHref = navFor[id];
      links.forEach(l => {
        l.classList.toggle('is-active', bare(l.getAttribute('href')) === targetHref);
      });
    };

    const observer = new IntersectionObserver((entries) => {
      entries
        .filter(e => e.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)
        .slice(0, 1)
        .forEach(e => highlight(e.target.id));
    }, { rootMargin: '-40% 0px -50% 0px', threshold: [0, 0.25, 0.5, 0.75, 1] });

    sections.forEach(s => observer.observe(s));
    highlight(currentHash.replace('#', '') || 'home');
  }

  initMobileMenu() {
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');

    if (mobileMenuBtn && mobileMenu) {
      // Helper function to update aria-expanded
      const updateAriaExpanded = () => {
        const isHidden = mobileMenu.classList.contains('hidden');
        mobileMenuBtn.setAttribute('aria-expanded', String(!isHidden));
        mobileMenuBtn.querySelector('[data-menu-icon="open"]')?.classList.toggle('hidden', !isHidden);
        mobileMenuBtn.querySelector('[data-menu-icon="close"]')?.classList.toggle('hidden', isHidden);
      };

      mobileMenuBtn.addEventListener('click', () => {
        mobileMenu.classList.toggle('hidden');
        updateAriaExpanded();
      });

      // Close menu when clicking a link
      mobileMenu.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
          mobileMenu.classList.add('hidden');
          updateAriaExpanded();
        });
      });

      // Close menu when clicking outside
      document.addEventListener('click', (e) => {
        if (!mobileMenu.classList.contains('hidden') &&
            !mobileMenu.contains(e.target) &&
            !mobileMenuBtn.contains(e.target)) {
          mobileMenu.classList.add('hidden');
          updateAriaExpanded();
        }
      });
    }
  }

  initNavbarScroll() {
    const navbar = document.getElementById('navbar');
    if (!navbar) return;

    const handleScroll = () => {
      if (window.scrollY > 50) {
        navbar.classList.add('bg-ocean-950/95', 'backdrop-blur-sm', 'py-3');
        navbar.classList.remove('py-5', 'bg-transparent');
      } else {
        navbar.classList.remove('bg-ocean-950/95', 'backdrop-blur-sm', 'py-3');
        navbar.classList.add('py-5', 'bg-transparent');
      }
    };

    window.addEventListener('scroll', handleScroll);
    handleScroll(); // Initial check
  }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.layoutManager = new LayoutManager();
});
