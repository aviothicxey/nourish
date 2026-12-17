const mongoose = require('mongoose');
const Recipe = require('../models/Recipe');

const pageSize = 12;

function makeSlug(title) {
    return title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function encodeCursor(recipe, includeScore = false) {
    const cursor = { createdAt: recipe.createdAt, id: recipe._id };
    if (includeScore) cursor.score = recipe.score;
    return Buffer.from(JSON.stringify(cursor)).toString('base64url');
}

function decodeCursor(value) {
    try {
        const cursor = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
        if (
            !cursor ||
            typeof cursor !== 'object' ||
            !Number.isFinite(new Date(cursor.createdAt).getTime()) ||
            !mongoose.Types.ObjectId.isValid(cursor.id) ||
            (cursor.score !== undefined && !Number.isFinite(cursor.score))
        ) {
            throw new Error('Invalid cursor');
        }
        return cursor;
    } catch {
        const error = new Error('Invalid cursor');
        error.statusCode = 400;
        throw error;
    }
}

function isValidId(id) {
    return mongoose.Types.ObjectId.isValid(id);
}

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function recipeInput(body) {
    const allowedFields = [
        'title', 'description', 'coverUrl', 'cuisine', 'diet', 'cookTime',
        'servings', 'difficulty', 'tags', 'ingredients', 'steps'
    ];
    return allowedFields.reduce((input, field) => {
        if (body[field] !== undefined) input[field] = body[field];
        return input;
    }, {});
}

async function listRecipes(req, res, next) {
    try {
        const { cuisine, diet, maxTime, difficulty, search, ingredients, cursor } = req.query;
        const filter = { $or: [{ status: 'published' }, { status: { $exists: false } }] };
        if (cuisine) filter.cuisine = cuisine.toLowerCase();
        if (diet) filter.diet = diet.toLowerCase();
        if (difficulty) filter.difficulty = difficulty.toLowerCase();
        if (maxTime) filter.cookTime = { $lte: Number(maxTime) };
        if (search) filter.$text = { $search: search };
        const selectedIngredients = (Array.isArray(ingredients) ? ingredients : ingredients ? [ingredients] : [])
            .map((ingredient) => ingredient.trim().toLowerCase())
            .filter(Boolean);
        if (selectedIngredients.length) {
            const ingredientPatterns = selectedIngredients.map(
                (ingredient) => new RegExp(escapeRegex(ingredient), 'i')
            );
            filter['ingredients.name'] = { $in: ingredientPatterns };
        }

        let recipes;
        if (search) {
            const pipeline = [
                { $match: filter },
                { $addFields: { score: { $meta: 'textScore' } } }
            ];
            if (cursor) {
                const decoded = decodeCursor(cursor);
                if (decoded.score === undefined) {
                    return res.status(400).json({ message: 'Invalid cursor' });
                }
                const createdAt = new Date(decoded.createdAt);
                const id = new mongoose.Types.ObjectId(decoded.id);
                pipeline.push({
                    $match: {
                        $or: [
                            { score: { $lt: decoded.score } },
                            { score: decoded.score, createdAt: { $lt: createdAt } },
                            { score: decoded.score, createdAt, _id: { $lt: id } }
                        ]
                    }
                });
            }
            pipeline.push(
                { $sort: { score: -1, createdAt: -1, _id: -1 } },
                { $limit: pageSize + 1 }
            );
            recipes = await Recipe.aggregate(pipeline);
            recipes = await Recipe.populate(recipes, { path: 'authorId', select: 'name avatarUrl' });
        } else {
            if (cursor) {
                const decoded = decodeCursor(cursor);
                const createdAt = new Date(decoded.createdAt);
                filter.$and = [{ $or: [
                    { createdAt: { $lt: createdAt } },
                    { createdAt, _id: { $lt: decoded.id } }
                ] }];
            }
            recipes = await Recipe.find(filter)
                .populate('authorId', 'name avatarUrl')
                .sort({ createdAt: -1, _id: -1 })
                .limit(pageSize + 1);
        }
        const hasMore = recipes.length > pageSize;
        if (hasMore) recipes.pop();
        return res.json({
            data: recipes,
            nextCursor: hasMore ? encodeCursor(recipes[recipes.length - 1], Boolean(search)) : null
        });
    } catch (error) {
        return next(error);
    }
}

async function listMyRecipes(req, res, next) {
    try {
        const recipes = await Recipe.find({ authorId: req.user._id })
            .populate('authorId', 'name avatarUrl')
            .sort({ createdAt: -1, _id: -1 });
        return res.json({ data: recipes, nextCursor: null });
    } catch (error) {
        return next(error);
    }
}

async function getRecipe(req, res, next) {
    try {
        if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid recipe id' });
        const recipe = await Recipe.findOne({ _id: req.params.id, $or: [{ status: 'published' }, { status: { $exists: false } }] }).populate('authorId', 'name avatarUrl');
        if (!recipe) return res.status(404).json({ message: 'Recipe not found' });
        return res.json(recipe);
    } catch (error) {
        return next(error);
    }
}

async function createRecipe(req, res, next) {
    try {
        const input = recipeInput(req.body);
        const recipe = await Recipe.create({ ...input, authorId: req.user._id, slug: makeSlug(input.title || '') });
        return res.status(201).json(recipe);
    } catch (error) {
        return next(error);
    }
}

async function updateRecipe(req, res, next) {
    try {
        if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid recipe id' });
        const updates = recipeInput(req.body);
        if (updates.title) updates.slug = makeSlug(updates.title);
        const recipe = await Recipe.findOneAndUpdate({ _id: req.params.id, authorId: req.user._id }, updates, { returnDocument: 'after', runValidators: true });
        if (!recipe) return res.status(404).json({ message: 'Recipe not found or not owned by you' });
        return res.json(recipe);
    } catch (error) {
        return next(error);
    }
}

async function deleteRecipe(req, res, next) {
    try {
        if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid recipe id' });
        const recipe = await Recipe.findOneAndDelete({ _id: req.params.id, authorId: req.user._id });
        if (!recipe) return res.status(404).json({ message: 'Recipe not found or not owned by you' });
        return res.status(204).send();
    } catch (error) {
        return next(error);
    }
}
module.exports = { listRecipes, listMyRecipes, getRecipe, createRecipe, updateRecipe, deleteRecipe };