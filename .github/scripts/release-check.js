// Decides, before anything is installed or built, which channel a publish run is for, and refuses a
// GitHub release that disagrees with the commit it names. The channel comes from the version alone:
// the Marketplace takes only major.minor.patch, so, as VS Code recommends, an odd minor is a
// pre-release (7.1.x) and an even minor a release (7.2.x). Which branch built it decides nothing; it
// is only checked.
//
// A release must:
//
// - be tagged `v` + the version in package.json, so a mistyped tag cannot publish a version nobody
//   tagged;
// - be marked as a pre-release exactly when its version is one;
// - name a commit on `next` when it is a pre-release, or on `master` when it is a release. A tag can
//   name any commit, including one on a branch nobody reviewed.
//
// A manual run is not a release: it only reports the channel, and the workflow does not publish it.
//
//   node .github/scripts/release-check.js   reads EVENT_NAME, TAG, RELEASE_PRERELEASE, GITHUB_SHA
//                                           and package.json; writes version= and channel= to
//                                           $GITHUB_OUTPUT when it is set; exits 1 with every
//                                           problem it found

const { execFileSync } = require("child_process");
const { appendFileSync, readFileSync } = require("fs");
const path = require("path");

/** The branch a release of each channel must be on. */
const BRANCHES = { "pre-release": "next", release: "master" };

/**
 * @param {string} version
 * @returns {"pre-release" | "release"}
 */
function channelOf(version) {
    const match = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(version);

    if (!match) {
        throw new Error(
            `package.json has version ${JSON.stringify(version)}, which the Marketplace does not take: it must be major.minor.patch.`,
        );
    }

    return Number(match[2]) % 2 === 1 ? "pre-release" : "release";
}

/**
 * Every way a GitHub release disagrees with the commit it names.
 *
 * @param {{
 *   version: string,
 *   tag: string,
 *   prerelease: string,
 *   onBranch: (branch: string) => boolean,
 * }} release `prerelease` is the release's flag as the workflow passes it, `true` or `false`;
 *   `onBranch` says whether the release's commit is on a branch
 * @returns {string[]} empty when the release may be published
 */
function releaseProblems({ version, tag, prerelease, onBranch }) {
    const channel = channelOf(version);
    const problems = [];

    if (tag !== `v${version}`) {
        problems.push(
            `The release is tagged ${JSON.stringify(tag)}, but package.json says v${version}.`,
        );
    }

    if (prerelease !== "true" && prerelease !== "false") {
        problems.push(
            `The release's pre-release flag is ${JSON.stringify(prerelease)}; it must be true or false.`,
        );
    } else if ((prerelease === "true") !== (channel === "pre-release")) {
        problems.push(
            `The release is ${prerelease === "true" ? "" : "not "}marked as a pre-release, but ${version} is a ${channel}` +
                ` (an odd minor is a pre-release, an even minor a release). Tick "Set as a pre-release" exactly when the minor is odd.`,
        );
    }

    if (!onBranch(BRANCHES[channel])) {
        problems.push(
            `A ${channel} is published from ${BRANCHES[channel]}, but the release's commit is not on it.`,
        );
    }

    return problems;
}

function main() {
    const root = path.join(__dirname, "..", "..");
    const { version } = JSON.parse(
        readFileSync(path.join(root, "package.json"), "utf8"),
    );
    const channel = channelOf(String(version));

    if (process.env.EVENT_NAME === "release") {
        const sha = process.env.GITHUB_SHA ?? "";
        const problems = releaseProblems({
            version: String(version),
            tag: process.env.TAG ?? "",
            prerelease: process.env.RELEASE_PRERELEASE ?? "",
            onBranch: (branch) => {
                try {
                    execFileSync(
                        "git",
                        [
                            "merge-base",
                            "--is-ancestor",
                            sha,
                            `origin/${branch}`,
                        ],
                        { cwd: root, stdio: "ignore" },
                    );
                    return true;
                } catch {
                    return false;
                }
            },
        });

        if (problems.length > 0) {
            for (const problem of problems) {
                console.error(problem);
            }
            console.error("Nothing was built or published.");
            process.exitCode = 1;
            return;
        }
    }

    console.log(`${version} is a ${channel}.`);

    if (process.env.GITHUB_OUTPUT) {
        appendFileSync(
            process.env.GITHUB_OUTPUT,
            `version=${version}\nchannel=${channel}\n`,
        );
    }
}

module.exports = { BRANCHES, channelOf, releaseProblems };

if (require.main === module) {
    try {
        main();
    } catch (error) {
        console.error(error instanceof Error ? error.message : error);
        process.exitCode = 1;
    }
}
