import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getRecipes } from '../services/recipeApi';
import { editorialRecipes } from '../data/content';
import RecipeCard from '../components/RecipeCard';

function LandingPage({ savedRecipes, onToggleSave }) {
  const [recipes, setRecipes] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadRecipes() {
      try {
        const response = await getRecipes();
        setRecipes(response.data || response);
      } catch (err) {
        setError(err.message);
      }
    }
    loadRecipes();
  }, []);

  const allRecipes = recipes.length ? recipes : editorialRecipes;
  const displayedRecipes = allRecipes.slice(0, 4);

  return (
    <main id="top">
      <section className="hero-section">
        <div className="hero-copy">
          <p className="eyebrow">From the Nourish kitchen</p>
          <h1>What are we cooking today?</h1>
          <p className="hero-description">Find a quick dinner for tonight or a recipe worth lingering over on Sunday.</p>
          <Link className="pill-button pill-button--light" to="/recipes">Find a recipe <span>→</span></Link>
        </div>
        <div className="hero-art" role="img" aria-label="A colourful healthy toast plate">
          <div className="hero-sun"></div>
          <img src="https://images.unsplash.com/photo-1541519227354-08fa5d50c44d?auto=format&fit=crop&w=900&q=85" alt="Avocado toast with vegetables" />
          <span className="hero-sticker sticker-one">crunchy toast</span>
          <span className="hero-sticker sticker-two">plant-based</span>
        </div>
      </section>

      <section className="intro-grid" id="stories">
        <div className="intro-photo"><img src="https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=1000&q=85" alt="Colourful fresh ingredients" /></div>
        <div className="intro-copy">
          <p className="eyebrow">Meet Nourish</p>
          <h2>Pull up a chair.</h2>
          <p>Nourish is where home cooks trade recipes, pass on kitchen tips, and save the dishes they want to make again.</p>
          <Link className="pill-button pill-button--white" to="/story">Our story <span>→</span></Link>
        </div>
      </section>

      <section className="recipes-section" id="recipes">
        <div className="section-heading">
          <div><p className="eyebrow">From our recipe collection</p><h2>Ideas for your next meal</h2></div>
          <Link className="text-link" to="/recipes">View all recipes <span>→</span></Link>
        </div>
        {error && <p className="api-note">Showing our favourites while recipes load: {error}</p>}
        {displayedRecipes.length ? (
          <div className="recipe-grid">{displayedRecipes.map((recipe, index) => <RecipeCard key={recipe._id || recipe.id || index} recipe={recipe} isSaved={savedRecipes.some((saved) => (saved._id || saved.id) === (recipe._id || recipe.id))} onToggleSave={onToggleSave} />)}</div>
        ) : (
          <p className="empty-results">No recipes found. Try a different search.</p>
        )}
      </section>

      <section className="feature-banner" id="journal">
        <div className="feature-banner__copy">
          <p className="eyebrow">The Nourish journal</p>
          <h2>What we learn in the kitchen</h2>
          <p>Read about ingredient swaps, family dishes, and the small tricks that make cooking easier.</p>
          <Link className="pill-button pill-button--white" to="/blog">Explore the journal <span>→</span></Link>
        </div>
        <img src="https://images.unsplash.com/photo-1543353071-873f17a7a088?auto=format&fit=crop&w=1000&q=85" alt="A table set with a healthy meal" />
      </section>
    </main>
  );
}

export default LandingPage;
