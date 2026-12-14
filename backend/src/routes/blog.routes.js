const express = require('express');
const requireAuth = require('../middleware/auth');
const { listBlogs, listMyBlogs, getBlog, createBlog, updateBlog, deleteBlog } = require('../controllers/blog.controller');

const router = express.Router();
const authenticateViewer = (req, res, next) => req.get('Authorization') ? requireAuth(req, res, next) : next();

router.get('/', listBlogs);
router.get('/mine', requireAuth, listMyBlogs);
router.get('/:id', authenticateViewer, getBlog);
router.post('/', requireAuth, createBlog);
router.patch('/:id', requireAuth, updateBlog);
router.delete('/:id', requireAuth, deleteBlog);

module.exports = router;
