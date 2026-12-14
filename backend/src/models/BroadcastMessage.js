const mongoose = require('mongoose');

const broadcastMessageSchema = new mongoose.Schema(
    {
        channelId: { type: mongoose.Schema.Types.ObjectId, ref: 'BroadcastChannel', required: true },
        authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        text: {
            type: String,
            trim: true,
            maxlength: 1000,
            required: function () {
                return !this.recipeId;
            }
        },
        recipeId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Recipe',
            default: null
        },
        replyTo: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'BroadcastMessage',
            default: null
        },
        deletedAt: { type: Date, default: null },
        text: { type: String, required: true, trim: true, maxlength: 1000 }
    },
    { timestamps: true }
);

broadcastMessageSchema.index({ channelId: 1, createdAt: -1 });

module.exports = mongoose.model('BroadcastMessage', broadcastMessageSchema);