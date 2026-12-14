const express = require('express');
const requireAuth = require('../middleware/auth');
const {
    listCreators,
    toggleFollow,
    getChannel,
    getOwnChannel,
    createChannel,
    updateChannel,
    postMessage,
    listComments,
    createComment,
    deleteMessage,
    getPublicProfile,
    getHomeFeed,
    listNotifications,
    markNotificationsRead
} = require('../controllers/community.controller');

const router = express.Router();

const authenticateViewer = (req, res, next) => req.get('Authorization') ? requireAuth(req, res, next) : next();

router.get('/feed', authenticateViewer, getHomeFeed);
router.get('/creators/:id', authenticateViewer, getPublicProfile);
router.get('/creators', requireAuth, listCreators);
router.get('/notifications', requireAuth, listNotifications);
router.post('/notifications/read', requireAuth, markNotificationsRead);
router.post('/creators/:id/follow', requireAuth, toggleFollow);
router.post('/channels', requireAuth, createChannel);
router.get('/channels/me', requireAuth, getOwnChannel);
router.get('/channels/:creatorId', requireAuth, getChannel);
router.put('/channel', requireAuth, updateChannel);
router.post('/channels/:creatorId/messages', requireAuth, postMessage);
router.delete('/channels/:creatorId/messages/:messageId', requireAuth, deleteMessage);
router.get('/recipes/:recipeId/comments', listComments);
router.post('/recipes/:recipeId/comments', requireAuth, createComment);
router.delete('/channels/:creatorId/messages/:messageId', requireAuth, deleteMessage);

module.exports = router;
