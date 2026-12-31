"use client";
export default function ErrorPage() {
  return (
    <div role="alert" className="paper mx-auto mt-24 max-w-sm p-6 text-center">
      <p className="mb-4">We couldn’t open this page. Check your connection and try again.</p>
      <button className="btn" onClick={() => location.reload()}>Try again</button>
    </div>
  );
}
