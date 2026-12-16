"use client";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex max-w-2xl flex-col items-center gap-4 px-4 py-24 text-center">
      <h1 className="text-2xl font-bold">خطایی رخ داد</h1>
      <p className="text-muted-foreground">
        متأسفانه مشکلی در نمایش صفحه پیش آمد. لطفاً دوباره تلاش کنید.
      </p>
      {error.digest && (
        <p className="text-xs text-muted-foreground">کد خطا: {error.digest}</p>
      )}
      <button
        type="button"
        onClick={reset}
        className="rounded-xl bg-accent px-5 py-2.5 text-sm font-bold text-foreground hover:bg-accent/80"
      >
        تلاش مجدد
      </button>
    </main>
  );
}
