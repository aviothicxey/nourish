import { Link } from 'react-router-dom';

export default function CreatorByline({ item }) {
  if (item.contentType === 'editorial') return 'Nourish kitchen';
  const author = item.authorId;
  const id = author?._id || author?.id;
  return id ? <>By <Link className="creator-link" to={`/creators/${id}`}>{author.name}</Link></> : 'By a Nourish member';
}
