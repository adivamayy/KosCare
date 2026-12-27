export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main
      lang="id"
      className="mx-auto w-full max-w-sm flex-1 space-y-8 px-4 py-16 font-[family-name:var(--font-geist-sans)]"
    >
      <p className="text-lg font-semibold">KosCare</p>
      {children}
    </main>
  );
}
