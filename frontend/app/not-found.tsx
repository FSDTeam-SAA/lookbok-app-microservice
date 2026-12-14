import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div>
        <p className="glow-title text-5xl">404</p>
        <p className="mt-4 text-ash">nothing here yet</p>
        <Link href="/" className="mt-6 inline-block rounded-full border border-blood-500 px-5 py-2 text-ink hover:border-blood-400">
          back to the lookbook
        </Link>
      </div>
    </main>
  );
}
