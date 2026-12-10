const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const EVENTS_DIR = path.join(__dirname, "../../events");

function collectEventFiles() {
    return fs.readdirSync(EVENTS_DIR, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .flatMap((folder) => fs.readdirSync(path.join(EVENTS_DIR, folder.name))
            .filter((file) => file.endsWith(".js"))
            .map((file) => ({
                folder: folder.name,
                file,
                fullPath: path.join(EVENTS_DIR, folder.name, file),
            })));
}

test("every event module loads with a name and execute function", () => {
    const files = collectEventFiles();
    assert.ok(files.length > 0, "no event files were found");

    for (const { folder, file, fullPath } of files) {
        const label = `${folder}/${file}`;
        const event = require(fullPath);

        assert.equal(typeof event.name, "string", `${label}: name must be a string`);
        assert.ok(event.name.length > 0, `${label}: name must not be empty`);
        assert.equal(typeof event.execute, "function", `${label}: execute must be a function`);

        if ("once" in event) {
            assert.equal(typeof event.once, "boolean", `${label}: once must be a boolean`);
        }
    }
});
