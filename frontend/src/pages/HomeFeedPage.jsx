import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import BlogCard from '../components/BlogCard';
import RecipeCard from '../components/RecipeCard';
import { blogPosts, editorialRecipes } from '../data/content';
import { getHomeFeed } from '../services/recipeApi';

export default function HomeFeedPage({ auth, savedRecipes, onToggleSave }) {
  const [params, setParams] = useSearchParams();
  const [feed, setFeed] = useState(null);
  const [error, setError] = useState('');
  const showBlogs = params.get('view') === 'blogs';

  useEffect(() => {
    let active = true;
    getHomeFeed(auth?.token).then((result) => {
      if (active) {
        setFeed(result);
        setError('');
      }
    }).catch((err) => {
      if (active) setError(err.message);
    });
    return () => { active = false; };
  }, [auth?.token]);

  const isFollowing = Boolean(feed?.isFollowing);
  const recipes = isFollowing || feed?.recipes.length ? feed.recipes : editorialRecipes;
  const blogs = isFollowing || feed?.blogs.length ? feed.blogs : blogPosts;
  return (
    <main className="recipes-section home-feed">
      <header className="home-feed__header">
        <div>
          <h1>{!feed ? 'Home' : isFollowing ? 'From cooks you follow' : showBlogs ? 'Kitchen stories to discover' : 'Popular recipes'}</h1>
          {auth && <Link className="text-link" to="/community">Find creators</Link>}
        </div>
        <label>
          Show <select value={showBlogs ? 'blogs' : 'recipes'} onChange={(event) => setParams(event.target.value === 'blogs' ? { view: 'blogs' } : {})}>
            <option value="recipes">Recipes</option>
            <option value="blogs">Blogs</option>
          </select>
        </label>
      </header>
      {error ? <p className="empty-results" role="alert">Your feed couldn’t load. {error}</p> : !feed ? <p role="status">Loading your feed…</p> : showBlogs ? (
        blogs.length ? <div className="blog-grid">{blogs.map((post) => <BlogCard key={post._id || post.id} post={post} />)}</div> : <p className="empty-results">The cooks you follow haven’t shared any kitchen stories yet.</p>
      ) : (
        recipes.length ? <div className="recipe-grid">{recipes.map((recipe) => (
          <RecipeCard key={recipe._id || recipe.id} recipe={recipe} isSaved={savedRecipes.some((saved) => (saved._id || saved.id) === (recipe._id || recipe.id))} onToggleSave={onToggleSave} />
        ))}</div> : <p className="empty-results">The cooks you follow haven’t shared any recipes yet.</p>
      )}
    </main>
  );
}
