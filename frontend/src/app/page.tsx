"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useApp } from "@/lib/AppContext";
import { fmtRange } from "@/lib/format";
import { DEFAULT_FILTERS, type Card, type Filters } from "@/lib/types";
import SearchBar, { type SearchValue } from "@/components/SearchBar";
import ListingCard, { CardSkeletons } from "@/components/ListingCard";
import FilterModal, { activeFilterCount } from "@/components/FilterModal";
import HomeRows from "@/components/HomeRows";
import ExploreMap from "@/components/ExploreMap";
import { ChevronIcon, SlidersIcon } from "@/components/ui";

const PAGE_SIZE = 12;

const QUICK_AMENITIES = [
  { name: "Wifi", label: "Wifi" },
  { name: "Kitchen", label: "Kitchen" },
  { name: "Washer", label: "Washing machine" },
  { name: "Free parking", label: "Free parking" },
  { name: "Air conditioning", label: "Air conditioning" },
  { name: "Pool", label: "Pool" },
  { name: "Pets allowed", label: "Allows pets" },
  { name: "TV", label: "TV" },
];

export default function ExplorePage() {
  const {
    ready, user, meta, toast,
    homeTab, setHomeTab,
    searchActive, setSearchActive, setSearchSummary,
    searchTrigger, resetSignal, resetHome,
  } = useApp();
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [cards, setCards] = useState<Card[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [searchExpanded, setSearchExpanded] = useState(false);
  const [stuck, setStuck] = useState(false);
  const [catLeft, setCatLeft] = useState(false);
  const [catRight, setCatRight] = useState(false);
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [mapExpanded, setMapExpanded] = useState(false);
  const [mobileMap, setMobileMap] = useState(false);

  const reqId = useRef(0);
  const sentinel = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const catsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (resetSignal > 0) {
      setFilters(DEFAULT_FILTERS);
      setSearchExpanded(false);
      setMapExpanded(false);
      setMobileMap(false);
    }
  }, [resetSignal]);

  useEffect(() => {
    if (searchTrigger > 0) {
      setSearchExpanded(true);
    }
  }, [searchTrigger]);

  // (Re)load the first page whenever filters or the active user change.
  useEffect(() => {
    if (!ready) return;
    const id = ++reqId.current;
    setLoading(true);
    api.search(filters, 1, PAGE_SIZE)
      .then((r) => {
        if (id !== reqId.current) return;
        setCards(r.results); setTotal(r.total); setPage(1); setHasMore(r.has_more);
      })
      .catch((e: Error) => { if (id === reqId.current) { setCards([]); setTotal(0); setHasMore(false); toast(e.message, "error"); } })
      .finally(() => { if (id === reqId.current) setLoading(false); });
  }, [filters, ready, user?.id, toast]);

  const loadMore = useCallback(() => {
    if (loading || loadingMore || !hasMore) return;
    const id = reqId.current;
    setLoadingMore(true);
    api.search(filters, page + 1, PAGE_SIZE)
      .then((r) => {
        if (id !== reqId.current) return;
        setCards((c) => [...c, ...r.results.filter((n) => !c.some((x) => x.id === n.id))]);
        setPage(r.page); setHasMore(r.has_more);
      })
      .catch((e: Error) => toast(e.message, "error"))
      .finally(() => setLoadingMore(false));
  }, [filters, page, hasMore, loading, loadingMore, toast]);

  // Infinite scroll
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => e[0].isIntersecting && loadMore(), { rootMargin: "600px" });
    io.observe(el);
    return () => io.disconnect();
  }, [loadMore]);

  // Pill bar shadow once it sticks
  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > (bar.current?.offsetTop ?? 0) - 80);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const count = activeFilterCount(filters, meta);
  const searching = !!(filters.location || filters.checkIn || filters.guests);
  const showCatbar = searchActive || searching || count > 0 || filters.category !== "trending";
  const isHome = homeTab === "all" && !showCatbar;

  const syncCats = useCallback(() => {
    const el = catsRef.current;
    if (!el) return;
    setCatLeft(el.scrollLeft > 4);
    setCatRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    syncCats();
    window.addEventListener("resize", syncCats);
    return () => window.removeEventListener("resize", syncCats);
  }, [syncCats, meta?.categories.length, showCatbar]);

  const scrollCats = (d: number) => {
    catsRef.current?.scrollBy({ left: d * 320, behavior: "smooth" });
  };

  const handleSearch = (v: SearchValue) => {
    setFilters((f) => ({ ...f, ...v }));
    setSearchSummary(v);
    setSearchActive(true);
    setSearchExpanded(false);
  };

  const handlePickLocation = (loc: string) => {
    const next = { location: loc, checkIn: "", checkOut: "", guests: 0 };
    setFilters((f) => ({ ...f, location: loc }));
    setSearchSummary(next);
    setSearchActive(true);
    setSearchExpanded(false);
  };

  const toggleAmenityPill = (name: string) => {
    setFilters((f) => ({
      ...f,
      amenities: f.amenities.includes(name)
        ? f.amenities.filter((a) => a !== name)
        : [...f.amenities, name],
    }));
  };

  const query = filters.checkIn && filters.checkOut
    ? `?check_in=${filters.checkIn}&check_out=${filters.checkOut}${filters.guests ? `&guests=${filters.guests}` : ""}`
    : filters.guests ? `?guests=${filters.guests}` : "";
  const datesLabel = filters.checkIn && filters.checkOut ? fmtRange(filters.checkIn, filters.checkOut) : "";

  const resultsHeader = !loading && (
    <div className="results-bar">
      <div className="row gap12">
        <span className="results-count">
          {total} {total === 1 ? "home" : "homes"}
          {searching && filters.location ? ` in “${filters.location}”` : ""}
        </span>
        {(searchActive || searching || count > 0 || filters.category !== "trending" || homeTab === "homes") && (
          <button type="button" className="link" onClick={resetHome}>Reset all</button>
        )}
      </div>
      <span className="results-note hide-sm">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="var(--brand)" aria-hidden="true">
          <path d="M21.41 11.58l-9-9C12.05 2.22 11.55 2 11 2H4c-1.1 0-2 .9-2 2v7c0 .55.22 1.05.59 1.42l9 9c.36.36.86.58 1.41.58.55 0 1.05-.22 1.41-.59l7-7c.37-.36.59-.86.59-1.41 0-.55-.23-1.06-.59-1.42zM5.5 7C4.67 7 4 6.33 4 5.5S4.67 4 5.5 4 7 4.67 7 5.5 6.33 7 5.5 7z" />
        </svg>
        <span>Nightly prices before fees</span>
      </span>
    </div>
  );

  const cardsBlock = !loading && cards.length === 0 ? (
    <div className="empty">
      <h2>No exact matches</h2>
      <p className="muted">Try changing or removing some of your filters or dates.</p>
      <button type="button" className="btn btn-outline" onClick={resetHome}>Remove all filters</button>
    </div>
  ) : (
    <>
      <div className={showCatbar ? "split-grid" : "grid"}>
        {loading ? <CardSkeletons n={showCatbar ? 6 : 8} /> : cards.map((c) => (
          <ListingCard key={c.id} card={c} query={query} datesLabel={datesLabel} onHover={setHoveredId} />
        ))}
        {loadingMore && <CardSkeletons n={showCatbar ? 2 : 4} />}
      </div>
      <div ref={sentinel} className="sentinel" />
      {hasMore && !loading && (
        <div className="more">
          <button type="button" className="btn btn-dark" onClick={loadMore} disabled={loadingMore}>
            {loadingMore ? "Loading…" : "Show more"}
          </button>
        </div>
      )}
    </>
  );

  return (
    <>
      <div className={`search-band ${searchActive && !searchExpanded ? "search-band-collapsed" : ""}`}>
        <div className="container">
          <SearchBar
            value={{ location: filters.location, checkIn: filters.checkIn, checkOut: filters.checkOut, guests: filters.guests }}
            onSearch={handleSearch}
          />
        </div>
      </div>

      <div className={`catbar ${stuck ? "stuck" : ""} ${!showCatbar ? "hide" : ""}`} ref={bar}>
        <div className="container catbar-inner">
          <button type="button" className="filter-btn" onClick={() => setShowFilters(true)}>
            <SlidersIcon size={15} />
            <span className="t">Filters</span>
            {count > 0 && <span className="count">{count}</span>}
          </button>

          <span className="catbar-sep hide-sm" />

          <div className="cats-wrap">
            {catLeft && (
              <button type="button" className="cat-arrow left hide-sm" onClick={() => scrollCats(-1)} aria-label="Scroll filters left">
                <ChevronIcon dir="left" size={12} />
              </button>
            )}
            <div className="cats" role="tablist" ref={catsRef} onScroll={syncCats}>
              {QUICK_AMENITIES.map((a) => {
                const on = filters.amenities.includes(a.name);
                return (
                  <button
                    type="button"
                    key={a.name}
                    aria-pressed={on}
                    className={`cat-pill ${on ? "active" : ""}`}
                    onClick={() => toggleAmenityPill(a.name)}
                  >
                    <span>{a.label}</span>
                  </button>
                );
              })}

              {meta?.categories.filter((c) => c.id !== "trending").map((c) => {
                const active = filters.category === c.id;
                return (
                  <button
                    type="button"
                    key={c.id}
                    role="tab"
                    aria-selected={active}
                    className={`cat-pill ${active ? "active" : ""}`}
                    onClick={() => setFilters((f) => ({
                      ...f,
                      category: active ? "trending" : c.id,
                    }))}
                  >
                    <span>{c.label}</span>
                  </button>
                );
              })}
            </div>
            {catRight && (
              <button type="button" className="cat-arrow right hide-sm" onClick={() => scrollCats(1)} aria-label="Scroll filters right">
                <ChevronIcon dir="right" size={12} />
              </button>
            )}
          </div>
        </div>
      </div>

      {isHome ? (
        <HomeRows
          onPick={handlePickLocation}
          onExploreAll={() => setHomeTab("homes")}
        />
      ) : showCatbar ? (
        <>
          <div className={`container search-split ${mapExpanded ? "map-only" : ""} ${mobileMap ? "mobile-map-on" : ""}`}>
            <div className="search-split-left">
              {resultsHeader}
              {cardsBlock}
            </div>
            <div className="search-split-right">
              <ExploreMap
                cards={cards}
                hoveredId={hoveredId}
                onHover={setHoveredId}
                expanded={mapExpanded}
                onToggleExpand={() => setMapExpanded((v) => !v)}
                query={query}
              />
            </div>
          </div>

          <button
            type="button"
            className="mobile-map-toggle"
            onClick={() => setMobileMap((v) => !v)}
          >
            <span>{mobileMap ? "Show list" : "Map"}</span>
            {mobileMap ? (
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M2 4h12M2 8h12M2 12h12" strokeLinecap="round" />
              </svg>
            ) : (
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M1.5 3.5l4.2-1.5 4.6 1.5 4.2-1.5v10.5l-4.2 1.5-4.6-1.5-4.2 1.5V3.5z" />
              </svg>
            )}
          </button>
        </>
      ) : (
        <div className="container">
          {resultsHeader}
          {cardsBlock}
        </div>
      )}

      {showFilters && meta && (
        <FilterModal
          meta={meta}
          filters={filters}
          onApply={(next) => { setFilters(next); setSearchActive(true); }}
          onClose={() => setShowFilters(false)}
        />
      )}
    </>
  );
}
