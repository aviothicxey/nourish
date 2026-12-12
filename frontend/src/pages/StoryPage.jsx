import { Link } from 'react-router-dom';

function StoryPage() {
  return (
    <main className="story-page">
      <section className="story-hero">
        <p className="eyebrow">Our story</p>
        <h1>Good recipes are<br /><em>worth passing on.</em></h1>
        <p>Think of the recipe you always text a friend after dinner. Nourish gives recipes like that a home, along with the notes that help someone else make them.</p>
      </section>
      <section className="story-content">
        <img src="https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=1100&q=85" alt="Friends cooking together in a bright kitchen" />
        <div>
          <p className="eyebrow">Why Nourish exists</p>
          <h2>Every cook has something to share.</h2>
          <p>Maybe you know which dal freezes well, how your family makes Sunday lunch, or what to swap in when the pantry is almost empty. Share what works in your kitchen and see what other cooks are making in theirs.</p>
          <Link className="pill-button pill-button--green" to="/create-recipe">Share your recipe <span>→</span></Link>
        </div>
      </section>
    </main>
  );
}

export default StoryPage;
