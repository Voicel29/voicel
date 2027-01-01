import CalendarBookingPublic from "@/components/CalendarBookingPublic";

export default async function PublicBookingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <main className="min-h-[100dvh] bg-[#0B0D10] px-4 py-10 text-white sm:px-6 sm:py-16">
      <CalendarBookingPublic slug={slug} />
    </main>
  );
}
