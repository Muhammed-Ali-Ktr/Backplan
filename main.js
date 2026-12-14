const {
  app,
  BrowserWindow,
  ipcMain,
  dialog,
  nativeImage,
  protocol,
  net,
  shell,
} = require("electron");
const path = require("path");
const fs = require("fs/promises");
const fsSync = require("fs");
const { execFile } = require("child_process");
const { promisify } = require("util");
const { pathToFileURL } = require("url");
const { createHash, randomUUID } = require("crypto");

const execFileAsync = promisify(execFile);

protocol.registerSchemesAsPrivileged([
  {
    scheme: "bp",
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

const WALLPAPER_LAYOUTS = new Set(["fill", "fit", "stretch", "center", "tile"]);

const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".bmp", ".webp", ".gif"]);
const CATALOG_VERSION = 1;
const DEFAULT_SETTINGS = {
  theme: "dark",
  scale: "fill",
  animations: true,
  startWithWindows: false,
  defaultImportDir: "",
};

function storePaths() {
  const root = app.getPath("userData");
  return {
    root,
    libraryDir: path.join(root, "library"),
    thumbsDir: path.join(root, "thumbs"),
    dataFile: path.join(root, "library.json"),
    appliedDir: path.join(root, "wallpaper"),
  };
}

function runWindowsScript(name, args, timeout = 20000) {
  const directory = app.isPackaged ? process.resourcesPath : __dirname;
  return execFileAsync(
    "powershell.exe",
    ["-NoProfile", "-STA", "-ExecutionPolicy", "Bypass", "-File", path.join(directory, name), ...args],
    { windowsHide: true, timeout }
  );
}

function wallpaperCommand(args) {
  return runWindowsScript("set-wallpaper.ps1", args);
}

async function prepareEditorImage(imagePath) {
  const folder = await fs.mkdtemp(path.join(storePaths().root, "image-preview-"));
  const output = path.join(folder, "preview.jpg");
  try {
    await runWindowsScript("prepare-image.ps1", ["-SourcePath", imagePath, "-OutputPath", output], 45000);
    return await fs.readFile(output);
  } finally {
    await fs.rm(output, { force: true }).catch(console.warn);
    await fs.rmdir(folder).catch(console.warn);
  }
}

async function listMonitors() {
  const { stdout } = await wallpaperCommand(["-Action", "List"]);
  return JSON.parse(stdout).map((monitor) => ({
    id: monitor.Id,
    x: monitor.X,
    y: monitor.Y,
    width: monitor.Width,
    height: monitor.Height,
    primary: monitor.X === 0 && monitor.Y === 0,
  })).sort((a, b) => Number(b.primary) - Number(a.primary) || a.x - b.x || a.y - b.y);
}

function normalizeStore(raw) {
  const data = raw && typeof raw === "object" ? raw : {};
  return {
    items: Array.isArray(data.items) ? data.items : [],
    lastAppliedId: data.lastAppliedId || null,
    history: Array.isArray(data.history) ? data.history : [],
    appliedWallpapers: Array.isArray(data.appliedWallpapers) ? data.appliedWallpapers : [],
    catalogVersion: data.catalogVersion || 0,
    starterCatalogVersion: data.starterCatalogVersion || 0,
    settings: { ...DEFAULT_SETTINGS, ...(data.settings || {}) },
  };
}

async function ensureStore() {
  const { libraryDir, thumbsDir, dataFile } = storePaths();
  await fs.mkdir(libraryDir, { recursive: true });
  await fs.mkdir(thumbsDir, { recursive: true });
  const data = fsSync.existsSync(dataFile) ? await readStore() : normalizeStore(null);
  const localCatalogDir = path.join(__dirname, "assets", "catalog");
  if (fsSync.existsSync(path.join(localCatalogDir, "catalog.json"))) {
    if (data.catalogVersion < CATALOG_VERSION) await seedCatalog(data, localCatalogDir, "catalogVersion");
  } else if (!data.catalogVersion && !data.starterCatalogVersion) {
    await seedCatalog(data, path.join(__dirname, "assets", "starter"), "starterCatalogVersion");
  }
}

async function hashFile(file) {
  const hash = createHash("sha256");
  for await (const chunk of fsSync.createReadStream(file)) hash.update(chunk);
  return hash.digest("hex");
}

async function seedCatalog(data, catalogDir, versionKey) {
  const entries = JSON.parse(await fs.readFile(path.join(catalogDir, "catalog.json"), "utf8"));
  const sizes = new Set(entries.flatMap((entry) => [entry.bytes, entry.sourceBytes]));
  const existingByHash = new Map();
  for (const item of data.items) {
    if (!fsSync.existsSync(item.path)) continue;
    const { size } = await fs.stat(item.path);
    if (!sizes.has(size)) continue;
    const hash = await hashFile(item.path);
    if (!existingByHash.has(hash)) existingByHash.set(hash, item);
  }
  const { libraryDir, thumbsDir } = storePaths();
  const added = [];
  const createdPaths = [];
  const addedAt = Date.now();
  try {
    for (const [index, entry] of entries.entries()) {
      const match = existingByHash.get(entry.sourceHash) || existingByHash.get(entry.hash);
      if (match) {
        match.name = path.basename(entry.file);
        match.category = entry.category;
        continue;
      }
      const name = path.basename(entry.file);
      const id = uniqueName(name);
      const imagePath = path.join(libraryDir, id);
      const thumbPath = path.join(thumbsDir, `${id}.jpg`);
      createdPaths.push(imagePath, thumbPath);
      await fs.copyFile(path.join(catalogDir, entry.file), imagePath);
      await fs.copyFile(path.join(catalogDir, entry.thumb), thumbPath);
      added.push({
        id, name, path: imagePath, thumbPath, addedAt: addedAt - index,
        favorite: false, category: entry.category, width: entry.width, height: entry.height,
        size: entry.bytes, format: path.extname(name).slice(1),
      });
    }
    data.items.unshift(...added);
    data[versionKey] = CATALOG_VERSION;
    await writeStore(data);
  } catch (error) {
    await Promise.allSettled(createdPaths.map((file) => fs.rm(file, { force: true })));
    throw error;
  }
}

async function readStore() {
  const raw = JSON.parse(await fs.readFile(storePaths().dataFile, "utf8"));
  return normalizeStore(raw);
}

async function writeStore(data) {
  const { dataFile } = storePaths();
  const pending = `${dataFile}.tmp`;
  try {
    await fs.writeFile(pending, JSON.stringify(normalizeStore(data), null, 2));
    await fs.rename(pending, dataFile);
  } finally {
    await fs.rm(pending, { force: true });
  }
}

function uniqueName(original) {
  const ext = path.extname(original).toLowerCase() || ".jpg";
  const base =
    path
      .basename(original, path.extname(original))
      .replace(/[^\w\-ığüşöçİĞÜŞÖÇ ]+/gi, "")
      .trim()
      .slice(0, 60) || "gorsel";
  return `${randomUUID()}-${base}${ext}`;
}

async function buildThumb(srcPath, destPath) {
  let img = nativeImage.createFromPath(srcPath);
  let dimensions;
  if (img.isEmpty()) {
    dimensions = await readImageDimensions(srcPath);
    img = await nativeImage.createThumbnailFromPath(srcPath, { width: 720, height: 720 });
  }
  if (img.isEmpty()) throw new Error("Görsel okunamadı");
  const { width, height } = img.getSize();
  const ratio = Math.min(1, 720 / Math.max(width, height));
  const resized = img.resize({ width: Math.max(1, Math.round(width * ratio)), quality: "better" });
  await fs.writeFile(destPath, resized.toJPEG(82));
  return dimensions || { width, height };
}

async function readImageDimensions(file) {
  const handle = await fs.open(file);
  const header = Buffer.alloc(40);
  try {
    await handle.read(header);
  } finally {
    await handle.close();
  }
  const tag = header.toString("ascii", 0, 4);
  if (tag.startsWith("GIF")) return { width: header.readUInt16LE(6), height: header.readUInt16LE(8) };
  if (tag.startsWith("BM")) {
    return header.readUInt32LE(14) === 12
      ? { width: header.readUInt16LE(18), height: header.readUInt16LE(20) }
      : { width: header.readInt32LE(18), height: Math.abs(header.readInt32LE(22)) };
  }
  if (tag === "RIFF" && header.toString("ascii", 8, 12) === "WEBP") {
    const chunk = header.toString("ascii", 12, 16);
    if (chunk === "VP8X") return { width: 1 + header.readUIntLE(24, 3), height: 1 + header.readUIntLE(27, 3) };
    if (chunk === "VP8L") {
      const bits = header.readUInt32LE(21);
      return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >>> 14) & 0x3fff) };
    }
    if (chunk === "VP8 ") return { width: header.readUInt16LE(26) & 0x3fff, height: header.readUInt16LE(28) & 0x3fff };
  }
  return undefined;
}

async function enrichItem(item) {
  const { thumbsDir } = storePaths();
  if (!item.thumbPath) {
    item.thumbPath = path.join(thumbsDir, `${item.id}.jpg`);
  }
  let changed = false;
  if (!fsSync.existsSync(item.thumbPath) && fsSync.existsSync(item.path)) {
    try {
      const size = await buildThumb(item.path, item.thumbPath);
      item.width = item.width || size.width;
      item.height = item.height || size.height;
      changed = true;
    } catch {
      // A legacy original is still available even if its preview cannot be rebuilt.
    }
  }
  if ((!item.size || !item.width) && fsSync.existsSync(item.path)) {
    try {
      const stat = await fs.stat(item.path);
      item.size = stat.size;
      if (!item.width) {
        const dim = await readImageDimensions(item.path) || nativeImage.createFromPath(item.path).getSize();
        if (dim.width && dim.height) {
          item.width = dim.width;
          item.height = dim.height;
        }
      }
      item.format = item.format || path.extname(item.path).slice(1).toLowerCase();
      if (item.favorite == null) item.favorite = false;
      changed = true;
    } catch {
      /* ignore */
    }
  }
  return changed;
}

async function publicStore() {
  const data = await readStore();
  let changed = false;
  const existing = [];
  for (const item of data.items) {
    if (!fsSync.existsSync(item.path)) continue;
    if (await enrichItem(item)) changed = true;
    existing.push(item);
  }
  if (existing.length !== data.items.length) {
    data.items = existing;
    changed = true;
  }
  if (changed) await writeStore(data);
  return data;
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 790,
    minWidth: 620,
    minHeight: 505,
    backgroundColor: "#0c0d13",
    title: "Backplan",
    icon: path.join(__dirname, "assets", "icon.ico"),
    autoHideMenuBar: true,
    show: false,
    titleBarStyle: "hidden",
    titleBarOverlay: {
      color: "#0c0d13",
      symbolColor: "#d9d6ff",
      height: 32,
    },
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.once("ready-to-show", () => win.show());
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (event) => event.preventDefault());
  win.loadFile(path.join(__dirname, "renderer", "index.html"));
}

let storeQueue = Promise.resolve();

function withStore(work) {
  const result = storeQueue.then(work);
  storeQueue = result.catch(() => {});
  return result;
}

function handleStore(channel, handler) {
  ipcMain.handle(channel, (...args) => withStore(() => handler(...args)));
}

ipcMain.handle("store:get", () => withStore(publicStore));

ipcMain.handle("library:import", async (event, filePaths) => {
  const data = await withStore(publicStore);
  let paths = filePaths;
  if (!paths || paths.length === 0) {
    const result = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), {
      title: "Arka plan görselleri seç",
      defaultPath: data.settings.defaultImportDir || undefined,
      properties: ["openFile", "multiSelections"],
      filters: [{ name: "Görseller", extensions: ["jpg", "jpeg", "png", "bmp", "webp", "gif"] }],
    });
    if (result.canceled) return { canceled: true };
    paths = result.filePaths;
  }
  return withStore(() => importFiles(paths));
});

ipcMain.handle("library:importFolder", async (event) => {
  const data = await withStore(publicStore);
  const result = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), {
    title: "Klasör seç",
    defaultPath: data.settings.defaultImportDir || undefined,
    properties: ["openDirectory"],
  });
  if (result.canceled || !result.filePaths[0]) return { canceled: true };
  const dir = result.filePaths[0];
  const names = await fs.readdir(dir, { withFileTypes: true });
  const files = names
    .filter((entry) => entry.isFile() && IMAGE_EXTS.has(path.extname(entry.name).toLowerCase()))
    .map((entry) => path.join(dir, entry.name));
  return withStore(() => importFiles(files));
});

async function importFiles(files) {
  const data = await publicStore();
  const added = [];
  let failed = 0;
  const { libraryDir, thumbsDir } = storePaths();
  for (const src of files) {
    const ext = path.extname(src).toLowerCase();
    if (!IMAGE_EXTS.has(ext)) {
      failed++;
      continue;
    }
    const destName = uniqueName(src);
    const dest = path.join(libraryDir, destName);
    const thumbPath = path.join(thumbsDir, `${destName}.jpg`);
    let dim;
    let stat;
    try {
      await fs.copyFile(src, dest);
      dim = await buildThumb(dest, thumbPath);
      stat = await fs.stat(dest);
    } catch {
      await Promise.allSettled([fs.rm(dest, { force: true }), fs.rm(thumbPath, { force: true })]);
      failed++;
      continue;
    }
    const item = {
      id: destName,
      name: path.basename(src),
      path: dest,
      thumbPath,
      addedAt: Date.now(),
      favorite: false,
      width: dim.width,
      height: dim.height,
      size: stat.size,
      format: ext.slice(1),
    };
    data.items.unshift(item);
    added.push(item);
  }
  try {
    if (added.length) await writeStore(data);
  } catch (error) {
    await Promise.allSettled(added.flatMap((item) => [fs.rm(item.path), fs.rm(item.thumbPath)]));
    throw error;
  }
  return { added, failed, store: data };
}

handleStore("library:delete", async (_event, id) => {
  const data = await publicStore();
  const item = data.items.find((i) => i.id === id);
  if (!item) return data;
  await fs.rm(item.path, { force: true });
  data.items = data.items.filter((i) => i.id !== id);
  data.history = data.history.filter((h) => h.id !== id);
  if (data.lastAppliedId === id) data.lastAppliedId = null;
  await writeStore(data);
  if (item.thumbPath) await fs.rm(item.thumbPath, { force: true }).catch(console.warn);
  return data;
});

handleStore("library:toggleFavorite", async (_event, id) => {
  const data = await publicStore();
  const item = data.items.find((i) => i.id === id);
  if (item) item.favorite = !item.favorite;
  await writeStore(data);
  return data;
});

handleStore("library:reveal", async (_event, id) => {
  const data = await publicStore();
  const item = data.items.find((i) => i.id === id);
  if (item) shell.showItemInFolder(item.path);
  return true;
});

let monitorList = [];

ipcMain.handle("wallpaper:monitors", async () => {
  monitorList = await listMonitors();
  return monitorList;
});

handleStore("wallpaper:set", async (_event, { id, monitorId, layout, crop, bytes }) => {
  const target = monitorList.find((monitor) => monitor.id === monitorId);
  if (!target) throw new Error("Hedef monitör bulunamadı.");
  const data = await publicStore();
  const item = data.items.find((i) => i.id === id);
  if (!item || !fsSync.existsSync(item.path)) {
    throw new Error("Görsel bulunamadı");
  }
  if (!WALLPAPER_LAYOUTS.has(layout) || !(bytes instanceof ArrayBuffer) ||
      bytes.byteLength > 48 * 1024 * 1024) throw new Error("Geçersiz duvar kâğıdı verisi.");
  const image = Buffer.from(bytes);
  if (image[0] !== 0xff || image[1] !== 0xd8) throw new Error("Geçersiz duvar kâğıdı dosyası.");
  const { width, height } = nativeImage.createFromBuffer(image).getSize();
  if (width !== target.width || height !== target.height) {
    throw new Error("Hazırlanan görsel monitörün çözünürlüğüne uymuyor.");
  }
  const framing = layout === "fill" && crop &&
    [crop.x, crop.y, crop.zoom].every(Number.isFinite) ?
    { x: Math.max(0, Math.min(1, crop.x)), y: Math.max(0, Math.min(1, crop.y)),
      zoom: Math.max(1, Math.min(3, crop.zoom)) } : null;
  const { appliedDir } = storePaths();
  await fs.mkdir(appliedDir, { recursive: true });
  const appliedPath = path.join(appliedDir, `${randomUUID()}.jpg`);
  try {
    await fs.writeFile(appliedPath, image);
    await wallpaperCommand([
      "-Action", "Apply", "-ImagePath", appliedPath, "-MonitorId", target.id,
      "-Width", String(width), "-Height", String(height),
    ]);
  } catch (error) {
    await fs.rm(appliedPath, { force: true }).catch(console.warn);
    if (error.stderr?.includes("BACKPLAN_MONITOR_DISCONNECTED")) {
      throw new Error("Seçilen monitörün bağlantısı kesildi. Ekranı yeniden seçin.");
    }
    if (error.stderr?.includes("BACKPLAN_MONITOR_RESIZED")) {
      throw new Error("Monitörün çözünürlüğü değişti. Pencereyi kapatıp yeniden deneyin.");
    }
    if (error.stderr?.includes("BACKPLAN_WALLPAPER_SPAN")) {
      throw new Error("Windows şu anda tek görseli tüm ekranlara yayıyor. Ayrı duvar kâğıtları için Windows yerleşimini Yay yerine Doldur olarak seçin.");
    }
    throw error;
  }
  data.lastAppliedId = id;
  const previous = data.appliedWallpapers.find((entry) => entry.monitorId === target.id);
  data.appliedWallpapers = [
    { monitorId: target.id, file: path.basename(appliedPath), id, layout, crop: framing },
    ...data.appliedWallpapers.filter((entry) => entry.monitorId !== target.id),
  ];
  const monitorLabel = target.primary ? "Ana monitör" : `${target.width}×${target.height} monitör`;
  data.history = [
    { id, appliedAt: Date.now(), monitorId: target.id, monitorLabel },
    ...data.history.filter((entry) => entry.id !== id || entry.monitorId !== target.id),
  ].slice(0, 80);
  await writeStore(data);
  if (previous && /^[a-f0-9-]+\.(png|jpe?g|bmp)$/i.test(previous.file)) {
    await fs.rm(path.join(appliedDir, previous.file), { force: true }).catch(console.warn);
  }
  return data;
});

function configureLogin(enabled) {
  if (!app.isPackaged || process.platform !== "win32") return;
  const executable = process.env.PORTABLE_EXECUTABLE_FILE || process.execPath;
  app.setLoginItemSettings({ openAtLogin: enabled, path: executable });
}

handleStore("settings:update", async (_event, patch) => {
  const data = await publicStore();
  data.settings = { ...data.settings, ...patch };
  if ("startWithWindows" in patch) configureLogin(Boolean(data.settings.startWithWindows));
  await writeStore(data);
  return data;
});

ipcMain.handle("settings:pickFolder", async (event) => {
  const data = await withStore(publicStore);
  const result = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), {
    title: "Varsayılan klasör",
    defaultPath: data.settings.defaultImportDir || undefined,
    properties: ["openDirectory"],
  });
  if (result.canceled || !result.filePaths[0]) return null;
  return withStore(async () => {
    const latest = await publicStore();
    latest.settings.defaultImportDir = result.filePaths[0];
    await writeStore(latest);
    return latest;
  });
});

ipcMain.handle("app:info", () => ({
  version: app.getVersion(),
  name: "Backplan",
  userData: app.getPath("userData"),
}));

if (!app.requestSingleInstanceLock()) app.quit();
else app.whenReady().then(async () => {
  app.setAppUserModelId("com.backplan.desktop");
  protocol.handle("bp", async (request) => {
    const url = new URL(request.url);
    const kind = url.hostname;
    const id = url.searchParams.get("id");
    if (!id || !["file", "thumb", "editor"].includes(kind)) return new Response("missing id", { status: 400 });
    const data = await readStore();
    const item = data.items.find((i) => i.id === id);
    if (!item) return new Response("not found", { status: 404 });
    const file = kind === "thumb" && item.thumbPath && fsSync.existsSync(item.thumbPath) ? item.thumbPath : item.path;
    if (!file || !fsSync.existsSync(file)) return new Response("missing file", { status: 404 });
    if (kind === "editor") {
      const headers = { "Access-Control-Allow-Origin": "*", "Content-Type": "image/jpeg" };
      try {
        return new Response(await prepareEditorImage(file), { headers });
      } catch (error) {
        console.warn("Wallpaper preview conversion failed:", error.code || error.name);
        return new Response(null, { status: 422, headers });
      }
    }
    const response = await net.fetch(pathToFileURL(file).href);
    const headers = new Headers(response.headers);
    headers.set("Access-Control-Allow-Origin", "*");
    return new Response(response.body, { status: response.status, headers });
  });

  await ensureStore();
  createWindow();
  app.on("second-instance", () => {
    const [win] = BrowserWindow.getAllWindows();
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
}).catch((error) => {
  dialog.showErrorBox("Backplan", `Kütüphane açılamadı.\n${error.message}`);
  app.quit();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
