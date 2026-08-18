/* ==========================================================================
   VitaHerb Store — script.js
   Product info (name/price/image/description/etc.) lives in index.html as
   data-* attributes on each .product-card. This file only handles behaviour.
   ========================================================================== */

(function () {
  "use strict";

  /* ---------------- Config ---------------- */
  const INITIAL_VISIBLE = 27;
  const LOAD_STEP = 15;
  const SEARCH_DEBOUNCE_MS = 500;

  /* ---------------- State ---------------- */
  let activeCategory = "all";
  let searchTerm = "";
  let visibleCount = INITIAL_VISIBLE;
  let cart = [];      // [{name, price, qty, image}]
  let wishlist = [];  // [{name, price, image}]

  /* ---------------- Helpers ---------------- */
  const money = (n) => n.toLocaleString("uz-UZ").replace(/,/g, " ") + " so'm";

  const allCards = Array.from(document.querySelectorAll(".product-card"));
  const resultCountEl = document.getElementById("resultCount");
  const emptyState = document.getElementById("emptyState");
  const loadMoreBtn = document.getElementById("loadMoreBtn");

  function cardData(card) {
    return {
      name: card.dataset.name,
      price: parseInt(card.dataset.price, 10),
      image: card.dataset.image,
      category: card.dataset.category,
      categoryLabel: card.dataset.categoryLabel,
      description: card.dataset.description,
      unit: card.dataset.unit,
      delivery: card.dataset.delivery,
    };
  }

  /* ---------------- Category tiles ---------------- */
  function selectCategory(slug) {
    document.querySelectorAll(".cat-tile").forEach((b) => b.classList.toggle("active", b.dataset.cat === slug));
    activeCategory = slug;
    visibleCount = INITIAL_VISIBLE;
    render();
  }

  document.querySelectorAll(".cat-tile").forEach((tile) => {
    tile.addEventListener("click", () => {
      selectCategory(tile.dataset.cat);
      document.getElementById("productsGrid").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  /* ---------------- Fikr-mulohaza (feedback) form ---------------- */
  const feedbackForm = document.getElementById("feedbackForm");
  const feedbackThanks = document.getElementById("feedbackThanks");
  const feedbackStars = document.querySelectorAll(".feedback-star");
  let feedbackRating = 0;

  feedbackStars.forEach((star) => {
    star.addEventListener("click", () => {
      feedbackRating = parseInt(star.dataset.val, 10);
      feedbackStars.forEach((s) => {
        s.classList.toggle("active", parseInt(s.dataset.val, 10) <= feedbackRating);
      });
    });
  });

  if (feedbackForm) {
    feedbackForm.addEventListener("submit", (e) => {
      e.preventDefault();
      feedbackForm.classList.add("hide");
      setTimeout(() => {
        feedbackForm.style.display = "none";
        feedbackThanks.classList.add("show");
      }, 280);
      feedbackForm.reset();
      feedbackRating = 0;
      feedbackStars.forEach((s) => s.classList.remove("active"));
    });
  }

  /* ---------------- Search (debounced 500ms) ---------------- */
  let searchDebounceTimer = null;
  function wireSearch(input) {
    if (!input) return;
    input.addEventListener("input", () => {
      const value = input.value;
      document.querySelectorAll(".search-input").forEach((el) => {
        if (el !== input) el.value = value;
      });
      clearTimeout(searchDebounceTimer);
      searchDebounceTimer = setTimeout(() => {
        searchTerm = value.trim().toLowerCase();
        visibleCount = INITIAL_VISIBLE;
        render();
      }, SEARCH_DEBOUNCE_MS);
    });
  }
  document.querySelectorAll(".search-input").forEach(wireSearch);

  /* ---------------- Filtering + render ---------------- */
  function getFiltered() {
    return allCards.filter((card) => {
      const matchesCat = activeCategory === "all" || card.dataset.category === activeCategory;
      const name = card.dataset.name.toLowerCase();
      const matchesSearch = !searchTerm || name.includes(searchTerm);
      return matchesCat && matchesSearch;
    });
  }

  function render() {
    const filtered = getFiltered();
    allCards.forEach((c) => c.classList.add("is-hidden"));
    filtered.slice(0, visibleCount).forEach((c) => c.classList.remove("is-hidden"));
    resultCountEl.textContent = filtered.length;
    emptyState.classList.toggle("show", filtered.length === 0);
    loadMoreBtn.classList.toggle("is-hidden", filtered.length <= visibleCount);
  }

  loadMoreBtn.addEventListener("click", () => {
    if (loadMoreBtn.classList.contains("is-loading")) return;
    loadMoreBtn.classList.add("is-loading");
    loadMoreBtn.disabled = true;
    const originalText = loadMoreBtn.textContent;
    loadMoreBtn.textContent = "Yuklanmoqda...";

    setTimeout(() => {
      visibleCount += LOAD_STEP;
      render();
      loadMoreBtn.classList.remove("is-loading");
      loadMoreBtn.disabled = false;
      loadMoreBtn.textContent = originalText;
    }, 500);
  });

  /* ======================================================================
     CART
     ====================================================================== */
  const cartBadge = document.getElementById("cartBadge");
  const cartItemsEl = document.getElementById("cartItems");
  const cartEmptyEl = document.getElementById("cartEmpty");
  const cartSubtotalEl = document.getElementById("cartSubtotal");
  const cartTotalEl = document.getElementById("cartTotal");
  const checkoutBtn = document.getElementById("checkoutBtn");

  function findCartItem(name) {
    return cart.find((i) => i.name === name);
  }

  function addToCart(name, price, image, qty) {
    qty = qty || 1;
    const existing = findCartItem(name);
    if (existing) existing.qty += qty;
    else cart.push({ name, price, qty, image });
    updateCartUI();
    pulseBadge(cartBadge);
    showToast(name);
  }

  function changeCartQty(name, delta) {
    const item = findCartItem(name);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) cart = cart.filter((i) => i.name !== name);
    updateCartUI();
  }

  function cartTotal() {
    return cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  }
  function cartCount() {
    return cart.reduce((sum, i) => sum + i.qty, 0);
  }

  function updateCartUI() {
    cartBadge.textContent = cartCount();
    cartItemsEl.innerHTML = "";
    const isEmpty = cart.length === 0;
    cartEmptyEl.classList.toggle("show", isEmpty);
    checkoutBtn.disabled = isEmpty;

    cart.forEach((item) => {
      const row = document.createElement("div");
      row.className = "cart-item";
      row.innerHTML = `
        <img class="cart-item-img" src="${item.image}" alt="${item.name}">
        <div class="cart-item-info">
          <p class="cart-item-name">${item.name}</p>
          <p class="cart-item-price">${money(item.price)}</p>
          <button class="remove-btn" type="button" data-name="${item.name}">O'chirish</button>
        </div>
        <div class="qty-control">
          <button class="qty-btn" type="button" data-action="dec" data-name="${item.name}">−</button>
          <span class="qty-val">${item.qty}</span>
          <button class="qty-btn" type="button" data-action="inc" data-name="${item.name}">+</button>
        </div>
      `;
      cartItemsEl.appendChild(row);
    });

    cartItemsEl.querySelectorAll('[data-action="inc"]').forEach((b) =>
      b.addEventListener("click", () => changeCartQty(b.dataset.name, 1))
    );
    cartItemsEl.querySelectorAll('[data-action="dec"]').forEach((b) =>
      b.addEventListener("click", () => changeCartQty(b.dataset.name, -1))
    );
    cartItemsEl.querySelectorAll(".remove-btn").forEach((b) =>
      b.addEventListener("click", () => {
        cart = cart.filter((i) => i.name !== b.dataset.name);
        updateCartUI();
      })
    );

    cartSubtotalEl.textContent = money(cartTotal());
    cartTotalEl.textContent = money(cartTotal());
  }

  function pulseBadge(el) {
    el.classList.remove("pop");
    void el.offsetWidth;
    el.classList.add("pop");
  }

  /* ---------------- Cart panel open/close ---------------- */
  const cartPanel = document.getElementById("cartPanel");
  const cartOverlay = document.getElementById("cartOverlay");
  function openCart() { closeWishlist(); cartPanel.classList.add("open"); cartOverlay.classList.add("show"); }
  function closeCart() { cartPanel.classList.remove("open"); cartOverlay.classList.remove("show"); }
  document.getElementById("cartBtn").addEventListener("click", openCart);
  document.getElementById("closeCartBtn").addEventListener("click", closeCart);
  cartOverlay.addEventListener("click", closeCart);

  /* ======================================================================
     WISHLIST
     ====================================================================== */
  const wishlistBadge = document.getElementById("wishlistBadge");
  const wishlistItemsEl = document.getElementById("wishlistItems");
  const wishlistEmptyEl = document.getElementById("wishlistEmpty");
  const wishlistOverlay = document.getElementById("wishlistOverlay");

  function isWishlisted(name) {
    return wishlist.some((i) => i.name === name);
  }

  function toggleWishlist(name, price, image) {
    if (isWishlisted(name)) {
      wishlist = wishlist.filter((i) => i.name !== name);
    } else {
      wishlist.push({ name, price, image });
    }
    updateWishlistUI();
    syncLikeButtons();
    pulseBadge(wishlistBadge);
  }

  function updateWishlistUI() {
    wishlistBadge.textContent = wishlist.length;
    wishlistItemsEl.innerHTML = "";
    const isEmpty = wishlist.length === 0;
    wishlistEmptyEl.classList.toggle("show", isEmpty);

    wishlist.forEach((item, idx) => {
      const card = document.createElement("div");
      card.className = "wishlist-card";
      card.style.animationDelay = (idx * 0.04) + "s";
      card.innerHTML = `
        <div class="wishlist-card-img-wrap">
          <img class="wishlist-card-img" src="${item.image}" alt="${item.name}">
        </div>
        <div class="wishlist-card-body">
          <p class="wishlist-card-name">${item.name}</p>
          <p class="wishlist-card-price">${money(item.price)}</p>
          <div class="wishlist-card-actions">
            <button class="wishlist-card-move" type="button" data-name="${item.name}" data-price="${item.price}" data-image="${item.image}">Savatga</button>
            <button class="wishlist-card-remove" type="button" data-name="${item.name}" aria-label="O'chirish">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
          </div>
        </div>
      `;
      wishlistItemsEl.appendChild(card);
    });

    wishlistItemsEl.querySelectorAll(".wishlist-card-remove").forEach((b) =>
      b.addEventListener("click", () => {
        wishlist = wishlist.filter((i) => i.name !== b.dataset.name);
        updateWishlistUI();
        syncLikeButtons();
      })
    );
    wishlistItemsEl.querySelectorAll(".wishlist-card-move").forEach((b) =>
      b.addEventListener("click", () => {
        addToCart(b.dataset.name, parseInt(b.dataset.price, 10), b.dataset.image, 1);
        wishlist = wishlist.filter((i) => i.name !== b.dataset.name);
        updateWishlistUI();
        syncLikeButtons();
      })
    );
  }

  function syncLikeButtons() {
    document.querySelectorAll(".product-card .like-btn").forEach((btn) => {
      const card = btn.closest(".product-card");
      const liked = isWishlisted(card.dataset.name);
      btn.classList.toggle("liked", liked);
    });
    if (currentDetailCard) {
      detailLikeBtn.classList.toggle("liked", isWishlisted(currentDetailCard.dataset.name));
    }
  }

  function openWishlist() { closeCart(); wishlistOverlay.classList.add("show"); }
  function closeWishlist() { wishlistOverlay.classList.remove("show"); }
  document.getElementById("wishlistBtn").addEventListener("click", openWishlist);
  document.getElementById("closeWishlistBtn").addEventListener("click", closeWishlist);
  wishlistOverlay.addEventListener("click", (e) => {
    if (e.target === wishlistOverlay) closeWishlist();
  });

  document.querySelectorAll(".product-card .like-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const card = btn.closest(".product-card");
      const d = cardData(card);
      toggleWishlist(d.name, d.price, d.image);
      btn.classList.remove("pop");
      void btn.offsetWidth;
      btn.classList.add("pop");
    });
  });

  /* ======================================================================
     ADD-TO-CART ICON BUTTON (instant tap — adds straight to the cart)
     ====================================================================== */
  document.querySelectorAll(".product-card .add-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (btn.classList.contains("added")) return;
      const card = btn.closest(".product-card");
      const d = cardData(card);
      addToCart(d.name, d.price, d.image, 1);
      btn.classList.add("added");
      setTimeout(() => btn.classList.remove("added"), 700);
    });
  });

  /* ---------------- Toast ---------------- */
  let toastTimer = null;
  function showToast(sub, title) {
    const toast = document.getElementById("toast");
    document.getElementById("toastTitle").textContent = title || "Savatga qo'shildi 🎉";
    document.getElementById("toastSub").textContent = sub;
    toast.style.top = "16px";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.style.top = "-120px"; }, 2200);
  }

  /* ======================================================================
     PRODUCT DETAIL MODAL (opens on card click; data comes from data-* attrs)
     ====================================================================== */
  const detailOverlay = document.getElementById("detailModalOverlay");
  const detailImage = document.getElementById("detailImage");
  const detailCategory = document.getElementById("detailCategory");
  const detailName = document.getElementById("detailName");
  const detailDescription = document.getElementById("detailDescription");
  const detailUnit = document.getElementById("detailUnit");
  const detailDelivery = document.getElementById("detailDelivery");
  const detailPrice = document.getElementById("detailPrice");
  const detailQtyVal = document.getElementById("detailQtyVal");
  const detailLikeBtn = document.getElementById("detailLikeBtn");
  const detailAddBtn = document.getElementById("detailAddBtn");

  let currentDetailCard = null;
  let detailQty = 1;

  function openDetail(card) {
    currentDetailCard = card;
    const d = cardData(card);
    detailQty = 1;

    detailImage.src = d.image;
    detailImage.alt = d.name;
    detailCategory.textContent = (d.categoryLabel || "").toUpperCase();
    detailName.textContent = d.name;
    detailDescription.textContent = d.description || "";
    detailUnit.textContent = d.unit ? ("Hajmi: " + d.unit) : "";
    detailDelivery.textContent = d.delivery || "";
    detailPrice.textContent = money(d.price);
    detailQtyVal.textContent = detailQty;
    detailLikeBtn.classList.toggle("liked", isWishlisted(d.name));

    detailOverlay.classList.add("show");
  }

  function closeDetail() {
    detailOverlay.classList.remove("show");
    currentDetailCard = null;
  }

  allCards.forEach((card) => {
    card.addEventListener("click", () => openDetail(card));
  });

  document.getElementById("closeDetailBtn").addEventListener("click", closeDetail);
  detailOverlay.addEventListener("click", (e) => {
    if (e.target === detailOverlay) closeDetail();
  });

  document.getElementById("detailQtyPlus").addEventListener("click", () => {
    detailQty += 1;
    detailQtyVal.textContent = detailQty;
  });
  document.getElementById("detailQtyMinus").addEventListener("click", () => {
    if (detailQty <= 1) return;
    detailQty -= 1;
    detailQtyVal.textContent = detailQty;
  });

  detailLikeBtn.addEventListener("click", () => {
    if (!currentDetailCard) return;
    const d = cardData(currentDetailCard);
    toggleWishlist(d.name, d.price, d.image);
  });

  detailAddBtn.addEventListener("click", () => {
    if (!currentDetailCard) return;
    const d = cardData(currentDetailCard);
    addToCart(d.name, d.price, d.image, detailQty);
    closeDetail();
  });

  /* ======================================================================
     LOGIN MODAL (UI shell — Google OAuth wiring is a backend step)
     The email input shows a mock "account suggestion" on focus, similar to
     the native Google One-Tap prompt, so the sign-in flow feels familiar.
     ====================================================================== */
  const loginOverlay = document.getElementById("loginModalOverlay");
  const googleEmailInput = document.getElementById("googleEmailInput");
  const googleSuggestion = document.getElementById("googleSuggestion");

  document.getElementById("loginBtn").addEventListener("click", () => {
    loginOverlay.classList.add("show");
    setTimeout(() => googleEmailInput.focus(), 50);
  });
  document.getElementById("closeLoginBtn").addEventListener("click", () => {
    loginOverlay.classList.remove("show");
    googleSuggestion.classList.remove("show");
  });
  loginOverlay.addEventListener("click", (e) => {
    if (e.target === loginOverlay) {
      loginOverlay.classList.remove("show");
      googleSuggestion.classList.remove("show");
    }
  });

  googleEmailInput.addEventListener("focus", () => {
    if (!googleEmailInput.value) googleSuggestion.classList.add("show");
  });
  googleEmailInput.addEventListener("input", () => {
    googleSuggestion.classList.toggle("show", !googleEmailInput.value);
  });
  googleEmailInput.addEventListener("blur", () => {
    setTimeout(() => googleSuggestion.classList.remove("show"), 150);
  });

  googleSuggestion.addEventListener("mousedown", (e) => {
    // mousedown (not click) so it fires before the input's blur hides it
    e.preventDefault();
    const email = document.querySelector(".google-suggestion-email").textContent;
    const name = document.querySelector(".google-suggestion-name").textContent;
    googleEmailInput.value = email;
    googleSuggestion.classList.remove("show");
    setTimeout(() => {
      loginOverlay.classList.remove("show");
      showToast(email, "Xush kelibsiz, " + name + "! 👋");
    }, 250);
  });

  /* ======================================================================
     CHECKOUT
     ====================================================================== */
  const checkoutOverlay = document.getElementById("checkoutModalOverlay");
  const successOverlay = document.getElementById("successModalOverlay");

  checkoutBtn.addEventListener("click", () => {
    if (cart.length === 0) return;
    document.getElementById("checkoutAmount").textContent = money(cartTotal());
    checkoutOverlay.classList.add("show");
  });
  document.getElementById("closeCheckoutBtn").addEventListener("click", () => {
    checkoutOverlay.classList.remove("show");
  });
  checkoutOverlay.addEventListener("click", (e) => {
    if (e.target === checkoutOverlay) checkoutOverlay.classList.remove("show");
  });

  document.getElementById("checkoutForm").addEventListener("submit", (e) => {
    e.preventDefault();
    checkoutOverlay.classList.remove("show");
    closeCart();
    successOverlay.classList.add("show");
    cart = [];
    updateCartUI();
    e.target.reset();
  });

  document.getElementById("closeSuccessBtn").addEventListener("click", () => {
    successOverlay.classList.remove("show");
  });

  /* ---------------- Init ---------------- */
  render();
  updateCartUI();
  updateWishlistUI();
})();