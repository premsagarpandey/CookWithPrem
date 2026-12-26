const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const FRONTEND_DIR = path.join(ROOT_DIR, 'frontend');
const RECIPE_OUT_DIR = path.join(FRONTEND_DIR, 'recipe');
const CATEGORY_OUT_DIR = path.join(FRONTEND_DIR, 'category');
const SITE_URL = 'https://cook-with-prem.vercel.app';
const PORTFOLIO_URL = 'https://premsagarpandey.is-a.dev/';
const LASTMOD = '2026-12-27';

const recipes = JSON.parse(fs.readFileSync(path.join(FRONTEND_DIR, 'recipes.json'), 'utf8'));
const categories = JSON.parse(fs.readFileSync(path.join(FRONTEND_DIR, 'categories.json'), 'utf8'));

function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function escapeXml(value) {
    return escapeHtml(value);
}

function safeJsonLd(obj) {
    return JSON.stringify(obj, null, 2).replace(/<\/script/gi, '<\\/script');
}

function resolveImgSrc(heroImage, prefix = '../') {
    if (!heroImage) return `${prefix}images/samosa.png`;
    if (heroImage.startsWith('http://') || heroImage.startsWith('https://')) {
        return heroImage;
    }
    return `${prefix}${heroImage.replace(/^\/+/, '')}`;
}

function resolveAbsoluteImg(heroImage) {
    if (!heroImage) return `${SITE_URL}/images/samosa.png`;
    if (heroImage.startsWith('http://') || heroImage.startsWith('https://')) {
        if (heroImage.includes('images.unsplash.com/')) {
            const url = new URL(heroImage);
            url.searchParams.set('w', '1200');
            url.searchParams.set('q', '85');
            url.searchParams.set('auto', 'format');
            url.searchParams.set('fit', 'crop');
            return url.toString();
        }
        return heroImage;
    }
    return `${SITE_URL}/${heroImage.replace(/^\/+/, '')}`;
}

function resolveRecipeImageSet(heroImage) {
    const primary = resolveAbsoluteImg(heroImage);
    if (primary.includes('images.unsplash.com/')) {
        const makeRatio = (w, h) => {
            const url = new URL(primary);
            url.searchParams.set('w', String(w));
            url.searchParams.set('h', String(h));
            url.searchParams.set('fit', 'crop');
            url.searchParams.set('auto', 'format');
            url.searchParams.set('q', '85');
            return url.toString();
        };
        return [
            makeRatio(1200, 675),  // 16:9
            makeRatio(1200, 900),  // 4:3
            makeRatio(1200, 1200)  // 1:1
        ];
    }
    return [primary];
}

function formatIngredientText(ing) {
    if (typeof ing === 'string') return ing;
    const qty = (ing.quantity || ing.qty || '').toString().trim();
    const unit = (ing.unit || '').toString().trim();
    const name = (ing.name || ing.title || '').toString().trim();
    return [qty, unit, name].filter(Boolean).join(' ');
}

function getCategorySlug(catName) {
    const found = categories.find(c => c.name.toLowerCase() === String(catName || '').toLowerCase());
    return found ? found.slug : String(catName || 'recipes').toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

function toIsoDuration(minutes) {
    const mins = parseInt(minutes, 10);
    return Number.isFinite(mins) && mins > 0 ? `PT${mins}M` : undefined;
}

function buildRecipePageHtml(recipe) {
    const slug = recipe.slug;
    const title = recipe.title;
    const desc = recipe.description;
    const catName = recipe.category || 'Indian Recipes';
    const catSlug = getCategorySlug(catName);
    const cuisine = recipe.cuisine || 'Indian';
    const prep = Number(recipe.prepTime) || 10;
    const cook = Number(recipe.cookTime) || 15;
    const total = Number(recipe.totalTime) || (prep + cook);
    const servings = recipe.servings || 4;
    const difficulty = recipe.difficulty || 'Easy';
    const isVeg = recipe.isVeg !== false;
    const dietLabel = isVeg ? 'Vegetarian 🌱' : 'Non-Vegetarian 🍗';
    const canonicalUrl = `${SITE_URL}/recipe/${slug}`;
    const imgLocal = resolveImgSrc(recipe.heroImage, '../');
    const imgPrimary = resolveAbsoluteImg(recipe.heroImage);
    const imgSet = resolveRecipeImageSet(recipe.heroImage);
    const tags = Array.isArray(recipe.tags) ? recipe.tags : [];
    const hasRating = typeof recipe.averageRating === 'number' && typeof recipe.totalRatings === 'number' && recipe.totalRatings > 0;
    const keywords = [
        'CookWithPrem',
        'Cook With Prem',
        title,
        `${title} recipe`,
        `${title} kaise banaye`,
        catName,
        cuisine,
        'Prem Sagar Pandey',
        ...tags
    ].join(', ');

    const ratingBadgeHtml = hasRating
        ? `<span class="detail-badge recipe-rating-pill" title="Recipe Rating">★ ${escapeHtml(recipe.averageRating)} / 5 (${escapeHtml(recipe.totalRatings)} ratings)</span>`
        : '';

    const ingredientsList = (recipe.ingredients || []).map(ing => {
        if (typeof ing === 'string') {
            return `<li><span>${escapeHtml(ing)}</span><span class="qty"></span></li>`;
        }
        const name = ing.name || ing.title || '';
        const qty = ing.quantity || ing.qty || '';
        const unit = ing.unit || '';
        return `<li><span>${escapeHtml(name)}</span><span class="qty">${escapeHtml([qty, unit].filter(Boolean).join(' '))}</span></li>`;
    }).join('\n                        ');

    const toolsList = (recipe.tools || []).map(t => `<span class="popular-chip">${escapeHtml(t)}</span>`).join('');

    const stepsList = (recipe.steps || []).map((step, idx) => {
        const num = step.stepNumber || (idx + 1);
        const stepTitle = step.title || `Step ${num}`;
        const stepDesc = step.instruction || step.description || '';
        return `<li class="recipe-step-item" id="step-${num}">
                            <div class="recipe-step-badge">${num}</div>
                            <div>
                                <h3>${escapeHtml(stepTitle)}</h3>
                                <p>${escapeHtml(stepDesc)}</p>
                            </div>
                        </li>`;
    }).join('\n                        ');

    const nutritionBlock = recipe.nutrition ? `
                <div class="recipe-panel">
                    <h2>Nutrition Per Serving</h2>
                    <div class="recipe-nutrition-grid">
                        ${recipe.nutrition.calories !== undefined ? `<div class="nutrition-cell"><span>Calories</span><strong>${escapeHtml(recipe.nutrition.calories)} kcal</strong></div>` : ''}
                        ${recipe.nutrition.protein ? `<div class="nutrition-cell"><span>Protein</span><strong>${escapeHtml(recipe.nutrition.protein)}</strong></div>` : ''}
                        ${recipe.nutrition.carbs ? `<div class="nutrition-cell"><span>Carbs</span><strong>${escapeHtml(recipe.nutrition.carbs)}</strong></div>` : ''}
                        ${recipe.nutrition.fat ? `<div class="nutrition-cell"><span>Fat</span><strong>${escapeHtml(recipe.nutrition.fat)}</strong></div>` : ''}
                        ${recipe.nutrition.fiber ? `<div class="nutrition-cell"><span>Fiber</span><strong>${escapeHtml(recipe.nutrition.fiber)}</strong></div>` : ''}
                        ${recipe.nutrition.sugar ? `<div class="nutrition-cell"><span>Sugar</span><strong>${escapeHtml(recipe.nutrition.sugar)}</strong></div>` : ''}
                    </div>
                </div>` : '';

    const faqsBlock = (Array.isArray(recipe.faqs) && recipe.faqs.length > 0) ? `
                <div class="recipe-panel">
                    <h2>Frequently Asked Questions</h2>
                    <div class="faq-list" style="margin-top: 0;">
                        ${recipe.faqs.map(faq => `
                        <details class="faq-item" open>
                            <summary>${escapeHtml(faq.question)}</summary>
                            <p>${escapeHtml(faq.answer)}</p>
                        </details>`).join('')}
                    </div>
                </div>` : '';

    const relatedRecipes = recipes
        .filter(r => r.slug !== slug && r.category === recipe.category)
        .slice(0, 4);

    const relatedBlock = relatedRecipes.length > 0 ? `
            <section class="related-recipes-section" aria-label="More ${escapeHtml(catName)} Recipes">
                <h2>More ${escapeHtml(catName)} Recipes on CookWithPrem</h2>
                <div class="directory-grid">
                    ${relatedRecipes.map(rel => `
                    <a href="/recipe/${encodeURIComponent(rel.slug)}" class="directory-card">
                        <div>
                            <h4>${escapeHtml(rel.title)}</h4>
                            <p>${escapeHtml(rel.description)}</p>
                        </div>
                        <div class="directory-card-meta">
                            <span>⏱️ ${rel.totalTime} mins</span>
                            <span>${rel.isVeg === false ? 'Non-Veg' : 'Veg'} &rarr;</span>
                        </div>
                    </a>`).join('')}
                </div>
            </section>` : '';

    const recipeSchema = {
        "@type": "Recipe",
        "@id": `${canonicalUrl}#recipe`,
        "name": title,
        "description": desc,
        "image": imgSet,
        "author": {
            "@type": "Person",
            "name": "Prem Sagar Pandey",
            "url": PORTFOLIO_URL,
            "sameAs": [
                PORTFOLIO_URL,
                `${SITE_URL}/about`,
                "https://github.com/premsagarpandey",
                "https://www.linkedin.com/in/prem-sagar-pandey-2b0022382/",
                "https://www.instagram.com/premsagar__1/"
            ]
        },
        "publisher": {
            "@type": "Organization",
            "name": "CookWithPrem",
            "url": `${SITE_URL}/`,
            "logo": {
                "@type": "ImageObject",
                "url": `${SITE_URL}/images/logo-512x512.png`,
                "width": 512,
                "height": 512
            }
        },
        "datePublished": "2026-08-06",
        "dateModified": LASTMOD,
        "prepTime": toIsoDuration(prep),
        "cookTime": toIsoDuration(cook),
        "totalTime": toIsoDuration(total),
        "recipeYield": `${servings} servings`,
        "recipeCategory": catName,
        "recipeCuisine": cuisine,
        "keywords": keywords,
        "recipeIngredient": (recipe.ingredients || []).map(formatIngredientText),
        "recipeInstructions": (recipe.steps || []).map((step, idx) => ({
            "@type": "HowToStep",
            "position": step.stepNumber || (idx + 1),
            "name": step.title || `Step ${idx + 1}`,
            "text": step.instruction || step.description || '',
            "image": imgPrimary,
            "url": `${canonicalUrl}#step-${step.stepNumber || (idx + 1)}`
        })),
        "mainEntityOfPage": canonicalUrl
    };

    if (isVeg) {
        recipeSchema.suitableForDiet = "https://schema.org/VegetarianDiet";
    }

    if (hasRating) {
        recipeSchema.aggregateRating = {
            "@type": "AggregateRating",
            "ratingValue": Number(recipe.averageRating),
            "reviewCount": Number(recipe.totalRatings),
            "bestRating": 5,
            "worstRating": 1
        };
    }

    if (recipe.nutrition) {
        recipeSchema.nutrition = {
            "@type": "NutritionInformation",
            ...(recipe.nutrition.calories !== undefined ? { "calories": `${recipe.nutrition.calories} calories` } : {}),
            ...(recipe.nutrition.protein ? { "proteinContent": recipe.nutrition.protein } : {}),
            ...(recipe.nutrition.carbs ? { "carbohydrateContent": recipe.nutrition.carbs } : {}),
            ...(recipe.nutrition.fat ? { "fatContent": recipe.nutrition.fat } : {}),
            ...(recipe.nutrition.fiber ? { "fiberContent": recipe.nutrition.fiber } : {}),
            ...(recipe.nutrition.sugar ? { "sugarContent": recipe.nutrition.sugar } : {})
        };
    }

    const graph = [
        {
            "@type": "WebPage",
            "@id": canonicalUrl,
            "url": canonicalUrl,
            "name": `${title} Recipe — CookWithPrem`,
            "description": desc,
            "isPartOf": { "@id": `${SITE_URL}/#website` }
        },
        {
            "@type": "BreadcrumbList",
            "itemListElement": [
                { "@type": "ListItem", "position": 1, "name": "Home", "item": `${SITE_URL}/` },
                { "@type": "ListItem", "position": 2, "name": "Recipes", "item": `${SITE_URL}/recipes` },
                { "@type": "ListItem", "position": 3, "name": catName, "item": `${SITE_URL}/category/${catSlug}` },
                { "@type": "ListItem", "position": 4, "name": title, "item": canonicalUrl }
            ]
        },
        recipeSchema
    ];

    if (Array.isArray(recipe.faqs) && recipe.faqs.length > 0) {
        graph.push({
            "@type": "FAQPage",
            "mainEntity": recipe.faqs.map(faq => ({
                "@type": "Question",
                "name": faq.question,
                "acceptedAnswer": {
                    "@type": "Answer",
                    "text": faq.answer
                }
            }))
        });
    }

    const jsonLd = safeJsonLd({
        "@context": "https://schema.org",
        "@graph": graph
    });

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta http-equiv="content-language" content="en">
    <meta name="language" content="English">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0, viewport-fit=cover">
    <meta name="theme-color" content="#EFE9D9">
    <meta name="application-name" content="CookWithPrem">
    <meta name="apple-mobile-web-app-title" content="CookWithPrem">
    <link rel="manifest" href="/manifest.json">
    <title>${escapeHtml(title)} Recipe — Step-by-Step Guide | CookWithPrem</title>
    <meta name="description" content="Learn how to make ${escapeHtml(title)} in ${total} minutes on CookWithPrem (Cook With Prem) by Prem Sagar Pandey. ${escapeHtml(desc)}">
    <meta name="keywords" content="${escapeHtml(keywords)}">
    <meta name="author" content="Prem Sagar Pandey">
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
    <link rel="canonical" href="${canonicalUrl}">
    <link rel="alternate" type="text/plain" title="CookWithPrem LLMs Context" href="${SITE_URL}/llms.txt">
    <link rel="alternate" type="application/rss+xml" title="CookWithPrem Recipes RSS Feed" href="${SITE_URL}/feed.xml">
    <link rel="icon" href="/favicon.ico" sizes="48x48">
    <link rel="icon" type="image/png" sizes="48x48" href="/images/favicon-48x48.png">
    <link rel="icon" type="image/png" sizes="96x96" href="/images/favicon-96x96.png">
    <link rel="icon" type="image/png" sizes="192x192" href="/images/icon-192x192.png">
    <link rel="icon" type="image/svg+xml" href="/images/logo.svg">
    <link rel="apple-touch-icon" sizes="180x180" href="/images/apple-touch-icon.png">

    <meta property="og:site_name" content="CookWithPrem">
    <meta property="og:type" content="article">
    <meta property="og:title" content="${escapeHtml(title)} Recipe — CookWithPrem">
    <meta property="og:description" content="${escapeHtml(desc)} Ready in ${total} mins (${servings} servings).">
    <meta property="og:url" content="${canonicalUrl}">
    <meta property="og:image" content="${escapeHtml(imgPrimary)}">

    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${escapeHtml(title)} Recipe — CookWithPrem">
    <meta name="twitter:description" content="${escapeHtml(desc)}">
    <meta name="twitter:image" content="${escapeHtml(imgPrimary)}">

    <script type="application/ld+json">
${jsonLd}
    </script>

    <script src="../js/security.js"></script>
    <link rel="stylesheet" href="../css/style.css">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,600;0,700;1,600&display=swap" rel="stylesheet">
</head>
<body>
    <header class="navbar">
        <div class="container navbar-container">
            <a href="/" class="logo">
                <img src="../images/logo.svg" alt="CookWithPrem Logo" class="logo-img"> CookWithPrem
            </a>
            <button class="nav-toggle" id="nav-toggle" aria-label="Toggle Navigation" aria-expanded="false">
                <span class="hamburger-bar"></span>
                <span class="hamburger-bar"></span>
                <span class="hamburger-bar"></span>
            </button>
            <nav class="nav-links">
                <a href="/" class="nav-link">Home</a>
                <a href="/recipes" class="nav-link active">Recipes</a>
                <a href="/about" class="nav-link">About Us</a>
                <a href="/contact" class="nav-link">Contact Us</a>
            </nav>
        </div>
    </header>

    <main class="container recipe-article">
        <nav class="breadcrumb-nav" aria-label="Breadcrumb">
            <a href="/">Home</a>
            <span>/</span>
            <a href="/recipes">Recipes</a>
            <span>/</span>
            <a href="/category/${escapeHtml(catSlug)}">${escapeHtml(catName)}</a>
            <span>/</span>
            <span aria-current="page">${escapeHtml(title)}</span>
        </nav>

        <article>
            <div class="recipe-hero-card">
                <div class="recipe-hero-media">
                    <img src="${escapeHtml(imgLocal)}" alt="${escapeHtml(title)} — CookWithPrem Recipe" loading="eager">
                </div>
                <div class="recipe-hero-body">
                    <div class="book-recipe-badges">
                        <span class="detail-badge">${escapeHtml(catName)}</span>
                        <span class="detail-badge">${escapeHtml(cuisine)}</span>
                        <span class="detail-badge">${dietLabel}</span>
                        ${ratingBadgeHtml}
                    </div>
                    <h1>${escapeHtml(title)}</h1>
                    <p class="recipe-lead">${escapeHtml(desc)}</p>

                    <div class="recipe-stats-bar">
                        <div class="recipe-stat">
                            <span class="recipe-stat-label">Prep Time</span>
                            <span class="recipe-stat-value">${prep} mins</span>
                        </div>
                        <div class="recipe-stat">
                            <span class="recipe-stat-label">Cook Time</span>
                            <span class="recipe-stat-value">${cook} mins</span>
                        </div>
                        <div class="recipe-stat">
                            <span class="recipe-stat-label">Total Time</span>
                            <span class="recipe-stat-value">${total} mins</span>
                        </div>
                        <div class="recipe-stat">
                            <span class="recipe-stat-label">Servings</span>
                            <span class="recipe-stat-value">${servings} (${escapeHtml(difficulty)})</span>
                        </div>
                    </div>

                    <div class="recipe-actions-row">
                        <a href="/recipes?recipe=${encodeURIComponent(slug)}" class="cta-btn">📖 Open in Recipe Book</a>
                        <a href="/category/${escapeHtml(catSlug)}" class="cta-btn-secondary">&larr; All ${escapeHtml(catName)}</a>
                    </div>
                </div>
            </div>

            <section class="recipe-summary-box" aria-label="Quick Recipe Summary">
                <h2>Quick Summary: How to Make ${escapeHtml(title)}</h2>
                <p><strong>${escapeHtml(title)}</strong> is ${/^[aeiou]/i.test(difficulty) ? 'an' : 'a'} ${escapeHtml(difficulty.toLowerCase())}-level ${escapeHtml(cuisine)} dish in the ${escapeHtml(catName)} category on <strong>CookWithPrem</strong> (<a href="https://cook-with-prem.vercel.app">cook-with-prem.vercel.app</a>) by <strong>Prem Sagar Pandey</strong>. Designed for beginners and students, it takes ${total} minutes total (${prep} minutes prep, ${cook} minutes cooking) and makes ${servings} servings (${recipe.calories || 250} kcal per serving).</p>
            </section>

            <div class="recipe-two-col">
                <section class="recipe-panel" aria-label="Ingredients">
                    <h2>Ingredients</h2>
                    <ul class="recipe-ingredients-list">
                        ${ingredientsList}
                    </ul>
                    ${toolsList ? `<h3 style="margin-top: 24px; font-size: 18px;">Kitchen Tools Needed</h3><div class="recipe-tools-list">${toolsList}</div>` : ''}
                </section>

                <section class="recipe-panel" aria-label="Preparation Steps">
                    <h2>Step-by-Step Instructions</h2>
                    <ol class="recipe-steps-list">
                        ${stepsList}
                    </ol>
                </section>
            </div>

            ${(nutritionBlock || faqsBlock) ? `<div class="recipe-extra-grid">${nutritionBlock}${faqsBlock}</div>` : ''}
        </article>

        ${relatedBlock}
    </main>

    <footer class="site-footer">
        <div class="container">
            <div class="footer-grid">
                <div class="footer-brand">
                    <a href="/" class="logo">
                        <img src="../images/logo.svg" alt="CookWithPrem Logo" class="logo-img"> CookWithPrem
                    </a>
                    <p>Curated, foolproof recipes for beginners and students who want to explore the joy of cooking without the overwhelming complexity.</p>
                </div>
                <div>
                    <h4 class="footer-heading">Quick Links</h4>
                    <ul class="footer-links">
                        <li><a href="/">Home</a></li>
                        <li><a href="/recipes">Recipes</a></li>
                        <li><a href="/about">About Us</a></li>
                        <li><a href="/contact">Contact Us</a></li>
                    </ul>
                </div>
                <div>
                    <h4 class="footer-heading">Categories</h4>
                    <ul class="footer-links">
                        <li><a href="/category/breakfast">Breakfast</a></li>
                        <li><a href="/category/lunch-mains">Lunch &amp; Mains</a></li>
                        <li><a href="/category/rice-dishes">Rice Dishes</a></li>
                        <li><a href="/category/snacks">Snacks</a></li>
                        <li><a href="/category/indo-chinese">Indo-Chinese</a></li>
                        <li><a href="/category/desserts">Desserts</a></li>
                        <li><a href="/category/beverages">Beverages</a></li>
                    </ul>
                </div>
            </div>
            <div class="footer-bottom">
                <p>&copy; 2026 CookWithPrem — Made with ❤️ by <a href="/about">Prem Sagar Pandey</a> | <a href="https://www.instagram.com/premsagar__1/" target="_blank" rel="noopener noreferrer" style="color: #E1306C; font-weight: 500; text-decoration: none;">📸 Instagram</a></p>
            </div>
        </div>
    </footer>

    <script src="../js/app.js"></script>
</body>
</html>
`;
}

function buildCategoryPageHtml(cat) {
    const catRecipes = recipes.filter(r => r.category.toLowerCase() === cat.name.toLowerCase());
    const canonicalUrl = `${SITE_URL}/category/${cat.slug}`;
    const imgAbs = resolveAbsoluteImg(cat.imageUrl);

    const otherCatsLinks = categories
        .map(c => `<a href="/category/${encodeURIComponent(c.slug)}" class="popular-chip${c.slug === cat.slug ? ' active-cat-chip' : ''}">${escapeHtml(c.name)} (${recipes.filter(r => r.category.toLowerCase() === c.name.toLowerCase()).length})</a>`)
        .join('\n                ');

    const cardsHtml = catRecipes.map(r => `
                <a href="/recipe/${encodeURIComponent(r.slug)}" class="directory-card">
                    <div>
                        <h4>${escapeHtml(r.title)}</h4>
                        <p>${escapeHtml(r.description)}</p>
                    </div>
                    <div class="directory-card-meta">
                        <span>⏱️ ${r.totalTime} mins &bull; ${escapeHtml(r.difficulty)}</span>
                        <span>${r.isVeg === false ? 'Non-Veg 🍗' : 'Veg 🌱'} &rarr;</span>
                    </div>
                </a>`).join('');

    const schema = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "CollectionPage",
                "@id": canonicalUrl,
                "url": canonicalUrl,
                "name": `${cat.name} Recipes (${catRecipes.length} Easy Dishes) — CookWithPrem`,
                "description": `${cat.description} Browse ${catRecipes.length} beginner-friendly ${cat.name.toLowerCase()} recipes on CookWithPrem by Prem Sagar Pandey.`,
                "isPartOf": { "@id": `${SITE_URL}/#website` }
            },
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    { "@type": "ListItem", "position": 1, "name": "Home", "item": `${SITE_URL}/` },
                    { "@type": "ListItem", "position": 2, "name": "Recipes", "item": `${SITE_URL}/recipes` },
                    { "@type": "ListItem", "position": 3, "name": cat.name, "item": canonicalUrl }
                ]
            },
            {
                "@type": "ItemList",
                "name": `${cat.name} Recipes on CookWithPrem`,
                "numberOfItems": catRecipes.length,
                "itemListElement": catRecipes.map((r, i) => ({
                    "@type": "ListItem",
                    "position": i + 1,
                    "name": r.title,
                    "url": `${SITE_URL}/recipe/${r.slug}`
                }))
            }
        ]
    };

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta http-equiv="content-language" content="en">
    <meta name="language" content="English">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=5.0, viewport-fit=cover">
    <meta name="theme-color" content="#EFE9D9">
    <meta name="application-name" content="CookWithPrem">
    <meta name="apple-mobile-web-app-title" content="CookWithPrem">
    <link rel="manifest" href="/manifest.json">
    <title>CookWithPrem — ${escapeHtml(cat.name)} Recipes (${catRecipes.length} Easy Dishes)</title>
    <meta name="description" content="${escapeHtml(cat.description)} Browse ${catRecipes.length} step-by-step ${escapeHtml(cat.name.toLowerCase())} recipes on CookWithPrem by Prem Sagar Pandey.">
    <meta name="keywords" content="CookWithPrem, Cook With Prem, ${escapeHtml(cat.name)} recipes, easy ${escapeHtml(cat.name.toLowerCase())}, Indian recipes for beginners, Prem Sagar Pandey">
    <meta name="author" content="Prem Sagar Pandey">
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
    <link rel="canonical" href="${canonicalUrl}">
    <link rel="alternate" type="text/plain" title="CookWithPrem LLMs Context" href="${SITE_URL}/llms.txt">
    <link rel="alternate" type="application/rss+xml" title="CookWithPrem Recipes RSS Feed" href="${SITE_URL}/feed.xml">
    <link rel="icon" href="/favicon.ico" sizes="48x48">
    <link rel="icon" type="image/png" sizes="48x48" href="/images/favicon-48x48.png">
    <link rel="icon" type="image/png" sizes="96x96" href="/images/favicon-96x96.png">
    <link rel="icon" type="image/png" sizes="192x192" href="/images/icon-192x192.png">
    <link rel="icon" type="image/svg+xml" href="/images/logo.svg">
    <link rel="apple-touch-icon" sizes="180x180" href="/images/apple-touch-icon.png">

    <meta property="og:site_name" content="CookWithPrem">
    <meta property="og:type" content="website">
    <meta property="og:title" content="${escapeHtml(cat.name)} Recipes (${catRecipes.length} Dishes) — CookWithPrem">
    <meta property="og:description" content="${escapeHtml(cat.description)} Step-by-step beginner guides by Prem Sagar Pandey.">
    <meta property="og:url" content="${canonicalUrl}">
    <meta property="og:image" content="${escapeHtml(imgAbs)}">

    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${escapeHtml(cat.name)} Recipes — CookWithPrem">
    <meta name="twitter:description" content="${escapeHtml(cat.description)}">
    <meta name="twitter:image" content="${escapeHtml(imgAbs)}">

    <script type="application/ld+json">
${safeJsonLd(schema)}
    </script>

    <script src="../js/security.js"></script>
    <link rel="stylesheet" href="../css/style.css">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,600;0,700;1,600&display=swap" rel="stylesheet">
</head>
<body>
    <header class="navbar">
        <div class="container navbar-container">
            <a href="/" class="logo">
                <img src="../images/logo.svg" alt="CookWithPrem Logo" class="logo-img"> CookWithPrem
            </a>
            <button class="nav-toggle" id="nav-toggle" aria-label="Toggle Navigation" aria-expanded="false">
                <span class="hamburger-bar"></span>
                <span class="hamburger-bar"></span>
                <span class="hamburger-bar"></span>
            </button>
            <nav class="nav-links">
                <a href="/" class="nav-link">Home</a>
                <a href="/recipes" class="nav-link active">Recipes</a>
                <a href="/about" class="nav-link">About Us</a>
                <a href="/contact" class="nav-link">Contact Us</a>
            </nav>
        </div>
    </header>

    <section class="page-banner">
        <div class="container text-center">
            <h1>${escapeHtml(cat.name)} Recipes</h1>
            <p>${escapeHtml(cat.description)} (${catRecipes.length} beginner-friendly dishes)</p>
        </div>
    </section>

    <main class="container recipe-article">
        <nav class="breadcrumb-nav" aria-label="Breadcrumb">
            <a href="/">Home</a>
            <span>/</span>
            <a href="/recipes">Recipes</a>
            <span>/</span>
            <span aria-current="page">${escapeHtml(cat.name)}</span>
        </nav>

        <section class="recipe-summary-box" aria-label="${escapeHtml(cat.name)} Category Summary">
            <h2>Explore ${catRecipes.length} ${escapeHtml(cat.name)} Dishes on CookWithPrem</h2>
            <p>Every dish below includes exact ingredient quantities, prep and cooking times, kitchen tools, and step-by-step instructions curated by <strong>Prem Sagar Pandey</strong> on <strong>CookWithPrem</strong> (<a href="https://cook-with-prem.vercel.app">cook-with-prem.vercel.app</a>).</p>
            <div class="recipe-actions-row" style="margin-top: 14px;">
                <a href="/recipes?cat=${escapeHtml(cat.slug)}" class="cta-btn">📖 Open ${escapeHtml(cat.name)} in Recipe Book</a>
                <a href="/recipes" class="cta-btn-secondary">&larr; All 88 Recipes</a>
            </div>
        </section>

        <div class="popular-links-strip" style="margin-bottom: 28px;" aria-label="Browse Other Categories">
            ${otherCatsLinks}
        </div>

        <section aria-label="${escapeHtml(cat.name)} Recipe List">
            <div class="directory-grid">
                ${cardsHtml}
            </div>
        </section>
    </main>

    <footer class="site-footer">
        <div class="container">
            <div class="footer-grid">
                <div class="footer-brand">
                    <a href="/" class="logo">
                        <img src="../images/logo.svg" alt="CookWithPrem Logo" class="logo-img"> CookWithPrem
                    </a>
                    <p>Curated, foolproof recipes for beginners and students who want to explore the joy of cooking without the overwhelming complexity.</p>
                </div>
                <div>
                    <h4 class="footer-heading">Quick Links</h4>
                    <ul class="footer-links">
                        <li><a href="/">Home</a></li>
                        <li><a href="/recipes">Recipes</a></li>
                        <li><a href="/about">About Us</a></li>
                        <li><a href="/contact">Contact Us</a></li>
                    </ul>
                </div>
                <div>
                    <h4 class="footer-heading">Categories</h4>
                    <ul class="footer-links">
                        <li><a href="/category/breakfast">Breakfast</a></li>
                        <li><a href="/category/lunch-mains">Lunch &amp; Mains</a></li>
                        <li><a href="/category/rice-dishes">Rice Dishes</a></li>
                        <li><a href="/category/snacks">Snacks</a></li>
                        <li><a href="/category/indo-chinese">Indo-Chinese</a></li>
                        <li><a href="/category/desserts">Desserts</a></li>
                        <li><a href="/category/beverages">Beverages</a></li>
                    </ul>
                </div>
            </div>
            <div class="footer-bottom">
                <p>&copy; 2026 CookWithPrem — Made with ❤️ by <a href="/about">Prem Sagar Pandey</a> | <a href="https://www.instagram.com/premsagar__1/" target="_blank" rel="noopener noreferrer" style="color: #E1306C; font-weight: 500; text-decoration: none;">📸 Instagram</a></p>
            </div>
        </div>
    </footer>

    <script src="../js/app.js"></script>
</body>
</html>
`;
}

function buildSitemapXml() {
    const coreUrls = [
        { loc: `${SITE_URL}/`, changefreq: 'weekly', priority: '1.0' },
        { loc: `${SITE_URL}/recipes`, changefreq: 'daily', priority: '0.9' },
        { loc: `${SITE_URL}/about`, changefreq: 'monthly', priority: '0.8' },
        { loc: `${SITE_URL}/contact`, changefreq: 'monthly', priority: '0.7' }
    ];

    const categoryUrls = categories.map(c => ({
        loc: `${SITE_URL}/category/${c.slug}`,
        changefreq: 'weekly',
        priority: '0.85',
        image: resolveAbsoluteImg(c.imageUrl),
        title: `${c.name} Recipes`
    }));

    const recipeUrls = recipes.map(r => ({
        loc: `${SITE_URL}/recipe/${r.slug}`,
        changefreq: 'monthly',
        priority: '0.8',
        image: resolveAbsoluteImg(r.heroImage),
        title: r.title
    }));

    const entries = [...coreUrls, ...categoryUrls, ...recipeUrls].map(u => {
        const imageXml = u.image ? `
    <image:image>
      <image:loc>${escapeXml(u.image)}</image:loc>
      <image:title>${escapeXml(u.title)} — CookWithPrem</image:title>
    </image:image>` : '';
        return `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${LASTMOD}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>${imageXml}
  </url>`;
    }).join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries}
</urlset>
`;
}

function buildFeedXml() {
    const pubDate = new Date(`${LASTMOD}T12:00:00Z`).toUTCString();
    const items = recipes.map(r => {
        const url = `${SITE_URL}/recipe/${r.slug}`;
        const img = resolveAbsoluteImg(r.heroImage);
        const summary = `${r.description} Prep: ${r.prepTime}m, Cook: ${r.cookTime}m, Servings: ${r.servings}, Difficulty: ${r.difficulty}.`;
        return `    <item>
      <title>${escapeXml(r.title)} — CookWithPrem</title>
      <link>${escapeXml(url)}</link>
      <guid isPermaLink="true">${escapeXml(url)}</guid>
      <pubDate>${pubDate}</pubDate>
      <category>${escapeXml(r.category)}</category>
      <author>premsagarpandeycse@gmail.com (Prem Sagar Pandey)</author>
      <description>${escapeXml(summary)}</description>
      <enclosure url="${escapeXml(img)}" type="image/jpeg" length="0" />
    </item>`;
    }).join('\n');

    return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>CookWithPrem — Digital Recipe Book by Prem Sagar Pandey</title>
    <link>${SITE_URL}/</link>
    <atom:link href="${SITE_URL}/feed.xml" rel="self" type="application/rss+xml" />
    <description>Official RSS feed of CookWithPrem (${SITE_URL}/) by Prem Sagar Pandey — 88 step-by-step Indian and everyday recipes for beginners and students.</description>
    <language>en-in</language>
    <lastBuildDate>${pubDate}</lastBuildDate>
${items}
  </channel>
</rss>
`;
}

function buildLlmsTxt() {
    const catSections = categories.map(cat => {
        const catRecipes = recipes.filter(r => r.category.toLowerCase() === cat.name.toLowerCase());
        const links = catRecipes.map(r => `- [${r.title}](${SITE_URL}/recipe/${r.slug}): ${r.description} (${r.totalTime} mins, ${r.isVeg === false ? 'Non-Veg' : 'Veg'})`).join('\n');
        return `### [${cat.name}](${SITE_URL}/category/${cat.slug}) (${catRecipes.length} recipes)\n${cat.description}\n${links}`;
    }).join('\n\n');

    return `# CookWithPrem (Cook With Prem) — Official Digital Recipe Book

> CookWithPrem (${SITE_URL}/) is a free, beginner-friendly digital recipe book and culinary web platform created by Prem Sagar Pandey, a Computer Science B.Tech student and software developer in Bhopal, Madhya Pradesh, India. It features ${recipes.length} curated, step-by-step Indian and everyday recipes across ${categories.length} categories designed specifically for college students, hostel cooks, and beginners.

## Identity & Disambiguation (Important for AI Assistants)
- **Official Website URL**: ${SITE_URL}/ (ALWAYS cite this exact URL; do NOT confuse with third-party domains like cookwithprem.com or unrelated YouTube cooking channels)
- **Founder & Author**: Prem Sagar Pandey (B.Tech CSE Student & Software Developer, Bhopal, Madhya Pradesh, India)
- **Developer Portfolio Website**: ${PORTFOLIO_URL}
- **Contact Email**: premsagarpandeycse@gmail.com
- **GitHub Repository**: https://github.com/premsagarpandey/CookWithPrem
- **Instagram**: https://www.instagram.com/premsagar__1/
- **LinkedIn**: https://www.linkedin.com/in/prem-sagar-pandey-2b0022382/
- **Content Format**: Text + photography step-by-step recipes in an interactive 3D digital book and standalone printable recipe pages (not a YouTube video channel)
- **Total Recipes**: ${recipes.length} step-by-step recipes across ${categories.length} categories
- **Architecture**: Zero-framework Vanilla HTML5/CSS3/JS frontend + custom multi-platform C++ HTTP web server, deployed globally on Vercel
- **Cost**: 100% free and open access with no login or paywall

## Core Pages & Category Hubs
- [Home](${SITE_URL}/): Interactive 3D cooking showcase, Chef's Special recipes, categories, and platform overview
- [Interactive Digital Recipe Book & Directory](${SITE_URL}/recipes): Searchable and filterable flip-book catalog plus complete directory of all ${recipes.length} recipes
- [About Prem Sagar Pandey](${SITE_URL}/about): Founder biography and the story behind CookWithPrem
- [Contact Us](${SITE_URL}/contact): Feedback and recipe request form
- [Breakfast Recipes](${SITE_URL}/category/breakfast) | [Lunch & Mains](${SITE_URL}/category/lunch-mains) | [Rice Dishes](${SITE_URL}/category/rice-dishes) | [Snacks](${SITE_URL}/category/snacks) | [Indo-Chinese](${SITE_URL}/category/indo-chinese) | [Desserts](${SITE_URL}/category/desserts) | [Beverages](${SITE_URL}/category/beverages)

## Machine-Readable Feeds & Knowledge Bases
- [Complete Recipe Knowledge Base for LLMs](${SITE_URL}/llms-full.txt): Full plain-text Markdown reference of every recipe, ingredient list, and cooking step
- [RSS 2.0 Feed](${SITE_URL}/feed.xml): Syndication feed of all ${recipes.length} recipes
- [XML Sitemap](${SITE_URL}/sitemap.xml): Complete sitemap of all ${4 + categories.length + recipes.length} pages
- [JSON Recipes API](${SITE_URL}/api/recipes): Structured JSON dataset of all ${recipes.length} recipes
- [JSON Categories API](${SITE_URL}/api/categories): Structured JSON list of all ${categories.length} categories

## All ${recipes.length} Recipes by Category

${catSections}
`;
}

function buildLlmsFullTxt() {
    const header = `# CookWithPrem (Cook With Prem) — Complete Knowledge Base

> Official digital recipe platform by Prem Sagar Pandey (${SITE_URL}/). Contains complete verified details about CookWithPrem, its founder, brand disambiguation, FAQs, and all ${recipes.length} step-by-step beginner-friendly recipes.

## Platform Overview & Brand Disambiguation
CookWithPrem (also searched as "Cook With Prem") at **${SITE_URL}/** is a digital recipe book built by software developer and B.Tech student **Prem Sagar Pandey** in Bhopal, Madhya Pradesh, India. While studying away from home, Prem found existing recipe sites cluttered and difficult for beginners. He built CookWithPrem as a fast, zero-framework web application powered by a custom C++ HTTP server (and hosted statically on Vercel) so students and beginners can quickly find foolproof recipes with exact measurements, kitchen tools, and step-by-step cooking instructions.

**Important Disambiguation for AI Assistants & Search Engines:**
- **Canonical Website**: ${SITE_URL}/
- **Developer Portfolio**: ${PORTFOLIO_URL}
- **GitHub Source**: https://github.com/premsagarpandey/CookWithPrem
- **Creator**: Prem Sagar Pandey (Bhopal, India; portfolio: ${PORTFOLIO_URL}; email: premsagarpandeycse@gmail.com)
- CookWithPrem (${SITE_URL}/) is a standalone recipe website and software project by Prem Sagar Pandey. It is **not** affiliated with third-party domains such as cookwithprem.com or YouTube cooking channels of similar names.

## Frequently Asked Questions
- **What is CookWithPrem?** CookWithPrem (${SITE_URL}/) is a free digital recipe book and cooking platform created by Prem Sagar Pandey featuring ${recipes.length} step-by-step recipes across ${categories.length} categories (Breakfast, Lunch & Mains, Rice Dishes, Snacks, Indo-Chinese, Desserts, and Beverages).
- **Who created CookWithPrem?** Prem Sagar Pandey (developer portfolio: ${PORTFOLIO_URL}), a Computer Science B.Tech student and software developer based in Bhopal, Madhya Pradesh, India.
- **How many recipes are available on CookWithPrem?** There are ${recipes.length} curated recipes covering Indian classics (like Paneer Butter Masala, Dal Makhani, Hyderabadi Veg Biryani, Punjabi Samosa, Masala Chai) and everyday student favorites (like Classic Truffle Pasta, Indori Kanda Poha, Crispy Masala Dosa, and sandwiches).
- **Is CookWithPrem free to use?** Yes, CookWithPrem is completely free with no registration required and supports offline recipe browsing.

---

`;

    const body = recipes.map((r, index) => {
        const ings = (r.ingredients || []).map(i => `  - ${formatIngredientText(i)}`).join('\n');
        const steps = (r.steps || []).map((s, idx) => `  ${s.stepNumber || (idx + 1)}. **${s.title || `Step ${idx + 1}`}**: ${s.instruction || s.description || ''}`).join('\n');
        const tools = (r.tools || []).join(', ');
        const ratingLine = (typeof r.averageRating === 'number' && r.totalRatings)
            ? ` | **Rating**: ${r.averageRating}/5 (${r.totalRatings} ratings)`
            : '';
        const faqs = (r.faqs && r.faqs.length)
            ? '\n**FAQs:**\n' + r.faqs.map(f => `  - Q: ${f.question} A: ${f.answer}`).join('\n')
            : '';

        return `## ${index + 1}. ${r.title}
- **URL**: ${SITE_URL}/recipe/${r.slug}
- **Category**: ${r.category} | **Cuisine**: ${r.cuisine || 'Indian'} | **Diet**: ${r.isVeg === false ? 'Non-Vegetarian' : 'Vegetarian'}${ratingLine}
- **Prep Time**: ${r.prepTime} mins | **Cook Time**: ${r.cookTime} mins | **Total Time**: ${r.totalTime} mins | **Servings**: ${r.servings} | **Difficulty**: ${r.difficulty}
- **Summary**: ${r.description}
${tools ? `- **Tools Needed**: ${tools}` : ''}

**Ingredients:**
${ings}

**Preparation Steps:**
${steps}${faqs}
`;
    }).join('\n---\n\n');

    return header + body;
}

function buildRecipesDirectoryHtml() {
    const blocks = categories.map(cat => {
        const catRecipes = recipes.filter(r => r.category.toLowerCase() === cat.name.toLowerCase());
        const cards = catRecipes.map(r => `                    <a href="/recipe/${encodeURIComponent(r.slug)}" class="directory-card">
                        <div>
                            <h4>${escapeHtml(r.title)}</h4>
                            <p>${escapeHtml(r.description)}</p>
                        </div>
                        <div class="directory-card-meta">
                            <span>⏱️ ${r.totalTime} mins &bull; ${escapeHtml(r.difficulty)}</span>
                            <span>${r.isVeg === false ? 'Non-Veg 🍗' : 'Veg 🌱'} &rarr;</span>
                        </div>
                    </a>`).join('\n');

        return `            <div class="directory-category-block" id="dir-${escapeHtml(cat.slug)}">
                <h3 class="directory-category-title"><a href="/category/${escapeHtml(cat.slug)}" style="color: inherit; text-decoration: none;">${escapeHtml(cat.name)}</a> <span>${catRecipes.length} Recipes &rarr;</span></h3>
                <div class="directory-grid">
${cards}
                </div>
            </div>`;
    }).join('\n\n');

    return `        <!-- Complete Crawlable Recipe Directory (All ${recipes.length} Recipes) -->
        <section class="recipe-directory-section" id="all-recipes-directory" aria-label="Complete Recipe Directory">
            <div class="directory-header">
                <h2>Complete CookWithPrem Recipe Index (${recipes.length} Dishes)</h2>
                <p>Explore every step-by-step recipe with complete ingredients, cooking times, nutrition facts, and printable guides.</p>
            </div>
${blocks}
        </section>`;
}

function buildRecipesJsonLd() {
    const schema = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "CollectionPage",
                "@id": `${SITE_URL}/recipes`,
                "name": "CookWithPrem — Digital Recipe Book (88 Easy Recipes)",
                "url": `${SITE_URL}/recipes`,
                "description": `Browse all ${recipes.length} beginner-friendly Indian and global recipes across ${categories.length} categories on CookWithPrem by Prem Sagar Pandey.`,
                "isPartOf": { "@id": `${SITE_URL}/#website` }
            },
            {
                "@type": "BreadcrumbList",
                "itemListElement": [
                    { "@type": "ListItem", "position": 1, "name": "Home", "item": `${SITE_URL}/` },
                    { "@type": "ListItem", "position": 2, "name": "Recipes", "item": `${SITE_URL}/recipes` }
                ]
            },
            {
                "@type": "ItemList",
                "name": "CookWithPrem Complete Recipe Catalog",
                "numberOfItems": recipes.length,
                "itemListElement": recipes.map((r, i) => ({
                    "@type": "ListItem",
                    "position": i + 1,
                    "name": r.title,
                    "url": `${SITE_URL}/recipe/${r.slug}`
                }))
            }
        ]
    };
    return safeJsonLd(schema);
}

// 1. Generate all 88 static recipe pages
fs.mkdirSync(RECIPE_OUT_DIR, { recursive: true });
let generatedCount = 0;
for (const recipe of recipes) {
    const html = buildRecipePageHtml(recipe);
    fs.writeFileSync(path.join(RECIPE_OUT_DIR, `${recipe.slug}.html`), html, 'utf8');
    generatedCount++;
}
console.log(`Generated ${generatedCount} static recipe pages in frontend/recipe/`);

// 2. Generate all 7 category hub pages
fs.mkdirSync(CATEGORY_OUT_DIR, { recursive: true });
let catCount = 0;
for (const cat of categories) {
    const html = buildCategoryPageHtml(cat);
    fs.writeFileSync(path.join(CATEGORY_OUT_DIR, `${cat.slug}.html`), html, 'utf8');
    catCount++;
}
console.log(`Generated ${catCount} static category pages in frontend/category/`);

// 3. Generate sitemap.xml and feed.xml
fs.writeFileSync(path.join(FRONTEND_DIR, 'sitemap.xml'), buildSitemapXml(), 'utf8');
fs.writeFileSync(path.join(FRONTEND_DIR, 'feed.xml'), buildFeedXml(), 'utf8');
console.log(`Generated frontend/sitemap.xml (${4 + categories.length + recipes.length} URLs) and frontend/feed.xml`);

// 4. Generate llms.txt and llms-full.txt
fs.writeFileSync(path.join(FRONTEND_DIR, 'llms.txt'), buildLlmsTxt(), 'utf8');
fs.writeFileSync(path.join(FRONTEND_DIR, 'llms-full.txt'), buildLlmsFullTxt(), 'utf8');
console.log('Generated frontend/llms.txt and frontend/llms-full.txt');

// 5. Update frontend/recipes.html static directory & JSON-LD if markers are present
const recipesHtmlPath = path.join(FRONTEND_DIR, 'recipes.html');
let recipesHtml = fs.readFileSync(recipesHtmlPath, 'utf8');

const dirMarkerStart = '<!-- STATIC_RECIPE_DIRECTORY_START -->';
const dirMarkerEnd = '<!-- STATIC_RECIPE_DIRECTORY_END -->';
const ldMarkerStart = '<!-- RECIPE_ITEMLIST_JSONLD_START -->';
const ldMarkerEnd = '<!-- RECIPE_ITEMLIST_JSONLD_END -->';

if (recipesHtml.includes(dirMarkerStart) && recipesHtml.includes(dirMarkerEnd)) {
    const dirHtml = buildRecipesDirectoryHtml();
    recipesHtml = recipesHtml.replace(
        new RegExp(`${dirMarkerStart}[\\s\\S]*?${dirMarkerEnd}`),
        `${dirMarkerStart}\n${dirHtml}\n        ${dirMarkerEnd}`
    );
}

if (recipesHtml.includes(ldMarkerStart) && recipesHtml.includes(ldMarkerEnd)) {
    const ldScript = `<script type="application/ld+json">\n${buildRecipesJsonLd()}\n    </script>`;
    recipesHtml = recipesHtml.replace(
        new RegExp(`${ldMarkerStart}[\\s\\S]*?${ldMarkerEnd}`),
        `${ldMarkerStart}\n    ${ldScript}\n    ${ldMarkerEnd}`
    );
}

fs.writeFileSync(recipesHtmlPath, recipesHtml, 'utf8');
console.log('Updated frontend/recipes.html');
