import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-8">
      <main className="max-w-2xl w-full text-center space-y-10">
        <h1 className="text-4xl font-bold tracking-tight text-slate-100 sm:text-5xl">
          AI Trading Coach
        </h1>
        <p className="text-lg text-slate-400 leading-relaxed">
          Stay disciplined. Verify your setups against your playbook and reference patterns—with voice and vision.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
          <Link
            href="/dashboard"
            className="inline-flex h-12 items-center justify-center rounded-full bg-emerald-600 px-8 font-semibold text-white hover:bg-emerald-700 transition-colors"
          >
            Open Dashboard
          </Link>
          <Link
            href="/library"
            className="inline-flex h-12 items-center justify-center rounded-full border border-slate-700 bg-slate-900 px-8 font-semibold text-slate-200 hover:bg-slate-800 transition-colors"
          >
            Pattern Library
          </Link>
          <Link
            href="/login"
            className="inline-flex h-12 items-center justify-center rounded-full border border-slate-700 px-8 font-medium text-slate-400 hover:text-slate-200 hover:border-slate-600 transition-colors"
          >
            Sign In
          </Link>
        </div>

        <p className="text-sm text-slate-500 pt-8">
          Voice + chart upload → Coach checks your rules and your saved &quot;A+&quot; patterns.
        </p>
      </main>
    </div>
  );
}
