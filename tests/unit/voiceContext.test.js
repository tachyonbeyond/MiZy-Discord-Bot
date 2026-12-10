const { test } = require("node:test");
const assert = require("node:assert/strict");
const installVoiceContext = require("../../functions/Util/voiceContext");

function makeClient(queue = null) {
    const client = {
        distube: { getQueue: () => queue },
        lemoji: { error: "❌" },
    };

    installVoiceContext(client);
    return client;
}

function makeInteraction({ inGuild = true, voiceChannel = { id: "voice-1" }, meChannelId = null } = {}) {
    const replies = [];

    return {
        replies,
        inGuild: () => inGuild,
        member: { voice: { channel: voiceChannel } },
        guild: { members: { me: { voice: { channelId: meChannelId } } } },
        reply: async (payload) => {
            replies.push(payload);
        },
    };
}

test("rejects use outside a guild", () => {
    const client = makeClient();
    const interaction = makeInteraction({ inGuild: false });

    assert.equal(client.voiceContext(interaction, client), null);
    assert.match(interaction.replies[0].content, /only be used in a server/);
});

test("requires the member to be in a voice channel", () => {
    const client = makeClient();
    const interaction = makeInteraction({ voiceChannel: null });

    assert.equal(client.voiceContext(interaction, client), null);
    assert.match(interaction.replies[0].content, /must be in a voice channel/);
});

test("requires a queue by default", () => {
    const client = makeClient(null);
    const interaction = makeInteraction();

    assert.equal(client.voiceContext(interaction, client), null);
    assert.match(interaction.replies[0].content, /nothing playing/);
});

test("returns the voice channel when no queue is required", () => {
    const client = makeClient(null);
    const interaction = makeInteraction();

    const result = client.voiceContext(interaction, client, { requireQueue: false });

    assert.deepEqual(result, { queue: null, voiceChannel: { id: "voice-1" } });
    assert.equal(interaction.replies.length, 0);
});

test("rejects a different voice channel", () => {
    const client = makeClient({ id: "queue" });
    const interaction = makeInteraction({ meChannelId: "voice-2" });

    assert.equal(client.voiceContext(interaction, client), null);
    assert.match(interaction.replies[0].content, /not on the same voice channel/);
});

test("returns the queue and voice channel on success", () => {
    const queue = { id: "queue" };
    const client = makeClient(queue);
    const interaction = makeInteraction({ meChannelId: "voice-1" });

    assert.deepEqual(client.voiceContext(interaction, client), {
        queue,
        voiceChannel: { id: "voice-1" },
    });
    assert.equal(interaction.replies.length, 0);
});
