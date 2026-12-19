import Link from 'next/link';
export default function NotFound() {
  return (
    <div className="empty-state">
      <div className="eyebrow">404 / A WRONG TURN</div>
      <h1>This find wandered off.</h1>
      <p>Let’s get you back to the campus collection.</p>
      <Link href="/" className="button">
        Back to marketplace
      </Link>
    </div>
  );
}
