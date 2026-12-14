const state = {
  store: { items: [], lastAppliedId: null, history: [], settings: {} },
  page: "home",
  bannerIndex: 0,
  modalId: null,
  showAll: false,
  orientation: "landscape",
  wallpaperRequest: null,
};

const icons = {
  home: '<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/>',
  heart: '<path d="M20.8 8.3c0 4.1-8.8 9.9-8.8 9.9S3.2 12.4 3.2 8.3c0-4.3 5.6-5.8 8.8-1.7 3.2-4.1 8.8-2.6 8.8 1.7Z"/>',
  history: '<path d="M3 12a9 9 0 1 1 2.6 6.4M3 7v5h5m4-5v5l3 2"/>',
  settings: '<path d="m10 3-.6 2.3-1.5.9-2.3-.7-2 3.5 1.7 1.6v1.8l-1.7 1.6 2 3.5 2.3-.7 1.5.9L10 20h4l.6-2.3 1.5-.9 2.3.7 2-3.5-1.7-1.6v-1.8l1.7-1.6-2-3.5-2.3.7-1.5-.9L14 3Z"/><circle cx="12" cy="11.5" r="2.6"/>',
  palette: '<path d="M12 3a9 9 0 0 0 0 18h1a2 2 0 0 0 1.5-3.3 1.5 1.5 0 0 1 1.2-2.5H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3Z"/><path stroke-width="3" d="M7.5 10h.1M12 7h.1m4.3 3h.1m-9 5h.1"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.4"/><path d="m16 16 4 4"/>',
  filter: '<path d="M3 5h18l-7 8v6l-4 2v-8Z"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  play: '<path fill="currentColor" d="m6 4 14 8-14 8z"/>',
  grid: '<path fill="currentColor" stroke="none" d="M2 2h9v9H2zm11 0h9v9h-9zM2 13h9v9H2zm11 0h9v9h-9z"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m4 17 5-5 4 4 3-4 5 5M8 8h.1"/>',
  apply: '<path d="M12 3v11m-4-4 4 4 4-4M4 15v4h16v-4"/>',
  more: '<path stroke-width="3" d="M5 12h.1m7 0h.1m7 0h.1"/>',
};

function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}

document.querySelectorAll("[data-icon]").forEach((element) => {
  element.innerHTML = icon(element.dataset.icon);
});

const els = {
  search: document.getElementById("search"),
  filterBtn: document.getElementById("filterBtn"),
  filterPanel: document.getElementById("filterPanel"),
  filterType: document.getElementById("filterType"),
  sortBy: document.getElementById("sortBy"),
  categoryFilter: document.getElementById("categoryFilter"),
  orientationFilters: document.getElementById("orientationFilters"),
  importBtn: document.getElementById("importBtn"),
  homeGrid: document.getElementById("homeGrid"),
  favGrid: document.getElementById("favGrid"),
  histGrid: document.getElementById("histGrid"),
  homeEmpty: document.getElementById("homeEmpty"),
  favEmpty: document.getElementById("favEmpty"),
  histEmpty: document.getElementById("histEmpty"),
  favCount: document.getElementById("favCount"),
  banner: document.getElementById("banner"),
  bannerIndex: document.getElementById("bannerIndex"),
  toast: document.getElementById("toast"),
  dropzone: document.getElementById("dropzone"),
  modal: document.getElementById("modal"),
  monitorDialog: document.getElementById("monitorDialog"),
  monitorForm: document.getElementById("monitorForm"),
  monitorStatus: document.getElementById("monitorStatus"),
  monitorOptions: document.getElementById("monitorOptions"),
  monitorApply: document.getElementById("monitorApply"),
  monitorCancel: document.getElementById("monitorCancel"),
  wallpaperEditor: document.getElementById("wallpaperEditor"),
  wallpaperPreview: document.getElementById("wallpaperPreview"),
  cropPanel: document.getElementById("cropPanel"),
  monitorPreview: document.getElementById("monitorPreview"),
  monitorPreviewResolution: document.getElementById("monitorPreviewResolution"),
  monitorLayout: document.getElementById("monitorLayout"),
  cropControls: document.getElementById("cropControls"),
  cropZoom: document.getElementById("cropZoom"),
  menu: document.getElementById("menu"),
  themeSelect: document.getElementById("themeSelect"),
  scaleSelect: document.getElementById("scaleSelect"),
  startWithWindows: document.getElementById("startWithWindows"),
  animationsToggle: document.getElementById("animationsToggle"),
  defaultFolderLabel: document.getElementById("defaultFolderLabel"),
};

function toast(message) {
  els.toast.textContent = message;
  els.toast.classList.remove("hidden");
  clearTimeout(els.toast._t);
  els.toast._t = setTimeout(() => els.toast.classList.add("hidden"), 2400);
}

function applyChrome() {
  const s = state.store.settings || {};
  document.documentElement.dataset.theme = s.theme || "dark";
  document.documentElement.classList.toggle("no-motion", s.animations === false);
  els.themeSelect.value = s.theme || "dark";
  els.scaleSelect.value = s.scale || "fill";
  els.startWithWindows.checked = Boolean(s.startWithWindows);
  els.animationsToggle.checked = s.animations !== false;
  els.defaultFolderLabel.textContent = s.defaultImportDir || "Seçilmedi";
}

function thumbUrl(id) {
  return `bp://thumb/?id=${encodeURIComponent(id)}`;
}

function fileUrl(id) {
  return `bp://file/?id=${encodeURIComponent(id)}`;
}

function needsSmallerPreview(item) {
  return Math.max(item.width || 0, item.height || 0) > 8192 || item.width * item.height > 40_000_000;
}

async function loadWallpaperImage(image, item) {
  const sources = [
    [`bp://editor/?id=${encodeURIComponent(item.id)}`, "Görsel, önizleme için hazırlandı. Orijinal dosya korunur."],
    [thumbUrl(item.id), "Orijinal görsel okunamadı. İşlemde kayıtlı önizleme kullanılır ve görüntü daha düşük çözünürlükte olabilir."],
  ];
  if (!needsSmallerPreview(item)) sources.unshift([fileUrl(item.id), ""]);
  for (const [url, note] of sources) {
    try {
      image.src = url;
      await image.decode();
      return note;
    } catch {
      // A different decoder or the existing thumbnail may still be usable.
    }
  }
  throw new Error("Image could not be decoded");
}

function formatSize(bytes) {
  if (!bytes) return "—";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function resText(item) {
  if (!item.width || !item.height) return "—";
  return `${item.width}×${item.height}`;
}

const orientationLabels = {
  landscape: "Yatay",
  portrait: "Dikey",
  square: "Kare",
  unknown: "Yönü bilinmeyenler",
};

function orientationOf(item) {
  if (!item.width || !item.height) return "unknown";
  if (item.width === item.height) return "square";
  return item.height > item.width ? "portrait" : "landscape";
}

function categoryOf(item) {
  return item.category || "İçe aktarılanlar";
}

function renderCategories(items) {
  const selected = els.categoryFilter.value;
  const categories = [...new Set(items.map(categoryOf))].sort((a, b) => a.localeCompare(b, "tr"));
  els.categoryFilter.replaceChildren(
    new Option("Tüm kategoriler", "all"),
    ...categories.map((category) => new Option(category, category)),
  );
  els.categoryFilter.value = categories.includes(selected) ? selected : "all";
}

function fillGroupedLibrary(items, groupBy, order) {
  els.homeGrid.classList.remove("grid");
  els.homeGrid.replaceChildren();
  els.homeEmpty.classList.toggle("hidden", items.length > 0);
  const groups = Object.groupBy(items, groupBy);
  for (const label of order || Object.keys(groups)) {
    const group = groups[label];
    if (!group) continue;
    const section = document.createElement("section");
    section.className = "collection-group";
    const heading = document.createElement("h4");
    heading.className = "collection-heading";
    heading.textContent = `${label} · ${group.length}`;
    const grid = document.createElement("div");
    grid.className = "grid";
    grid.append(...group.map((item) => cardEl(item)));
    section.append(heading, grid);
    els.homeGrid.appendChild(section);
  }
}

function visibleItems(source) {
  const q = els.search.value.trim().toLocaleLowerCase("tr");
  const type = els.filterType.value;
  let items = source.slice();
  if (q) items = items.filter((i) => i.name.toLocaleLowerCase("tr").includes(q));
  if (type === "favorites") items = items.filter((i) => i.favorite);
  if (type === "jpg") items = items.filter((i) => /jpe?g/i.test(i.format || i.name));
  if (["png", "webp", "bmp", "gif"].includes(type)) {
    items = items.filter((i) => (i.format || i.name.split(".").at(-1)).toLowerCase() === type);
  }
  if (type === "hd") items = items.filter((i) => (i.width || 0) >= 1920 && (i.height || 0) >= 1080);
  const sort = els.sortBy.value;
  items.sort((a, b) => {
    if (sort === "oldest") return a.addedAt - b.addedAt;
    if (sort === "name") return a.name.localeCompare(b.name, "tr");
    if (sort === "resolution") return (b.width || 0) * (b.height || 0) - (a.width || 0) * (a.height || 0);
    return (b.appliedAt || b.addedAt) - (a.appliedAt || a.addedAt);
  });
  return items;
}

function cardEl(item, extra) {
  const card = document.createElement("article");
  card.className = "card";
  const thumb = document.createElement("div");
  thumb.className = "thumb";
  const preview = document.createElement("button");
  preview.type = "button";
  preview.className = "preview";
  preview.setAttribute("aria-label", `${item.name} önizle`);
  const image = document.createElement("img");
  image.src = thumbUrl(item.id);
  image.loading = "lazy";
  image.decoding = "async";
  image.alt = "";
  preview.appendChild(image);
  preview.addEventListener("click", () => openModal(item.id));
  thumb.appendChild(preview);

  if (item.id === state.store.lastAppliedId) {
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = "Aktif";
    thumb.appendChild(badge);
  }

  const heart = document.createElement("button");
  heart.className = `heart${item.favorite ? " on" : ""}`;
  heart.type = "button";
  heart.innerHTML = icon("heart");
  heart.setAttribute("aria-pressed", String(Boolean(item.favorite)));
  heart.setAttribute("aria-label", item.favorite ? "Favoriden çıkar" : "Favorilere ekle");
  heart.addEventListener("click", async (e) => {
    e.stopPropagation();
    state.store = await window.backplan.toggleFavorite(item.id);
    render();
  });
  thumb.appendChild(heart);

  const body = document.createElement("div");
  body.className = "card-body";
  const title = document.createElement("h4");
  title.textContent = item.name;
  title.title = item.name;

  const row = document.createElement("div");
  row.className = "card-row";
  const res = document.createElement("span");
  res.className = "res";
  res.innerHTML = icon("image");
  res.append(resText(item));
  if (item.appliedAt) {
    res.title = [item.monitorLabel, new Date(item.appliedAt).toLocaleString("tr")].filter(Boolean).join(" · ");
  }

  const apply = document.createElement("button");
  apply.className = "btn primary sm";
  apply.type = "button";
  apply.innerHTML = icon("apply");
  apply.append("Uygula");
  apply.setAttribute("aria-label", extra?.applyLabel || "Masaüstü arka planı yap");
  apply.addEventListener("click", () => applyWallpaper(item.id));

  const more = document.createElement("button");
  more.className = "btn ghost icon";
  more.type = "button";
  more.innerHTML = icon("more");
  more.setAttribute("aria-label", "Görsel işlemleri");
  more.addEventListener("click", (e) => {
    e.stopPropagation();
    openMenu(e.currentTarget, item);
  });

  row.append(res, apply, more);
  body.append(title, row);
  card.append(thumb, body);
  return card;
}

function fillGrid(el, items, emptyEl, extra) {
  el.innerHTML = "";
  emptyEl.classList.toggle("hidden", items.length > 0);
  items.forEach((item) => el.appendChild(cardEl(item, extra)));
}

function bannerSlides() {
  return ["../assets/hero.jpg", ...state.store.items.slice(0, 4).map((item) => thumbUrl(item.id))];
}

function renderBanner() {
  const slides = bannerSlides();
  if (state.bannerIndex >= slides.length) state.bannerIndex = 0;
  els.banner.style.backgroundImage = `url("${slides[state.bannerIndex]}")`;
  els.bannerIndex.textContent = `${state.bannerIndex + 1} / ${slides.length}`;
  els.bannerIndex.parentElement.hidden = slides.length === 1;
}

function render() {
  applyChrome();
  const items = state.store.items || [];
  const favs = items.filter((i) => i.favorite);
  els.favCount.textContent = String(favs.length);
  renderCategories(items);
  const orientation = state.orientation;
  const category = els.categoryFilter.value;
  const results = visibleItems(items).filter((item) =>
    (orientation === "all" || orientationOf(item) === orientation) &&
    (category === "all" || categoryOf(item) === category));
  const searching = Boolean(els.search.value.trim()) || els.filterType.value !== "all";
  const filtered = searching || category !== "all";
  const fullLibrary = filtered || orientation !== "landscape" || state.showAll || els.sortBy.value !== "newest";
  document.getElementById("homeHeading").textContent = searching ? "Arama sonuçları" :
    !fullLibrary ? "Öne Çıkanlar" :
      orientation === "all" ? "Kütüphane" : `${orientationLabels[orientation]} duvar kâğıtları`;
  document.getElementById("seeAllBtn").hidden =
    filtered || orientation !== "landscape" || els.sortBy.value !== "newest" || results.length <= 6;
  document.getElementById("seeAllBtn").textContent = state.showAll ? "Öne çıkanlara dön" : "Tümünü Gör →";
  const noMatches = filtered || (items.length > 0 && orientation !== "all");
  document.getElementById("homeEmptyTitle").textContent = noMatches ? "Eşleşen duvar kâğıdı yok" : "Henüz duvar kâğıdı yok";
  els.homeEmpty.querySelector("p").hidden = noMatches;
  document.getElementById("emptyImport").hidden = noMatches;
  els.homeGrid.classList.toggle("portraits", orientation === "portrait");
  const grouped = fullLibrary && !searching && els.sortBy.value === "newest";
  if (grouped) {
    const groupBy = orientation === "all" ? (item) => orientationLabels[orientationOf(item)] : categoryOf;
    fillGroupedLibrary(results, groupBy, orientation === "all" ? Object.values(orientationLabels) : null);
  } else {
    els.homeGrid.classList.add("grid");
    fillGrid(els.homeGrid, fullLibrary ? results : results.slice(0, 6), els.homeEmpty);
  }
  fillGrid(els.favGrid, visibleItems(favs), els.favEmpty);
  const historyItems = (state.store.history || [])
    .map((h) => {
      const item = items.find((i) => i.id === h.id);
      return item && { ...item, appliedAt: h.appliedAt, monitorLabel: h.monitorLabel };
    })
    .filter(Boolean);
  fillGrid(els.histGrid, visibleItems(historyItems), els.histEmpty, { applyLabel: "Yeniden uygula" });
  renderBanner();
}

function showPage(page) {
  state.page = page;
  document.querySelector(".toolbar").hidden = page === "settings";
  els.filterPanel.classList.add("hidden");
  els.filterBtn.setAttribute("aria-expanded", "false");
  document.querySelector(".pages").scrollTop = 0;
  document.querySelectorAll(".nav-item").forEach((btn) => {
    const active = btn.dataset.page === page;
    btn.classList.toggle("active", active);
    if (active) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  });
  document.querySelectorAll(".page").forEach((p) => {
    p.classList.toggle("active", p.id === `page-${page}`);
  });
}

function monitorDescription(monitor) {
  const orientation = monitor.height > monitor.width ? "Dikey" : monitor.width > monitor.height ? "Yatay" : "Kare";
  const side = [monitor.x < 0 ? "Solda" : monitor.x > 0 ? "Sağda" : "",
    monitor.y < 0 ? "Üstte" : monitor.y > 0 ? "Altta" : ""].filter(Boolean).join(", ");
  return [orientation, `${monitor.width}×${monitor.height}`, side].filter(Boolean).join(" · ");
}

function renderMonitorChoices(monitors) {
  els.monitorOptions.replaceChildren(...monitors.map((monitor, index) => {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "monitor";
    input.value = monitor.id;
    input.required = true;
    const title = document.createElement("strong");
    title.textContent = monitor.primary ? "Ana monitör" : `Monitör ${index + 1}`;
    const description = document.createElement("small");
    description.textContent = monitorDescription(monitor);
    const details = document.createElement("span");
    details.append(title, description);
    label.append(input, details);
    return label;
  }));
  els.monitorOptions.hidden = false;
}

function selectWallpaperMonitor(request, monitor) {
  request.monitor = monitor;
  if (!request.drafts.has(monitor.id)) {
    const saved = state.store.appliedWallpapers?.find((entry) => entry.monitorId === monitor.id);
    request.drafts.set(monitor.id, {
      layout: saved?.layout || state.store.settings.scale || "fill",
      crop: { ...defaultCrop, ...(saved?.id === request.id ? saved.crop : null) },
    });
  }
  request.draft = request.drafts.get(monitor.id);
  els.monitorLayout.value = request.draft.layout;
  els.wallpaperEditor.hidden = false;
  els.monitorApply.hidden = false;
  paintWallpaperPreview();
}

function previewContext(canvas, sourceWidth, sourceHeight) {
  const ratio = Math.min(640 / sourceWidth, 270 / sourceHeight);
  const width = Math.max(1, Math.round(sourceWidth * ratio));
  const height = Math.max(1, Math.round(sourceHeight * ratio));
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const context = canvas.getContext("2d");
  context.setTransform(width / sourceWidth, 0, 0, height / sourceHeight, 0, 0);
  context.clearRect(0, 0, sourceWidth, sourceHeight);
  context.imageSmoothingQuality = "high";
  return context;
}

function paintWallpaperPreview() {
  const { monitor, image, draft } = state.wallpaperRequest;
  const cropping = draft.layout === "fill";
  els.cropPanel.hidden = !cropping;
  els.cropControls.hidden = !cropping;
  els.cropZoom.value = draft.crop.zoom;
  els.monitorPreviewResolution.textContent = `${monitor.width}×${monitor.height}`;
  const result = previewContext(els.monitorPreview, monitor.width, monitor.height);
  drawWallpaper(result, image, monitor, draft.layout, draft.crop);
  if (!cropping) return;

  const canvas = els.wallpaperPreview;
  const sourceWidth = image.naturalWidth;
  const sourceHeight = image.naturalHeight;
  canvas.tabIndex = 0;
  const context = previewContext(canvas, sourceWidth, sourceHeight);
  context.drawImage(image, 0, 0);
  const frame = cropRectangle(image, monitor, draft.crop);
  context.beginPath();
  context.rect(0, 0, sourceWidth, sourceHeight);
  context.rect(frame.x, frame.y, frame.width, frame.height);
  context.fillStyle = "#000a";
  context.fill("evenodd");
  context.strokeStyle = "#fff";
  context.lineWidth = 2 * sourceHeight / canvas.height;
  context.strokeRect(frame.x, frame.y, frame.width, frame.height);
}

function placeCropCenter(request, x, y) {
  const { image, monitor, draft } = request;
  const frame = cropRectangle(image, monitor, draft.crop);
  const marginX = frame.width / (2 * image.naturalWidth);
  const marginY = frame.height / (2 * image.naturalHeight);
  draft.crop.x = Math.max(marginX, Math.min(1 - marginX, x));
  draft.crop.y = Math.max(marginY, Math.min(1 - marginY, y));
  paintWallpaperPreview();
}

function cropPointerPosition(event) {
  const bounds = els.wallpaperPreview.getBoundingClientRect();
  return { x: (event.clientX - bounds.left) / bounds.width, y: (event.clientY - bounds.top) / bounds.height };
}

els.wallpaperPreview.addEventListener("pointerdown", (event) => {
  const request = state.wallpaperRequest;
  if (event.button !== 0 || request?.draft?.layout !== "fill" || els.monitorApply.disabled) return;
  const point = cropPointerPosition(event);
  const frame = cropRectangle(request.image, request.monitor, request.draft.crop);
  const x = point.x * request.image.naturalWidth;
  const y = point.y * request.image.naturalHeight;
  const inside = x >= frame.x && x <= frame.x + frame.width && y >= frame.y && y <= frame.y + frame.height;
  request.drag = {
    id: event.pointerId,
    x: inside ? (frame.x + frame.width / 2 - x) / request.image.naturalWidth : 0,
    y: inside ? (frame.y + frame.height / 2 - y) / request.image.naturalHeight : 0,
  };
  els.wallpaperPreview.setPointerCapture(event.pointerId);
  placeCropCenter(request, point.x + request.drag.x, point.y + request.drag.y);
});
els.wallpaperPreview.addEventListener("pointermove", (event) => {
  const request = state.wallpaperRequest;
  if (request?.drag?.id !== event.pointerId || els.monitorApply.disabled) return;
  const point = cropPointerPosition(event);
  placeCropCenter(request, point.x + request.drag.x, point.y + request.drag.y);
});
els.wallpaperPreview.addEventListener("lostpointercapture", () => {
  if (state.wallpaperRequest) state.wallpaperRequest.drag = null;
});
els.wallpaperPreview.addEventListener("keydown", (event) => {
  const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const direction = directions[event.key];
  const request = state.wallpaperRequest;
  if (!direction || request?.draft?.layout !== "fill" || els.monitorApply.disabled) return;
  event.preventDefault();
  const frame = cropRectangle(request.image, request.monitor, request.draft.crop);
  const step = event.shiftKey ? 0.08 : 0.02;
  placeCropCenter(request, (frame.x + frame.width / 2) / request.image.naturalWidth + direction[0] * step,
    (frame.y + frame.height / 2) / request.image.naturalHeight + direction[1] * step);
});

async function applyWallpaper(id) {
  if (els.monitorDialog.open) return;
  const item = state.store.items.find((entry) => entry.id === id);
  if (!item) return;
  const image = new Image();
  image.crossOrigin = "anonymous";
  const request = { id, image, drafts: new Map() };
  state.wallpaperRequest = request;
  els.monitorStatus.textContent = "Görsel ve bağlı monitörler hazırlanıyor…";
  els.monitorOptions.replaceChildren();
  els.monitorOptions.hidden = true;
  els.wallpaperEditor.hidden = true;
  els.monitorApply.hidden = true;
  els.monitorDialog.showModal();
  try {
    const [screens, decoded] = await Promise.allSettled([
      window.backplan.listMonitors(),
      loadWallpaperImage(image, item),
    ]);
    if (!els.monitorDialog.open || state.wallpaperRequest !== request) return;
    if (screens.status === "rejected") {
      els.monitorStatus.textContent = "Bağlı monitörler Windows’tan okunamadı. Ekran bağlantısını kontrol edip yeniden deneyin.";
      return;
    }
    const monitors = screens.value;
    if (decoded.status === "rejected") {
      els.monitorStatus.textContent = "Bu görsel açılamadı. Dosyayı başka bir görüntüleyicide kontrol edin veya yeniden içe aktarın.";
      return;
    }
    request.monitors = monitors;
    if (!monitors.length) {
      els.monitorStatus.textContent = "Windows bağlı bir monitör bildirmedi.";
    } else if (monitors.length === 1) {
      els.monitorStatus.textContent = [monitorDescription(monitors[0]), decoded.value].filter(Boolean).join(" · ");
      selectWallpaperMonitor(request, monitors[0]);
    } else {
      els.monitorStatus.textContent = ["Görselin uygulanacağı monitörü seçin.", decoded.value].filter(Boolean).join(" ");
      renderMonitorChoices(monitors);
      els.monitorOptions.querySelector("input").focus();
    }
  } catch {
    if (state.wallpaperRequest === request) {
      els.monitorStatus.textContent = "Duvar kâğıdı önizlemesi hazırlanamadı.";
    }
  }
}

async function applyToMonitor() {
  const { id, image, monitor, draft } = state.wallpaperRequest;
  els.monitorOptions.disabled = true;
  els.wallpaperEditor.disabled = true;
  els.monitorApply.disabled = true;
  els.monitorCancel.disabled = true;
  els.monitorStatus.textContent = "Duvar kâğıdı uygulanıyor…";
  try {
    const bytes = await renderWallpaperFile(image, monitor, draft);
    state.store = await window.backplan.setWallpaper({ id, monitorId: monitor.id, ...draft, bytes });
    els.monitorDialog.close();
    closeModal();
    render();
    toast("Seçilen monitörün duvar kâğıdı güncellendi");
  } catch (error) {
    els.monitorStatus.textContent = error.message.includes("bağlantısı kesildi")
      ? "Seçilen monitörün bağlantısı kesildi. Pencereyi kapatıp yeniden deneyin."
      : error.message.includes("Yay yerine") || error.message.includes("çözünürlüğü değişti")
        ? error.message.replace(/^.*?Error: /, "").replace(/^Error: /, "")
        : "Windows duvar kâğıdını uygulayamadı. Görseli ve monitör bağlantısını kontrol edin.";
  } finally {
    els.monitorOptions.disabled = false;
    els.wallpaperEditor.disabled = false;
    els.monitorApply.disabled = false;
    els.monitorCancel.disabled = false;
  }
}

els.monitorCancel.addEventListener("click", () => els.monitorDialog.close());
els.monitorDialog.addEventListener("cancel", (event) => {
  if (els.monitorCancel.disabled) event.preventDefault();
});
els.monitorDialog.addEventListener("close", () => {
  if (els.monitorDialog.open) return;
  state.wallpaperRequest = null;
  els.wallpaperPreview.width = els.wallpaperPreview.height = 0;
  els.monitorPreview.width = els.monitorPreview.height = 0;
});
els.monitorOptions.addEventListener("change", (event) => {
  const request = state.wallpaperRequest;
  const monitor = request?.monitors.find((entry) => entry.id === event.target.value);
  if (monitor) selectWallpaperMonitor(request, monitor);
});
els.monitorLayout.addEventListener("change", () => {
  state.wallpaperRequest.draft.layout = els.monitorLayout.value;
  paintWallpaperPreview();
});
els.cropZoom.addEventListener("input", () => {
  state.wallpaperRequest.draft.crop.zoom = Number(els.cropZoom.value);
  paintWallpaperPreview();
});
document.getElementById("cropReset").addEventListener("click", () => {
  state.wallpaperRequest.draft.crop = { ...defaultCrop };
  paintWallpaperPreview();
});
els.monitorForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (state.wallpaperRequest?.monitor && !els.monitorApply.disabled) applyToMonitor();
});

function openModal(id) {
  const item = state.store.items.find((i) => i.id === id);
  if (!item) return;
  state.modalId = id;
  document.getElementById("modalImg").src = needsSmallerPreview(item) ? thumbUrl(id) : fileUrl(id);
  document.getElementById("modalName").textContent = item.name;
  const metadata = [
    `Boyut: ${formatSize(item.size)}`,
    `Çözünürlük: ${resText(item)}`,
    `Format: ${(item.format || "—").toUpperCase()}`,
    orientationLabels[orientationOf(item)],
    categoryOf(item),
  ];
  document.getElementById("modalMeta").replaceChildren(...metadata.map((value) => {
    const entry = document.createElement("li");
    entry.textContent = value;
    return entry;
  }));
  document.getElementById("modalFav").textContent = item.favorite ? "Favoriden çıkar" : "Favorilere ekle";
  if (!els.modal.open) els.modal.showModal();
}

function closeModal() {
  if (els.modal.open) els.modal.close();
}

function openMenu(anchor, item) {
  const menu = els.menu;
  menu.innerHTML = "";
  const actions = [
    ["Önizle", () => openModal(item.id)],
    [item.favorite ? "Favoriden çıkar" : "Favorilere ekle", async () => {
      state.store = await window.backplan.toggleFavorite(item.id);
      render();
    }],
    ["Klasörde göster", () => window.backplan.reveal(item.id)],
    ["Kütüphaneden sil", () => removeItem(item.id)],
  ];
  for (const [label, fn] of actions) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = label;
    btn.addEventListener("click", async () => {
      menu.classList.add("hidden");
      await fn();
    });
    menu.appendChild(btn);
  }
  const r = anchor.getBoundingClientRect();
  menu.classList.remove("hidden");
  menu.style.top = `${r.bottom + menu.offsetHeight + 12 > innerHeight ? r.top - menu.offsetHeight - 6 : r.bottom + 6}px`;
  menu.style.left = `${Math.max(8, r.right - menu.offsetWidth)}px`;
  menu.firstElementChild.focus();
}

async function removeItem(id) {
  const item = state.store.items.find((i) => i.id === id);
  if (!item) return;
  if (!confirm(`"${item.name}" kütüphaneden silinsin mi? Orijinal dosyanız durur.`)) return;
  state.store = await window.backplan.remove(id);
  closeModal();
  toast("Görsel silindi");
  render();
}

async function doImport(paths) {
  const result = await window.backplan.import(paths);
  if (result.canceled) return;
  state.store = result.store;
  if (result.failed) toast(`${result.added.length} görsel eklendi, ${result.failed} dosya okunamadı veya desteklenmiyor.`);
  else if (result.added.length) toast(`${result.added.length} görsel eklendi`);
  render();
}

document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.setAttribute("aria-label", btn.querySelector(".nav-label").textContent);
  btn.addEventListener("click", () => showPage(btn.dataset.page));
});

els.importBtn.addEventListener("click", () => doImport());
document.getElementById("emptyImport").addEventListener("click", () => doImport());
document.getElementById("promoCard").addEventListener("click", () => doImport());
document.getElementById("exploreBtn").addEventListener("click", () => {
  if (!state.store.items.length) doImport();
  else document.getElementById("homeGrid").scrollIntoView({ behavior: document.documentElement.classList.contains("no-motion") ? "auto" : "smooth" });
});
document.getElementById("seeAllBtn").addEventListener("click", () => {
  state.showAll = !state.showAll;
  render();
});

els.filterBtn.addEventListener("click", () => {
  const closed = els.filterPanel.classList.toggle("hidden");
  els.filterBtn.setAttribute("aria-expanded", String(!closed));
});
els.search.addEventListener("input", render);
els.filterType.addEventListener("change", render);
els.sortBy.addEventListener("change", render);
els.categoryFilter.addEventListener("change", render);
els.orientationFilters.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-orientation]");
  if (!button) return;
  if (state.orientation !== button.dataset.orientation) state.showAll = false;
  state.orientation = button.dataset.orientation;
  for (const control of els.orientationFilters.querySelectorAll("button")) {
    control.setAttribute("aria-pressed", String(control === button));
  }
  render();
});

document.getElementById("bannerPrev").addEventListener("click", () => {
  const n = bannerSlides().length;
  state.bannerIndex = (state.bannerIndex + n - 1) % n;
  renderBanner();
});
document.getElementById("bannerNext").addEventListener("click", () => {
  const n = bannerSlides().length;
  state.bannerIndex = (state.bannerIndex + 1) % n;
  renderBanner();
});

document.getElementById("modalClose").addEventListener("click", closeModal);
els.modal.addEventListener("close", () => {
  state.modalId = null;
  document.getElementById("modalImg").removeAttribute("src");
});
els.modal.addEventListener("click", (e) => {
  if (e.target === els.modal) closeModal();
});
document.getElementById("modalApply").addEventListener("click", () => {
  if (state.modalId) applyWallpaper(state.modalId);
});
document.getElementById("modalFav").addEventListener("click", async () => {
  if (!state.modalId) return;
  state.store = await window.backplan.toggleFavorite(state.modalId);
  openModal(state.modalId);
  render();
});
document.getElementById("modalDelete").addEventListener("click", () => {
  if (state.modalId) removeItem(state.modalId);
});

document.addEventListener("click", (e) => {
  if (!els.menu.contains(e.target)) els.menu.classList.add("hidden");
  if (!els.filterPanel.contains(e.target) && !els.filterBtn.contains(e.target)) {
    els.filterPanel.classList.add("hidden");
    els.filterBtn.setAttribute("aria-expanded", "false");
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  els.menu.classList.add("hidden");
  els.filterPanel.classList.add("hidden");
  els.filterBtn.setAttribute("aria-expanded", "false");
});
window.addEventListener("unhandledrejection", (event) => {
  event.preventDefault();
  toast("İşlem tamamlanamadı. Dosya veya klasöre erişiminizi kontrol edin.");
  applyChrome();
});

els.themeSelect.addEventListener("change", async () => {
  state.store = await window.backplan.updateSettings({ theme: els.themeSelect.value });
  render();
});
els.scaleSelect.addEventListener("change", async () => {
  state.store = await window.backplan.updateSettings({ scale: els.scaleSelect.value });
  toast("Yerleşim kaydedildi");
});
els.startWithWindows.addEventListener("change", async () => {
  state.store = await window.backplan.updateSettings({ startWithWindows: els.startWithWindows.checked });
});
els.animationsToggle.addEventListener("change", async () => {
  state.store = await window.backplan.updateSettings({ animations: els.animationsToggle.checked });
  render();
});
document.getElementById("pickFolderBtn").addEventListener("click", async () => {
  const store = await window.backplan.pickFolder();
  if (!store) return;
  state.store = store;
  render();
  toast("Varsayılan klasör güncellendi");
});
document.getElementById("importFolderBtn").addEventListener("click", async () => {
  const result = await window.backplan.importFolder();
  state.store = result.store;
  if (result.canceled) return;
  if (result.failed) toast(`${result.added.length} görsel eklendi, ${result.failed} dosya okunamadı.`);
  else if (result.added.length) toast(`${result.added.length} görsel eklendi`);
  else toast("Klasörde uygun görsel yok");
  render();
});

let dragCount = 0;
window.addEventListener("dragenter", (e) => {
  e.preventDefault();
  dragCount += 1;
  els.dropzone.classList.remove("hidden");
});
window.addEventListener("dragleave", (e) => {
  e.preventDefault();
  dragCount = Math.max(0, dragCount - 1);
  if (!dragCount) els.dropzone.classList.add("hidden");
});
window.addEventListener("dragover", (e) => e.preventDefault());
window.addEventListener("drop", async (e) => {
  e.preventDefault();
  dragCount = 0;
  els.dropzone.classList.add("hidden");
  const files = [...e.dataTransfer.files].map((f) => window.backplan.pathForFile(f)).filter(Boolean);
  if (files.length) await doImport(files);
});

(async () => {
  const info = await window.backplan.appInfo();
  document.getElementById("appVersion").textContent = info.version;
  document.getElementById("aboutMeta").textContent = `Sürüm ${info.version} · Veriler: ${info.userData}`;
  state.store = await window.backplan.getStore();
  showPage("home");
  render();
})();
