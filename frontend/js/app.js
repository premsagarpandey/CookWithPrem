// ==========================================================================
// CookWithPrem — Frontend Logic (Plain Vanilla JavaScript)
// ==========================================================================

let recipes = [];
let filteredRecipes = [];
let categories = [];
let currentCategory = 'all';
let searchQuery = '';
let currentRecipeIndex = 0;

document.addEventListener("DOMContentLoaded", () => {
    initPageLoaderAndNavSpeed();
    init();
});

// Sleek top progress bar, minimal first-visit brand loader, and instant link prefetching
function initPageLoaderAndNavSpeed() {
    const loaderEl = document.getElementById('cwp-page-loader');
    const ua = (typeof navigator !== 'undefined' && navigator.userAgent) ? navigator.userAgent : '';
    const isBot = (typeof navigator !== 'undefined' && navigator.webdriver) ||
        /googlebot|google-inspectiontool|googleother|bingbot|oai-searchbot|gptbot|perplexitybot|claudebot|lighthouse|headlesschrome/i.test(ua);

    const hideLoader = () => {
        if (loaderEl) loaderEl.classList.add('is-hidden');
        try { sessionStorage.setItem('cwp_visited', '1'); } catch (e) {}
    };

    if (loaderEl) {
        let alreadyVisited = false;
        try { alreadyVisited = sessionStorage.getItem('cwp_visited') === '1'; } catch (e) {}
        if (isBot || alreadyVisited) {
            loaderEl.classList.add('is-hidden');
        } else {
            // Brief clean dismissal as soon as DOM is ready (never artificially stalls content)
            requestAnimationFrame(() => hideLoader());
            setTimeout(hideLoader, 450);
        }
    }

    // Create slim top navigation progress bar
    let topBar = document.getElementById('cwp-top-loader');
    if (!topBar) {
        topBar = document.createElement('div');
        topBar.id = 'cwp-top-loader';
        topBar.setAttribute('aria-hidden', 'true');
        document.body.appendChild(topBar);
    }

    const startTopBar = () => {
        topBar.classList.remove('is-done');
        void topBar.offsetWidth;
        topBar.classList.add('is-active');
    };

    const finishTopBar = () => {
        if (!topBar.classList.contains('is-active')) return;
        topBar.classList.remove('is-active');
        topBar.classList.add('is-done');
    };

    window.addEventListener('pageshow', () => {
        hideLoader();
        finishTopBar();
    });

    // Smart prefetch cache so page-to-page navigation feels instantaneous
    const prefetched = new Set();
    const prefetchUrl = (href, asType) => {
        try {
            const url = new URL(href, window.location.origin);
            if (url.origin !== window.location.origin) return;
            const key = url.pathname + url.search;
            if (prefetched.has(key)) return;
            prefetched.add(key);

            const link = document.createElement('link');
            link.rel = 'prefetch';
            link.href = url.href;
            if (asType) link.as = asType;
            document.head.appendChild(link);
        } catch (e) {}
    };

    // Prefetch internal page on hover / touch / focus
    const onIntent = (e) => {
        const a = e.target.closest ? e.target.closest('a[href]') : null;
        if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
        const href = a.getAttribute('href') || '';
        if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
        prefetchUrl(a.href, 'document');
        if (href.startsWith('/recipes') && !window.COOK_WITH_PREM_RECIPES) {
            prefetchUrl('/js/recipes-data.js', 'script');
        }
    };

    document.addEventListener('pointerenter', onIntent, { capture: true, passive: true });
    document.addEventListener('touchstart', onIntent, { capture: true, passive: true });
    document.addEventListener('focusin', onIntent, { passive: true });

    // Trigger instant top progress bar when navigating between internal pages
    document.addEventListener('click', (e) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const a = e.target.closest ? e.target.closest('a[href]') : null;
        if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
        const rawHref = a.getAttribute('href') || '';
        if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) return;
        try {
            const targetUrl = new URL(a.href, window.location.origin);
            if (targetUrl.origin !== window.location.origin) return;
            if (targetUrl.pathname === window.location.pathname && targetUrl.search === window.location.search) return;
            startTopBar();
        } catch (err) {}
    });

    // Warm browser cache quietly while user is idle
    const warmCorePages = () => {
        ['/recipes', '/about', '/contact', '/'].forEach(p => {
            if (p !== window.location.pathname) prefetchUrl(p, 'document');
        });
        if (!window.COOK_WITH_PREM_RECIPES && window.location.pathname !== '/recipes') {
            prefetchUrl('/js/recipes-data.js', 'script');
        }
    };

    if (!isBot) {
        if (typeof requestIdleCallback === 'function') {
            requestIdleCallback(warmCorePages, { timeout: 1800 });
        } else {
            setTimeout(warmCorePages, 1200);
        }
    }
}

async function init() {
    // Parse URL parameter to check for categories, search queries, or specific recipes
    const urlParams = new URLSearchParams(window.location.search);
    const catParam = urlParams.get('cat');
    const recipeParam = urlParams.get('recipe');
    const queryParam = urlParams.get('q');
    
    if (catParam) {
        currentCategory = catParam.toLowerCase();
    }
    if (queryParam) {
        searchQuery = queryParam.toLowerCase().trim();
        const searchInput = document.getElementById("search-input");
        if (searchInput) searchInput.value = queryParam.trim();
    }

    setupEventListeners();
    initScrollReveal();
    initCarousel3D();
    initHeroParallax();
    initCategory3DTilt();
    await loadCategories();
    await loadRecipes(recipeParam);
}

// Initialize IntersectionObserver for smooth scroll & text reveal animations
function initScrollReveal() {
    const revealSelector = '.reveal, .reveal-up, .reveal-left, .reveal-right, .reveal-zoom, .reveal-blur, .reveal-text, .section-header, .sub-heading';
    const revealElements = document.querySelectorAll(revealSelector);

    if (!revealElements.length) return;

    const ua = (typeof navigator !== 'undefined' && navigator.userAgent) ? navigator.userAgent : '';
    const isCrawler = (typeof navigator !== 'undefined' && navigator.webdriver) ||
        /googlebot|google-inspectiontool|googleother|bingbot|oai-searchbot|gptbot|chatgpt-user|perplexitybot|perplexity-user|claudebot|claude-searchbot|claude-user|meta-externalagent|mistralai-user|applebot|lighthouse|headlesschrome/i.test(ua);

    if (isCrawler || typeof IntersectionObserver === 'undefined') {
        revealElements.forEach(el => el.classList.add('active'));
        return;
    }

    document.documentElement.classList.add('reveal-ready');

    const activateElement = (target) => {
        target.classList.add('active');
        const childReveals = target.querySelectorAll('.reveal, .reveal-up, .reveal-left, .reveal-right, .reveal-zoom, .reveal-blur');
        childReveals.forEach((child, index) => {
            if (!child.style.transitionDelay && !child.classList.contains('delay-100') && !child.classList.contains('delay-200') && !child.classList.contains('delay-300')) {
                child.style.transitionDelay = `${(index % 6) * 0.12}s`;
            }
            child.classList.add('active');
        });
    };

    const observerOptions = {
        threshold: 0.08,
        rootMargin: '0px 0px -20px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                activateElement(entry.target);
                observer.unobserve(entry.target);
            }
        });
    }, observerOptions);

    revealElements.forEach(el => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 1.05) {
            activateElement(el);
        } else {
            observer.observe(el);
        }
    });
}

// Parallax scroll & mouse 3D tilt effect for hero section
function initHeroParallax() {
    const heroImg = document.getElementById('hero-img');
    const heroSection = document.getElementById('hero');

    // Only setup the mouse 3D tilt on hero image (floating items use CSS-only animation
    // to avoid JS + CSS animation conflict which causes scroll jitter)
    if (heroSection && heroImg) {
        let mouseTicking = false;
        let lastMouseX = 0, lastMouseY = 0;

        // 2. Interactive mousemove 3D tilt — throttled via RAF to prevent scroll jank
        heroSection.addEventListener('mousemove', (e) => {
            lastMouseX = e.clientX;
            lastMouseY = e.clientY;
            if (!mouseTicking) {
                window.requestAnimationFrame(() => {
                    const x = lastMouseX / window.innerWidth - 0.5;
                    const y = lastMouseY / window.innerHeight - 0.5;
                    const rotateX = y * 15;
                    const rotateY = x * -15;
                    const translateX = x * -30;
                    const translateY = y * -30;
                    heroImg.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateX(${translateX}px) translateY(${translateY}px) scale(1.05)`;
                    mouseTicking = false;
                });
                mouseTicking = true;
            }
        }, { passive: true });

        heroSection.addEventListener('mouseleave', () => {
            heroImg.style.transform = `perspective(1000px) rotateX(0) rotateY(0) translateX(0) translateY(0) scale(1)`;
            heroImg.style.transition = `transform 0.5s ease-out`;
        });

        heroSection.addEventListener('mouseenter', () => {
            heroImg.style.transition = 'transform 0.1s ease-out';
        });
    }
}

// Interactive 3D Category Card Tilt Effect
function initCategory3DTilt() {
    const wrappers = document.querySelectorAll('.card-3d-wrapper');
    const standaloneCards = document.querySelectorAll('.card-3d:not(.card-3d-wrapper .card-3d)');

    const attachTilt = (triggerEl, cardEl, glareEl) => {
        if (!cardEl) return;
        let tiltTicking = false;
        let lastX = 0, lastY = 0;
        let cachedBounds = null;

        // Cache bounds on enter, refresh only when needed (avoids layout thrash per pixel)
        triggerEl.addEventListener('mouseenter', () => {
            cachedBounds = cardEl.getBoundingClientRect();
            cardEl.style.transition = 'none';
        });

        triggerEl.addEventListener('mousemove', (e) => {
            lastX = e.clientX;
            lastY = e.clientY;
            if (!tiltTicking) {
                window.requestAnimationFrame(() => {
                    if (!cachedBounds) cachedBounds = cardEl.getBoundingClientRect();
                    const x = lastX - cachedBounds.left;
                    const y = lastY - cachedBounds.top;
                    const centerX = cachedBounds.width / 2;
                    const centerY = cachedBounds.height / 2;
                    const rotateY = ((x - centerX) / centerX) * 15;
                    const rotateX = ((y - centerY) / centerY) * -15;

                    cardEl.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.04, 1.04, 1.04)`;

                    if (glareEl) {
                        const glareX = (x / cachedBounds.width) * 100;
                        const glareY = (y / cachedBounds.height) * 100;
                        glareEl.style.background = `radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255, 255, 255, 0.45) 0%, rgba(255, 255, 255, 0) 80%)`;
                    }
                    tiltTicking = false;
                });
                tiltTicking = true;
            }
        }, { passive: true });

        triggerEl.addEventListener('mouseleave', () => {
            cachedBounds = null;
            cardEl.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`;
            cardEl.style.transition = 'transform 0.5s ease';
        });
    };

    wrappers.forEach(wrapper => {
        const card = wrapper.querySelector('.card-3d');
        const glare = wrapper.querySelector('.card-3d-glare');
        attachTilt(wrapper, card, glare);
    });

    standaloneCards.forEach(card => {
        const glare = card.querySelector('.card-3d-glare');
        attachTilt(card, card, glare);
    });
}

function setupEventListeners() {
    // Search input event
    const searchInput = document.getElementById("search-input");
    if (searchInput) {
        searchInput.addEventListener("input", (e) => {
            searchQuery = e.target.value.toLowerCase();
            applyFilters();
        });

        // Allow clearing search with Escape key
        searchInput.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && searchInput.value) {
                searchInput.value = "";
                searchQuery = "";
                applyFilters();
            }
        });
    }

    // Book Navigation Events
    const prevBtn = document.getElementById("prev-page");
    const nextBtn = document.getElementById("next-page");

    if (prevBtn) {
        prevBtn.addEventListener("click", () => turnPage(-1));
    }
    if (nextBtn) {
        nextBtn.addEventListener("click", () => turnPage(1));
    }

    // Navbar Toggle (Mobile Hamburger Menu)
    const navToggle = document.getElementById("nav-toggle");
    const navLinks = document.querySelector(".nav-links");
    if (navToggle && navLinks) {
        // Create backdrop element dynamically if not present
        let backdrop = document.querySelector(".nav-backdrop");
        if (!backdrop) {
            backdrop = document.createElement("div");
            backdrop.className = "nav-backdrop";
            document.body.appendChild(backdrop);
        }

        const closeMobileMenu = () => {
            navToggle.classList.remove("open");
            navToggle.setAttribute("aria-expanded", "false");
            navLinks.classList.remove("open");
            if (backdrop) backdrop.classList.remove("open");
            document.body.classList.remove("nav-open");
        };

        const openMobileMenu = () => {
            navToggle.classList.add("open");
            navToggle.setAttribute("aria-expanded", "true");
            navLinks.classList.add("open");
            if (backdrop) backdrop.classList.add("open");
            document.body.classList.add("nav-open");
        };

        navToggle.addEventListener("click", (e) => {
            e.stopPropagation();
            if (navToggle.classList.contains("open")) {
                closeMobileMenu();
            } else {
                openMobileMenu();
            }
        });

        if (backdrop) {
            backdrop.addEventListener("click", closeMobileMenu);
        }

        // Close menu when clicking on a link
        document.querySelectorAll(".nav-link").forEach(link => {
            link.addEventListener("click", closeMobileMenu);
        });

        // Close menu when clicking outside of it
        document.addEventListener("click", (e) => {
            if (navToggle.classList.contains("open") && !navToggle.contains(e.target) && !navLinks.contains(e.target)) {
                closeMobileMenu();
            }
        });

        // Close menu on Escape key
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && navToggle.classList.contains("open")) {
                closeMobileMenu();
            }
        });

        // Close menu if resized back to desktop breakpoint
        window.addEventListener("resize", () => {
            if (window.innerWidth > 768 && navToggle.classList.contains("open")) {
                closeMobileMenu();
            }
        }, { passive: true });
    }

    // Browser History (Back / Forward) Navigation Support
    window.addEventListener("popstate", () => {
        const urlParams = new URLSearchParams(window.location.search);
        const cat = urlParams.get('cat');
        const recipe = urlParams.get('recipe');
        currentCategory = cat ? cat.toLowerCase() : 'all';
        
        const filterButtons = document.querySelectorAll(".filter-btn");
        filterButtons.forEach(btn => {
            if (btn.getAttribute("data-category") === currentCategory) {
                btn.classList.add("active");
            } else {
                btn.classList.remove("active");
            }
        });

        if (recipe) {
            loadRecipes(recipe);
        } else {
            applyFilters();
        }
    });

    // Mobile Tabs for Recipe Book
    const tabBtns = document.querySelectorAll(".mobile-tab-btn");
    const bookSpreadEl = document.getElementById("book-spread");
    if (tabBtns.length > 0 && bookSpreadEl) {
        // Ensure it has default show-left class
        bookSpreadEl.classList.add("show-left");
        
        tabBtns.forEach(btn => {
            btn.addEventListener("click", () => {
                const targetTab = btn.getAttribute("data-tab");
                tabBtns.forEach(b => b.classList.remove("active"));
                btn.classList.add("active");
                
                if (targetTab === "left") {
                    bookSpreadEl.classList.remove("show-right");
                    bookSpreadEl.classList.add("show-left");
                } else {
                    bookSpreadEl.classList.remove("show-left");
                    bookSpreadEl.classList.add("show-right");
                }
            });
        });
    }

    // Touch Swipe Support for Recipe Book Spread
    if (bookSpreadEl) {
        let bookStartX = 0;
        let bookStartY = 0;
        let bookIsDragging = false;

        bookSpreadEl.addEventListener('touchstart', (e) => {
            bookStartX = e.touches[0].clientX;
            bookStartY = e.touches[0].clientY;
            bookIsDragging = true;
        }, { passive: true });

        bookSpreadEl.addEventListener('touchmove', (e) => {
            if (!bookIsDragging) return;
            const currentX = e.touches[0].clientX;
            const currentY = e.touches[0].clientY;
            const diffX = bookStartX - currentX;
            const diffY = bookStartY - currentY;

            // Threshold of 70px horizontal vs vertical scroll check
            if (Math.abs(diffX) > 70 && Math.abs(diffX) > Math.abs(diffY)) {
                if (diffX > 0) {
                    turnPage(1); // Swipe left -> next recipe
                } else {
                    turnPage(-1); // Swipe right -> prev recipe
                }
                bookIsDragging = false;
            }
        }, { passive: true });

        bookSpreadEl.addEventListener('touchend', () => {
            bookIsDragging = false;
        });

        // Keyboard Left/Right Arrow navigation for Recipe Book
        document.addEventListener("keydown", (e) => {
            const activeEl = document.activeElement;
            if (activeEl && (activeEl.tagName === "INPUT" || activeEl.tagName === "TEXTAREA")) return;
            
            if (e.key === "ArrowLeft") {
                turnPage(-1);
            } else if (e.key === "ArrowRight") {
                turnPage(1);
            }
        });
    }
}

// HTML Escaping Utility to prevent XSS and rendering errors
function escapeHTML(str) {
    if (str === null || str === undefined) return '';
    if (typeof str !== 'string') str = String(str);
    return str.replace(/[&<>"']/g, function(m) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m];
    });
}

// Default categories guarantee (used if neither recipes-data.js nor API are available)
const DEFAULT_CATEGORIES = [
    { "id": "cat_1", "slug": "breakfast", "name": "Breakfast" },
    { "id": "cat_2", "slug": "lunch-mains", "name": "Lunch & Mains" },
    { "id": "cat_3", "slug": "rice-dishes", "name": "Rice Dishes" },
    { "id": "cat_4", "slug": "snacks", "name": "Snacks" },
    { "id": "cat_5", "slug": "indo-chinese", "name": "Indo-Chinese" },
    { "id": "cat_6", "slug": "desserts", "name": "Desserts" },
    { "id": "cat_7", "slug": "beverages", "name": "Beverages" }
];

// Render Category Filter Buttons
function renderCategoryButtons() {
    const categoryList = document.getElementById("category-list");
    if (!categoryList) return; // Skip if not on recipes page
    
    // Ensure currentCategory is valid; if invalid slug was in URL, fallback safely to 'all'
    if (currentCategory !== 'all') {
        const catExists = categories.some(cat => cat.slug.toLowerCase() === currentCategory.toLowerCase());
        if (!catExists) {
            currentCategory = 'all';
        }
    }

    categoryList.innerHTML = "";
    
    const categoryIcons = {
        'breakfast': '🍳',
        'lunch-mains': '🍲',
        'rice-dishes': '🍚',
        'snacks': '🥟',
        'indo-chinese': '🍜',
        'desserts': '🍰',
        'beverages': '☕'
    };
    
    categories.forEach(cat => {
        const btn = document.createElement("button");
        btn.className = "filter-btn";
        const icon = categoryIcons[cat.slug.toLowerCase()] || '🍽️';
        btn.innerHTML = `<span>${icon}</span> ${escapeHTML(cat.name)}`;
        btn.setAttribute("data-category", cat.slug);
        
        // Set active if it matches the currentCategory URL param
        if (currentCategory === cat.slug.toLowerCase()) {
            btn.classList.add("active");
            // Remove active from 'All Dishes' button
            const allBtn = document.querySelector("[data-category='all']");
            if (allBtn) allBtn.classList.remove("active");
        }
        
        btn.addEventListener("click", () => {
            // Toggle active button
            document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            
            currentCategory = cat.slug;
            applyFilters();
        });
        
        categoryList.appendChild(btn);
    });
    
    // Listen to "All Dishes" click
    const allBtn = document.querySelector("[data-category='all']");
    if (allBtn) {
        allBtn.onclick = () => {
            document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
            allBtn.classList.add("active");
            currentCategory = 'all';
            applyFilters();
        };
    }
}

// Fetch categories with instant permanent fallback (skip unused network work on pages without category UI)
async function loadCategories() {
    if (!document.getElementById("category-list") && !document.getElementById("recipe-book-container")) {
        return;
    }

    // Tier 1: Immediately use preloaded window.COOK_WITH_PREM_CATEGORIES if available (skip duplicate fetch)
    if (Array.isArray(window.COOK_WITH_PREM_CATEGORIES) && window.COOK_WITH_PREM_CATEGORIES.length > 0) {
        categories = window.COOK_WITH_PREM_CATEGORIES;
        renderCategoryButtons();
        return;
    }

    if (!categories || categories.length === 0) {
        categories = DEFAULT_CATEGORIES;
    }
    
    renderCategoryButtons();

    // Tier 2: Background sync from API / JSON only if preloaded dataset is unavailable
    try {
        let response = await fetch("/api/categories").catch(() => null);
        if (!response || !response.ok) {
            response = await fetch("api/categories.json").catch(() => null);
        }
        if (!response || !response.ok) {
            response = await fetch("categories.json").catch(() => null);
        }
        if (response && response.ok) {
            const data = await response.json();
            if (Array.isArray(data) && data.length > 0) {
                categories = data;
                renderCategoryButtons();
            }
        }
    } catch (error) {
        // Silently use preloaded categories
    }
}

// Fetch recipes: Permanent, instant load with multi-tier fallback
async function loadRecipes(recipeParam) {
    const bookContainer = document.getElementById("recipe-book-container");
    if (!bookContainer) return; // Skip if not on recipes page
    
    const applyRecipeParamAndRender = () => {
        if (recipeParam) {
            const targetRecipe = recipes.find(r => r.slug === recipeParam);
            if (targetRecipe) {
                const catObj = categories.find(c => c.name.toLowerCase() === targetRecipe.category.toLowerCase());
                currentCategory = catObj ? catObj.slug : 'all';
                
                const filterButtons = document.querySelectorAll(".filter-btn");
                filterButtons.forEach(btn => {
                    if (btn.getAttribute("data-category") === currentCategory) {
                        btn.classList.add("active");
                    } else {
                        btn.classList.remove("active");
                    }
                });
            }
        }

        applyFilters();

        if (recipeParam) {
            const index = filteredRecipes.findIndex(r => r.slug === recipeParam);
            if (index !== -1) {
                currentRecipeIndex = index;
                renderBookPage();
            }
            window.history.replaceState({}, document.title, window.location.pathname);
        }
    };

    // Tier 1: Immediately use permanent window.COOK_WITH_PREM_RECIPES (skip duplicate 186 KB fetch & double render)
    if (Array.isArray(window.COOK_WITH_PREM_RECIPES) && window.COOK_WITH_PREM_RECIPES.length > 0) {
        recipes = window.COOK_WITH_PREM_RECIPES;
        applyRecipeParamAndRender();
        try {
            localStorage.setItem("COOK_RECIPES_CACHE", JSON.stringify(recipes));
        } catch (e) {}
        return;
    }

    // Tier 2: Try fetching from API / static JSON files only if preloaded dataset is missing
    try {
        let response = await fetch("/api/recipes").catch(() => null);
        if (!response || !response.ok) {
            response = await fetch("api/recipes.json").catch(() => null);
        }
        if (!response || !response.ok) {
            response = await fetch("recipes.json").catch(() => null);
        }
        if (!response || !response.ok) {
            response = await fetch("./recipes.json").catch(() => null);
        }

        if (response && response.ok) {
            const data = await response.json();
            if (Array.isArray(data) && data.length > 0) {
                recipes = data;
                applyRecipeParamAndRender();
                try {
                    localStorage.setItem("COOK_RECIPES_CACHE", JSON.stringify(recipes));
                } catch (e) {}
                return;
            }
        }
    } catch (fetchErr) {
        // Fetch failed (file:// protocol or server offline)
    }

    // Tier 3: If recipes array is still empty, check localStorage
    if (!recipes || recipes.length === 0) {
        try {
            const cached = localStorage.getItem("COOK_RECIPES_CACHE");
            if (cached) {
                const parsed = JSON.parse(cached);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    recipes = parsed;
                    applyRecipeParamAndRender();
                    return;
                }
            }
        } catch (e) {}

        const leftPage = document.getElementById("book-left");
        const rightPage = document.getElementById("book-right");
        if (leftPage) leftPage.innerHTML = `<div class="empty-book">No recipes found. Please refresh the page.</div>`;
        if (rightPage) rightPage.innerHTML = ``;
    } else {
        // Cache to localStorage for offline resilience
        try {
            localStorage.setItem("COOK_RECIPES_CACHE", JSON.stringify(recipes));
        } catch (e) {}
    }
}

// Apply Filters and reset book
function applyFilters() {
    filteredRecipes = recipes.filter(recipe => {
        const catObj = categories.find(c => c.name.toLowerCase() === recipe.category.toLowerCase());
        const recipeCatSlug = catObj ? catObj.slug : (recipe.category || '').toLowerCase().replace(/\s+/g, '-');
        
        const matchesCategory = currentCategory === 'all' || recipeCatSlug === currentCategory.toLowerCase();
        const matchesSearch = searchQuery === '' || fuzzyMatchRecipe(recipe, searchQuery);
            
        return matchesCategory && matchesSearch;
    });

    currentRecipeIndex = 0; // Reset to first page
    renderBookPage();
}

function levenshteinDistance(a, b) {
    const matrix = [];
    for (let i = 0; i <= b.length; i++) {
        matrix[i] = [i];
    }
    for (let j = 0; j <= a.length; j++) {
        matrix[0][j] = j;
    }
    for (let i = 1; i <= b.length; i++) {
        for (let j = 1; j <= a.length; j++) {
            if (b.charAt(i - 1) === a.charAt(j - 1)) {
                matrix[i][j] = matrix[i - 1][j - 1];
            } else {
                matrix[i][j] = Math.min(
                    matrix[i - 1][j - 1] + 1, // substitution
                    matrix[i][j - 1] + 1,     // insertion
                    matrix[i - 1][j] + 1      // deletion
                );
            }
        }
    }
    return matrix[b.length][a.length];
}

function fuzzyMatchRecipe(recipe, query) {
    const q = query.toLowerCase().trim();
    if (!q) return true;
    
    // Ingredients text compilation so searching ingredients works as advertised
    const ingredientsText = (recipe.ingredients || []).map(ing => {
        if (typeof ing === 'string') return ing;
        return `${ing.name || ing.title || ''} ${ing.quantity || ing.qty || ''} ${ing.unit || ''}`;
    }).join(' ');

    // Exact substring match first (fastest)
    if (recipe.title && recipe.title.toLowerCase().includes(q)) return true;
    if (recipe.description && recipe.description.toLowerCase().includes(q)) return true;
    if (recipe.tags && recipe.tags.some(tag => tag.toLowerCase().includes(q))) return true;
    if (ingredientsText && ingredientsText.toLowerCase().includes(q)) return true;

    // Fuzzy word-by-word match (allow 2-letter words like tea, om, da, po)
    const queryWords = q.split(/\s+/).filter(w => w.length >= 2);
    if (queryWords.length === 0) return false;

    // Get all searchable words from recipe (title, description, tags, ingredients)
    const searchableText = `${recipe.title || ''} ${recipe.description || ''} ${(recipe.tags || []).join(' ')} ${ingredientsText}`.toLowerCase();
    const textWords = searchableText.split(/[^a-z0-9]+/).filter(w => w.length >= 2);

    // Every significant word in the query must match at least one word in the recipe closely
    for (const qw of queryWords) {
        let maxDist = qw.length <= 4 ? 1 : 2;
        let wordMatched = false;
        for (const tw of textWords) {
            if (Math.abs(qw.length - tw.length) > maxDist) continue;
            if (levenshteinDistance(qw, tw) <= maxDist) {
                wordMatched = true;
                break;
            }
        }
        if (!wordMatched) return false;
    }
    return true;
}

// Turn Page (Navigation with animation lock and smooth reset)
let isPageTurning = false;

function turnPage(direction) {
    if (isPageTurning) return;
    const newIndex = currentRecipeIndex + direction;
    if (newIndex < 0 || newIndex >= filteredRecipes.length) return;
    
    const spread = document.getElementById("book-spread");
    const leftPage = document.getElementById("book-left");
    const rightPage = document.getElementById("book-right");
    
    if (!spread || !leftPage || !rightPage || window.innerWidth <= 1024) {
        currentRecipeIndex = newIndex;
        renderBookPage();
        return;
    }

    isPageTurning = true;
    const isNext = direction === 1;
    const currentRecipe = filteredRecipes[currentRecipeIndex];
    const newRecipe = filteredRecipes[newIndex];
    
    // Create flipping page
    const flipPage = document.createElement("div");
    flipPage.className = `flip-page ${isNext ? 'next' : 'prev'}`;
    
    const flipFront = document.createElement("div");
    flipFront.className = "flip-front";
    
    const flipBack = document.createElement("div");
    flipBack.className = "flip-back";
    
    if (isNext) {
        // Turning to the right (next page)
        flipFront.innerHTML = generateRightPageHtml(currentRecipe);
        flipBack.innerHTML = generateLeftPageHtml(newRecipe, newIndex);
        // Actual right page updates instantly
        rightPage.innerHTML = generateRightPageHtml(newRecipe);
    } else {
        // Turning to the left (prev page)
        flipFront.innerHTML = generateLeftPageHtml(currentRecipe, currentRecipeIndex);
        flipBack.innerHTML = generateRightPageHtml(newRecipe);
        // Actual left page updates instantly
        leftPage.innerHTML = generateLeftPageHtml(newRecipe, newIndex);
    }
    
    flipPage.appendChild(flipFront);
    flipPage.appendChild(flipBack);
    spread.appendChild(flipPage);
    
    // Trigger animation
    setTimeout(() => {
        flipPage.classList.add("is-flipping");
    }, 50);
    
    // After animation finishes
    setTimeout(() => {
        currentRecipeIndex = newIndex;
        if (isNext) {
            leftPage.innerHTML = generateLeftPageHtml(newRecipe, newIndex);
        } else {
            rightPage.innerHTML = generateRightPageHtml(newRecipe);
        }
        leftPage.scrollTop = 0;
        rightPage.scrollTop = 0;
        flipPage.remove();
        updatePaginationButtons();
        isPageTurning = false;
    }, 850);
}

function updatePaginationButtons() {
    const prevBtn = document.getElementById("prev-page");
    const nextBtn = document.getElementById("next-page");
    const total = filteredRecipes ? filteredRecipes.length : 0;
    if (prevBtn) prevBtn.disabled = total === 0 || currentRecipeIndex <= 0;
    if (nextBtn) nextBtn.disabled = total === 0 || currentRecipeIndex >= total - 1;
}

function resetBookMobileTabs() {
    const tabBtns = document.querySelectorAll(".mobile-tab-btn");
    const bookSpreadEl = document.getElementById("book-spread");
    if (tabBtns.length > 0 && bookSpreadEl) {
        tabBtns.forEach(btn => {
            if (btn.getAttribute("data-tab") === "left") {
                btn.classList.add("active");
            } else {
                btn.classList.remove("active");
            }
        });
        bookSpreadEl.classList.remove("show-right");
        bookSpreadEl.classList.add("show-left");
    }
}

// Render the current recipe into the book spread (initial load)
function renderBookPage() {
    const leftPage = document.getElementById("book-left");
    const rightPage = document.getElementById("book-right");
    
    if (!leftPage || !rightPage) return;

    if (!filteredRecipes || filteredRecipes.length === 0) {
        leftPage.innerHTML = `<div class="empty-book">No recipes found. Try a different search.</div>`;
        rightPage.innerHTML = `<div class="empty-book" style="font-size: 0.95rem; color: var(--text-muted);">Please clear search or select another category.</div>`;
        updatePaginationButtons();
        return;
    }

    if (currentRecipeIndex < 0) currentRecipeIndex = 0;
    if (currentRecipeIndex >= filteredRecipes.length) currentRecipeIndex = filteredRecipes.length - 1;

    const recipe = filteredRecipes[currentRecipeIndex];
    try {
        leftPage.innerHTML = generateLeftPageHtml(recipe, currentRecipeIndex);
        rightPage.innerHTML = generateRightPageHtml(recipe);
        leftPage.scrollTop = 0;
        rightPage.scrollTop = 0;
    } catch (renderErr) {
        console.error("Error rendering recipe page:", renderErr);
        leftPage.innerHTML = `<div class="empty-book">Error displaying recipe.</div>`;
        rightPage.innerHTML = ``;
    }
    updatePaginationButtons();
    resetBookMobileTabs();
}

function generateLeftPageHtml(recipe, index) {
    if (!recipe) return '';
    const ingredientsHtml = (recipe.ingredients || []).map(ing => {
        if (typeof ing === 'string') {
            return `<li><span>${escapeHTML(ing)}</span> <span class="qty"></span></li>`;
        }
        const name = ing.name || ing.title || '';
        const qty = ing.quantity || ing.qty || '';
        const unit = ing.unit || '';
        return `<li><span>${escapeHTML(name)}</span> <span class="qty">${escapeHTML(qty)} ${escapeHTML(unit)}</span></li>`;
    }).join('');

    const prepVal = typeof recipe.prepTime === 'number' ? `${recipe.prepTime}m` : (recipe.prepTime || 'N/A');
    const cookVal = typeof recipe.cookTime === 'number' ? `${recipe.cookTime}m` : (recipe.cookTime || 'N/A');
    const isVegLabel = recipe.isVeg === false ? 'Non-Veg 🍗' : 'Veg 🌱';
    const pageIndexDisplay = (typeof index === 'number' ? index : currentRecipeIndex) + 1;

    return `
        <div class="book-recipe-header">
            <h2 class="book-recipe-title">${escapeHTML(recipe.title || 'Untitled')}</h2>
            <span class="recipe-index-indicator">${pageIndexDisplay} / ${filteredRecipes.length}</span>
        </div>
        <div class="book-recipe-badges">
            <span class="detail-badge">${escapeHTML(recipe.category || 'General')}</span>
            <span class="detail-badge">${isVegLabel}</span>
        </div>
        
        <div class="book-meta-grid">
            <div class="book-meta-item">
                <span class="book-meta-label">Prep:</span>
                <span class="book-meta-value">${escapeHTML(String(prepVal))}</span>
            </div>
            <div class="book-meta-item">
                <span class="book-meta-label">Cook:</span>
                <span class="book-meta-value">${escapeHTML(String(cookVal))}</span>
            </div>
            <div class="book-meta-item">
                <span class="book-meta-label">Servings:</span>
                <span class="book-meta-value">${escapeHTML(String(recipe.servings || 4))}</span>
            </div>
        </div>

        <h3 class="book-section-title">Ingredients</h3>
        <ul class="book-ingredients">
            ${ingredientsHtml || '<li><span>No ingredients listed.</span></li>'}
        </ul>
    `;
}

function generateRightPageHtml(recipe) {
    if (!recipe) return '';
    const rawSteps = recipe.steps || recipe.method || [];
    const stepsHtml = rawSteps.map((step, idx) => {
        if (typeof step === 'string') {
            return `
                <div class="book-step">
                    <div class="book-step-num">${idx + 1}</div>
                    <div class="book-step-content">
                        <h4>Step ${idx + 1}</h4>
                        <p>${escapeHTML(step)}</p>
                    </div>
                </div>
            `;
        }
        const stepNum = step.stepNumber || (idx + 1);
        const title = step.title || `Step ${stepNum}`;
        const desc = step.instruction || step.description || '';
        return `
            <div class="book-step">
                <div class="book-step-num">${stepNum}</div>
                <div class="book-step-content">
                    <h4>${escapeHTML(title)}</h4>
                    <p>${escapeHTML(desc)}</p>
                </div>
            </div>
        `;
    }).join('');

    const fullPageLink = recipe.slug
        ? `<div class="book-full-link-wrap"><a href="/recipe/${encodeURIComponent(recipe.slug)}" class="book-full-link">Open Full Printable Recipe &amp; Nutrition &rarr;</a></div>`
        : '';

    return `
        <h3 class="book-section-title">Preparation Method</h3>
        <div class="book-steps">
            ${stepsHtml || '<p style="color: var(--text-muted); font-style: italic;">No steps specified.</p>'}
        </div>
        ${fullPageLink}
    `;
}

// 3D Rotating Recipe Carousel Logic
function initCarousel3D() {
    const viewport = document.querySelector('.carousel-3d-viewport');
    if (!viewport) return;

    const stage = viewport.querySelector('.carousel-3d-stage');
    const cards = viewport.querySelectorAll('.carousel-3d-card');
    const prevBtn = viewport.querySelector('.carousel-control.prev');
    const nextBtn = viewport.querySelector('.carousel-control.next');
    const indicators = viewport.querySelectorAll('.carousel-indicators .indicator');

    let activeIndex = 0;
    const totalCards = cards.length;
    const angleIncrement = 360 / totalCards; // 72 degrees for 5 cards

    // Dynamic tilt variable states for the active card
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let targetScale = 1;
    let currentScale = 1;
    let targetZ = 30;
    let currentZ = 30;
    let isAnimatingTilt = false;

    // Track active card elements for the tilt effect
    let activeCard = null;
    let activeBg = null;
    let activeContent = null;
    let activeGlare = null;

    function updateCarousel() {
        // Rotate the stage
        const rotationAngle = -angleIncrement * activeIndex;
        stage.style.transform = `rotateY(${rotationAngle}deg)`;

        // Update active card class
        cards.forEach((card, idx) => {
            if (idx === activeIndex) {
                card.classList.add('active');
            } else {
                card.classList.remove('active');
            }
        });

        // Update indicator dots
        indicators.forEach((indicator, idx) => {
            if (idx === activeIndex) {
                indicator.classList.add('active');
            } else {
                indicator.classList.remove('active');
            }
        });

        // Update active card references for the tilt effect
        setupActiveCardTilt();
    }

    function rotateToIndex(index) {
        activeIndex = (index + totalCards) % totalCards;
        updateCarousel();
    }

    // Attach click events to buttons
    if (prevBtn) {
        prevBtn.addEventListener('click', () => rotateToIndex(activeIndex - 1));
    }
    if (nextBtn) {
        nextBtn.addEventListener('click', () => rotateToIndex(activeIndex + 1));
    }

    // Attach click events to indicators
    indicators.forEach((indicator) => {
        indicator.addEventListener('click', () => {
            const index = parseInt(indicator.getAttribute('data-index'), 10);
            rotateToIndex(index);
        });
    });

    // Touch support (Swiping)
    let startX = 0;
    let isDragging = false;

    viewport.addEventListener('touchstart', (e) => {
        startX = e.touches[0].clientX;
        isDragging = true;
    }, { passive: true });

    viewport.addEventListener('touchmove', (e) => {
        if (!isDragging) return;
        const currentXPos = e.touches[0].clientX;
        const diffX = startX - currentXPos;

        if (Math.abs(diffX) > 60) { // Swipe threshold
            if (diffX > 0) {
                rotateToIndex(activeIndex + 1); // Swipe left -> next
            } else {
                rotateToIndex(activeIndex - 1); // Swipe right -> prev
            }
            isDragging = false;
        }
    }, { passive: true });

    viewport.addEventListener('touchend', () => {
        isDragging = false;
    });

    // Keyboard controls
    document.addEventListener('keydown', (e) => {
        // Only trigger if carousel is inside viewport
        const rect = viewport.getBoundingClientRect();
        const inViewport = (rect.top >= -rect.height && rect.bottom <= window.innerHeight + rect.height);
        if (!inViewport) return;

        if (e.key === 'ArrowLeft') {
            rotateToIndex(activeIndex - 1);
        } else if (e.key === 'ArrowRight') {
            rotateToIndex(activeIndex + 1);
        }
    });

    // ----------------------------------------------------
    // Individual Tilt Logic for Active Card (Lerp based)
    // ----------------------------------------------------
    function setupActiveCardTilt() {
        // Reset old active card style
        if (activeCard) {
            removeTiltListeners(activeCard);
            activeCard.style.transition = ''; // Restore transition
            const prevCardAngle = parseInt(activeCard.getAttribute('data-index'), 10) * angleIncrement;
            activeCard.style.transform = `rotateY(${prevCardAngle}deg) translateZ(260px)`;
            if (activeBg) activeBg.style.transform = '';
            if (activeContent) activeContent.style.transform = '';
            if (activeGlare) {
                activeGlare.style.transform = '';
                activeGlare.style.opacity = '0';
            }
        }

        // Setup new active card
        activeCard = stage.querySelector('.carousel-3d-card.active');
        if (!activeCard) return;

        activeBg = activeCard.querySelector('.carousel-bg');
        activeContent = activeCard.querySelector('.carousel-content');
        activeGlare = activeCard.querySelector('.carousel-glare');

        // Reset variables
        targetX = 0; targetY = 0; currentX = 0; currentY = 0;
        targetScale = 1; currentScale = 1; targetZ = 30; currentZ = 30;
        isAnimatingTilt = false;

        // Attach listeners
        activeCard.addEventListener('mouseenter', handleMouseEnter);
        activeCard.addEventListener('mousemove', handleMouseMove);
        activeCard.addEventListener('mouseleave', handleMouseLeave);
    }

    function removeTiltListeners(card) {
        card.removeEventListener('mouseenter', handleMouseEnter);
        card.removeEventListener('mousemove', handleMouseMove);
        card.removeEventListener('mouseleave', handleMouseLeave);
    }

    function handleMouseEnter() {
        activeCard.style.transition = 'none'; // Prevent conflicts with JS animation
        targetScale = 1.08;
        targetZ = 45;
        if (!isAnimatingTilt) {
            isAnimatingTilt = true;
            requestAnimationFrame(updateTiltTransform);
        }
    }

    function handleMouseMove(e) {
        const bounds = activeCard.getBoundingClientRect();
        const x = e.clientX - bounds.left;
        const y = e.clientY - bounds.top;
        const centerX = bounds.width / 2;
        const centerY = bounds.height / 2;

        targetY = ((y - centerY) / centerY) * -10;
        targetX = ((x - centerX) / centerX) * 10;
    }

    function handleMouseLeave() {
        targetX = 0;
        targetY = 0;
        targetScale = 1;
        targetZ = 30;
    }

    function updateTiltTransform() {
        if (!isAnimatingTilt) return;

        currentX += (targetX - currentX) * 0.12;
        currentY += (targetY - currentY) * 0.12;
        currentScale += (targetScale - currentScale) * 0.12;
        currentZ += (targetZ - currentZ) * 0.12;

        // Combine base position rotation on ring + mouse tilt offset applied locally (after translateZ)
        const cardRingAngle = parseInt(activeCard.getAttribute('data-index'), 10) * angleIncrement;
        activeCard.style.transform = `rotateY(${cardRingAngle}deg) translateZ(260px) rotateY(${currentX}deg) rotateX(${currentY}deg)`;

        if (activeBg) {
            activeBg.style.transform = `scale(${currentScale}) translate(${-currentX * 0.4}px, ${-currentY * 0.4}px)`;
        }

        if (activeContent) {
            activeContent.style.transform = `translateZ(${currentZ}px) translateX(${currentX * 0.3}px) translateY(${currentY * 0.3}px)`;
        }

        if (activeGlare) {
            activeGlare.style.transform = `translate(-50%, -50%) translate(${currentX * 2}px, ${-currentY * 2}px)`;
            const magnitude = Math.sqrt(currentX * currentX + currentY * currentY);
            activeGlare.style.opacity = magnitude / 12;
        }

        // Rest check
        if (targetX === 0 && targetY === 0 &&
            Math.abs(currentX) < 0.01 && Math.abs(currentY) < 0.01 &&
            Math.abs(currentScale - 1) < 0.001 && Math.abs(currentZ - 30) < 0.01) {
            
            const cardRingAngle = parseInt(activeCard.getAttribute('data-index'), 10) * angleIncrement;
            activeCard.style.transform = `rotateY(${cardRingAngle}deg) translateZ(260px)`;
            activeCard.style.transition = ''; // Restore CSS transition
            if (activeBg) activeBg.style.transform = `scale(1) translate(0,0)`;
            if (activeContent) activeContent.style.transform = `translateZ(30px) translateX(0) translateY(0)`;
            if (activeGlare) activeGlare.style.opacity = '0';
            isAnimatingTilt = false;
            return;
        }

        requestAnimationFrame(updateTiltTransform);
    }

    // Run initial setup
    updateCarousel();
}



/* ==========================================================================
   Three.js 3D Cooking Animation
   ========================================================================== */
function initThreeJSCookingScene() {
    const container = document.getElementById('threejs-cooking-canvas');
    if (!container || typeof THREE === 'undefined') return;
    
    container.innerHTML = '';

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xfffaf0, 0.005);
    
    const isMobile = window.innerWidth <= 768;

    const camera = new THREE.PerspectiveCamera(
        isMobile ? 55 : 40, 
        container.clientWidth / container.clientHeight, 
        0.1, 
        1000
    );
    if (isMobile) {
        camera.position.set(0, 22, 65); // Move camera further back and slightly higher
    } else {
        camera.position.set(0, 18, 55); 
    }
    camera.lookAt(0, -2, 0);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !isMobile });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(isMobile ? Math.min(1.5, window.devicePixelRatio) : window.devicePixelRatio);
    renderer.shadowMap.enabled = !isMobile;
    if (!isMobile) {
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7); 
    scene.add(ambientLight);

    const mainLight = new THREE.DirectionalLight(0xffeedd, 0.9);
    mainLight.position.set(15, 35, 20);
    mainLight.castShadow = true;
    mainLight.shadow.mapSize.width = 1024;
    mainLight.shadow.mapSize.height = 1024;
    mainLight.shadow.bias = -0.001;
    scene.add(mainLight);

    const fireGlow = new THREE.PointLight(0xff5500, 2, 60);
    fireGlow.position.set(0, -10, 0);
    scene.add(fireGlow);
    
    const panGlow = new THREE.PointLight(0xff8800, 0.5, 30);
    panGlow.position.set(0, 5, 0);
    scene.add(panGlow);

    const tiltGroup = new THREE.Group();
    scene.add(tiltGroup);

    const panGroup = new THREE.Group();
    
    const panBaseGeo = new THREE.CylinderGeometry(14, 13.5, 2, 64);
    const panBaseMat = new THREE.MeshStandardMaterial({ 
        color: 0x111111, 
        roughness: 0.2, 
        metalness: 0.5 
    });
    const panBase = new THREE.Mesh(panBaseGeo, panBaseMat);
    panBase.position.y = 0;
    panBase.receiveShadow = true;
    panBase.castShadow = true;
    panGroup.add(panBase);

    const panRimGeo = new THREE.TorusGeometry(14, 1.2, 16, 64);
    const panRimMat = new THREE.MeshStandardMaterial({ 
        color: 0x999999, 
        roughness: 0.3, 
        metalness: 0.8 
    });
    const panRim = new THREE.Mesh(panRimGeo, panRimMat);
    panRim.position.y = 1.2;
    panRim.rotation.x = Math.PI / 2;
    panRim.receiveShadow = true;
    panRim.castShadow = true;
    panGroup.add(panRim);
    
    const handleGeo = new THREE.CylinderGeometry(1.2, 1.2, 22, 16);
    const handleMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.9 });
    const handle = new THREE.Mesh(handleGeo, handleMat);
    handle.position.set(0, 1.5, 24);
    handle.rotation.x = Math.PI / 2;
    handle.castShadow = true;
    panGroup.add(handle);

    tiltGroup.add(panGroup);

    const veggies = [];
    const foodGroup = new THREE.Group();
    tiltGroup.add(foodGroup);

    function createTomato() {
        const group = new THREE.Group();
        const body = new THREE.Mesh(
            new THREE.SphereGeometry(2.2, 16, 16),
            new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.2, metalness: 0.1 })
        );
        body.castShadow = true; body.receiveShadow = true;
        group.add(body);
        const leaf = new THREE.Mesh(
            new THREE.ConeGeometry(0.8, 0.4, 5),
            new THREE.MeshStandardMaterial({ color: 0x2a9d8f })
        );
        leaf.position.y = 2.2;
        group.add(leaf);
        return group;
    }

    function createCarrot() {
        const group = new THREE.Group();
        const body = new THREE.Mesh(
            new THREE.ConeGeometry(1, 4.5, 12),
            new THREE.MeshStandardMaterial({ color: 0xf4a261, roughness: 0.5 })
        );
        body.rotation.x = Math.PI / 2;
        body.castShadow = true; body.receiveShadow = true;
        group.add(body);
        return group;
    }

    function createMushroom() {
        const group = new THREE.Group();
        const stem = new THREE.Mesh(
            new THREE.CylinderGeometry(0.7, 0.9, 1.8, 12),
            new THREE.MeshStandardMaterial({ color: 0xf1faee, roughness: 0.8 })
        );
        stem.position.y = 0.9;
        stem.castShadow = true;
        group.add(stem);
        const cap = new THREE.Mesh(
            new THREE.SphereGeometry(2, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2),
            new THREE.MeshStandardMaterial({ color: 0xa87c66, roughness: 0.7 })
        );
        cap.position.y = 1.8;
        cap.castShadow = true;
        group.add(cap);
        return group;
    }

    function createBroccoli() {
        const group = new THREE.Group();
        const stem = new THREE.Mesh(
            new THREE.CylinderGeometry(0.8, 1, 2.5, 8),
            new THREE.MeshStandardMaterial({ color: 0x88cc44, roughness: 0.8 })
        );
        stem.position.y = 1.25;
        stem.castShadow = true;
        group.add(stem);
        
        const tops = [[0, 2.5, 0], [1, 2, 0.8], [-1, 2, 0.8], [0, 2, -1.2]];
        tops.forEach(pos => {
            const cap = new THREE.Mesh(
                new THREE.SphereGeometry(1.3, 8, 8),
                new THREE.MeshStandardMaterial({ color: 0x2b9348, roughness: 0.9 })
            );
            cap.position.set(pos[0], pos[1], pos[2]);
            cap.castShadow = true;
            group.add(cap);
        });
        return group;
    }

    const vegGenerators = [createTomato, createCarrot, createMushroom, createBroccoli, createTomato, createMushroom, createCarrot];
    
    vegGenerators.forEach((gen, i) => {
        const v = gen();
        v.position.x = (Math.random() - 0.5) * 18;
        v.position.z = (Math.random() - 0.5) * 18;
        v.position.y = 1.5; 
        
        v.rotation.x = Math.random() * Math.PI;
        v.rotation.y = Math.random() * Math.PI;
        
        foodGroup.add(v);
        
        veggies.push({
            mesh: v,
            baseX: v.position.x,
            baseZ: v.position.z,
            speed: 2 + Math.random() * 2, 
            offset: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 0.2
        });
    });

    const fireGroup = new THREE.Group();
    scene.add(fireGroup);
    
    const logGeo = new THREE.CylinderGeometry(1.5, 1.5, 20, 8);
    const logMat = new THREE.MeshStandardMaterial({ color: 0x4a2a18, roughness: 1.0 });
    
    const log1 = new THREE.Mesh(logGeo, logMat);
    log1.position.set(0, -15, 0);
    log1.rotation.z = Math.PI / 2;
    log1.rotation.y = 0.5;
    fireGroup.add(log1);
    
    const log2 = new THREE.Mesh(logGeo, logMat);
    log2.position.set(0, -14.5, 0);
    log2.rotation.z = Math.PI / 2;
    log2.rotation.y = -0.5;
    fireGroup.add(log2);

    // Advanced Fire Particles
    const fireParticleCount = isMobile ? 60 : 200;
    const fireGeo = new THREE.BufferGeometry();
    const firePos = new Float32Array(fireParticleCount * 3);
    const fireColors = new Float32Array(fireParticleCount * 3);
    const fireLife = new Float32Array(fireParticleCount);
    const fireSpeed = new Float32Array(fireParticleCount);
    
    // Create soft radial gradient for fire particles
    const canvas = document.createElement('canvas');
    canvas.width = 32; canvas.height = 32;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.2, 'rgba(255, 200, 50, 1)');
    grad.addColorStop(0.5, 'rgba(255, 50, 0, 0.8)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 32);
    const fireTex = new THREE.CanvasTexture(canvas);

    const fireMat = new THREE.PointsMaterial({
        size: 10,
        map: fireTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        vertexColors: true
    });

    for (let i = 0; i < fireParticleCount; i++) {
        firePos[i*3] = (Math.random() - 0.5) * 14;
        firePos[i*3+1] = -14 + Math.random() * 8; 
        firePos[i*3+2] = (Math.random() - 0.5) * 14;
        
        fireColors[i*3] = 1.0;
        fireColors[i*3+1] = 0.5;
        fireColors[i*3+2] = 0.0;
        
        fireLife[i] = Math.random(); 
        fireSpeed[i] = 15 + Math.random() * 10;
    }
    
    fireGeo.setAttribute('position', new THREE.BufferAttribute(firePos, 3));
    fireGeo.setAttribute('color', new THREE.BufferAttribute(fireColors, 3));
    const fireSystem = new THREE.Points(fireGeo, fireMat);
    fireGroup.add(fireSystem);

    const steamGroup = new THREE.Group();
    scene.add(steamGroup);
    const steamParticles = [];
    const steamGeo = new THREE.SphereGeometry(1.5, 8, 8);
    const steamCount = isMobile ? 6 : 15;
    
    for (let i = 0; i < steamCount; i++) {
        const steamMat = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.2,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        const steam = new THREE.Mesh(steamGeo, steamMat);
        steam.position.set((Math.random() - 0.5) * 16, 2 + Math.random() * 10, (Math.random() - 0.5) * 16);
        steamGroup.add(steam);
        
        steamParticles.push({
            mesh: steam,
            speed: 1 + Math.random() * 2,
            offset: Math.random() * Math.PI * 2
        });
    }

    window.addEventListener('resize', () => {
        if (!container || container.clientWidth === 0 || container.clientHeight === 0) return;
        camera.aspect = container.clientWidth / container.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
    });

    let time = 0;
    let isCanvasVisible = true;
    let rafId = null;

    function renderFrame() {
        rafId = null;
        if (!isCanvasVisible || document.hidden) return;
        rafId = requestAnimationFrame(renderFrame);
        time += 0.016; 
        
        const tiltAmt = Math.sin(time * 5) * 0.03; 
        tiltGroup.rotation.x = tiltAmt;
        tiltGroup.rotation.z = Math.cos(time * 4.5) * 0.02;
        tiltGroup.rotation.y = Math.sin(time * 0.5) * 0.2; 

        veggies.forEach((v, i) => {
            const sizzle = Math.abs(Math.sin(time * 15 + v.offset)) * 0.5;
            const bigJump = (Math.sin(time * v.speed + v.offset) > 0.95) ? 4 : 0; 
            
            v.mesh.position.y = 1.5 + sizzle + bigJump;
            
            v.mesh.position.x = v.baseX + Math.sin(time * 20 + i) * 0.1;
            v.mesh.position.z = v.baseZ + Math.cos(time * 20 + i) * 0.1;

            if (bigJump > 0) {
                v.mesh.rotation.x += v.rotSpeed;
                v.mesh.rotation.z += v.rotSpeed;
            }
        });
        
        fireGlow.intensity = 2 + Math.random() * 1;
        
        const positions = fireSystem.geometry.attributes.position.array;
        const colors = fireSystem.geometry.attributes.color.array;
        
        for (let i = 0; i < fireParticleCount; i++) {
            fireLife[i] += 0.016; 
            
            if (fireLife[i] > 1.0 || positions[i*3+1] > -2) {
                fireLife[i] = 0;
                positions[i*3] = (Math.random() - 0.5) * 16;
                positions[i*3+1] = -14; 
                positions[i*3+2] = (Math.random() - 0.5) * 16;
            }
            
            positions[i*3+1] += fireSpeed[i] * 0.016;
            
            positions[i*3] -= positions[i*3] * 0.01;
            positions[i*3+2] -= positions[i*3+2] * 0.01;
            
            const life = fireLife[i];
            colors[i*3] = 1.0; 
            colors[i*3+1] = Math.max(0, 0.8 - life * 1.5); 
            colors[i*3+2] = 0.0; 
        }
        fireSystem.geometry.attributes.position.needsUpdate = true;
        fireSystem.geometry.attributes.color.needsUpdate = true;

        steamParticles.forEach(s => {
            s.mesh.position.y += s.speed * 0.05;
            s.mesh.position.x += Math.sin(time * s.speed + s.offset) * 0.02;
            
            if (s.mesh.position.y > 20) {
                s.mesh.position.y = 2;
                s.mesh.position.x = (Math.random() - 0.5) * 16;
            }
            
            s.mesh.material.opacity = Math.max(0, 0.3 - (s.mesh.position.y - 2) * 0.015);
        });

        renderer.render(scene, camera);
    }

    function scheduleRender() {
        if (rafId === null && isCanvasVisible && !document.hidden) {
            rafId = requestAnimationFrame(renderFrame);
        }
    }

    if (typeof IntersectionObserver !== 'undefined') {
        const visObs = new IntersectionObserver((entries) => {
            isCanvasVisible = entries.some(e => e.isIntersecting);
            if (isCanvasVisible) scheduleRender();
        }, { rootMargin: '100px 0px' });
        visObs.observe(container);
    }

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) scheduleRender();
    });

    scheduleRender();
}

let threeJsLoadStarted = false;
function loadThreeAndInit() {
    const container = document.getElementById('threejs-cooking-canvas');
    if (!container || threeJsLoadStarted) return;
    threeJsLoadStarted = true;

    if (typeof THREE !== 'undefined') {
        initThreeJSCookingScene();
        return;
    }

    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
    script.async = true;
    script.onload = () => initThreeJSCookingScene();
    document.head.appendChild(script);
}

function setupLazyThreeJS() {
    const container = document.getElementById('threejs-cooking-canvas');
    if (!container) return;

    if (typeof IntersectionObserver === 'undefined') {
        loadThreeAndInit();
        return;
    }

    const rect = container.getBoundingClientRect();
    if (rect.top < window.innerHeight + 350) {
        loadThreeAndInit();
        return;
    }

    const lazyObs = new IntersectionObserver((entries) => {
        if (entries.some(e => e.isIntersecting)) {
            lazyObs.disconnect();
            loadThreeAndInit();
        }
    }, { rootMargin: '350px 0px' });
    lazyObs.observe(container);
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupLazyThreeJS);
} else {
    setupLazyThreeJS();
}
