// Checks, in the publish job and before anything is published, that `dist/` holds exactly the VSIX
// files this commit packages and that each is what the commit says it is. vsce and ovsx publish
// whatever extension a file names inside it, and the credential they get is good for the whole
// publisher (Marketplace) or namespace (Open VSX), so a build that was tampered with could otherwise
// publish another extension, version, channel or platform under an allowed file name.
//
// What is expected comes from this job's own checkout of the commit (package.json) and the channel
// the build decided before it installed anything. For every file, the publisher, name and version in
// its package.json and in its extension.vsixmanifest, its pre-release flag and its target platform
// must match. Nothing is installed for this; it uses Node.js alone and reads the two entries it
// needs from each archive itself, refusing one that is not a plain ZIP (ZIP64, two entries with one
// name, an encrypted entry), so what it reads is what the registries read.
//
//   node .github/scripts/check-vsix.js <pre-release|release>   exits 1 with every problem it found

const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const { TARGETS, vsixName } = require("./package-vsix.js");

const ROOT = path.join(__dirname, "..", "..");
const VSIX_MANIFEST = "extension.vsixmanifest";
const PACKAGE_JSON = "extension/package.json";
const PRE_RELEASE = "Microsoft.VisualStudio.Code.PreRelease";
const MAX_ENTRY = 1024 * 1024;

/**
 * Reads the named entries of a ZIP archive through its central directory, after checking that the
 * directory is plain.
 *
 * @param {Buffer} zip
 * @param {string[]} names entry names, in lower case
 * @returns {Map<string, Buffer>} the entries found, by lower-case name
 */
function readEntries(zip, names) {
    const fail = (why) => new Error(`it is not a plain ZIP archive: ${why}`);
    let end = -1;

    for (
        let at = zip.length - 22;
        at >= Math.max(0, zip.length - 65557);
        at--
    ) {
        if (
            zip.readUInt32LE(at) === 0x06054b50 &&
            at + 22 + zip.readUInt16LE(at + 20) === zip.length
        ) {
            end = at;
            break;
        }
    }
    if (end < 0) {
        throw fail("no end of central directory");
    }

    const count = zip.readUInt16LE(end + 10);
    const size = zip.readUInt32LE(end + 12);
    const start = zip.readUInt32LE(end + 16);

    if (
        zip.readUInt16LE(end + 4) !== 0 ||
        zip.readUInt16LE(end + 6) !== 0 ||
        zip.readUInt16LE(end + 8) !== count ||
        count === 0xffff ||
        start === 0xffffffff ||
        start + size !== end
    ) {
        throw fail(
            "it spans disks, is ZIP64, or its directory is not where it says",
        );
    }

    const seen = new Set();
    const found = new Map();
    let at = start;

    for (let index = 0; index < count; index++) {
        if (at + 46 > end || zip.readUInt32LE(at) !== 0x02014b50) {
            throw fail("a directory entry is malformed");
        }

        const flags = zip.readUInt16LE(at + 8);
        const method = zip.readUInt16LE(at + 10);
        const crc = zip.readUInt32LE(at + 16);
        const compressed = zip.readUInt32LE(at + 20);
        const uncompressed = zip.readUInt32LE(at + 24);
        const nameLength = zip.readUInt16LE(at + 28);
        const next =
            at +
            46 +
            nameLength +
            zip.readUInt16LE(at + 30) +
            zip.readUInt16LE(at + 32);
        const local = zip.readUInt32LE(at + 42);
        const nameBytes = zip.subarray(at + 46, at + 46 + nameLength);
        const name = nameBytes.toString(flags & 0x800 ? "utf8" : "latin1");
        const key = name.toLowerCase();

        if (next > end) {
            throw fail("a directory entry runs past the directory");
        }
        if (name === "" || /[\\\0]/.test(name) || name.startsWith("/")) {
            throw fail(`it has an entry named ${JSON.stringify(name)}`);
        }
        if (seen.has(key)) {
            throw fail(`it has two entries named ${JSON.stringify(key)}`);
        }
        seen.add(key);

        if (names.includes(key)) {
            if (flags & 0x1) {
                throw fail(`${name} is encrypted`);
            }
            if (method !== 0 && method !== 8) {
                throw fail(`${name} is compressed in a way a VSIX is not`);
            }
            if (uncompressed > MAX_ENTRY) {
                throw fail(`${name} is larger than 1 MB`);
            }
            if (local + 30 > start || zip.readUInt32LE(local) !== 0x04034b50) {
                throw fail(
                    `${name} has no local header where the directory says`,
                );
            }

            const localNameLength = zip.readUInt16LE(local + 26);
            const data =
                local + 30 + localNameLength + zip.readUInt16LE(local + 28);

            if (
                !zip
                    .subarray(local + 30, local + 30 + localNameLength)
                    .equals(nameBytes)
            ) {
                throw fail(`${name} has another name in its local header`);
            }
            if (data + compressed > start) {
                throw fail(`${name} runs into the directory`);
            }

            const stored = zip.subarray(data, data + compressed);
            let content;

            try {
                content =
                    method === 0
                        ? Buffer.from(stored)
                        : zlib.inflateRawSync(stored, {
                              maxOutputLength: MAX_ENTRY + 1,
                          });
            } catch {
                throw fail(`${name} cannot be inflated`);
            }
            if (
                content.length !== uncompressed ||
                zlib.crc32(content) !== crc
            ) {
                throw fail(`${name} does not match its size or CRC`);
            }

            found.set(key, content);
        }

        at = next;
    }

    if (at !== end) {
        throw fail("its directory holds more than its entries");
    }

    return found;
}

/**
 * The identity in a VSIX manifest as vsce writes it: one Identity element, and nothing (a comment,
 * CDATA, a document type) another XML reader could read differently.
 *
 * @param {string} xml
 */
function readManifest(xml) {
    const fail = (why) => new Error(`its ${VSIX_MANIFEST} ${why}`);
    const declaration = '<?xml version="1.0" encoding="utf-8"?>';

    if (!xml.startsWith(declaration)) {
        throw fail("does not start with the declaration vsce writes");
    }
    if (/<!|<\?|\]\]>|\0/.test(xml.slice(declaration.length))) {
        throw fail("holds a comment, CDATA, a document type or an instruction");
    }

    const mentions = [...xml.matchAll(/<\s*\/?\s*(?:[\w.-]+:)?identity\b/gi)];
    const identity = /<Identity((?:\s+[\w:.-]+="[^"<>&]*")*)\s*\/>/.exec(xml);

    if (
        mentions.length !== 1 ||
        !identity ||
        identity.index !== mentions[0].index
    ) {
        throw fail("does not hold exactly one plain Identity element");
    }

    const attributes = new Map();

    for (const [, name, value] of identity[1].matchAll(
        /\s+([\w:.-]+)="([^"]*)"/g,
    )) {
        if (attributes.has(name)) {
            throw fail(`gives the Identity two ${name} attributes`);
        }
        attributes.set(name, value);
    }

    const flags = xml.split(PRE_RELEASE).length - 1;

    if (
        flags > 1 ||
        (flags === 1 &&
            !xml.includes(`<Property Id="${PRE_RELEASE}" Value="true" />`))
    ) {
        throw fail(`names ${PRE_RELEASE} other than as vsce writes it`);
    }

    return {
        publisher: attributes.get("Publisher"),
        id: attributes.get("Id"),
        version: attributes.get("Version"),
        target: attributes.get("TargetPlatform"),
        preRelease: flags === 1,
    };
}

/**
 * Every problem with the files in `dist/`, so one bad file stops the run before any is published.
 *
 * @param {{
 *   channel: string,
 *   manifest: { publisher: string, name: string, version: string },
 *   files: Map<string, Buffer>,
 * }} input `manifest` is the commit's package.json; `files` is every file in `dist/`, by name
 * @returns {string[]} empty when every file is what the commit packages
 */
function checkFiles({ channel, manifest, files }) {
    const problems = [];

    if (channel !== "pre-release" && channel !== "release") {
        return [`The build decided no channel (${JSON.stringify(channel)}).`];
    }

    const expected = new Map(
        [...TARGETS.map(([target]) => target), undefined].map((target) => [
            vsixName(manifest.name, manifest.version, target),
            target,
        ]),
    );

    for (const file of expected.keys()) {
        if (!files.has(file)) {
            problems.push(`The build did not make ${file}.`);
        }
    }

    for (const [file, archive] of files) {
        if (!expected.has(file)) {
            problems.push(`${file} is not a file this commit packages.`);
            continue;
        }

        let found;

        try {
            const entries = readEntries(archive, [VSIX_MANIFEST, PACKAGE_JSON]);
            const xml = entries.get(VSIX_MANIFEST);
            const json = entries.get(PACKAGE_JSON);

            if (!xml || !json) {
                throw new Error(
                    `it holds no ${xml ? PACKAGE_JSON : VSIX_MANIFEST}`,
                );
            }

            let pkg;

            try {
                pkg = JSON.parse(json.toString("utf8"));
            } catch {
                throw new Error(`its ${PACKAGE_JSON} is not JSON`);
            }

            found = { pkg, vsix: readManifest(xml.toString("utf8")) };
        } catch (error) {
            problems.push(`${file} could not be read: ${error.message}.`);
            continue;
        }

        const differences = [
            ["package.json publisher", found.pkg.publisher, manifest.publisher],
            ["package.json name", found.pkg.name, manifest.name],
            ["package.json version", found.pkg.version, manifest.version],
            ["manifest Publisher", found.vsix.publisher, manifest.publisher],
            ["manifest Id", found.vsix.id, manifest.name],
            ["manifest Version", found.vsix.version, manifest.version],
            ["manifest TargetPlatform", found.vsix.target, expected.get(file)],
            [
                "pre-release flag",
                found.vsix.preRelease,
                channel === "pre-release",
            ],
        ].filter(([, actual, wanted]) => actual !== wanted);

        for (const [what, actual, wanted] of differences) {
            problems.push(
                `${file} has ${what} ${JSON.stringify(actual)}, where this commit has ${JSON.stringify(wanted)}.`,
            );
        }
    }

    return problems;
}

function main() {
    const manifest = JSON.parse(
        fs.readFileSync(path.join(ROOT, "package.json"), "utf8"),
    );
    const dist = path.join(ROOT, "dist");
    const files = new Map();

    for (const name of fs.readdirSync(dist)) {
        const file = path.join(dist, name);

        // A link or folder is not a file the build makes: report it rather than follow it.
        files.set(
            name,
            fs.lstatSync(file).isFile()
                ? fs.readFileSync(file)
                : Buffer.alloc(0),
        );
    }

    const problems = checkFiles({ channel: process.argv[2], manifest, files });

    if (problems.length > 0) {
        for (const problem of problems) {
            console.error(problem);
        }
        console.error("Nothing was published.");
        process.exitCode = 1;
        return;
    }

    console.log(
        `Every VSIX (${files.size}) is what this commit packages, as a ${process.argv[2]}.`,
    );
}

module.exports = { checkFiles, readEntries, readManifest };

if (require.main === module) {
    main();
}
