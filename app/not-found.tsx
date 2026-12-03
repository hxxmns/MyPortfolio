import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-6 text-center">
      <div>
        <p className="font-mono text-sm tracking-widest text-ember">ERROR 404</p>
        <h1 className="mt-4 text-5xl font-bold tracking-tight text-white sm:text-7xl">Page not found</h1>
        <p className="mx-auto mt-5 max-w-md leading-relaxed text-stone-400">
          The page you&apos;re looking for doesn&apos;t exist or may have been moved.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-ember to-rouge px-7 py-3 text-sm font-semibold text-black shadow-glow transition hover:scale-105 active:scale-95"
        >
          ← Back to home
        </Link>
      </div>
    </main>
  );
}
