import * as path from "path";
import Mocha from "mocha";
import { glob } from "glob";

export function run(): Promise<void> {
    // Create the mocha test
    const mocha = new Mocha({
        ui: "tdd",
        color: true,
        // Tests drive a real VS Code: a settings change or a compile crosses
        // processes and the disk, which can take over Mocha's default of two
        // seconds on a busy CI runner
        timeout: 10000,
    });

    const testsRoot = path.resolve(__dirname, "..");

    return new Promise((c, e) => {
        glob("**/*.test.js", {
            cwd: testsRoot,
            ignore: ["**/node_modules/**"],
        })
            .then((files) => {
                // Add files to the test suite
                files.forEach((f) => mocha.addFile(path.resolve(testsRoot, f)));

                try {
                    // Run the mocha test
                    mocha.run((failures) => {
                        if (failures > 0) {
                            e(new Error(`${failures} tests failed.`));
                        } else {
                            c();
                        }
                    });
                } catch (err) {
                    e(err);
                }
            })
            .catch((err) => {
                return e(err);
            });
    });
}
