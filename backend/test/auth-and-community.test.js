const assert = require('node:assert/strict');
const test = require('node:test');
const jwt = require('jsonwebtoken');
const User = require('../src/models/User');
const BroadcastMessage = require('../src/models/BroadcastMessage');
const BroadcastChannel = require('../src/models/BroadcastChannel');
const requireAuth = require('../src/middleware/auth');
const { deleteMessage } = require('../src/controllers/community.controller');

test('broadcast recipe messages allow empty text', async () => {
    const message = new BroadcastMessage({
        channelId: new BroadcastMessage.base.Types.ObjectId(),
        authorId: new BroadcastMessage.base.Types.ObjectId(),
        recipeId: new BroadcastMessage.base.Types.ObjectId(),
        text: ''
    });

    await assert.doesNotReject(message.validate());
});

test('JWT authentication rejects hidden accounts', async () => {
    const originalFindById = User.findById;
    const originalSecret = process.env.JWT_SECRET;
    const userId = new User.base.Types.ObjectId().toString();
    process.env.JWT_SECRET = 'test-secret';
    User.findById = async () => ({ _id: userId, status: 'hidden' });
    const token = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '1m' });
    let status;
    let body;

    try {
        await requireAuth(
            { get: () => `Bearer ${token}` },
            {
                status(value) { status = value; return this; },
                json(value) { body = value; return this; }
            },
            (error) => { throw error; }
        );
        assert.equal(status, 403);
        assert.equal(body.message, 'This account has been suspended');
    } finally {
        User.findById = originalFindById;
        if (originalSecret === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = originalSecret;
    }
});

test('channel admins soft-delete messages without removing the record', async () => {
    const originalFindChannel = BroadcastChannel.findOne;
    const originalFindMessage = BroadcastMessage.findOne;
    const originalUpdate = BroadcastMessage.updateOne;
    const ownerId = new BroadcastMessage.base.Types.ObjectId();
    const adminId = new BroadcastMessage.base.Types.ObjectId();
    const channelId = new BroadcastMessage.base.Types.ObjectId();
    const messageId = new BroadcastMessage.base.Types.ObjectId();
    let update;
    BroadcastChannel.findOne = () => ({
        select: async () => ({ _id: channelId, ownerId, admins: [adminId] })
    });
    BroadcastMessage.findOne = async () => ({
        _id: messageId,
        authorId: new BroadcastMessage.base.Types.ObjectId()
    });
    BroadcastMessage.updateOne = async (...args) => {
        update = args;
        return { matchedCount: 1 };
    };
    let status;
    let body;

    try {
        await deleteMessage(
            {
                params: { creatorId: ownerId.toString(), messageId: messageId.toString() },
                user: { _id: adminId }
            },
            {
                status(value) { status = value; return this; },
                json(value) { body = value; return this; }
            },
            (error) => { throw error; }
        );
        assert.equal(status, 200);
        assert.equal(body.deletedId.toString(), messageId.toString());
        assert.deepEqual(update[1].$unset, { text: 1 });
        assert.ok(update[1].$set.deletedAt instanceof Date);
    } finally {
        BroadcastChannel.findOne = originalFindChannel;
        BroadcastMessage.findOne = originalFindMessage;
        BroadcastMessage.updateOne = originalUpdate;
    }
});
