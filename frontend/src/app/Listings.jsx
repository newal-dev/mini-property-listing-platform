'use client';
import { useEffect, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../lib/api';
import { formatPrice } from '../lib/format';

export default function Listings({ initial, pageSize }) {
    const queryClient = useQueryClient();
    const [token, setToken] = useState(null);
    const [role, setRole] = useState(null);
    const [draft, setDraft] = useState({ location: '', minPrice: '', maxPrice: '' });
    const [filters, setFilters] = useState({ location: '', minPrice: '', maxPrice: '' });
    const [page, setPage] = useState(1);

    // Read the login from localStorage after mount, so server and browser render the same HTML first.
    useEffect(() => {
        setToken(localStorage.getItem('token'));
        try { setRole(JSON.parse(localStorage.getItem('user') || 'null')?.role ?? null); } catch { setRole(null); }
    }, []);

    const isDefaultView = page === 1 && !filters.location && !filters.minPrice && !filters.maxPrice;

    const { data, isLoading, isError, isFetching, refetch } = useQuery({
        queryKey: ['listings', page, filters],
        queryFn: () => {
            const params = new URLSearchParams({ page: String(page), limit: String(pageSize) });
            Object.entries(filters).forEach(([k, v]) => v && params.set(k, v));
            return apiFetch(`/properties?${params}`);
        },
        initialData: isDefaultView && initial ? initial : undefined,
        placeholderData: keepPreviousData,
        retry: 3,
        retryDelay: 4000,
    });

    const canFavorite = token && role === 'USER';
    const { data: favorites = [] } = useQuery({
        queryKey: ['favorites'],
        queryFn: () => apiFetch('/favorites', { headers: { Authorization: `Bearer ${token}` } })
            .then((res) => (res || []).map((f) => f.propertyId)),
        enabled: !!canFavorite,
    });

    const toggleFav = useMutation({
        mutationFn: (id) => apiFetch(`/favorites/${id}`, {
            method: favorites.includes(id) ? 'DELETE' : 'POST',
            headers: { Authorization: `Bearer ${token}` },
        }).catch((err) => {
            // DELETE answers 204 with no body, which apiFetch can't parse as JSON.
            if (err instanceof SyntaxError) return null;
            throw err;
        }),
        onMutate: async (id) => {
            await queryClient.cancelQueries({ queryKey: ['favorites'] });
            const prev = queryClient.getQueryData(['favorites']) || [];
            queryClient.setQueryData(['favorites'], prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
            return { prev };
        },
        onError: (_err, _id, ctx) => queryClient.setQueryData(['favorites'], ctx?.prev),
        onSettled: () => queryClient.invalidateQueries({ queryKey: ['favorites'] }),
    });

    function applyFilters(e) {
        e.preventDefault();
        setFilters(draft);
        setPage(1);
    }

    function clearFilters() {
        const empty = { location: '', minPrice: '', maxPrice: '' };
        setDraft(empty);
        setFilters(empty);
        setPage(1);
    }

    const properties = data?.properties ?? [];
    const inputClass = 'w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-900 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20';

    return (
        <section aria-label="Property listings">
            <form onSubmit={applyFilters} className="mb-6 grid gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm sm:grid-cols-[2fr_1fr_1fr_auto]" role="search">
                <label className="sr-only" htmlFor="f-location">Location</label>
                <input id="f-location" className={inputClass} placeholder="Location, e.g. Bole or Hawassa" value={draft.location}
                    onChange={(e) => setDraft({ ...draft, location: e.target.value })} />
                <label className="sr-only" htmlFor="f-min">Minimum price</label>
                <input id="f-min" className={inputClass} type="number" min="0" placeholder="Min ETB" value={draft.minPrice}
                    onChange={(e) => setDraft({ ...draft, minPrice: e.target.value })} />
                <label className="sr-only" htmlFor="f-max">Maximum price</label>
                <input id="f-max" className={inputClass} type="number" min="0" placeholder="Max ETB" value={draft.maxPrice}
                    onChange={(e) => setDraft({ ...draft, maxPrice: e.target.value })} />
                <div className="flex gap-2">
                    <button type="submit" className="rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800">Search</button>
                    {!isDefaultView && (
                        <button type="button" onClick={clearFilters} className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-zinc-700 hover:bg-zinc-50">Clear</button>
                    )}
                </div>
            </form>

            <div className="mb-4 flex items-center justify-between text-sm text-zinc-600" aria-live="polite">
                <span>{data ? `${data.total} propert${data.total === 1 ? 'y' : 'ies'}` : ''}</span>
                {isFetching && !isLoading && <span>Updating…</span>}
            </div>

            {isLoading && (
                <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center text-zinc-600">
                    Loading listings… The free server can take up to 30 seconds to wake up on the first visit.
                </div>
            )}

            {isError && !data && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-red-800">
                    The listings couldn't load. <button onClick={() => refetch()} className="font-semibold underline">Try again</button>
                </div>
            )}

            {data && properties.length === 0 && (
                <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center text-zinc-600">No properties match your search.</div>
            )}

            <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {properties.map((p) => {
                    const img = p.images?.[0]?.url;
                    const isFav = favorites.includes(p.id);
                    return (
                        <li key={p.id} className="flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
                            <div className="relative aspect-[4/3] bg-zinc-100">
                                {img ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={img} alt={p.title} loading="lazy" className="h-full w-full object-cover" />
                                ) : (
                                    <span className="flex h-full items-center justify-center text-sm text-zinc-400">No photo</span>
                                )}
                                {p.images?.length > 1 && (
                                    <span className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-xs text-white">{p.images.length} photos</span>
                                )}
                            </div>
                            <div className="flex flex-1 flex-col gap-2 p-4">
                                <p className="text-lg font-bold text-emerald-800">{formatPrice(p.price)}</p>
                                <h2 className="font-semibold leading-snug text-zinc-900">{p.title}</h2>
                                <p className="text-sm text-zinc-600">📍 {p.location}</p>
                                <p className="line-clamp-3 text-sm text-zinc-600">{p.description}</p>
                                <div className="mt-auto pt-2">
                                    {canFavorite ? (
                                        <button onClick={() => toggleFav.mutate(p.id)} aria-pressed={isFav}
                                            className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${isFav ? 'border-emerald-700 bg-emerald-700 text-white' : 'border-zinc-300 text-zinc-800 hover:bg-zinc-50'}`}>
                                            {isFav ? '♥ Saved' : '♡ Save'}
                                        </button>
                                    ) : !token ? (
                                        <a href="/login" className="text-sm font-medium text-emerald-700 hover:underline">Sign in to save favourites</a>
                                    ) : null}
                                </div>
                            </div>
                        </li>
                    );
                })}
            </ul>

            {data && data.totalPages > 1 && (
                <nav className="mt-8 flex items-center justify-center gap-3" aria-label="Pages">
                    <button disabled={page <= 1} onClick={() => setPage(page - 1)}
                        className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-zinc-800 disabled:opacity-40">Previous</button>
                    <span className="text-sm text-zinc-600">Page {page} of {data.totalPages}</span>
                    <button disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}
                        className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-zinc-800 disabled:opacity-40">Next</button>
                </nav>
            )}
        </section>
    );
}
