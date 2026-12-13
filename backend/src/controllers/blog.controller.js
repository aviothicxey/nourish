const mongoose = require('mongoose');
const BlogPost = require('../models/BlogPost');

const publicStatus = { $nin: ['hidden', 'archived'] };

function isValidId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

function blogInput(body) {
  return ['title', 'category', 'excerpt', 'content', 'image'].reduce((input, field) => {
    if (body[field] !== undefined) input[field] = body[field];
    return input;
  }, {});
}

async function listBlogs(req, res, next) {
  try {
    const posts = await BlogPost.find({ status: publicStatus }).populate('authorId', 'name avatarUrl').sort({ createdAt: -1 });
    return res.json({ data: posts });
  } catch (error) {
    return next(error);
  }
}

async function listMyBlogs(req, res, next) {
  try {
    const posts = isValidId(req.user._id)
      ? await BlogPost.find({ authorId: req.user._id }).select('-content').sort({ createdAt: -1 })
      : [];
    return res.json({ data: posts });
  } catch (error) {
    return next(error);
  }
}

async function getBlog(req, res, next) {
  try {
    if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid blog id' });
    const visibility = { status: publicStatus };
    const viewerId = req.user?._id;
    const filter = isValidId(viewerId) ? { $or: [visibility, { authorId: viewerId }] } : visibility;
    const post = await BlogPost.findOne({ _id: req.params.id, ...filter }).populate('authorId', 'name avatarUrl');
    if (!post) return res.status(404).json({ message: 'Blog post not found' });
    return res.json(post);
  } catch (error) {
    return next(error);
  }
}

async function createBlog(req, res, next) {
  try {
    const post = await BlogPost.create({ ...blogInput(req.body), authorId: req.user._id });
    return res.status(201).json(await post.populate('authorId', 'name avatarUrl'));
  } catch (error) {
    return next(error);
  }
}

async function updateBlog(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: 'Invalid blog id' });
    if (!isValidId(req.user._id)) return res.status(404).json({ message: 'Blog post not found' });

    const filter = { _id: id, authorId: req.user._id };
    const input = blogInput(req.body);
    const { status } = req.body;
    if (status !== undefined) {
      if (status !== 'archived' && status !== 'published') {
        return res.status(400).json({ message: 'Invalid blog status' });
      }
      // Authors can change their own publication status while moderation is inactive.
      filter.status = { $ne: 'hidden' };
      input.status = status;
    }

    const post = await BlogPost.findOneAndUpdate(filter, { $set: input }, { returnDocument: 'after', runValidators: true })
      .populate('authorId', 'name avatarUrl');
    if (!post) return res.status(404).json({ message: 'Blog post not found or unavailable for this change' });
    return res.json(post);
  } catch (error) {
    return next(error);
  }
}

async function deleteBlog(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return res.status(400).json({ message: 'Invalid blog id' });
    if (!isValidId(req.user._id)) return res.status(404).json({ message: 'Blog post not found' });

    const result = await BlogPost.deleteOne({ _id: id, authorId: req.user._id });
    if (!result.deletedCount) return res.status(404).json({ message: 'Blog post not found' });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
}

module.exports = { listBlogs, listMyBlogs, getBlog, createBlog, updateBlog, deleteBlog };
