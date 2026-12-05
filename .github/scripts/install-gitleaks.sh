#!/usr/bin/env bash
# Installs gitleaks, which CI and Publish scan for secrets with, on a Linux x64 runner, and puts it on
# the PATH of the steps after this one. The release binary is used rather than gitleaks/gitleaks-action,
# which needs a licence key for a repository owned by an organisation. It is pinned by version and
# checked against the SHA-256 below before it is unpacked, so a substituted download is refused.
# Dependabot does not see this file: to update it, take both values from the release's
# `gitleaks_<version>_checksums.txt`.
set -euo pipefail

VERSION=8.30.1
SHA256=551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb

archive="gitleaks_${VERSION}_linux_x64.tar.gz"
folder="${RUNNER_TEMP:?RUNNER_TEMP is not set}/gitleaks"

mkdir -p "$folder"
curl --fail --silent --show-error --location --retry 3 --output "$folder/$archive" \
    "https://github.com/gitleaks/gitleaks/releases/download/v${VERSION}/${archive}"
echo "${SHA256}  ${folder}/${archive}" | sha256sum --check --strict
tar --extract --gzip --file "$folder/$archive" --directory "$folder" gitleaks
echo "$folder" >> "${GITHUB_PATH:?GITHUB_PATH is not set}"
"$folder/gitleaks" version
