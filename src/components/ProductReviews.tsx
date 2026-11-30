import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { MessageSquare, Star } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { addReview, getProductReviews, type ProductReview } from "../services/reviewService";

const ratingLabels: Record<number, string> = {
  5: "Excellent",
  4: "Good",
  3: "Average",
  2: "Poor",
  1: "Very poor",
};

export default function ProductReviews({ productId }: { productId: string }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    getProductReviews(productId)
      .then((data) => { if (active) setReviews(data); })
      .catch((loadError) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load customer reviews.");
      })
      .finally(() => { if (active) setLoading(false); });

    return () => { active = false; };
  }, [productId]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) {
      navigate("/login");
      return;
    }

    setSaving(true);
    setMessage("");
    setError("");
    try {
      await addReview(productId, rating, comment);
      setComment("");
      setRating(5);
      setReviews(await getProductReviews(productId));
      setMessage("Your review has been submitted.");
    } catch (submitError) {
      const duplicate = typeof submitError === "object" && submitError !== null && "code" in submitError && submitError.code === "23505";
      setError(duplicate
        ? "You have already reviewed this product. Each customer can leave one review per product."
        : submitError instanceof Error ? submitError.message : "Could not submit your review.");
    } finally {
      setSaving(false);
    }
  }

  const averageRating = reviews.length
    ? reviews.reduce((total, review) => total + review.rating, 0) / reviews.length
    : 0;

  return (
    <section className="product-reviews" aria-labelledby="product-reviews-title">
      <header className="reviews-heading">
        <div><span className="eyebrow">CUSTOMER FEEDBACK</span><h2 id="product-reviews-title">Reviews</h2></div>
        {reviews.length > 0 && (
          <div className="reviews-summary" aria-label={`${averageRating.toFixed(1)} out of 5 stars from ${reviews.length} reviews`}>
            <Star size={19} fill="currentColor" />
            <strong>{averageRating.toFixed(1)}</strong>
            <span>({reviews.length} {reviews.length === 1 ? "review" : "reviews"})</span>
          </div>
        )}
      </header>

      <form className="review-form" onSubmit={(event) => void handleSubmit(event)}>
        <h3>Write a Review</h3>
        {!user && <p className="review-sign-in-note">Sign in to share your experience.</p>}
        <label htmlFor="review-rating">Your rating</label>
        <select id="review-rating" value={rating} onChange={(event) => setRating(Number(event.target.value))}>
          {[5, 4, 3, 2, 1].map((value) => (
            <option key={value} value={value}>{"★".repeat(value)} - {ratingLabels[value]}</option>
          ))}
        </select>
        <label htmlFor="review-comment">Your review</label>
        <textarea id="review-comment" value={comment} onChange={(event) => setComment(event.target.value)} rows={4} maxLength={1000} placeholder="Share your experience with this product..." required />
        <div className="review-form-footer">
          <small>{comment.length}/1000 characters</small>
          <button type="submit" disabled={saving}>{saving ? "Submitting…" : user ? "Submit Review" : "Sign in to Review"}</button>
        </div>
        {error && <p className="review-feedback error" role="alert">{error}</p>}
        {message && <p className="review-feedback success" role="status">{message}</p>}
      </form>

      <div className="review-list" aria-live="polite">
        {loading ? (
          <p className="reviews-placeholder">Loading reviews…</p>
        ) : error && reviews.length === 0 ? (
          <p className="reviews-placeholder" role="alert">{error}</p>
        ) : reviews.length === 0 ? (
          <div className="reviews-placeholder"><MessageSquare size={22} /><p>No reviews yet. Be the first to review this product.</p></div>
        ) : reviews.map((review) => (
          <article className="review-card" key={review.id}>
            <div className="review-card-heading">
              <span>Customer review</span>
              <time dateTime={review.created_at}>{new Date(review.created_at).toLocaleDateString()}</time>
            </div>
            <p className="review-stars" aria-label={`${review.rating} out of 5 stars`}>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</p>
            <p className="review-comment">{review.comment}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
