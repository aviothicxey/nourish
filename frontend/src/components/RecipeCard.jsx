import { Link } from 'react-router-dom';
import { ChefHat, Clock, Heart, MessageCircle, Star } from 'lucide-react';

export function RecipeCardSkeleton() {
  return (
    <div className="rc rc--skeleton" aria-hidden="true">
      <div className="rc__media skeleton" />
      <div className="rc__body">
        <div className="skeleton skeleton--line" style={{ width: '40%' }} />
        <div className="skeleton skeleton--line" style={{ width: '90%', height: 18 }} />
        <div className="skeleton skeleton--line" style={{ width: '60%' }} />
      </div>
    </div>
  );
}

function RecipeCard({ recipe, isSaved = false, onToggleSave }) {
  const recipeId = recipe._id || recipe.id;
  const image = recipe.image || recipe.coverUrl;
  const isEditorial = recipe.contentType === 'editorial';
  const author = recipe.authorId && typeof recipe.authorId === 'object' ? recipe.authorId : null;
  const authorId = author?._id || author?.id;
  const authorName = isEditorial ? 'Nourish Kitchen' : author?.name || 'Community member';
  const time = recipe.time || (recipe.cookTime ? `${recipe.cookTime} min` : '');
  const tags = [...new Set([recipe.category || recipe.cuisine, ...(recipe.tags || []), recipe.difficulty].filter(Boolean))].slice(0, 2);
  const likes = Number(recipe.likesCount) || 0;
  const comments = Number(recipe.commentsCount) || 0;
  const rating = Number(recipe.avgRating) || 0;

  return (
    <article className="rc">
      <div className="rc__media">
        <Link to={`/recipes/${recipeId}`} aria-label={`View ${recipe.title}`}>
          {image
            ? <img src={image} alt={recipe.title} loading="lazy" />
            : <span className="rc__placeholder"><ChefHat size={40} /></span>}
        </Link>
        {onToggleSave && (
          <button className="rc__save" type="button" aria-pressed={isSaved}
            aria-label={`${isSaved ? 'Remove' : 'Save'} ${recipe.title}`} onClick={() => onToggleSave(recipe)}>
            <Heart size={18} fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        )}
        {time && <span className="rc__time"><Clock size={12} /> {time}</span>}
      </div>
      <div className="rc__body">
        {tags.length > 0 && <div className="rc__tags">{tags.map((tag) => <span className="rc__tag" key={tag}>{tag}</span>)}</div>}
        <h3 className="rc__title"><Link to={`/recipes/${recipeId}`}>{recipe.title}</Link></h3>
        <div className="rc__foot">
          <div className="rc__author">
            <span className="rc__avatar">{author?.avatarUrl ? <img src={author.avatarUrl} alt="" /> : authorName.charAt(0).toUpperCase()}</span>
            {authorId && !isEditorial
              ? <Link className="rc__name" to={`/creators/${authorId}`}>{authorName}</Link>
              : <span className="rc__name">{authorName}</span>}
          </div>
          <div className="rc__stats">
            {rating > 0 && <span><Star size={13} fill="currentColor" className="star" /> {rating.toFixed(1)}</span>}
            {likes > 0 && <span><Heart size={13} /> {likes}</span>}
            {comments > 0 && <span><MessageCircle size={13} /> {comments}</span>}
          </div>
        </div>
      </div>
    </article>
  );
}

export default RecipeCard;