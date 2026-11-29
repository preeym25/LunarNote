import PropTypes from 'prop-types'
import { FormattedBody } from './FormattedBody.jsx'
import {
  ArrowLeftIcon,
  ClockIcon,
  EditIcon,
  ShareIcon,
  TrashIcon,
} from './Icons.jsx'

export function ArticleReader({
  post,
  relatedPosts = [],
  onBack,
  onEdit,
  onDelete,
  onSelectPost,
  onShare,
  currentUser = null,
}) {
  if (!post) return null

  // Ownership verification for Delete and Edit visibility
  const isOwner = Boolean(
    currentUser?.id &&
      ((post.authorId && String(post.authorId) === String(currentUser.id)) ||
        (!post.authorId &&
          post.author &&
          (currentUser.name?.toLowerCase() === post.author.toLowerCase() ||
            currentUser.username?.toLowerCase() === post.author.toLowerCase() ||
            String(currentUser.id) === String(post.author))))
  )

  const formattedDate = post.createdAt
    ? new Date(post.createdAt).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : ''

  const updatedDate =
    post.updatedAt && post.updatedAt !== post.createdAt
      ? new Date(post.updatedAt).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : null

  const defaultCover =
    post.coverImage || '/celestial-moon.jpg'

  return (
    <article className="article-reader-root">
      {/* Top Navigation */}
      <div className="reader-top-nav">
        <button type="button" className="btn-back" onClick={onBack}>
          <ArrowLeftIcon className="icon-back" />
          <span>Back to Stories</span>
        </button>

        <div className="reader-top-actions">
          <button
            type="button"
            className="btn-reader-action"
            onClick={() => onShare(post)}
            title="Copy share link"
          >
            <ShareIcon className="icon-action" />
            <span>Share</span>
          </button>
          {isOwner && (
            <>
              <button
                type="button"
                className="btn-reader-action"
                onClick={() => onEdit(post)}
                title="Edit story"
              >
                <EditIcon className="icon-action" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                className="btn-reader-action btn-reader-delete"
                onClick={() => onDelete(post)}
                title="Delete story"
              >
                <TrashIcon className="icon-action" />
                <span>Delete</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Article Header */}
      <header className="reader-header">
        <div className="reader-meta-bar">
          <span className="reader-category-pill">{post.category || 'General'}</span>
          <span className="meta-separator">•</span>
          <span className="reader-read-time">
            <ClockIcon className="meta-icon" />
            {post.readingTime || 1} min read
          </span>
          {post.views !== undefined && post.views > 0 && (
            <>
              <span className="meta-separator">•</span>
              <span className="reader-views">{post.views} views</span>
            </>
          )}
        </div>

        <h1 className="reader-title">{post.title}</h1>

        {post.description && (
          <p className="reader-lead-description">{post.description}</p>
        )}

        {/* Author Bio Bar */}
        <div className="reader-author-bar">
          <div className="reader-author-info">
            <div className="reader-avatar-lg">
              {(post.author || 'A').slice(0, 2).toUpperCase()}
            </div>
            <div className="reader-author-meta">
              <span className="reader-author-name">{post.author || 'Anonymous'}</span>
              <span className="reader-pub-dates">
                Published on {formattedDate}
                {updatedDate && ` (Updated ${updatedDate})`}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Cover Image */}
      <div className="reader-hero-image-wrap">
        <img
          src={defaultCover}
          alt={post.title}
          className="reader-hero-image"
          referrerPolicy="no-referrer"
          crossOrigin="anonymous"
          onError={(e) => {
            e.currentTarget.src = '/celestial-card-cover.jpg'
          }}
        />
      </div>

      {/* Main Formatted Content */}
      <div className="reader-body-container">
        <FormattedBody content={post.contents} />

        {/* Article Tags */}
        {Array.isArray(post.tags) && post.tags.length > 0 && (
          <div className="reader-tags-footer">
            <span className="tags-label">Tagged in:</span>
            <div className="reader-tags-list">
              {post.tags.map((tag) => (
                <span key={tag} className="reader-tag-pill">
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Author Footer Card */}
        <div className="reader-author-card">
          <div className="author-card-avatar">
            {(post.author || 'A').slice(0, 2).toUpperCase()}
          </div>
          <div className="author-card-details">
            <h4>Written by {post.author || 'Anonymous'}</h4>
            <p>
              Contributing writer at Lunar Note. Exploring software architecture, design systems, and modern web development.
            </p>
          </div>
        </div>
      </div>

      {/* Related Stories */}
      {relatedPosts && relatedPosts.length > 0 && (
        <section className="reader-related-stories">
          <div className="related-header">
            <h3>Recommended Stories</h3>
            <span className="related-subtitle">More from Lunar Note</span>
          </div>

          <div className="related-grid">
            {relatedPosts.slice(0, 3).map((rel) => (
              <div
                key={rel._id}
                className="related-card"
                onClick={() => onSelectPost(rel._id)}
              >
                <div className="related-image-wrap">
                  <img
                    src={rel.coverImage || '/celestial-card-cover.jpg'}
                    alt={rel.title}
                    className="related-image"
                    referrerPolicy="no-referrer"
                    crossOrigin="anonymous"
                    onError={(e) => {
                      e.currentTarget.src = '/celestial-card-cover.jpg'
                    }}
                  />
                </div>
                <div className="related-info">
                  <span className="related-category">{rel.category || 'General'}</span>
                  <h4 className="related-title">{rel.title}</h4>
                  <span className="related-author">By {rel.author || 'Anonymous'}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </article>
  )
}

ArticleReader.propTypes = {
  post: PropTypes.shape({
    _id: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    contents: PropTypes.string,
    description: PropTypes.string,
    author: PropTypes.string,
    category: PropTypes.string,
    tags: PropTypes.arrayOf(PropTypes.string),
    coverImage: PropTypes.string,
    readingTime: PropTypes.number,
    views: PropTypes.number,
    createdAt: PropTypes.string,
    updatedAt: PropTypes.string,
  }).isRequired,
  relatedPosts: PropTypes.arrayOf(
    PropTypes.shape({
      _id: PropTypes.string.isRequired,
      title: PropTypes.string.isRequired,
      category: PropTypes.string,
      coverImage: PropTypes.string,
      author: PropTypes.string,
    }),
  ),
  onBack: PropTypes.func.isRequired,
  onEdit: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  onSelectPost: PropTypes.func.isRequired,
  onShare: PropTypes.func.isRequired,
  currentUser: PropTypes.shape({
    id: PropTypes.string,
    username: PropTypes.string,
    name: PropTypes.string,
  }),
}
