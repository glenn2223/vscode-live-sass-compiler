import * as assert from "assert";
import * as vscode from "vscode";

suite("Extension Tests", function () {
    const ext = vscode.extensions.getExtension("glenn2223.live-sass");

    test("Is present", () => {
        assert.ok(ext);
    });

    test("Is active", () => {
        assert.ok(ext?.isActive);
    });

    test("All live sass commands registered", async () => {
        const expectedCommands = [
                "liveSass.command.watchMySass",
                "liveSass.command.donotWatchMySass",
                "liveSass.command.compileCurrentSass",
                "liveSass.command.oneTimeCompileSass",
                "liveSass.command.openOutputWindow",
                "liveSass.command.createIssue",
                "liveSass.command.debugInclusion",
                "liveSass.command.debugFileList",
                "liveSass.command.showOutputOn.trace",
                "liveSass.command.showOutputOn.debug",
                "liveSass.command.showOutputOn.information",
                "liveSass.command.showOutputOn.warning",
                "liveSass.command.showOutputOn.error",
                "liveSass.command.showOutputOn.none",
            ],
            actualCommands = await vscode.commands.getCommands(true);
        const foundLiveServerCommands = actualCommands.filter((value) => {
            return (
                expectedCommands.indexOf(value) >= 0 ||
                value.startsWith("liveSass.command.")
            );
        });

        assert.deepEqual(
            foundLiveServerCommands.sort(),
            expectedCommands.sort(),
        );
    });

    test("VS Code save generates files", async function () {
        this.timeout(25000);

        const workspaceFolder = vscode.workspace.workspaceFolders![0],
            expectedFiles = [
                vscode.Uri.file("css/sample.scss"),
                vscode.Uri.file("css/sample.css.map"),
                vscode.Uri.file("css/sample.css"),
            ].map((file) =>
                vscode.Uri.joinPath(
                    workspaceFolder.uri,
                    file.path,
                ).path.toLowerCase(),
            ),
            // Open the SCSS file specifically so saving it triggers SASS compilation
            doc = await vscode.window.showTextDocument(
                (await vscode.workspace.findFiles("css/*.scss"))[0],
            ),
            originalLine = doc.document.lineAt(2).text;

        // The extension compiles when the workspace's file watcher reports a
        // change, not on VS Code's save event. On macOS that watcher can start
        // after the workspace opens and miss a save made straight away. So
        // save until a watcher of our own, fed the same events as the
        // extension's, reports the change
        let changeSeen = false,
            saves = 0;
        const watcher = vscode.workspace.createFileSystemWatcher(
            new vscode.RelativePattern(workspaceFolder, "css/*.scss"),
            true,
            false,
            true,
        );
        watcher.onDidChange(() => (changeSeen = true));

        try {
            for (let attempt = 1; !changeSeen; attempt++) {
                assert.ok(attempt <= 5, "No file watcher reported the save");

                // Wait for the edit: saving a document that isn't dirty yet
                // writes nothing, so nothing would compile
                assert.ok(
                    await doc.edit((edit) => {
                        edit.insert(new vscode.Position(2, 1), " ");
                    }),
                    "Edit failed",
                );
                assert.ok(await doc.document.save(), "Save failed");
                saves++;

                const watchDeadline = Date.now() + 2000;
                while (!changeSeen && Date.now() < watchDeadline) {
                    await new Promise((resolve) => setTimeout(resolve, 100));
                }
            }
        } finally {
            watcher.dispose();
        }

        if (saves > 1) {
            console.log(`      The file watcher missed ${saves - 1} save(s)`);
        }

        // Poll until all expected files appear, with a deadline well before the mocha timeout
        const pollDeadline = Date.now() + 8000;
        let actualFiles: string[] = [];
        while (Date.now() < pollDeadline) {
            actualFiles = (await vscode.workspace.findFiles("css/**")).map(
                (file) => file.path.toLowerCase(),
            );
            if (expectedFiles.every((f) => actualFiles.includes(f))) {
                break;
            }
            await new Promise((resolve) => setTimeout(resolve, 200));
        }

        assert.deepEqual(actualFiles.sort(), expectedFiles.sort());

        // Revert change
        await doc.edit((edit) =>
            edit.replace(doc.document.lineAt(2).range, originalLine),
        );

        await doc.document.save();
    });
});
