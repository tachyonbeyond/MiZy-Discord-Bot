const { test } = require("node:test");
const assert = require("node:assert/strict");
const binaryencode = require("../../commands/tools/binaryencode");
const binarydecode = require("../../commands/tools/binarydecode");

async function run(command, input) {
    let reply;
    const interaction = {
        options: { getString: () => input },
        reply: async (payload) => {
            reply = payload;
        },
    };

    await command.execute(interaction, {});
    return reply;
}

function embedField(reply, index) {
    return reply.embeds[0].toJSON().fields[index].value;
}

test("binaryencode encodes ASCII to space-separated 8-bit groups", async () => {
    const reply = await run(binaryencode, "abc");
    assert.equal(embedField(reply, 1), "```01100001 01100010 01100011```");
});

test("binaryencode encodes multibyte UTF-8", async () => {
    const reply = await run(binaryencode, "é");
    assert.equal(embedField(reply, 1), "```11000011 10101001```");
});

test("binaryencode rejects empty input", async () => {
    const reply = await run(binaryencode, "");
    assert.match(reply.content, /couldn't encode/);
});

test("binarydecode decodes bytes back to text", async () => {
    const reply = await run(binarydecode, "01000001 01100010");
    assert.equal(embedField(reply, 1), "```Ab```");
});

test("binarydecode ignores non-binary characters", async () => {
    const reply = await run(binarydecode, "01000001-abc-01100010");
    assert.equal(embedField(reply, 1), "```Ab```");
});

test("binarydecode rejects input with no bits", async () => {
    const reply = await run(binarydecode, "not binary");
    assert.match(reply.content, /does not contain any 0s or 1s/);
});

test("binarydecode rejects a partial byte", async () => {
    const reply = await run(binarydecode, "0100000");
    assert.match(reply.content, /7 digits/);
    assert.match(reply.content, /not a whole number of bytes/);
});
