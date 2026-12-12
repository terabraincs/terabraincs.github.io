const fs = require("node:fs");
const path = require("node:path");
const { fileURLToPath } = require("node:url");
const { gunzipSync } = require("node:zlib");

function relativeFile(root, file) {
  if (file instanceof URL) file = fileURLToPath(file);
  if (typeof file !== "string") return null;
  const relative = path.relative(root, path.resolve(file));
  if (relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) return null;
  return relative.split(path.sep).join("/");
}

function key(file) {
  return process.platform === "win32" ? file.toLowerCase() : file;
}

function createSoundFiles(projectRoot) {
  const root = path.join(projectRoot, "sound");
  const indexPath = path.join(root, ".d-asset-index.json.gz");
  const assetRoot = process.env.COUNTERSIDE_D_ASSET_ROOT ||
    (process.platform === "win32" ? "D:/CounterSidePages" : "");
  let files;
  let sources;
  let directories;

  function load() {
    if (files) return;
    files = new Map();
    directories = new Map();
    sources = [];
    if (!assetRoot || !fs.existsSync(indexPath)) return;
    const index = JSON.parse(gunzipSync(fs.readFileSync(indexPath)).toString("utf8"));
    if (index.version !== 1) throw new Error("Unsupported local sound index");
    sources = index.sources;
    for (const [relative, entry] of Object.entries(index.files)) {
      files.set(key(relative), entry);
      const parent = path.posix.dirname(relative);
      const entries = directories.get(key(parent)) ?? [];
      entries.push(path.posix.basename(relative));
      directories.set(key(parent), entries);
    }
  }

  function fromD(file) {
    const relative = relativeFile(root, file);
    if (!relative) return null;
    load();
    const entry = files.get(key(relative));
    if (!entry) return null;
    const [source, offset, size] = entry;
    const [name, containerSize, modified] = sources[source] ?? [];
    if (typeof name !== "string" || !Number.isSafeInteger(offset) || !Number.isSafeInteger(size) || offset < 0 || size < 0) return null;
    const physical = path.resolve(assetRoot, name);
    if (!relativeFile(path.resolve(assetRoot), physical)) return null;
    const stat = fs.statSync(physical, { throwIfNoEntry: false });
    if (!stat?.isFile() || stat.size !== containerSize || Math.trunc(stat.mtimeMs) !== modified ||
        offset + size > stat.size) return null;
    return { file: physical, offset, size, stat };
  }

  function find(file) {
    const stat = fs.statSync(file, { throwIfNoEntry: false });
    if (stat) return stat.isFile() ? { file, offset: 0, size: stat.size, stat } : null;
    return fromD(file);
  }

  function readRange({ file, offset, size }) {
    const fd = fs.openSync(file, "r");
    try {
      const bytes = Buffer.allocUnsafe(size);
      let read = 0;
      while (read < size) {
        const n = fs.readSync(fd, bytes, read, size - read, offset + read);
        if (!n) throw new Error(`Incomplete local audio read: ${file}`);
        read += n;
      }
      return bytes;
    } finally {
      fs.closeSync(fd);
    }
  }

  const filesystem = {
    ...fs,
    existsSync(file) {
      return fs.existsSync(file) || Boolean(fromD(file));
    },
    statSync(file, options) {
      const source = fs.existsSync(file) ? null : fromD(file);
      return source ? Object.assign(Object.create(Object.getPrototypeOf(source.stat)), source.stat, { size: source.size }) : fs.statSync(file, options);
    },
    readFileSync(file, options) {
      const source = fs.existsSync(file) ? null : fromD(file);
      if (!source) return fs.readFileSync(file, options);
      const bytes = readRange(source);
      const encoding = typeof options === "string" ? options : options?.encoding;
      return encoding && encoding !== "buffer" ? bytes.toString(encoding) : bytes;
    },
    copyFileSync(from, to, mode = 0) {
      const source = fs.existsSync(from) ? null : fromD(from);
      if (!source) return fs.copyFileSync(from, to, mode);
      fs.writeFileSync(to, readRange(source), { flag: mode & fs.constants.COPYFILE_EXCL ? "wx" : "w" });
    },
    readdirSync(directory, options) {
      const entries = fs.readdirSync(directory, options);
      const relative = relativeFile(root, directory);
      if (relative === null || options?.recursive) return entries;
      load();
      const virtual = directories.get(key(relative || ".")) ?? [];
      if (!virtual.length) return entries;
      const typed = Boolean(options?.withFileTypes);
      const parentPath = directory instanceof URL ? fileURLToPath(directory) : directory;
      const names = new Set(entries.map(entry => key(String(typed ? entry.name : entry))));
      for (const name of virtual) {
        if (names.has(key(name)) || !fromD(path.join(parentPath, name))) continue;
        entries.push(typed ? {
          name, parentPath, path: parentPath,
          isFile: () => true, isDirectory: () => false, isSymbolicLink: () => false,
        } : name);
      }
      return entries.sort((a, b) => {
        const left = key(String(typed ? a.name : a));
        const right = key(String(typed ? b.name : b));
        return left < right ? -1 : left > right ? 1 : 0;
      });
    },
  };
  return { find, filesystem };
}

module.exports = { createSoundFiles };
