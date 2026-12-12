import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { blogPosts } from '../data/content';
import BlogCard from '../components/BlogCard';
import { getBlogs } from '../services/blogApi';

function BlogPage({ isAuthenticated, posts: suppliedPosts }) {
  const [communityPosts, setCommunityPosts] = useState(suppliedPosts || []);
  const [featuredPost, ...posts] = communityPosts;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    getBlogs()
      .then((response) => {
        const posts = Array.isArray(response) ? response : response.data;
        if (Array.isArray(posts) && posts.length > 0) {
          setCommunityPosts(posts.map((post) => ({ ...post, id: post.id || post.slug || post._id })));
        }
      })
      .catch(() => {});
  }, []);

  return (
    <main className="blog-page">
      <section className="blog-hero">
        <p className="eyebrow">The Nourish journal</p>
        <h1>Notes from<br /><em>the kitchen.</em></h1>
        <p>Read about the people, ingredients, and habits behind the food we make.</p>
      </section>
      <section className="blog-content">
        <div className="blog-heading">
          <div><p className="eyebrow">From our writers</p><h2>Browse the journal</h2></div>
          <Link className="text-link" to="/recipes">Browse recipes <span>→</span></Link>
        </div>
        <h3 className="content-subheading">From Nourish</h3>
        <div className="blog-grid">{blogPosts.map((post) => <BlogCard key={post.id} post={post} />)}</div>
        <h3 className="content-subheading">Community blogs</h3>
        {featuredPost ? <><BlogCard post={featuredPost} featured /><div className="blog-grid">{posts.map((post) => <BlogCard key={post._id || post.id} post={post} />)}</div></> : <p className="empty-results">No community blog posts yet. Be the first to share one.</p>}
      </section>
      {!isAuthenticated && <section className="blog-signup">
        <p className="eyebrow">Nourish membership</p>
        <h2>Have a kitchen story to share?</h2>
        <p>Create an account to publish your own recipes and stories, and follow cooks whose work you enjoy.</p>
        <Link className="pill-button pill-button--white" to="/signup">Join Nourish <span>→</span></Link>
      </section>}
    </main>
  );
}

export default BlogPage;
