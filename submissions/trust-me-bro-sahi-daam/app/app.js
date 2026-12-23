"use strict";

const products = [
  { id: "tomato", name: "Tomato", emoji: "🍅", unit: "kg", dc: 120 },
  { id: "potato", name: "Potato", emoji: "🥔", unit: "kg", dc: 80 },
  { id: "onion", name: "Onion", emoji: "🧅", unit: "kg", dc: 100 },
  { id: "sugar", name: "Sugar", emoji: "🍚", unit: "kg", dc: 150 },
  { id: "rice", name: "Basmati rice", emoji: "🌾", unit: "kg", dc: 320 },
  { id: "milk", name: "Milk", emoji: "🥛", unit: "litre", dc: 220 },
  { id: "eggs", name: "Eggs", emoji: "🥚", unit: "dozen", dc: 360 },
];

const shops = [
  {
    id: "al-madina", name: "Al-Madina Kiryana", owner: "Muhammad Aslam", area: "Anarkali Bazaar",
    rating: 4.9, reviews: 128, delivery: true, emoji: "🧺", color: "#f2e7d3",
    bio: "A family-run neighbourhood shop. Fair rates and friendly service, every day.",
    prices: { tomato: 115, potato: 78, onion: 100, sugar: 150, rice: 315, milk: 225, eggs: 360 },
  },
  {
    id: "rehmat-store", name: "Rehmat General Store", owner: "Rashid Khan", area: "Urdu Bazaar",
    rating: 4.8, reviews: 96, delivery: false, emoji: "🥬", color: "#e1eee0",
    bio: "Fresh essentials from a local shopkeeper who knows the neighbourhood.",
    prices: { tomato: 120, potato: 80, onion: 95, sugar: 148, rice: 320, milk: 220, eggs: 355 },
  },
  {
    id: "green-basket", name: "Green Basket Mart", owner: "Sana Iqbal", area: "Garden Town",
    rating: 4.7, reviews: 84, delivery: true, emoji: "🥕", color: "#f6e8d9",
    bio: "A convenient online-friendly grocery stop, with prices shown up front.",
    prices: { tomato: 125, potato: 82, onion: 105, sugar: 155, rice: 325, milk: 215, eggs: 370 },
  },
  {
    id: "bismillah", name: "Bismillah Fresh Foods", owner: "Imran Ali", area: "Ichhra",
    rating: 4.6, reviews: 72, delivery: true, emoji: "🧅", color: "#eee5d9",
    bio: "Fresh produce and everyday groceries sourced for the people nearby.",
    prices: { tomato: 118, potato: 76, onion: 98, sugar: 153, rice: 318, milk: 230, eggs: 350 },
  },
];

const STORAGE_KEY = "sahi-daam-demo-vendor-v1";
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

let activeProduct = products[0];
let deliveryOnly = false;
let toastTimer;

const quickPicks = document.querySelector("#quickPicks");
const ratePreview = document.querySelector("#ratePreview");
const fullRateList = document.querySelector("#fullRateList");
const shopList = document.querySelector("#shopList");
const resultCaption = document.querySelector("#resultCaption");
const searchInput = document.querySelector("#productSearch");
const vendorForm = document.querySelector("#vendorForm");
const listingForm = document.querySelector("#listingForm");

function renderRateRows(container, items) {
  container.innerHTML = items.map((product) => `
    <div class="rate-row">
      <span>${product.emoji} &nbsp;${product.name}</span>
      <strong>${money(product.dc)} <small>/ ${product.unit}</small></strong>
    </div>`).join("");
}

function renderQuickPicks() {
  quickPicks.innerHTML = products.slice(0, 4).map((product) => `
    <button class="quick-chip${product.id === activeProduct.id ? " selected" : ""}" type="button" data-product="${product.id}">${product.name}</button>
  `).join("");
}

function getVisibleShops() {
  const allShops = [...shops];
  const vendor = storedVendor();
  if (vendor?.shopName && vendor.prices && Object.keys(vendor.prices).length) {
    allShops.push({
      id: "your-demo-shop", name: vendor.shopName, owner: vendor.ownerName, area: vendor.area,
      rating: 5, reviews: 0, delivery: Boolean(vendor.delivery), emoji: "🏪", color: "#e6eee2",
      bio: "Your local demo shop profile.", phone: vendor.phone, prices: vendor.prices, isDemoVendor: true,
    });
  }
  return allShops
    .filter((shop) => !deliveryOnly || shop.delivery)
    .filter((shop) => Number.isFinite(Number(shop.prices[activeProduct.id])))
    .sort((a, b) => {
      const aDifference = Number(a.prices[activeProduct.id]) - activeProduct.dc;
      const bDifference = Number(b.prices[activeProduct.id]) - activeProduct.dc;
      const aFair = aDifference <= 0 ? 0 : 1;
      const bFair = bDifference <= 0 ? 0 : 1;
      return aFair - bFair || aDifference - bDifference || b.rating - a.rating;
    });
}

function verdict(price, dc) {
  const difference = Number(price) - dc;
  if (difference <= 0) return { text: difference < 0 ? `${money(Math.abs(difference))} below sample rate` : "At sample rate", kind: "fair" };
  const percent = Math.round((difference / dc) * 100);
  return { text: `${percent}% above sample rate`, kind: "above" };
}

function renderShops() {
  const visibleShops = getVisibleShops();
  const comparisonType = deliveryOnly ? "Delivery shops" : "Shops";
  resultCaption.textContent = `Demo listings · ${visibleShops.length} ${comparisonType.toLowerCase()} · Comparing ${activeProduct.name.toLowerCase()} per ${activeProduct.unit}`;

  if (!visibleShops.length) {
    shopList.innerHTML = `<div class="empty-state">No shops have listed ${activeProduct.name.toLowerCase()}${deliveryOnly ? " with delivery" : ""} yet. Try another grocery or browse all shops.</div>`;
    return;
  }

  shopList.innerHTML = visibleShops.map((shop, index) => {
    const price = Number(shop.prices[activeProduct.id]);
    const comparison = verdict(price, activeProduct.dc);
    const badgeText = comparison.kind === "fair" ? `✓ Honest price · ${comparison.text}` : `↗ ${comparison.text}`;
    return `
      <button class="shop-card" type="button" data-shop="${shop.id}" aria-label="View ${shop.name} details">
        <span class="shop-avatar" style="background:${shop.color}"><span class="rank-number">${index + 1}</span><span class="avatar-emoji">${shop.emoji}</span></span>
        <span class="shop-info">
          <span class="shop-title-line"><h3>${escapeHtml(shop.name)}</h3><span class="shop-rating">★ ${shop.rating.toFixed(1)}</span></span>
          <span class="shop-meta"><span>⌖ ${escapeHtml(shop.area)}</span>${shop.delivery ? '<span class="delivery-tag">↗ Delivery</span>' : '<span>⌂ Walk-in</span>'}</span>
          <span class="honest-badge ${comparison.kind === "above" ? "above" : ""}">${badgeText}</span>
        </span>
        <span class="shop-price"><small>/${activeProduct.unit}</small><strong>${money(price)}</strong><span class="price-sub">shop price</span></span>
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

function openShop(shopId) {
  const shop = getVisibleShops().find((item) => item.id === shopId) || shops.find((item) => item.id === shopId);
  if (!shop) return;
  const dialog = document.querySelector("#shopDialog");
  const phoneHref = shop.phone ? String(shop.phone).replace(/[^\d+]/g, "") : "";
  const productsWithPrices = products.filter((product) => Number.isFinite(Number(shop.prices[product.id])));
  const prices = productsWithPrices.map((product) => {
    const price = Number(shop.prices[product.id]);
    const comparison = verdict(price, product.dc);
    return `<div class="dialog-price"><span>${product.emoji} &nbsp;${product.name} <small>/ ${product.unit}</small></span><strong>${money(price)}</strong><span class="dialog-verdict ${comparison.kind === "above" ? "above" : ""}">${comparison.text}</span></div>`;
  }).join("");

  document.querySelector("#shopDetails").innerHTML = `
    <div class="dialog-banner"><span class="dialog-shop-avatar">${shop.emoji}</span></div>
    <div class="dialog-content">
      <h2 id="dialogShopName">${escapeHtml(shop.name)}</h2>
      <div class="dialog-meta"><span>⌖ ${escapeHtml(shop.area)}</span><span>★ ${shop.rating.toFixed(1)} (${shop.reviews} reviews)</span><span>${shop.delivery ? "↗ Offers delivery" : "⌂ Walk-in"}</span>${shop.phone ? `<span>☎ ${escapeHtml(shop.phone)}</span>` : ""}</div>
      <p class="dialog-bio">${escapeHtml(shop.bio)}</p>
      <div class="dialog-products-title"><span>Shop prices</span><span>vs. sample DC rate</span></div>
      <div class="dialog-products">${prices || '<p class="muted">No prices listed yet.</p>'}</div>
      ${phoneHref ? `<a class="button button-dark dialog-contact" href="tel:${phoneHref}">Call shop <span aria-hidden="true">→</span></a>` : `<button class="button button-dark dialog-contact" type="button" data-contact="${shop.id}">Contact shop <span aria-hidden="true">→</span></button>`}
    </div>`;
  dialog.showModal();
}

function navigateTo(page) {
  const pageIds = { bazaar: "bazaarPage", rates: "ratesPage", vendor: "vendorPage", account: "accountPage" };
  document.querySelectorAll(".page").forEach((section) => {
    const active = section.id === pageIds[page];
    section.hidden = !active;
    section.classList.toggle("active", active);
  });
  document.querySelectorAll(".nav-button").forEach((button) => {
    const active = button.dataset.pageLink === page;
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
    return product ? `<div class="vendor-listing-row"><span>${product.emoji} ${product.name} <small>/ ${product.unit}</small></span><strong>${money(price)}</strong></div>` : "";
  }).join("");
}

function handleSearch(event) {
  event.preventDefault();
  const query = searchInput.value.trim().toLowerCase();
  if (!query) {
    showToast("Enter a grocery name or choose a popular item.");
    searchInput.focus();
    return;
  }
  const found = products.find((product) => product.name.toLowerCase() === query || product.id === query)
    || products.find((product) => product.name.toLowerCase().includes(query) || product.id.includes(query));
  if (!found) {
    resultCaption.textContent = `No sample rates for “${searchInput.value.trim()}”`;
    shopList.innerHTML = `<div class="empty-state">We don't have a sample reference for that grocery yet. Try tomato, potato, onion, sugar, rice, milk or eggs.</div>`;
    return;
  }
  setProduct(found);
  document.querySelector("#shopsTitle").textContent = `Top shops for ${found.name.toLowerCase()}`;
  document.querySelector("#shopsTitle").scrollIntoView({ behavior: "smooth", block: "center" });
}

function fillVendorProductOptions() {
  document.querySelector("#vendorProduct").innerHTML = products.map((product) => `<option value="${product.id}">${product.emoji} ${product.name} · DC ${money(product.dc)}/${product.unit}</option>`).join("");
}

document.querySelector("#rateDate").textContent = new Intl.DateTimeFormat("en-PK", {
  day: "numeric", month: "long", year: "numeric",
}).format(new Date());
renderRateRows(ratePreview, products.slice(0, 4));
renderRateRows(fullRateList, products);
renderQuickPicks();
renderShops();
fillVendorProductOptions();

document.querySelector("#searchForm").addEventListener("submit", handleSearch);
quickPicks.addEventListener("click", (event) => {
  const button = event.target.closest("[data-product]");
  if (!button) return;
  const product = getProduct(button.dataset.product);
  if (product) {
    document.querySelector("#shopsTitle").textContent = `Top shops for ${product.name.toLowerCase()}`;
    setProduct(product);
  }
});
document.querySelector("#walkInToggle").addEventListener("click", (event) => {
  deliveryOnly = false;
  event.currentTarget.classList.add("selected");
  event.currentTarget.setAttribute("aria-pressed", "true");
  const deliveryButton = document.querySelector("#deliveryToggle");
  deliveryButton.classList.remove("selected");
  deliveryButton.setAttribute("aria-pressed", "false");
  renderShops();
});
document.querySelector("#deliveryToggle").addEventListener("click", (event) => {
  deliveryOnly = true;
  event.currentTarget.classList.add("selected");
  event.currentTarget.setAttribute("aria-pressed", "true");
  const allButton = document.querySelector("#walkInToggle");
  allButton.classList.remove("selected");
  allButton.setAttribute("aria-pressed", "false");
  renderShops();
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
  if (contactButton) showToast("This demo has no live calling or ordering. Contact details need a verified shop account.");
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
    showToast("Your demo shop profile is saved.");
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
    document.querySelector("#listingMessage").textContent = "Price added to your demo shop.";
    listingForm.elements.namedItem("price").value = "";
    renderVendorListings(vendor);
    renderShops();
  } catch (error) {
    console.error("Could not save the demo grocery price.", error);
    document.querySelector("#listingMessage").textContent = "Couldn't save that price. Check browser storage and try again.";
  }
});
