import Listings from './Listings';

// The first page of listings is rendered on the server and refreshed every 5 minutes,
// so visitors and search engines get real content immediately.
export const revalidate = 300;

const PAGE_SIZE = 9;

async function getInitialListings() {
    try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/properties?page=1&limit=${PAGE_SIZE}`, {
            next: { revalidate },
            // The free API server can be asleep; don't hold the page hostage while it wakes.
            signal: AbortSignal.timeout(8000),
        });
        if (!res.ok) return null;
        return await res.json();
    } catch {
        return null; // The browser will fetch the listings instead.
    }
}

export default async function HomePage() {
    const initial = await getInitialListings();

    return (
        <main className="mx-auto max-w-6xl px-5 py-10">
            <header className="mb-8">
                <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">Homes and spaces across Ethiopia</p>
                <h1 className="mt-2 text-3xl font-extrabold text-zinc-900 sm:text-4xl">Find your next place</h1>
                <p className="mt-3 max-w-2xl text-zinc-600">
                    Browse apartments, villas and commercial spaces from verified owners. Sign in to save favourites,
                    or list your own property as an owner.
                </p>
            </header>
            <Listings initial={initial} pageSize={PAGE_SIZE} />
        </main>
    );
}
