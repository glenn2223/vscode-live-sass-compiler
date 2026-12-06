import * as assert from "assert";
import { FileWriter } from "./FileWriter";
import { mkdtempSync, rmSync, statSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

suite("FileWriter Tests", function () {
    // Not the folder the tests run from: that is the repository, which is packaged after the tests
    let folder: string;

    setup(() => {
        folder = mkdtempSync(join(tmpdir(), "live-sass-file-writer-"));
    });

    teardown(() => {
        rmSync(folder, { recursive: true, force: true });
    });

    test("Create file doesn't reject", async () => {
        await assert.doesNotReject(() =>
            FileWriter.writeToOneFile(
                join(folder, "doesntRejectFile.css"),
                ".test{display:flex}",
            ),
        );
    });

    test("File exists", async () => {
        await FileWriter.writeToOneFile(
            join(folder, "existsFile.css"),
            ".test{display:flex}",
        );

        assert.ok(statSync(join(folder, "existsFile.css")).isFile());
    });

    test("Can create directory", () => {
        FileWriter.MakeDirIfNotAvailable(join(folder, "createDir"));

        assert.ok(statSync(join(folder, "createDir")).isDirectory());
    });
});
