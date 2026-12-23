"use strict";

let products = [];
let shops = [];

const STORAGE_KEY = "sahi-daam-demo-vendor-v1";
const ROLE_KEY = "sahi-daam-demo-role-v1";
const SUGGESTED_SHOP_LIMIT = 6;
const money = (amount) => `Rs ${Number(amount).toLocaleString("en-PK")}`;
const getProduct = (id) => products.find((product) => product.id === id);
const storedVendor = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch (error) {
    console.error("Could not read the demo shop profile.", error);
    return null;
  }
};

let activeProduct = null;
let homeDeliveryOnly = false;
let shopPriority = "closest";
let selectedShop = null;
let vendorSearchQuery = "";
let toastTimer;

const quickPicks = document.querySelector("#quickPicks");
const fullRateList = document.querySelector("#fullRateList");
const shopList = document.querySelector("#shopList");
const resultCaption = document.querySelector("#resultCaption");
const rankingLabel = document.querySelector("#rankingLabel");
const filterControl = document.querySelector("#filterControl");
const filterButton = document.querySelector("#filterButton");
const filterMenu = document.querySelector("#filterMenu");
const filterClose = document.querySelector("#filterClose");
const homeDeliveryFilter = document.querySelector("#homeDeliveryFilter");
const cheapestPriority = document.querySelector("#cheapestPriority");
const searchInput = document.querySelector("#productSearch");
const dcPriceForm = document.querySelector("#dcPriceForm");
const vendorForm = document.querySelector("#vendorForm");
const listingForm = document.querySelector("#listingForm");

function renderRateRows(container, items) {
  container.innerHTML = items.map((product) => `
    <div class="rate-row">
      <span class="product-row-label"><img class="product-thumbnail" src="${escapeHtml(product.image)}" alt="" loading="lazy" />${escapeHtml(product.name)}</span>
      <strong>${money(product.dc)} <small>/ ${product.unit}</small></strong>
    </div>`).join("");
}

function renderQuickPicks() {
  quickPicks.innerHTML = products.slice(0, 4).map((product) => `
    <button class="quick-chip${product.id === activeProduct?.id ? " selected" : ""}" type="button" data-product="${product.id}">${product.name}</button>
  `).join("");
}

function normalizeSearch(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function matchesSearch(query, ...values) {
  const terms = normalizeSearch(query).split(/\s+/).filter(Boolean);
  const searchableText = normalizeSearch(values.filter(Boolean).join(" "));
  return terms.length > 0 && terms.every((term) => searchableText.includes(term));
}

function findProduct(query) {
  const normalizedQuery = normalizeSearch(query);
  if (!normalizedQuery) return null;
  return products.find((product) => (
    normalizeSearch(product.name) === normalizedQuery
    || normalizeSearch(product.nameUr) === normalizedQuery
    || normalizeSearch(product.id) === normalizedQuery
  )) || products.find((product) => matchesSearch(query, product.name, product.nameUr, product.id));
}

function renderCatalogLoading() {
  resultCaption.textContent = "Loading grocery shops…";
  rankingLabel.hidden = true;
  shopList.setAttribute("aria-busy", "true");
  shopList.innerHTML = Array.from({ length: 6 }, () => `
    <div class="shop-skeleton" aria-hidden="true">
      <div class="skeleton-banner skeleton-shimmer"></div>
      <div class="skeleton-content">
        <div class="skeleton-avatar skeleton-shimmer"></div>
        <div class="skeleton-lines">
          <span class="skeleton-shimmer"></span>
          <span class="skeleton-shimmer"></span>
        </div>
        <span class="skeleton-footer skeleton-shimmer"></span>
      </div>
    </div>`).join("");
}

function getAllShops() {
  const allShops = [...shops];
  const vendor = storedVendor();
  if (vendor?.shopName && vendor.prices && Object.keys(vendor.prices).length) {
    allShops.push({
      id: "your-demo-shop", name: vendor.shopName, owner: vendor.ownerName, area: vendor.area,
      rating: 5, reviews: 0, delivery: Boolean(vendor.delivery),
      profileImage: "assets/vendors/al-madina-profile.jpg",
      bannerImage: "assets/vendors/al-madina-banner.jpg",
      bio: "Your local shop profile.", phone: vendor.phone, prices: vendor.prices, isDemoVendor: true,
    });
  }

  return allShops;
}

function getVisibleShops() {
  const shopsToRank = getAllShops()
    .filter((shop) => !homeDeliveryOnly || shop.delivery)
    .filter((shop) => !vendorSearchQuery || matchesSearch(vendorSearchQuery, shop.name, shop.owner, shop.area))
    .filter((shop) => !activeProduct || Number.isFinite(Number(shop.prices[activeProduct.id])))
    .map((shop) => {
      const sampleDistanceKm = Number(shop.sampleDistanceKm);
      return {
        ...shop,
        distanceKm: Number.isFinite(sampleDistanceKm) && sampleDistanceKm >= 0 ? sampleDistanceKm : null,
      };
    });

  const compareDistance = (a, b) => {
    if (a.distanceKm === null) return b.distanceKm === null ? 0 : 1;
    if (b.distanceKm === null) return -1;
    return a.distanceKm - b.distanceKm;
  };
  const compareRating = (a, b) => b.rating - a.rating || b.reviews - a.reviews;
  const comparePrice = (a, b) => activeProduct
    ? Number(a.prices[activeProduct.id]) - Number(b.prices[activeProduct.id])
    : 0;

  return shopsToRank.sort((a, b) => {
    if (shopPriority === "cheapest" && activeProduct) {
      return comparePrice(a, b) || compareDistance(a, b) || compareRating(a, b);
    }
    if (shopPriority === "best-rated") {
      return compareRating(a, b) || compareDistance(a, b) || comparePrice(a, b);
    }
    return compareDistance(a, b) || compareRating(a, b) || comparePrice(a, b);
  });
}

function getSuggestedShops() {
  return getAllShops()
    .filter((shop) => !homeDeliveryOnly || shop.delivery)
    .slice(0, SUGGESTED_SHOP_LIMIT)
    .map((shop) => {
      const sampleDistanceKm = Number(shop.sampleDistanceKm);
      return {
        ...shop,
        distanceKm: Number.isFinite(sampleDistanceKm) && sampleDistanceKm >= 0 ? sampleDistanceKm : null,
      };
    });
}

function verdict(price, dc) {
  const difference = Number(price) - dc;
  if (difference === 0) return { text: "Fair price", kind: "fair" };
  return {
    text: `${money(Math.abs(difference))} ${difference < 0 ? "less" : "more"}`,
    kind: difference < 0 ? "fair" : "above",
  };
}

function sellerTrustAssessment(shop) {
  const rating = Number(shop.rating);
  const reviews = Number(shop.reviews);
  let level = "average";
  let label = "Average";

  if (Number.isFinite(rating) && Number.isFinite(reviews)) {
    if (rating < 3.5 && reviews >= 10) {
      level = "doubtful";
      label = "Doubtful";
    } else if (rating >= 4.8 && reviews >= 100) {
      level = "very-honest";
      label = "Very honest";
    } else if (rating >= 4.6 && reviews >= 50) {
      level = "honest";
      label = "Honest";
    } else if (rating >= 4.3 && reviews >= 25) {
      level = "mostly-honest";
      label = "Mostly honest";
    }
  }

  const evidence = Number.isFinite(rating) && Number.isFinite(reviews) && reviews > 0
    ? `Based on a ${rating.toFixed(1)} average rating from ${reviews} reviews`
    : "No customer feedback yet";
  return { level, label, evidence };
}

function renderTrustTag(shop, placementClass) {
  const assessment = sellerTrustAssessment(shop);
  return `<span class="trust-tag trust-${assessment.level} ${placementClass}" title="${escapeHtml(assessment.evidence)}">${assessment.label}</span>`;
}

function renderShops() {
  shopList.setAttribute("aria-busy", "false");
  if (!activeProduct && shopPriority === "cheapest") {
    shopPriority = "closest";
    document.querySelector('input[name="shopPriority"][value="closest"]').checked = true;
  }
  cheapestPriority.disabled = !activeProduct;
  const hasSearch = Boolean(activeProduct || vendorSearchQuery);
  const visibleShops = hasSearch ? getVisibleShops() : getSuggestedShops();
  const comparisonType = homeDeliveryOnly ? "home-delivery shops" : "shops";
  const priorityLabels = {
    closest: "Closest match",
    cheapest: "Cheapest price",
    "best-rated": "Best rated",
  };
  document.querySelector("#shopsTitle").textContent = !hasSearch
    ? "Suggested vendors"
    : activeProduct
      ? `Top shops for ${activeProduct.name.toLowerCase()}`
      : `Shops matching “${vendorSearchQuery}”`;
  rankingLabel.hidden = !hasSearch;
  rankingLabel.textContent = `${priorityLabels[shopPriority]}${homeDeliveryOnly ? " · Home delivery" : ""}`;
  resultCaption.textContent = !hasSearch
    ? `${visibleShops.length} local vendors to explore`
    : vendorSearchQuery
      ? `${visibleShops.length} matching ${comparisonType}`
      : `${visibleShops.length} ${comparisonType} · Comparing ${activeProduct.name.toLowerCase()} per ${activeProduct.unit}`;

  if (!visibleShops.length) {
    shopList.innerHTML = !hasSearch
      ? '<div class="empty-state">No vendors match these filters. Try changing your filters.</div>'
      : vendorSearchQuery
      ? `<div class="empty-state">No groceries or shops match “${escapeHtml(vendorSearchQuery)}”. Try a product, shop name, or neighborhood.</div>`
      : `<div class="empty-state">No shops have listed ${activeProduct.name.toLowerCase()}${homeDeliveryOnly ? " with home delivery" : ""} yet. Try another grocery or browse all shops.</div>`;
    return;
  }

  shopList.innerHTML = visibleShops.map((shop, index) => {
    const price = activeProduct ? Number(shop.prices[activeProduct.id]) : null;
    const comparison = activeProduct ? verdict(price, activeProduct.dc) : null;
    const trustTag = renderTrustTag(shop, "shop-trust-tag");
    const awardRank = hasSearch ? ["1st", "2nd", "3rd"][index] : null;
    const rankAward = awardRank
      ? `<span class="rank-award rank-award-${index + 1}" role="img" aria-label="${awardRank} place"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m8 3 4 3 4-3 3 2-2 5H7L5 5l3-2Zm4 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm-2.5 9.3L8 22l4-2 4 2-1.5-2.7"/></svg><span>${awardRank}</span></span>`
      : "";
    const distanceText = shop.distanceKm === null
      ? "Distance unavailable"
      : `~${shop.distanceKm.toFixed(1)} km`;
    const badgeIcon = !comparison
      ? ""
      : comparison.kind === "fair"
      ? '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>'
      : '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg>';
    const productCard = activeProduct ? `
      <span class="shop-card-footer">
        <span class="shop-product-card">
          <img class="shop-product-image" src="${escapeHtml(activeProduct.image)}" alt="" loading="lazy" />
          <span class="shop-product-info">
            <strong>${escapeHtml(activeProduct.name)}</strong>
            <small>Per ${escapeHtml(activeProduct.unit)}</small>
          </span>
          <span class="shop-product-price">
            <strong>${money(price)}</strong>
            <span class="honest-badge ${comparison.kind === "above" ? "above" : ""}">${badgeIcon}${comparison.text}</span>
          </span>
        </span>
      </span>` : "";
    const ratingIcon = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/></svg>';
    return `
      <button class="shop-card" type="button" data-shop="${shop.id}" style="--card-index:${Math.min(index, 9)}" aria-label="View ${escapeHtml(shop.name)} details">
        <span class="shop-card-banner"><img src="${escapeHtml(shop.bannerImage)}" alt="" loading="lazy" />${rankAward}</span>
        <span class="shop-card-content">
          <span class="shop-card-heading">
            <span class="shop-avatar"><img src="${escapeHtml(shop.profileImage)}" alt="" loading="lazy" /></span>
            <span class="shop-info">
              <span class="shop-title-line"><h3>${escapeHtml(shop.name)}</h3><span class="shop-rating">${ratingIcon}${shop.rating.toFixed(1)}</span></span>
              <span class="shop-trust-line">${trustTag}</span>
              <span class="shop-meta"><span>${escapeHtml(shop.area)}</span><span class="shop-distance"><img class="meta-icon" src="assets/icons/map-pin.svg" alt="" />${escapeHtml(distanceText)}</span>${shop.delivery ? '<span class="delivery-tag"><img class="meta-icon" src="assets/icons/truck.svg" alt="" />Home delivery</span>' : '<span class="store-tag"><img class="meta-icon" src="assets/icons/store.svg" alt="" />In-store</span>'}</span>
            </span>
          </span>
          ${productCard}
        </span>
      </button>`;
  }).join("");
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]);
}

function setProduct(product) {
  activeProduct = product;
  vendorSearchQuery = "";
  searchInput.value = product.name;
  document.querySelector("#shopsTitle").textContent = `Top shops for ${product.name.toLowerCase()}`;
  renderQuickPicks();
  renderShops();
}

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2800);
}

function renderShopProfile(shop) {
  const productsWithPrices = products.filter((product) => Number.isFinite(Number(shop.prices[product.id])));
  const trustTag = renderTrustTag(shop, "profile-trust-tag");
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${shop.name}, ${shop.area}, Lahore, Pakistan`)}`;
  const productCards = productsWithPrices.map((product) => {
    const price = Number(shop.prices[product.id]);
    const comparison = verdict(price, product.dc);
    return `<article class="profile-product">
      <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy" />
      <div class="profile-product-info">
        <h3>${escapeHtml(product.name)}</h3>
        <p>${money(price)} <span>/ ${escapeHtml(product.unit)}</span></p>
        <small class="dialog-verdict ${comparison.kind === "above" ? "above" : ""}">${escapeHtml(comparison.text)}</small>
      </div>
    </article>`;
  }).join("");
  const ratingIcon = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/></svg>';

  document.querySelector("#shopProfileDetails").innerHTML = `
    <article class="vendor-profile">
      <div class="profile-banner">
        <img src="${escapeHtml(shop.bannerImage)}" alt="${escapeHtml(shop.name)} shop banner" />
      </div>
      <div class="profile-heading">
        <img class="profile-avatar" src="${escapeHtml(shop.profileImage)}" alt="Representative photo for ${escapeHtml(shop.name)}" />
        <div class="profile-heading-copy">
          <span class="section-kicker">LOCAL GROCERY SHOP</span>
          <h1 id="shopProfileName">${escapeHtml(shop.name)}</h1>
          <p class="profile-location"><img class="profile-location-icon" src="assets/icons/map-pin.svg" alt="" />${escapeHtml(shop.area)} · Shopkeeper ${escapeHtml(shop.owner)}</p>
          ${trustTag}
        </div>
        <span class="profile-rating">${ratingIcon}${shop.rating.toFixed(1)} <small>(${shop.reviews} reviews)</small></span>
      </div>
      <div class="profile-body">
        <section class="profile-about">
          <div class="profile-about-copy">
            <div class="profile-about-description">
              <h2>About this shop</h2>
              <p>${escapeHtml(shop.bio)}</p>
            </div>
            <div class="profile-delivery">
              <span class="profile-delivery-tag ${shop.delivery ? "available" : "in-store"}">
                <img src="assets/icons/${shop.delivery ? "truck" : "store"}.svg" alt="" />
                ${shop.delivery ? "Home delivery" : "In-store shopping"}
              </span>
            </div>
          </div>
          <div class="profile-actions">
            <div class="profile-action-buttons">
              <a class="button button-outline profile-maps" href="${escapeHtml(mapsUrl)}" target="_blank" rel="noopener noreferrer">
                <img class="profile-action-icon" src="assets/icons/map-pin.svg" alt="" />
                Search Google Maps
                <img class="profile-external-icon" src="assets/icons/external-link.svg" alt="" />
              </a>
              <button class="button button-dark profile-contact" type="button" data-contact="${escapeHtml(shop.id)}">View contact number</button>
            </div>
            <div class="contact-reveal" id="contactReveal" aria-live="polite"></div>
          </div>
        </section>
        <section class="profile-listings" aria-labelledby="profileProductsTitle">
          <div class="profile-listings-heading"><div><h2 id="profileProductsTitle">Products &amp; prices</h2><p>Compared with the reference rate.</p></div></div>
          <div class="profile-product-grid">${productCards || '<p class="muted">No prices listed yet.</p>'}</div>
        </section>
      </div>
    </article>`;
}

function openShop(shopId) {
  const shop = getVisibleShops().find((item) => item.id === shopId) || shops.find((item) => item.id === shopId);
  if (!shop) return;
  selectedShop = shop;
  renderShopProfile(shop);
  navigateTo("shop");
}

function navigateTo(page) {
  const pageIds = { bazaar: "bazaarPage", rates: "ratesPage", vendor: "vendorPage", account: "accountPage", shop: "shopPage" };
  document.querySelectorAll(".page").forEach((section) => {
    const active = section.id === pageIds[page];
    section.hidden = !active;
    section.classList.toggle("active", active);
  });
  document.querySelectorAll(".nav-button").forEach((button) => {
    const active = page !== "shop" && button.dataset.pageLink === page;
    button.classList.toggle("active", active);
    if (active) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  if (page === "vendor") loadVendorForm();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function loadVendorForm() {
  const vendor = storedVendor();
  if (vendor) {
    for (const [name, value] of Object.entries(vendor)) {
      const field = vendorForm.elements.namedItem(name);
      if (field && field.type === "checkbox") field.checked = Boolean(value);
      else if (field && typeof value === "string") field.value = value;
    }
  }
  renderVendorListings(vendor);
}

function renderVendorListings(vendor = storedVendor()) {
  const container = document.querySelector("#vendorListings");
  if (!vendor?.prices || !Object.keys(vendor.prices).length) {
    container.innerHTML = "";
    return;
  }
  container.innerHTML = Object.entries(vendor.prices).map(([id, price]) => {
    const product = getProduct(id);
    return product ? `<div class="vendor-listing-row"><span class="product-row-label"><img class="product-thumbnail" src="${escapeHtml(product.image)}" alt="" loading="lazy" />${escapeHtml(product.name)} <small>/ ${product.unit}</small></span><strong>${money(price)}</strong></div>` : "";
  }).join("");
}

function handleSearch(event) {
  event.preventDefault();
  if (!products.length) {
    showToast("The grocery catalog is still loading.");
    return;
  }
  const query = searchInput.value.trim();
  if (!query) {
    vendorSearchQuery = "";
    activeProduct = null;
    renderQuickPicks();
    renderShops();
    showToast("Search for a grocery, shop, or neighborhood.");
    searchInput.focus();
    return;
  }

  const normalizedQuery = normalizeSearch(query);
  const found = findProduct(query);
  const exactProductMatch = found && [
    found.name,
    found.nameUr,
    found.id,
  ].some((value) => normalizeSearch(value) === normalizedQuery);
  const hasShopMatch = getAllShops().some((shop) => matchesSearch(query, shop.name, shop.owner, shop.area));
  if (found && (exactProductMatch || !hasShopMatch)) {
    setProduct(found);
  } else {
    activeProduct = null;
    vendorSearchQuery = query;
    renderQuickPicks();
    renderShops();
  }
  document.querySelector("#shopsTitle").scrollIntoView({ behavior: "smooth", block: "center" });
}

function fillSearchSuggestions() {
  const suggestions = new Set(products.map((product) => product.name));
  shops.forEach((shop) => {
    suggestions.add(shop.name);
    suggestions.add(shop.owner);
    suggestions.add(shop.area);
  });
  document.querySelector("#catalogSuggestions").innerHTML = [...suggestions]
    .map((suggestion) => `<option value="${escapeHtml(suggestion)}"></option>`)
    .join("");
}

function fillVendorProductOptions() {
  document.querySelector("#vendorProduct").innerHTML = products.map((product) => `<option value="${product.id}">${escapeHtml(product.name)} · DC ${money(product.dc)}/${product.unit}</option>`).join("");
  document.querySelector("#commonProductOptions").innerHTML = products
    .map((product) => `<option value="${escapeHtml(product.name)}"></option>`).join("");
}

async function loadCatalog() {
  renderCatalogLoading();
  try {
    const response = await fetch("/api/catalog", { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`Catalog request failed with status ${response.status}`);
    const catalog = await response.json();
    if (!Array.isArray(catalog.products) || !Array.isArray(catalog.vendors) || !catalog.products.length) {
      throw new Error("Catalog response is missing products or vendors");
    }

    products = catalog.products;
    shops = catalog.vendors;
    activeProduct = null;
    document.querySelector("#rateDate").textContent = new Intl.DateTimeFormat("en-PK", {
      day: "numeric", month: "long", year: "numeric",
    }).format(new Date(`${catalog.rateDate}T00:00:00`));
    renderRateRows(fullRateList, products);
    renderQuickPicks();
    renderShops();
    fillSearchSuggestions();
    fillVendorProductOptions();
    document.querySelector("#searchButton").disabled = false;
  } catch (error) {
    console.error("Could not load the sample catalog from SQLite.", error);
    const catalogError = document.querySelector("#catalogError");
    catalogError.hidden = false;
    catalogError.textContent = "The grocery catalog could not load. Start the app with `python3 server.py` from the app folder.";
    shopList.setAttribute("aria-busy", "false");
    shopList.innerHTML = '<div class="empty-state">Start the local app server to load groceries and shops.</div>';
  }
}

loadCatalog();
if (!sessionStorage.getItem(ROLE_KEY)) {
  document.querySelector("#roleDialog").showModal();
}

document.querySelector("#searchForm").addEventListener("submit", handleSearch);
filterButton.addEventListener("click", () => {
  filterMenu.hidden = !filterMenu.hidden;
  filterButton.setAttribute("aria-expanded", String(!filterMenu.hidden));
});
filterClose.addEventListener("click", () => {
  filterMenu.hidden = true;
  filterButton.setAttribute("aria-expanded", "false");
  filterButton.focus();
});
filterMenu.addEventListener("change", (event) => {
  if (event.target === homeDeliveryFilter) {
    homeDeliveryOnly = homeDeliveryFilter.checked;
  } else if (event.target.name === "shopPriority") {
    shopPriority = event.target.value;
  } else {
    return;
  }
  renderShops();
});
document.addEventListener("click", (event) => {
  if (!filterMenu.hidden && !filterControl.contains(event.target)) {
    filterMenu.hidden = true;
    filterButton.setAttribute("aria-expanded", "false");
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !filterMenu.hidden) {
    filterMenu.hidden = true;
    filterButton.setAttribute("aria-expanded", "false");
    filterButton.focus();
  }
});
dcPriceForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(dcPriceForm);
  const enteredName = String(formData.get("product")).trim();
  const query = enteredName.toLowerCase();
  const product = products.find((item) => item.name.toLowerCase() === query || item.id === query);
  const quotedPrice = Number(formData.get("price"));
  const result = document.querySelector("#dcCheckResult");
  const reportButton = document.querySelector("#reportVendorButton");
  result.classList.remove("high");
  result.classList.add("visible");
  reportButton.hidden = true;

  if (!product) {
    result.textContent = `No reference found for "${enteredName}". Choose a grocery from the suggestions.`;
    return;
  }
  if (!Number.isFinite(quotedPrice) || quotedPrice <= 0) {
    result.textContent = "Enter a valid market price greater than zero.";
    return;
  }

  const difference = quotedPrice - product.dc;
  if (difference > 0) {
    result.classList.add("high");
    result.textContent = `High · ${money(difference)} per ${product.unit} above the reference rate of ${money(product.dc)}.`;
    reportButton.hidden = false;
  } else {
    result.textContent = difference < 0
      ? `Fine · ${money(Math.abs(difference))} per ${product.unit} below the reference rate of ${money(product.dc)}.`
      : `Fine · matches the reference rate of ${money(product.dc)} per ${product.unit}.`;
    reportButton.hidden = true;
  }
  result.classList.toggle("high", difference > 0);
  result.classList.add("visible");
});
quickPicks.addEventListener("click", (event) => {
  const button = event.target.closest("[data-product]");
  if (!button) return;
  const product = getProduct(button.dataset.product);
  if (product) {
    document.querySelector("#shopsTitle").textContent = `Top shops for ${product.name.toLowerCase()}`;
    setProduct(product);
  }
});
shopList.addEventListener("click", (event) => {
  const card = event.target.closest("[data-shop]");
  if (card) openShop(card.dataset.shop);
});
document.addEventListener("click", (event) => {
  const pageLink = event.target.closest("[data-page-link]");
  if (pageLink) {
    event.preventDefault();
    navigateTo(pageLink.dataset.pageLink);
  }
  const contactButton = event.target.closest("[data-contact]");
  if (contactButton && selectedShop) {
    const reveal = document.querySelector("#contactReveal");
    if (selectedShop.isDemoVendor) {
      const number = selectedShop.phone;
      const phoneHref = number.replace(/[^\d+]/g, "");
      reveal.innerHTML = `<p>Shop contact: <a href="tel:${escapeHtml(phoneHref)}">${escapeHtml(number)}</a></p>`;
    } else {
      reveal.innerHTML = `<p>${escapeHtml(selectedShop.demoPhone || "03XX-XXX-XXXX (placeholder only; not a real number)")}</p>`;
    }
    contactButton.hidden = true;
  }
});
document.querySelectorAll("[data-role]").forEach((button) => {
  button.addEventListener("click", () => {
    const role = button.dataset.role;
    sessionStorage.setItem(ROLE_KEY, role);
    document.querySelector("#roleDialog").close();
    navigateTo(role === "vendor" ? "vendor" : "bazaar");
  });
});
vendorForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const previous = storedVendor() || { prices: {} };
  const formData = new FormData(vendorForm);
  const vendor = {
    shopName: String(formData.get("shopName")).trim(),
    ownerName: String(formData.get("ownerName")).trim(),
    area: String(formData.get("area")).trim(),
    phone: String(formData.get("phone")).trim(),
    delivery: formData.get("delivery") === "on",
    prices: previous.prices || {},
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(vendor));
    document.querySelector("#vendorMessage").textContent = "Shop profile saved on this device.";
    renderVendorListings(vendor);
    renderShops();
    showToast("Shop profile saved on this device.");
  } catch (error) {
    console.error("Could not save the demo shop profile.", error);
    document.querySelector("#vendorMessage").textContent = "Couldn't save the profile. Check browser storage and try again.";
  }
});
listingForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const vendor = storedVendor();
  if (!vendor?.shopName) {
    document.querySelector("#listingMessage").textContent = "Save your shop profile first.";
    return;
  }
  const formData = new FormData(listingForm);
  const productId = String(formData.get("product"));
  const price = Number(formData.get("price"));
  if (!getProduct(productId) || !Number.isFinite(price) || price <= 0) {
    document.querySelector("#listingMessage").textContent = "Enter a valid product price.";
    return;
  }
  vendor.prices[productId] = price;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(vendor));
    document.querySelector("#listingMessage").textContent = "Price added to your shop listing.";
    listingForm.elements.namedItem("price").value = "";
    renderVendorListings(vendor);
    renderShops();
  } catch (error) {
    console.error("Could not save the demo grocery price.", error);
    document.querySelector("#listingMessage").textContent = "Couldn't save that price. Check browser storage and try again.";
  }
});
