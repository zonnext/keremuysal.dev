(function () {
  const FAVORITES_KEY = "araba_karsilastirma_favs_v1";

  const state = {
    transmission: "all",
    paint: "all",
    engine: "all",
    fuel: "all",
    search: "",
    sort: "default",
    onlyFavorites: false,
    favorites: loadFavorites(),
  };

  const els = {
    transmissionFilters: document.getElementById("transmissionFilters"),
    paintFilters: document.getElementById("paintFilters"),
    engineFilters: document.getElementById("engineFilters"),
    fuelFilters: document.getElementById("fuelFilters"),
    searchInput: document.getElementById("searchInput"),
    sortSelect: document.getElementById("sortSelect"),
    onlyFavorites: document.getElementById("onlyFavorites"),
    carsGrid: document.getElementById("carsGrid"),
    emptyState: document.getElementById("emptyState"),
    emptyTitle: document.getElementById("emptyTitle"),
    emptyDesc: document.getElementById("emptyDesc"),
    statsPill: document.getElementById("statsPill"),
    lightboxModal: document.getElementById("lightboxModal"),
    lightboxImg: document.getElementById("lightboxImg"),
    lightboxCounter: document.getElementById("lightboxCounter"),
    lightboxClose: document.getElementById("lightboxClose"),
    lightboxPrev: document.getElementById("lightboxPrev"),
    lightboxNext: document.getElementById("lightboxNext"),
  };

  const galleryIndexMap = new Map();
  let lightboxState = { photos: [], index: 0 };

  function loadFavorites() {
    try {
      const raw = localStorage.getItem(FAVORITES_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveFavorites() {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(state.favorites));
    } catch {
      // ignore storage errors
    }
  }

  function getCars() {
    return Array.isArray(window.CARS) ? window.CARS : [];
  }

  function formatPrice(value) {
    if (typeof value !== "number" || Number.isNaN(value)) return "Belirtilmedi";
    return value.toLocaleString("tr-TR") + " TL";
  }

  function formatKm(value) {
    if (typeof value !== "number" || Number.isNaN(value)) return "Belirtilmedi";
    return value.toLocaleString("tr-TR") + " km";
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function populateDynamicFilters(cars) {
    const engines = [...new Set(cars.map((c) => c.engine).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, "tr")
    );
    const fuels = [...new Set(cars.map((c) => c.fuel).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, "tr")
    );

    renderPillOptions(els.engineFilters, engines, state.engine);
    renderPillOptions(els.fuelFilters, fuels, state.fuel);
  }

  function renderPillOptions(container, items, activeValue) {
    const buttons = ['<button type="button" class="pill ' + (activeValue === "all" ? "active" : "") + '" data-value="all">Tümü</button>'];
    for (const item of items) {
      const isActive = activeValue === item ? "active" : "";
      buttons.push(
        `<button type="button" class="pill ${isActive}" data-value="${escapeHtml(item)}">${escapeHtml(item)}</button>`
      );
    }
    container.innerHTML = buttons.join("");
  }

  function bindPillGroup(container, stateKey) {
    container.addEventListener("click", (e) => {
      const btn = e.target.closest("button.pill");
      if (!btn) return;
      state[stateKey] = btn.dataset.value;
      for (const sibling of container.querySelectorAll("button.pill")) {
        sibling.classList.toggle("active", sibling === btn);
      }
      render();
    });
  }

  function paintBadgeInfo(car) {
    if (car.paintCategory === "clean") {
      return { text: "Boyasız / Hatasız", cls: "badge-clean" };
    }
    if (car.paintCategory === "replaced") {
      return { text: "Değişenli", cls: "badge-replaced" };
    }
    return { text: "Boyalı / Lokal", cls: "badge-painted" };
  }

  function partStatusMeta(status) {
    switch (status) {
      case "local":
        return { label: "Lokal Boya", short: "LB", color: "#f59e0b", cls: "part-local" };
      case "painted":
        return { label: "Boyalı", short: "B", color: "#2563eb", cls: "part-painted" };
      case "replaced":
        return { label: "Değişen", short: "D", color: "#ef4444", cls: "part-replaced" };
      default:
        return { label: "Orijinal", short: "", color: "#b8bcc4", cls: "part-clean" };
    }
  }

  function normalizePartKey(name) {
    return String(name || "")
      .toLocaleLowerCase("tr")
      .replace(/ı/g, "i")
      .replace(/ğ/g, "g")
      .replace(/ü/g, "u")
      .replace(/ş/g, "s")
      .replace(/ö/g, "o")
      .replace(/ç/g, "c")
      .trim();
  }

  function buildPartStatusLookup(parts) {
    const map = new Map();
    if (!Array.isArray(parts)) return map;
    for (const part of parts) {
      map.set(normalizePartKey(part.name), part.status);
    }
    return map;
  }

  function getDiagramPartStatus(lookup, ...aliases) {
    for (const alias of aliases) {
      const found = lookup.get(normalizePartKey(alias));
      if (found) return found;
    }
    return "clean";
  }

  function renderCarDiagram(parts) {
    const lookup = buildPartStatusLookup(parts);

    const regions = [
      {
        name: "Ön Tampon",
        status: getDiagramPartStatus(lookup, "Ön Tampon"),
        shape: '<rect x="134" y="16" width="92" height="24" rx="7" />',
        labelPos: [180, 32],
      },
      {
        name: "Motor Kaputu",
        aliases: ["Kaput"],
        status: getDiagramPartStatus(lookup, "Motor Kaputu", "Kaput"),
        shape: '<path d="M132 54 Q180 44 228 54 L222 120 Q180 114 138 120 Z" />',
        labelPos: [180, 88],
      },
      {
        name: "Tavan",
        status: getDiagramPartStatus(lookup, "Tavan"),
        shape: '<rect x="146" y="182" width="68" height="68" rx="4" />',
        labelPos: [180, 221],
      },
      {
        name: "Bagaj Kapağı",
        aliases: ["Bagaj"],
        status: getDiagramPartStatus(lookup, "Bagaj Kapağı", "Bagaj"),
        shape: '<path d="M136 304 Q180 312 224 304 L226 330 Q180 338 134 330 Z" />',
        labelPos: [180, 324],
      },
      {
        name: "Arka Tampon",
        status: getDiagramPartStatus(lookup, "Arka Tampon"),
        shape: '<rect x="134" y="348" width="92" height="24" rx="7" />',
        labelPos: [180, 365],
      },
      {
        name: "Sol Ön Çamurluk",
        status: getDiagramPartStatus(lookup, "Sol Ön Çamurluk"),
        shape: '<path d="M58 46 L94 46 L94 94 L58 94 Z" />',
        labelPos: [76, 75],
      },
      {
        name: "Sol Ön Kapı",
        status: getDiagramPartStatus(lookup, "Sol Ön Kapı"),
        shape: '<path d="M54 134 L94 128 L122 176 L122 214 L54 206 Z" />',
        labelPos: [84, 178],
      },
      {
        name: "Sol Arka Kapı",
        status: getDiagramPartStatus(lookup, "Sol Arka Kapı"),
        shape: '<path d="M54 212 L122 220 L122 258 L92 292 L54 274 Z" />',
        labelPos: [84, 256],
      },
      {
        name: "Sol Arka Çamurluk",
        status: getDiagramPartStatus(lookup, "Sol Arka Çamurluk"),
        shape: '<path d="M58 310 L94 310 L94 350 L58 350 Z" />',
        labelPos: [76, 335],
      },
      {
        name: "Sağ Ön Çamurluk",
        status: getDiagramPartStatus(lookup, "Sağ Ön Çamurluk"),
        shape: '<path d="M266 46 L302 46 L302 94 L266 94 Z" />',
        labelPos: [284, 75],
      },
      {
        name: "Sağ Ön Kapı",
        status: getDiagramPartStatus(lookup, "Sağ Ön Kapı"),
        shape: '<path d="M306 134 L266 128 L238 176 L238 214 L306 206 Z" />',
        labelPos: [276, 178],
      },
      {
        name: "Sağ Arka Kapı",
        status: getDiagramPartStatus(lookup, "Sağ Arka Kapı"),
        shape: '<path d="M306 212 L238 220 L238 258 L268 292 L306 274 Z" />',
        labelPos: [276, 256],
      },
      {
        name: "Sağ Arka Çamurluk",
        status: getDiagramPartStatus(lookup, "Sağ Arka Çamurluk"),
        shape: '<path d="M266 310 L302 310 L302 350 L266 350 Z" />',
        labelPos: [284, 335],
      },
    ];

    const regionsSvg = regions
      .map((region) => {
        const meta = partStatusMeta(region.status);
        const textHtml = meta.short
          ? `<text x="${region.labelPos[0]}" y="${region.labelPos[1]}" text-anchor="middle" fill="#ffffff" font-size="13" font-weight="800">${meta.short}</text>`
          : "";
        return `<g fill="${meta.color}" stroke="#ffffff" stroke-width="1.5">
          <title>${escapeHtml(region.name)}: ${meta.label}</title>
          ${region.shape}
          ${textHtml}
        </g>`;
      })
      .join("");

    return `
      <div class="diagram-wrap">
        <div class="diagram-legend">
          <span class="legend-item"><span class="legend-swatch swatch-clean"></span>Orijinal</span>
          <span class="legend-item"><span class="legend-swatch swatch-local"></span>Lokal Boyalı (LB)</span>
          <span class="legend-item"><span class="legend-swatch swatch-painted"></span>Boyalı (B)</span>
          <span class="legend-item"><span class="legend-swatch swatch-replaced"></span>Değişen (D)</span>
        </div>
        <svg class="car-diagram-svg" viewBox="0 0 360 388" role="img" aria-label="Araç boya ve değişen şeması">
          <!-- Gövde silüetleri -->
          <rect x="46" y="42" width="80" height="314" rx="18" fill="#e5e7eb" />
          <rect x="234" y="42" width="80" height="314" rx="18" fill="#e5e7eb" />
          <rect x="128" y="44" width="104" height="296" rx="22" fill="#e5e7eb" />
          <!-- Ön ve arka camlar -->
          <path d="M138 126 Q180 120 222 126 L214 176 L146 176 Z" fill="#ffffff" />
          <path d="M146 256 L214 256 L222 298 Q180 304 138 298 Z" fill="#ffffff" />
          <!-- Parçalar -->
          ${regionsSvg}
          <!-- Tekerlekler -->
          <circle cx="48" cy="112" r="18" fill="#d1d5db" stroke="#fffdf5" stroke-width="4" />
          <circle cx="48" cy="292" r="18" fill="#d1d5db" stroke="#fffdf5" stroke-width="4" />
          <circle cx="312" cy="112" r="18" fill="#d1d5db" stroke="#fffdf5" stroke-width="4" />
          <circle cx="312" cy="292" r="18" fill="#d1d5db" stroke="#fffdf5" stroke-width="4" />
          <!-- Farlar -->
          <ellipse cx="152" cy="28" rx="10" ry="5" fill="#ffffff" opacity="0.85" />
          <ellipse cx="208" cy="28" rx="10" ry="5" fill="#ffffff" opacity="0.85" />
          <ellipse cx="152" cy="360" rx="10" ry="5" fill="#ffffff" opacity="0.85" />
          <ellipse cx="208" cy="360" rx="10" ry="5" fill="#ffffff" opacity="0.85" />
        </svg>
      </div>
    `;
  }

  function filterAndSort(cars) {
    const query = state.search.trim().toLocaleLowerCase("tr");

    const filtered = cars.filter((car) => {
      if (state.transmission !== "all" && car.transmission !== state.transmission) return false;
      if (state.paint !== "all" && car.paintCategory !== state.paint) return false;
      if (state.engine !== "all" && car.engine !== state.engine) return false;
      if (state.fuel !== "all" && car.fuel !== state.fuel) return false;
      if (state.onlyFavorites && !state.favorites.includes(car.id)) return false;

      if (query) {
        const haystack = [
          car.title,
          car.engine,
          car.fuel,
          car.transmission,
          car.location,
          car.paintSummary,
          car.notes,
          ...(car.parts || []).map((p) => p.name),
        ]
          .join(" ")
          .toLocaleLowerCase("tr");
        if (!haystack.includes(query)) return false;
      }

      return true;
    });

    const sorted = [...filtered];
    if (state.sort === "price-asc") {
      sorted.sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
    } else if (state.sort === "price-desc") {
      sorted.sort((a, b) => (b.price ?? -Infinity) - (a.price ?? -Infinity));
    } else if (state.sort === "km-asc") {
      sorted.sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity));
    } else if (state.sort === "year-desc") {
      sorted.sort((a, b) => (b.year ?? -Infinity) - (a.year ?? -Infinity));
    }

    return sorted;
  }

  function renderGallery(car) {
    if (!Array.isArray(car.photos) || car.photos.length === 0) return "";
    const currentIndex = galleryIndexMap.get(car.id) || 0;
    const safeIndex = Math.min(Math.max(currentIndex, 0), car.photos.length - 1);
    const currentSrc = car.photos[safeIndex];
    const hasMultiple = car.photos.length > 1;

    return `
      <div class="car-gallery" data-car-id="${escapeHtml(car.id)}">
        <img src="${escapeHtml(currentSrc)}" alt="${escapeHtml(car.title)} fotoğraf ${safeIndex + 1}" data-open-lightbox="${escapeHtml(car.id)}" />
        ${
          hasMultiple
            ? `<button type="button" class="gallery-nav gallery-prev" data-gallery-dir="-1" data-car-id="${escapeHtml(car.id)}" aria-label="Önceki fotoğraf">‹</button>
               <button type="button" class="gallery-nav gallery-next" data-gallery-dir="1" data-car-id="${escapeHtml(car.id)}" aria-label="Sonraki fotoğraf">›</button>`
            : ""
        }
        <span class="gallery-counter">${safeIndex + 1} / ${car.photos.length}</span>
      </div>
    `;
  }

  function renderCard(car) {
    const isFav = state.favorites.includes(car.id);
    const paintBadge = paintBadgeInfo(car);
    const isAuto = car.transmission === "Otomatik" || car.transmission === "Yarı Otomatik";
    const galleryHtml = renderGallery(car);
    const diagramHtml = renderCarDiagram(car.parts);

    const partsHtml =
      Array.isArray(car.parts) && car.parts.length > 0
        ? `<div class="parts-list">
            ${car.parts
              .map((part) => {
                const meta = partStatusMeta(part.status);
                return `<span class="part-tag ${meta.cls}">${escapeHtml(part.name)}: ${meta.label}</span>`;
              })
              .join("")}
          </div>`
        : "";

    const notesHtml = car.notes
      ? `<div class="car-notes"><strong>Not:</strong> ${escapeHtml(car.notes)}</div>`
      : "";

    const linkHtml = car.url
      ? `<div class="car-actions">
          <a class="btn-link" href="${escapeHtml(car.url)}" target="_blank" rel="noopener noreferrer">İlana Git</a>
        </div>`
      : "";

    return `
      <article class="car-card ${isFav ? "is-favorite" : ""}">
        ${galleryHtml}
        <div class="car-top">
          <div>
            <h2 class="car-title">${escapeHtml(car.title)}</h2>
            <p class="car-subtitle">${escapeHtml(car.location || "Konum belirtilmedi")}</p>
          </div>
          <button type="button" class="fav-btn ${isFav ? "active" : ""}" data-fav-id="${escapeHtml(car.id)}">
            ${isFav ? "★ Beğenildi" : "☆ Beğen"}
          </button>
        </div>

        <div class="car-price">${formatPrice(car.price)}</div>

        <div class="badges-row">
          <span class="badge ${isAuto ? "badge-auto" : ""}">${escapeHtml(car.transmission || "Vites ?")}</span>
          <span class="badge">${escapeHtml(car.engine || "Motor ?")}</span>
          <span class="badge">${escapeHtml(car.fuel || "Yakıt ?")}</span>
          <span class="badge ${paintBadge.cls}">${paintBadge.text}</span>
        </div>

        <div class="specs-grid">
          <div class="spec-item">
            <span class="spec-label">Model Yılı</span>
            <span class="spec-value">${escapeHtml(car.year || "-")}</span>
          </div>
          <div class="spec-item">
            <span class="spec-label">Kilometre</span>
            <span class="spec-value">${formatKm(car.km)}</span>
          </div>
          <div class="spec-item">
            <span class="spec-label">Tramer / Hasar</span>
            <span class="spec-value">${escapeHtml(car.tramer || "Belirtilmedi")}</span>
          </div>
          <div class="spec-item">
            <span class="spec-label">İlan No</span>
            <span class="spec-value">${escapeHtml(car.id || "-")}</span>
          </div>
        </div>

        <div class="paint-box">
          <h3 class="paint-box-title">Boya ve Değişen Durumu</h3>
          <p class="paint-summary">${escapeHtml(car.paintSummary || "Detay girilmedi.")}</p>
          ${diagramHtml}
          ${partsHtml}
        </div>

        ${notesHtml}
        ${linkHtml}
      </article>
    `;
  }

  function render() {
    const allCars = getCars();
    const visibleCars = filterAndSort(allCars);

    els.statsPill.textContent = `${visibleCars.length} / ${allCars.length} İlan`;

    if (allCars.length === 0) {
      els.carsGrid.innerHTML = "";
      els.emptyTitle.textContent = "Henüz ilan eklenmedi";
      els.emptyDesc.textContent =
        "İlan bilgilerini paylaştığında araçlar motor, vites ve boya durumuna göre burada listelenecek.";
      els.emptyState.classList.remove("hidden");
      return;
    }

    if (visibleCars.length === 0) {
      els.carsGrid.innerHTML = "";
      els.emptyTitle.textContent = "Seçilen filtrelere uygun araç bulunamadı";
      els.emptyDesc.textContent = "Filtreleri temizleyerek tüm araçları tekrar görebilirsiniz.";
      els.emptyState.classList.remove("hidden");
      return;
    }

    els.emptyState.classList.add("hidden");
    els.carsGrid.innerHTML = visibleCars.map(renderCard).join("");
  }

  function init() {
    const cars = getCars();
    populateDynamicFilters(cars);

    bindPillGroup(els.transmissionFilters, "transmission");
    bindPillGroup(els.paintFilters, "paint");
    bindPillGroup(els.engineFilters, "engine");
    bindPillGroup(els.fuelFilters, "fuel");

    els.searchInput.addEventListener("input", (e) => {
      state.search = e.target.value;
      render();
    });

    els.sortSelect.addEventListener("change", (e) => {
      state.sort = e.target.value;
      render();
    });

    els.onlyFavorites.addEventListener("change", (e) => {
      state.onlyFavorites = e.target.checked;
      render();
    });

    els.carsGrid.addEventListener("click", (e) => {
      const favBtn = e.target.closest("button[data-fav-id]");
      if (favBtn) {
        const id = favBtn.dataset.favId;
        if (state.favorites.includes(id)) {
          state.favorites = state.favorites.filter((item) => item !== id);
        } else {
          state.favorites.push(id);
        }
        saveFavorites();
        render();
        return;
      }

      const navBtn = e.target.closest("button[data-gallery-dir]");
      if (navBtn) {
        const id = navBtn.dataset.carId;
        const dir = Number(navBtn.dataset.galleryDir);
        const car = getCars().find((c) => c.id === id);
        if (!car || !Array.isArray(car.photos) || car.photos.length === 0) return;
        const prev = galleryIndexMap.get(id) || 0;
        const next = (prev + dir + car.photos.length) % car.photos.length;
        galleryIndexMap.set(id, next);
        render();
        return;
      }

      const img = e.target.closest("img[data-open-lightbox]");
      if (img) {
        const id = img.dataset.openLightbox;
        const car = getCars().find((c) => c.id === id);
        if (!car || !Array.isArray(car.photos) || car.photos.length === 0) return;
        lightboxState = { photos: car.photos, index: galleryIndexMap.get(id) || 0 };
        updateLightbox();
        els.lightboxModal.classList.remove("hidden");
      }
    });

    els.lightboxClose.addEventListener("click", () => {
      els.lightboxModal.classList.add("hidden");
    });

    els.lightboxPrev.addEventListener("click", () => {
      if (lightboxState.photos.length === 0) return;
      lightboxState.index = (lightboxState.index - 1 + lightboxState.photos.length) % lightboxState.photos.length;
      updateLightbox();
    });

    els.lightboxNext.addEventListener("click", () => {
      if (lightboxState.photos.length === 0) return;
      lightboxState.index = (lightboxState.index + 1) % lightboxState.photos.length;
      updateLightbox();
    });

    els.lightboxModal.addEventListener("click", (e) => {
      if (e.target === els.lightboxModal) {
        els.lightboxModal.classList.add("hidden");
      }
    });

    render();
  }

  function updateLightbox() {
    const total = lightboxState.photos.length;
    if (total === 0) return;
    els.lightboxImg.src = lightboxState.photos[lightboxState.index];
    els.lightboxCounter.textContent = `${lightboxState.index + 1} / ${total}`;
  }

  init();
})();
