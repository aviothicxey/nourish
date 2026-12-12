import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { editorialRecipes } from '../data/content';
import { getRecipes } from '../services/recipeApi';
import RecipeCard from '../components/RecipeCard';

function RecipesPage({ savedRecipes, onToggleSave }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchQuery = searchParams.get('search')?.trim() || '';
  const [communityRecipes, setCommunityRecipes] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [ingredientInput, setIngredientInput] = useState('');
  const [error, setError] = useState('');
  const [loadedRequest, setLoadedRequest] = useState('');
  const requestKey = JSON.stringify([ingredients, searchQuery]);
  const isLoading = loadedRequest !== requestKey;

  useEffect(() => {
    let cancelled = false;
    getRecipes(ingredients, searchQuery)
      .then((response) => {
        if (!cancelled) {
          setCommunityRecipes(response.data || response);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoadedRequest(requestKey);
      });
    return () => {
      cancelled = true;
    };
  }, [ingredients, searchQuery, requestKey]);

  function addIngredient(event) {
    event.preventDefault();
    const value = ingredientInput.trim().toLowerCase();
    if (value && !ingredients.includes(value)) {
      setIngredients((current) => [...current, value]);
    }
    setIngredientInput('');
  }

  function clearFilters() {
    setIngredients([]);
    setIngredientInput('');
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.delete('search');
      return next;
    });
  }

  const filteredEditorialRecipes = editorialRecipes.filter((recipe) => {
    const matchesIngredients = !ingredients.length || ingredients.some((ingredient) => (
      (recipe.ingredients || []).some((item) => item.name.toLowerCase().includes(ingredient))
    ));
    const searchableText = [
      recipe.title,
      recipe.category,
      recipe.cuisine,
      recipe.description,
      ...(recipe.tags || []),
      ...(recipe.ingredients || []).map((item) => item.name),
    ].filter(Boolean).join(' ').toLowerCase();
    return matchesIngredients && searchableText.includes(searchQuery.toLowerCase());
  });

  return (
    <main className="listing-page">
      <section className="listing-hero">
        <p className="eyebrow">Cook with Nourish</p>
        <h1>Find something<br /><em>to cook.</em></h1>
        <p>Start with an ingredient you have or browse dishes from the Nourish kitchen and community.</p>
      </section>
      <section className="listing-content" id="recipes">
        <div className="section-heading">
          <div><p className="eyebrow">Community recipes</p><h2>Search the recipe collection</h2></div>
          <Link className="pill-button pill-button--green" to="/create-recipe">Share a recipe <span>→</span></Link>
        </div>
        {searchQuery && <p className="search-summary">Search results for <strong>&quot;{searchQuery}&quot;</strong></p>}
        <form className="ingredient-filter" onSubmit={addIngredient}>
          <label htmlFor="ingredient-search">Filter by ingredients</label>
          <div><input id="ingredient-search" value={ingredientInput} onChange={(event) => setIngredientInput(event.target.value)} placeholder="Add an ingredient, e.g. tomato" /><button className="pill-button pill-button--green" type="submit">Add</button></div>
          <div className="ingredient-chips">{ingredients.map((ingredient) => <button type="button" key={ingredient} onClick={() => setIngredients((current) => current.filter((item) => item !== ingredient))}>{ingredient} ×</button>)}</div>
          {(ingredients.length > 0 || searchQuery) && <button className="text-link filter-clear" type="button" onClick={clearFilters}>Clear filters</button>}
          <small>A recipe appears when it contains any one of the ingredients you add.</small>
        </form>
        {error && <p className="api-note">Community recipes could not load: {error}</p>}
        <h3 className="content-subheading">From the Nourish kitchen</h3>
        <div className="recipe-grid">
          {filteredEditorialRecipes.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              isSaved={savedRecipes.some((saved) => (saved._id || saved.id) === (recipe._id || recipe.id))}
              onToggleSave={onToggleSave}
            />
          ))}
        </div>
        {!filteredEditorialRecipes.length && <p className="empty-results">No editorial recipes match your search and ingredients.</p>}
        <h3 className="content-subheading">Community recipes</h3>
        {isLoading ? <p className="empty-results">Loading community recipes...</p> : communityRecipes.length ? <div className="recipe-grid">{communityRecipes.map((recipe) => <RecipeCard key={recipe._id} recipe={recipe} isSaved={savedRecipes.some((saved) => (saved._id || saved.id) === recipe._id)} onToggleSave={onToggleSave} />)}</div> : <p className="empty-results">No community recipes match your search and ingredients yet.</p>}
      </section>
    </main>
  );
}

export default RecipesPage;
