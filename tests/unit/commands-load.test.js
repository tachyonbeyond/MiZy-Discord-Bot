const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const COMMANDS_DIR = path.join(__dirname, "../../commands");

function collectCommandFiles() {
    return fs.readdirSync(COMMANDS_DIR, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .flatMap((folder) => fs.readdirSync(path.join(COMMANDS_DIR, folder.name))
            .filter((file) => file.endsWith(".js"))
            .map((file) => ({
                folder: folder.name,
                file,
                fullPath: path.join(COMMANDS_DIR, folder.name, file),
            })));
}

test("every command module loads with a valid builder and execute function", () => {
    const files = collectCommandFiles();
    assert.ok(files.length > 0, "no command files were found");

    const seen = new Map();

    for (const { folder, file, fullPath } of files) {
        const label = `${folder}/${file}`;
        const command = require(fullPath);

        assert.equal(typeof command.data, "object", `${label}: missing data`);
        assert.equal(typeof command.data.name, "string", `${label}: data.name must be a string`);
        assert.match(command.data.name, /^[a-z0-9_-]{1,32}$/, `${label}: invalid command name "${command.data.name}"`);
        assert.equal(typeof command.execute, "function", `${label}: execute must be a function`);

        let json;
        assert.doesNotThrow(() => {
            json = command.data.toJSON();
        }, `${label}: data.toJSON() threw`);
        assert.equal(typeof json.description, "string", `${label}: missing description`);

        assert.ok(
            !seen.has(command.data.name),
            `duplicate command name "${command.data.name}" in ${label} and ${seen.get(command.data.name)}`,
        );
        seen.set(command.data.name, label);
    }
});
