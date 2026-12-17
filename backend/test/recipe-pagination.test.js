const assert = require('node:assert/strict');
const test = require('node:test');
const Recipe = require('../src/models/Recipe');
const { listRecipes } = require('../src/controllers/recipe.controller');

test('text search cursors retain relevance score and paginate after it', async () => {
    const originalAggregate = Recipe.aggregate;
    const originalPopulate = Recipe.populate;
    const recipes = Array.from({ length: 13 }, (_, index) => ({
        _id: new Recipe.base.Types.ObjectId(),
        createdAt: new Date(Date.UTC(2026, 0, 1, 0, 0, 13 - index)),
        score: 13 - index
    }));
    let capturedPipeline;

    Recipe.aggregate = async (pipeline) => {
        capturedPipeline = pipeline;
        return recipes;
    };
    Recipe.populate = async (documents) => documents;

    try {
        let body;
        await listRecipes(
            { query: { search: 'soup' } },
            { json(value) { body = value; return this; } },
            (error) => { throw error; }
        );

        assert.equal(body.data.length, 12);
        const cursor = JSON.parse(Buffer.from(body.nextCursor, 'base64url').toString('utf8'));
        assert.equal(cursor.score, 2);
        assert.equal(capturedPipeline[capturedPipeline.length - 2].$sort.score, -1);

        await listRecipes(
            { query: { search: 'soup', cursor: body.nextCursor } },
            { json() { return this; } },
            (error) => { throw error; }
        );
        const cursorMatch = capturedPipeline.find((stage) =>
            stage.$match?.$or?.some((condition) => condition.score === cursor.score)
        );
        assert.ok(cursorMatch, 'the next page is filtered using the prior text score');
    } finally {
        Recipe.aggregate = originalAggregate;
        Recipe.populate = originalPopulate;
    }
});
