// Packages the extension into `dist/`: one VSIX per platform VS Code can target, each holding only
// that platform's native Sass compiler, and a universal VSIX for every other platform, which holds
// none and uses the pure JS `sass` package instead.
//
// Each platform's compiler is the `sass-embedded-*` package the lockfile pins, fetched at the
// lockfile's version and checked against the lockfile's SHA-512 before it is unpacked, so what is
// packaged is what the lockfile says, whatever the registry serves. Nothing it fetches is installed
// by npm, so no install script runs. The compilers `npm ci` installed for the machine this runs on
// are removed first, so no VSIX carries another platform's compiler.
//
// vsce runs `vscode:prepublish` (clean, lint, bundle) for every package, so every VSIX holds a
// bundle built for it, and its package.json is the commit's own.
//
//   node .github/scripts/package-vsix.js <pre-release|release>

const { execFileSync } = require("child_process");
const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");

const ROOT = path.join(__dirname, "..", "..");

/** VS Code's target, and the `sass-embedded-*` package that has its compiler. */
const TARGETS = [
    ["win32-x64", "win32-x64"],
    ["win32-arm64", "win32-arm64"],
    ["linux-x64", "linux-x64"],
    ["linux-arm64", "linux-arm64"],
    ["linux-armhf", "linux-arm"],
    ["alpine-x64", "linux-musl-x64"],
    ["alpine-arm64", "linux-musl-arm64"],
    ["darwin-x64", "darwin-x64"],
    ["darwin-arm64", "darwin-arm64"],
];

/**
 * The file vsce is asked to write for a target, or for the universal VSIX when there is none.
 *
 * @param {string} name
 * @param {string} version
 * @param {string} [target]
 */
function vsixName(name, version, target) {
    return target
        ? `${name}-${target}-${version}.vsix`
        : `${name}-${version}.vsix`;
}

/**
 * Lines that let the universal VSIX carry the pure JS compiler, which `.vscodeignore` leaves out of
 * the platform ones.
 */
function universalIgnoreLines() {
    return ["!node_modules/sass", "!node_modules/sass/**"];
}

function run(command, args) {
    execFileSync(command, args, { cwd: ROOT, stdio: "inherit" });
}

/** The platform compilers in node_modules, by folder name. */
function installedCompilers() {
    const modules = path.join(ROOT, "node_modules");

    return fs
        .readdirSync(modules)
        .filter((entry) => entry.startsWith("sass-embedded-"))
        .map((entry) => path.join(modules, entry));
}

/**
 * Fetches a package at the version the lockfile pins, refuses it unless it has the lockfile's hash,
 * and unpacks it into node_modules.
 */
function unpackPinned(lock, pkg, folder) {
    const entry = lock.packages[`node_modules/${pkg}`];

    if (!entry || !entry.version || !/^sha512-/.test(entry.integrity ?? "")) {
        throw new Error(
            `The lockfile pins no version and SHA-512 for ${pkg}; run npm install to record it.`,
        );
    }

    const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "sass-embedded-"));

    try {
        const [packed] = JSON.parse(
            execFileSync(
                "npm",
                [
                    "pack",
                    `${pkg}@${entry.version}`,
                    "--ignore-scripts",
                    "--json",
                    "--pack-destination",
                    temporary,
                ],
                { cwd: ROOT, encoding: "utf8" },
            ),
        );
        const archive = path.join(temporary, packed.filename);
        const integrity = `sha512-${crypto
            .createHash("sha512")
            .update(fs.readFileSync(archive))
            .digest("base64")}`;

        if (integrity !== entry.integrity) {
            throw new Error(
                `${pkg}@${entry.version} does not have the SHA-512 the lockfile records.`,
            );
        }

        fs.mkdirSync(folder, { recursive: true });
        run("tar", [
            "--extract",
            "--gzip",
            "--file",
            archive,
            "--directory",
            folder,
            "--strip-components",
            "1",
            "--no-same-owner",
        ]);
    } finally {
        fs.rmSync(temporary, { recursive: true, force: true });
    }
}

function main() {
    const channel = process.argv[2];

    if (channel !== "pre-release" && channel !== "release") {
        throw new Error("Usage: package-vsix.js <pre-release|release>");
    }

    const manifest = JSON.parse(
        fs.readFileSync(path.join(ROOT, "package.json"), "utf8"),
    );
    const lock = JSON.parse(
        fs.readFileSync(path.join(ROOT, "package-lock.json"), "utf8"),
    );
    const dist = path.join(ROOT, "dist");
    const vsce = (target, file) => [
        "--no-install",
        "vsce",
        "package",
        ...(target ? ["--target", target] : []),
        "--baseContentUrl",
        `https://github.com/glenn2223/vscode-live-sass-compiler/raw/v${manifest.version}/`,
        ...(channel === "pre-release" ? ["--pre-release"] : []),
        "--out",
        path.join(dist, file),
    ];

    fs.rmSync(dist, { recursive: true, force: true });
    fs.mkdirSync(dist);

    for (const folder of installedCompilers()) {
        fs.rmSync(folder, { recursive: true, force: true });
    }

    for (const [target, suffix] of TARGETS) {
        const pkg = `sass-embedded-${suffix}`;
        const folder = path.join(ROOT, "node_modules", pkg);

        console.log(`::group::${target}`);
        try {
            unpackPinned(lock, pkg, folder);
            run(
                "npx",
                vsce(target, vsixName(manifest.name, manifest.version, target)),
            );
        } finally {
            fs.rmSync(folder, { recursive: true, force: true });
        }
        console.log("::endgroup::");
    }

    const ignoreFile = path.join(ROOT, ".vscodeignore");
    const ignore = fs.readFileSync(ignoreFile, "utf8");

    console.log("::group::universal");
    try {
        fs.writeFileSync(
            ignoreFile,
            `${ignore.trimEnd()}\n${universalIgnoreLines().join("\n")}\n`,
        );
        run("npx", vsce(undefined, vsixName(manifest.name, manifest.version)));
    } finally {
        fs.writeFileSync(ignoreFile, ignore);
    }
    console.log("::endgroup::");
}

module.exports = { TARGETS, universalIgnoreLines, vsixName };

if (require.main === module) {
    try {
        main();
    } catch (error) {
        console.error(error instanceof Error ? error.message : error);
        process.exitCode = 1;
    }
}
