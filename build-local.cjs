const { existsSync } = require("node:fs");
const path = require("node:path");
const { build } = require("./package.json");

if (!existsSync(path.join(__dirname, "assets", "catalog", "catalog.json"))) {
  throw new Error("Kişisel koleksiyon bulunamadı. Herkese açık derleme için npm run dist kullanın.");
}

module.exports = {
  ...build,
  directories: { ...build.directories, output: "dist/local" },
  files: [...build.files, "assets/catalog/**/*"],
};
