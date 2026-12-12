import CreatorByline from '../components/CreatorByline';
import { Link, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { blogPosts } from '../data/content';
import BackButton from '../components/BackButton';
import { getBlog } from '../services/recipeApi';

function BlogPost({ id, posts: suppliedPosts }) {
  const post = [...(suppliedPosts || []), ...blogPosts].find((item) => String(item.id || item._id) === id);
  const [loadedPost, setLoadedPost] = useState(post);
  const [error, setError] = useState('');

  useEffect(() => {
    if (post) return;
    let active = true;
    getBlog(id).then((result) => {
      if (active) setLoadedPost(result);
    }).catch((loadError) => {
      if (active) setError(loadError.message);
    });
    return () => { active = false; };
  }, [id, post]);

  if (!loadedPost) {
    return <main className="detail-page"><BackButton fallback="/blog" label="journal" /><div className="empty-results"><h1>{error || 'Loading story…'}</h1><Link className="pill-button pill-button--green" to="/blog">Back to journal <span>→</span></Link></div></main>;
  }

  return (
    <main className="journal-detail">
      <BackButton fallback="/blog" label="journal" />
      <section className="blog-post-page">
        <img src={loadedPost.image} alt="" />
        <article>
          <p className="eyebrow"><CreatorByline item={loadedPost} /> · {loadedPost.category}</p>
          <h1>{loadedPost.title}</h1>
          <p className="blog-post-lede">{loadedPost.excerpt}</p>
          {loadedPost.content && <p>{loadedPost.content}</p>}
          <Link className="text-link" to="/blog">More from the journal <span>→</span></Link>
        </article>
      </section>
    </main>
  );
}

export default function BlogPostPage(props) {
  const { id } = useParams();
  return <BlogPost key={id} id={id} {...props} />;
}
