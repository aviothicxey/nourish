const mongoose = require('mongoose');
const User = require('../models/User');
const BlogPost = require('../models/BlogPost');
const Recipe = require('../models/Recipe');
const Comment = require('../models/Comment');
const BroadcastChannel = require('../models/BroadcastChannel');
const BroadcastMessage = require('../models/BroadcastMessage');
const Notification = require('../models/Notification');

const publicBlogStatus = { $nin: ['hidden', 'archived'] };

function validId(id) {
    return mongoose.Types.ObjectId.isValid(id);
}

function publicUser(user) {
    return { id: user._id, name: user.name, bio: user.bio, avatarUrl: user.avatarUrl };
}

async function getPublicProfile(req, res, next) {
    try {
        const { id } = req.params;
        if (!validId(id)) return res.status(404).json({ message: 'Creator not found' });
        const user = await User.findOne({ _id: id, status: { $ne: 'hidden' } })
            .select('name bio avatarUrl followers');
        if (!user) return res.status(404).json({ message: 'Creator not found' });
        const filter = { authorId: id, status: { $ne: 'hidden' } };
        const [recipes, blogs] = await Promise.all([
            Recipe.find(filter).sort({ createdAt: -1, _id: -1 }),
            BlogPost.find({ ...filter, status: publicBlogStatus }).sort({ createdAt: -1, _id: -1 }).select('-content')
        ]);
        return res.json({ user: publicUser(user), followerCount: user.followers.length, following: (req.user?.following || []).some((creatorId) => String(creatorId) === id), recipes, blogs });
    } catch (error) {
        return next(error);
    }
}

async function getHomeFeed(req, res, next) {
    try {
        const following = req.user?.following || [];
        const activeAuthors = { status: { $ne: 'hidden' } };
        const followedAuthors = following.length ? await User.distinct('_id', { ...activeAuthors, _id: { $in: following } }) : [];
        const isFollowing = followedAuthors.length > 0;
        const authors = isFollowing ? followedAuthors : await User.distinct('_id', activeAuthors);
        const filter = { authorId: { $in: authors }, status: { $ne: 'hidden' } };
        const newest = { createdAt: -1, _id: -1 };
        const recipeOrder = isFollowing ? newest : { ratingCount: -1, avgRating: -1, ...newest };
        const [recipes, blogs] = await Promise.all([
            Recipe.find(filter).populate('authorId', 'name avatarUrl').sort(recipeOrder).limit(24),
            BlogPost.find({ ...filter, status: publicBlogStatus }).populate('authorId', 'name avatarUrl').select('-content').sort(newest).limit(24)
        ]);
        return res.json({ isFollowing, recipes, blogs });
    } catch (error) {
        return next(error);
    }
}

async function listCreators(req, res, next) {
    try {
        const search = req.query.search?.trim();
        const channels = await BroadcastChannel.find().select('ownerId');
        const ownerIds = channels.map((channel) => channel.ownerId);
        const filter = { status: 'active', _id: { $in: ownerIds } };
        if (search) filter.$or = [
            { name: { $regex: search, $options: 'i' } },
            { bio: { $regex: search, $options: 'i' } }
        ];
        const creators = await User.find(filter)
            .select('name bio avatarUrl followers')
            .sort({ createdAt: -1 })
            .limit(50);
        return res.json(creators.map((creator) => ({
            ...publicUser(creator),
            followerCount: creator.followers.length,
            following: Boolean(req.user?.following?.some((id) => id.equals(creator._id))),
            isOwner: String(req.user?._id) === String(creator._id),
            hasChannel: true
        })));
    } catch (error) {
        return next(error);
    }
}

async function toggleFollow(req, res, next) {
    try {
        const { id } = req.params;
        if (!validId(id)) return res.status(400).json({ message: 'Invalid creator id' });
        if (String(req.user._id) === id) return res.status(400).json({ message: 'You cannot follow yourself' });

        const creator = await User.findOne({ _id: id, status: 'active' });
        if (!creator) return res.status(404).json({ message: 'Creator not found' });
        const alreadyFollowing = (req.user.following || []).some((userId) => userId.equals(creator._id));
        if (!req.user.following) req.user.following = [];
        if (alreadyFollowing) {
            req.user.following.pull(creator._id);
            creator.followers.pull(req.user._id);
        } else {
            req.user.following.addToSet(creator._id);
            creator.followers.addToSet(req.user._id);
        }
        await Promise.all([req.user.save(), creator.save()]);
        if (!alreadyFollowing) {
            await Notification.create({
                recipientId: creator._id,
                actorId: req.user._id,
                type: 'follow',
                text: `${req.user.name} followed you`
            });
        }
        return res.json({ following: !alreadyFollowing, followerCount: creator.followers.length });
    } catch (error) {
        return next(error);
    }
}

const messageReply = {
    path: 'replyTo',
    select: 'text authorId',
    match: { deletedAt: null },
    populate: { path: 'authorId', select: 'name' },
    transform: (reply, id) => reply || (id ? { _id: id, deleted: true } : null)
};

async function getChannel(req, res, next) {
    try {
        if (!validId(req.params.creatorId)) return res.status(400).json({ message: 'Invalid creator id' });
        const owner = await User.findOne({ _id: req.params.creatorId, status: 'active' }).select('name bio avatarUrl');
        if (!owner) return res.status(404).json({ message: 'Creator not found' });
        const isOwner = String(owner._id) === String(req.user._id);
        if (!isOwner && !(req.user.following || []).some((id) => id.equals(owner._id))) {
            return res.status(403).json({ message: 'Follow this creator to join their broadcast channel' });
        }
        const channel = await BroadcastChannel.findOne({ ownerId: owner._id }).populate('ownerId', 'name bio avatarUrl');
        if (!channel) return res.status(404).json({ message: 'This creator has not created a broadcast group' });
        const messages = await BroadcastMessage.find({ channelId: channel._id, deletedAt: null })
            .populate('authorId', 'name avatarUrl')
            .populate('recipeId', 'title slug coverUrl')
            .populate({
                path: 'replyTo',
                select: 'text authorId recipeId',
                populate: { path: 'authorId', select: 'name' }
            })
            .sort({ createdAt: -1 })
            .populate(messageReply)
            .sort({ createdAt: -1, _id: -1 })
            .limit(50);
        return res.json({ channel, messages: messages.reverse() });
    } catch (error) {
        return next(error);
    }
}

async function getOwnChannel(req, res, next) {
    req.params.creatorId = req.user._id.toString();
    return getChannel(req, res, next);
}

async function createChannel(req, res, next) {
    try {
        const existing = await BroadcastChannel.findOne({ ownerId: req.user._id });
        if (existing) return res.status(409).json({ message: 'You already have a broadcast group' });
        const name = req.body.name?.trim();
        if (!name || name.length > 100) return res.status(400).json({ message: 'A group name between 1 and 100 characters is required' });
        const channel = await BroadcastChannel.create({
            ownerId: req.user._id,
            name,
            description: req.body.description?.trim() || ''
        });
        return res.status(201).json(channel);
    } catch (error) {
        return next(error);
    }
}

async function updateChannel(req, res, next) {
    try {
        const input = {};
        ['name', 'description', 'messageLimit', 'windowSeconds'].forEach((field) => {
            if (req.body[field] !== undefined) input[field] = req.body[field];
        });
        const channel = await BroadcastChannel.findOneAndUpdate(
            { ownerId: req.user._id },
            { $set: input },
            { returnDocument: 'after', runValidators: true }
        );
        if (!channel) return res.status(404).json({ message: 'Create your broadcast group before updating it' });
        return res.json(channel);
    } catch (error) {
        return next(error);
    }
}

async function postMessage(req, res, next) {
    try {
        if (!validId(req.params.creatorId)) {
            return res.status(400).json({ message: 'Invalid creator id' });
        }

        const text = req.body.text?.trim() || '';
        const recipeId = req.body.recipeId || null;
        const replyToId = req.body.replyTo || null;

        if (!text && !recipeId) {
            return res.status(400).json({ message: 'Message text or recipe is required' });
        }
        if (text.length > 1000) {
            return res.status(400).json({ message: 'Message must be 1000 characters or fewer' });
        }
        const channel = await BroadcastChannel.findOne({ ownerId: req.params.creatorId });
        if (!channel) {
            return res.status(404).json({ message: 'Broadcast channel not found' });
        }

        const userIdStr = String(req.user._id);
        const isOwner = String(channel.ownerId) === userIdStr;
        const isFollowing = (req.user.following || []).some((id) => id.equals(channel.ownerId));

        if (!isOwner && !isFollowing) {
            return res.status(403).json({ message: 'Follow this creator to join their broadcast channel' });
        }

        // Only the broadcast group owner can share recipes/posts
        if (recipeId) {
            if (!isOwner) {
                return res.status(403).json({ message: 'Only the broadcast group owner can share recipes' });
            }
            if (!validId(recipeId)) {
                return res.status(400).json({ message: 'Invalid recipe id' });
            }
            const recipeExists = await Recipe.exists({ _id: recipeId, status: { $ne: 'hidden' } });
            if (!recipeExists) {
                return res.status(404).json({ message: 'Recipe not found' });
            }
        }

        // Validate reply target belongs to this channel
        let validReplyTo = null;
        if (replyToId) {
            if (!validId(replyToId)) {
                return res.status(400).json({ message: 'Invalid reply message id' });
            }
            const parentMsg = await BroadcastMessage.findOne({ _id: replyToId, channelId: channel._id });
            if (!parentMsg) {
                return res.status(404).json({ message: 'Reply target message not found in this channel' });
            }
            validReplyTo = parentMsg._id;
        }

        const since = new Date(Date.now() - channel.windowSeconds * 1000);
        const sent = await BroadcastMessage.countDocuments({
            channelId: channel._id,
            authorId: req.user._id,
            createdAt: { $gte: since }
        });
        if (!isOwner && sent >= channel.messageLimit) {
            return res.status(429).json({
                message: `Message limit reached. Try again after ${channel.windowSeconds} seconds.`
            });
        }

        const message = await BroadcastMessage.create({
            channelId: channel._id,
            authorId: req.user._id,
            text,
            recipeId: isOwner ? recipeId : null,
            replyTo: validReplyTo
        });
        if (!isOwner) {
            await Notification.create({
                recipientId: channel.ownerId,
                actorId: req.user._id,
                type: 'message',
                text: `${req.user.name} sent a message in your broadcast group`
            });
        }

        await message.populate([
            { path: 'authorId', select: 'name avatarUrl' },
            { path: 'recipeId', select: 'title slug coverUrl' },
            {
                path: 'replyTo',
                select: 'text authorId recipeId',
                populate: { path: 'authorId', select: 'name' }
            }
        ]);

        return res.status(201).json(message);
        return res.status(201).json(await message.populate([{ path: 'authorId', select: 'name avatarUrl' }, messageReply]));
    } catch (error) {
        return next(error);
    }
}

async function deleteMessage(req, res, next) {
    try {
        const { creatorId, messageId } = req.params;
        if (!validId(creatorId) || !validId(messageId)) return res.status(404).json({ message: 'Message not found' });
        const channel = await BroadcastChannel.findOne({ ownerId: creatorId }).select('_id ownerId');
        if (!channel) return res.status(404).json({ message: 'Broadcast group not found' });
        const filter = { _id: messageId, channelId: channel._id };
        if (String(req.user._id) !== String(channel.ownerId)) {
            if (!validId(req.user._id)) return res.status(404).json({ message: 'Message not found' });
            filter.authorId = req.user._id;
        }
        const result = await BroadcastMessage.updateOne(
            filter,
            { $set: { deletedAt: new Date() }, $unset: { text: 1 } },
            { timestamps: false }
        );
        if (!result.matchedCount) return res.status(404).json({ message: 'Message not found' });
        return res.status(204).send();
    } catch (error) {
        return next(error);
    }
}

async function listComments(req, res, next) {
    try {
        const recipeId = req.params.recipeId;
        const filter = validId(recipeId)
            ? { recipeId }
            : /^[a-z0-9-]{1,140}$/i.test(recipeId)
                ? { editorialRecipeId: recipeId }
                : null;
        if (!filter) return res.status(400).json({ message: 'Invalid recipe id' });
        const comments = await Comment.find(filter)
            .populate('authorId', 'name avatarUrl')
            .sort({ createdAt: 1 });
        return res.json(comments);
    } catch (error) {
        return next(error);
    }
}

async function createComment(req, res, next) {
    try {
        if (!validId(req.params.recipeId)) return res.status(400).json({ message: 'Invalid recipe id' });
        const text = req.body.text?.trim();
        if (!text || text.length > 1000) return res.status(400).json({ message: 'Comment must be between 1 and 1000 characters' });
        const recipe = await Recipe.findOne({ _id: req.params.recipeId, status: { $ne: 'hidden' } }).select('authorId');
        if (!recipe) return res.status(404).json({ message: 'Recipe not found' });
        let parentId = req.body.parentId || null;
        let parent = null;
        if (parentId) {
            if (!validId(parentId)) return res.status(400).json({ message: 'Invalid parent comment id' });
            parent = await Comment.findOne({ _id: parentId, recipeId: recipe._id });
            if (!parent) return res.status(404).json({ message: 'Parent comment not found' });
        }
        const comment = await Comment.create({ recipeId: recipe._id, authorId: req.user._id, parentId, text });
        const recipientId = parent?.authorId || recipe.authorId;
        if (String(recipientId) !== String(req.user._id)) {
            await Notification.create({
                recipientId,
                actorId: req.user._id,
                type: 'comment',
                text: parent
                    ? `${req.user.name} replied to your comment`
                    : `${req.user.name} commented on your recipe`
            });
        }
        return res.status(201).json(await comment.populate('authorId', 'name avatarUrl'));
    } catch (error) {
        return next(error);
    }
}

async function listNotifications(req, res, next) {
    try {
        const notifications = await Notification.find({ recipientId: req.user._id })
            .populate('actorId', 'name avatarUrl')
            .sort({ createdAt: -1 })
            .limit(50);
        return res.json(notifications);
    } catch (error) {
        return next(error);
    }
}

async function markNotificationsRead(req, res, next) {
    try {
        await Notification.updateMany({ recipientId: req.user._id, readAt: null }, { $set: { readAt: new Date() } });
        return res.status(204).send();
    } catch (error) {
        return next(error);
    }
}
async function deleteMessage(req, res, next) {
    try {
        const { creatorId, messageId } = req.params;
        if (!validId(creatorId) || !validId(messageId)) {
            return res.status(400).json({ message: 'Invalid id' });
        }

        const channel = await BroadcastChannel.findOne({ ownerId: creatorId });
        if (!channel) {
            return res.status(404).json({ message: 'Broadcast channel not found' });
        }

        const message = await BroadcastMessage.findOne({ _id: messageId, channelId: channel._id });
        if (!message) {
            return res.status(404).json({ message: 'Message not found' });
        }

        const userIdStr = String(req.user._id);
        const isAuthor = String(message.authorId) === userIdStr;
        const isOwner = String(channel.ownerId) === userIdStr;
        const isChannelAdmin = (channel.admins || []).some((adminId) => String(adminId) === userIdStr);

        if (!isAuthor && !isOwner && !isChannelAdmin) {
            return res.status(403).json({ message: 'Not allowed to delete this message' });
        }

        await message.deleteOne();
        return res.status(200).json({ deletedId: message._id });
    } catch (error) {
        return next(error);
    }
}

module.exports = {
    listCreators, toggleFollow, getChannel, getOwnChannel, createChannel, updateChannel, postMessage, deleteMessage,
    deleteMessage,
    getPublicProfile, getHomeFeed,
    listCreators, toggleFollow, getChannel, getOwnChannel, createChannel, updateChannel, postMessage,
    listComments, createComment, listNotifications, markNotificationsRead
};
