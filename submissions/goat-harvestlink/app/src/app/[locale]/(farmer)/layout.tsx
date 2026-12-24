/**
 * Turned toward the farmer or read aloud, so there is no menu and nothing about the agent's
 * other work. Each page checks the session.
 */
export default function FarmerLayout({ children }: LayoutProps<"/[locale]">) {
  return (
    <main id="content" className="mx-auto flex max-w-[720px] flex-col gap-6 px-4 py-6">
      {children}
    </main>
  );
}
