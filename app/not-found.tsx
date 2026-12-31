import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-5 py-16 text-center">
      <div className="paper p-8">
        <h1 className="mb-5 font-head text-4xl font-semibold">There’s no page here.</h1>
        <Link href="/" className="btn">Back to the desk</Link>
      </div>
    </main>
  );
}
