const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Collection } = require("discord.js");
const { execute } = require("../../events/client/InteractionCreate");

function makeInteraction(commandName, userId = "user-1") {
    const replies = [];

    return {
        commandName,
        user: { id: userId },
        replied: false,
        deferred: false,
        replies,
        isChatInputCommand: () => true,
        reply: async (payload) => {
            replies.push(payload);
        },
        editReply: async (payload) => {
            replies.push(payload);
        },
    };
}

test("cooldown blocks repeat use until it expires", async (t) => {
    t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
    t.after(() => t.mock.timers.reset());

    let executions = 0;
    const command = {
        data: { name: "testcmd" },
        cooldown: 5,
        execute: async () => {
            executions += 1;
        },
    };
    const client = {
        commands: new Collection([["testcmd", command]]),
        cooldowns: new Collection(),
    };
    const interaction = makeInteraction("testcmd");

    await execute(interaction, client);
    assert.equal(executions, 1);
    assert.equal(interaction.replies.length, 0);

    await execute(interaction, client);
    assert.equal(executions, 1);
    assert.match(interaction.replies[0].content, /Please wait 5\.0 more second/);

    t.mock.timers.tick(5000);

    await execute(interaction, client);
    assert.equal(executions, 2);
});
