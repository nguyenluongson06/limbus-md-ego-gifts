import { useState, useMemo } from "react";
import {
  GIFTS,
  ALL_KEYWORDS,
  STATUS_EFFECTS,
  DMG_TYPES,
  KEYWORD_LABELS,
  KEYWORD_IMAGE_URLS,
  getGiftImageUrl,
  type Keyword,
  type Gift,
} from "@/data/gifts";
import { Input } from "@/components/ui/input";
import { Search, X } from "lucide-react";

type FilterMode = "any" | "all";

export default function Home() {
  const [search, setSearch] = useState("");
  const [activeKeywords, setActiveKeywords] = useState<Set<Keyword>>(new Set());
  const [filterMode, setFilterMode] = useState<FilterMode>("any");
  const [keywordlessOnly, setKeywordlessOnly] = useState(false);
  const [selectedGift, setSelectedGift] = useState<Gift | null>(null);

  const filteredGifts = useMemo(() => {
    let result = GIFTS;

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter((g) => g.name.toLowerCase().includes(q));
    }

    if (keywordlessOnly) {
      result = result.filter((g) => g.keywords.length === 0);
    } else if (activeKeywords.size > 0) {
      const kws = Array.from(activeKeywords);
      if (filterMode === "any") {
        result = result.filter((g) =>
          kws.some((kw) => g.keywords.includes(kw))
        );
      } else {
        result = result.filter((g) =>
          kws.every((kw) => g.keywords.includes(kw))
        );
      }
    }

    return result;
  }, [search, activeKeywords, filterMode, keywordlessOnly]);

  function toggleKeyword(kw: Keyword) {
    setKeywordlessOnly(false);
    setActiveKeywords((prev) => {
      const next = new Set(prev);
      if (next.has(kw)) {
        next.delete(kw);
      } else {
        next.add(kw);
      }
      return next;
    });
  }

  function toggleKeywordless() {
    setKeywordlessOnly((prev) => !prev);
    if (!keywordlessOnly) {
      setActiveKeywords(new Set());
    }
  }

  function clearFilters() {
    setSearch("");
    setActiveKeywords(new Set());
    setKeywordlessOnly(false);
    setSelectedGift(null);
  }

  const hasFilters = search.trim() !== "" || activeKeywords.size > 0 || keywordlessOnly;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-card px-4 py-3 flex items-center gap-3">
        <img
          src="https://gll-fun.com/images/md-filter/none.webp"
          alt="EGO Gift"
          className="w-8 h-8"
          onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
        />
        <div>
          <h1 className="text-lg font-bold text-foreground leading-none">
            EGO Gift Search
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Limbus Company — Mirror Dungeon
          </p>
        </div>
        <div className="ml-auto text-xs text-muted-foreground">
          {filteredGifts.length} / {GIFTS.length} gifts
        </div>
      </header>

      <div className="flex flex-col lg:flex-row flex-1 min-h-0">
        {/* Sidebar / Filter Panel */}
        <aside className="w-full lg:w-72 border-b lg:border-b-0 lg:border-r border-border bg-card p-4 flex flex-col gap-4 shrink-0">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              data-testid="input-search"
              type="search"
              placeholder="Search gifts..."
              className="pl-8 pr-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                data-testid="button-clear-search"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Filter Mode */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Filter Mode
            </p>
            <div className="flex gap-1 rounded-md border border-border overflow-hidden">
              {(["any", "all"] as FilterMode[]).map((mode) => (
                <button
                  key={mode}
                  data-testid={`button-filter-mode-${mode}`}
                  onClick={() => setFilterMode(mode)}
                  className={`flex-1 py-1 text-xs font-medium transition-colors ${
                    filterMode === mode
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {mode === "any" ? "Match Any" : "Match All"}
                </button>
              ))}
            </div>
          </div>

          {/* Status Effects */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Status Effects
            </p>
            <div className="flex flex-wrap gap-1.5">
              {STATUS_EFFECTS.map((kw) => (
                <KeywordChip
                  key={kw}
                  keyword={kw}
                  active={activeKeywords.has(kw)}
                  onClick={() => toggleKeyword(kw)}
                />
              ))}
            </div>
          </div>

          {/* Damage Types */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Damage Types
            </p>
            <div className="flex flex-wrap gap-1.5">
              {DMG_TYPES.map((kw) => (
                <KeywordChip
                  key={kw}
                  keyword={kw}
                  active={activeKeywords.has(kw)}
                  onClick={() => toggleKeyword(kw)}
                />
              ))}
            </div>
          </div>

          {/* Keywordless / Fuse-only */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Other
            </p>
            <button
              data-testid="chip-keyword-keywordless"
              onClick={toggleKeywordless}
              className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium border transition-all ${
                keywordlessOnly
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-muted/50 text-muted-foreground hover:border-primary/50 hover:text-foreground"
              }`}
            >
              <img
                src="https://gll-fun.com/images/md-filter/none.webp"
                alt="Keywordless"
                className="w-4 h-4 object-contain"
                onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
              />
              Keywordless (Fuse-only)
            </button>
          </div>

          {/* Clear */}
          {hasFilters && (
            <button
              data-testid="button-clear-all"
              onClick={clearFilters}
              className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 self-start"
            >
              Clear all filters
            </button>
          )}
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
          {/* Gift Grid */}
          <div className="flex-1 overflow-y-auto p-4">
            {filteredGifts.length === 0 ? (
              <div className="flex items-center justify-center h-40 text-muted-foreground text-sm">
                No gifts match your filters.
              </div>
            ) : (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(80px,1fr))] gap-2">
                {filteredGifts.map((gift, idx) => (
                  <GiftCard
                    key={`${gift.id}-${idx}`}
                    gift={gift}
                    selected={selectedGift?.id === gift.id && selectedGift?.name === gift.name}
                    onClick={() =>
                      setSelectedGift(
                        selectedGift?.id === gift.id && selectedGift?.name === gift.name ? null : gift
                      )
                    }
                  />
                ))}
              </div>
            )}
          </div>

          {/* Detail Panel */}
          {selectedGift && (
            <div
              data-testid="panel-gift-detail"
              className="w-full lg:w-72 border-t lg:border-t-0 lg:border-l border-border bg-card p-5 flex flex-col gap-3 shrink-0"
            >
              <div className="flex items-start justify-between gap-2">
                <h2
                  data-testid="text-gift-name"
                  className="text-base font-bold text-foreground leading-tight"
                >
                  {selectedGift.name}
                </h2>
                <button
                  data-testid="button-close-detail"
                  onClick={() => setSelectedGift(null)}
                  className="text-muted-foreground hover:text-foreground shrink-0"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <img
                data-testid={`img-gift-${selectedGift.id}`}
                src={getGiftImageUrl(selectedGift.id)}
                alt={selectedGift.name}
                className="w-24 h-24 object-contain self-center"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.opacity = "0.3";
                }}
              />

              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                  Keywords
                </p>
                {selectedGift.keywords.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic">
                    Keywordless
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedGift.keywords.map((kw) => (
                      <KeywordChip
                        key={kw}
                        keyword={kw}
                        active={activeKeywords.has(kw)}
                        onClick={() => toggleKeyword(kw)}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-auto pt-3 border-t border-border">
                <a
                  href={`https://gll-fun.com/limbus/en/mirror-dungeon/gifts`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2"
                >
                  View on Great Limbus Library →
                </a>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function KeywordChip({
  keyword,
  active,
  onClick,
}: {
  keyword: Keyword;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      data-testid={`chip-keyword-${keyword}`}
      onClick={onClick}
      title={KEYWORD_LABELS[keyword]}
      className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium border transition-all ${
        active
          ? "border-primary bg-primary/10 text-primary"
          : "border-border bg-muted/50 text-muted-foreground hover:border-primary/50 hover:text-foreground"
      }`}
    >
      <img
        src={KEYWORD_IMAGE_URLS[keyword]}
        alt={KEYWORD_LABELS[keyword]}
        className="w-4 h-4 object-contain"
        onError={(e) => {
          (e.target as HTMLImageElement).style.display = "none";
        }}
      />
      {KEYWORD_LABELS[keyword]}
    </button>
  );
}

function GiftCard({
  gift,
  selected,
  onClick,
}: {
  gift: Gift;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      data-testid={`card-gift-${gift.id}`}
      onClick={onClick}
      title={gift.name}
      className={`relative flex flex-col items-center gap-1 p-2 rounded-md border text-center transition-all group ${
        selected
          ? "border-primary bg-primary/10 shadow-sm"
          : "border-border bg-card hover:border-primary/50 hover:bg-muted/30"
      }`}
    >
      <img
        src={getGiftImageUrl(gift.id)}
        alt={gift.name}
        className="w-12 h-12 object-contain"
        loading="lazy"
        onError={(e) => {
          (e.target as HTMLImageElement).style.opacity = "0.3";
        }}
      />
      <span className="text-[10px] leading-tight text-muted-foreground group-hover:text-foreground line-clamp-2 w-full">
        {gift.name}
      </span>
      {gift.keywords.length > 0 && (
        <div className="absolute top-1 right-1 flex gap-0.5">
          {gift.keywords.slice(0, 2).map((kw) => (
            <img
              key={kw}
              src={KEYWORD_IMAGE_URLS[kw]}
              alt={KEYWORD_LABELS[kw]}
              className="w-3 h-3 object-contain"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          ))}
        </div>
      )}
    </button>
  );
}
