import React, { useMemo, useState, useCallback } from "react";
import giftsRaw from "@/data/all_gifts.json";
import statusesRaw from "@/data/statuses.json";
import {
  type EgoGift, type Sin, type Status, type Keyword,
  SINS, ALL_FILTERABLE_KEYWORDS, STATUS_KEYWORDS, DMG_KEYWORDS,
  SIN_LABELS, SIN_IMAGE_URLS, KEYWORD_LABELS, KEYWORD_IMAGE_URLS,
  TIER_LABELS, TIER_COLORS,
  getGiftImageUrl, isFuseOnly, isUpgradable, maxGrade,
} from "@/data/types";
import { parseDescription, renderSegments, parseFuseRecipe, extractStatusIds } from "@/utils/parseDescription";

const gifts = giftsRaw as EgoGift[];
const statuses = statusesRaw as Status[];

const statusMap = new Map<string, Status>(statuses.map((s) => [s.id, s]));
const giftMap = new Map<string, EgoGift>(gifts.map((g) => [g.id, g]));

const AVAILABLE_TIERS = [1, 2, 3, 4, 5, 6];

type MatchMode = "any" | "all";

interface Filters {
  name: string;
  description: string;
  tiers: Set<number>;
  sins: Set<Sin>;
  keywords: Set<Keyword>;
  keywordMode: MatchMode;
  keywordless: boolean;
  upgradableOnly: boolean;
  fuseOnly: boolean;
}

const DEFAULT_FILTERS: Filters = {
  name: "",
  description: "",
  tiers: new Set(),
  sins: new Set(),
  keywords: new Set(),
  keywordMode: "any",
  keywordless: false,
  upgradableOnly: false,
  fuseOnly: false,
};

function useFilters() {
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);

  const toggle = useCallback(<K extends keyof Filters>(
    key: K,
    value: Filters[K] extends Set<infer V> ? V : never
  ) => {
    setFilters((prev) => {
      const set = new Set(prev[key] as Set<unknown>);
      if (set.has(value)) set.delete(value); else set.add(value);
      return { ...prev, [key]: set };
    });
  }, []);

  const setName = useCallback((v: string) => setFilters(p => ({ ...p, name: v })), []);
  const setDescription = useCallback((v: string) => setFilters(p => ({ ...p, description: v })), []);
  const setKeywordMode = useCallback((v: MatchMode) => setFilters(p => ({ ...p, keywordMode: v })), []);

  const toggleKeywordless = useCallback(() => {
    setFilters(p => ({
      ...p,
      keywordless: !p.keywordless,
      keywords: !p.keywordless ? new Set() : p.keywords,
    }));
  }, []);

  const toggleKeyword = useCallback((kw: Keyword) => {
    setFilters(p => {
      const next = new Set(p.keywords);
      if (next.has(kw)) next.delete(kw); else next.add(kw);
      return { ...p, keywords: next, keywordless: false };
    });
  }, []);

  const toggleUpgradable = useCallback(() => setFilters(p => ({ ...p, upgradableOnly: !p.upgradableOnly })), []);
  const toggleFuseOnly = useCallback(() => setFilters(p => ({ ...p, fuseOnly: !p.fuseOnly })), []);

  const clearAll = useCallback(() => setFilters(DEFAULT_FILTERS), []);

  const hasAnyFilter =
    filters.name !== "" ||
    filters.description !== "" ||
    filters.tiers.size > 0 ||
    filters.sins.size > 0 ||
    filters.keywords.size > 0 ||
    filters.keywordless ||
    filters.upgradableOnly ||
    filters.fuseOnly;

  return {
    filters, toggle, setName, setDescription, setKeywordMode,
    toggleKeywordless, toggleKeyword, toggleUpgradable, toggleFuseOnly,
    clearAll, hasAnyFilter,
  };
}

function applyFilters(gifts: EgoGift[], f: Filters): EgoGift[] {
  const nameLower = f.name.toLowerCase().trim();
  const descLower = f.description.toLowerCase().trim();

  return gifts.filter((g) => {
    if (nameLower && !g.nameEN.toLowerCase().includes(nameLower)) return false;

    if (descLower) {
      const allDesc = [g.grade1EN, g.grade2EN, g.grade3EN].join(" ").toLowerCase();
      if (!allDesc.includes(descLower)) return false;
    }

    if (f.tiers.size > 0 && !f.tiers.has(g.tier)) return false;
    if (f.sins.size > 0 && !f.sins.has(g.sin)) return false;

    if (f.keywordless) {
      if (g.keyword !== "none") return false;
    } else if (f.keywords.size > 0) {
      const hasKw = (kw: Keyword) => g.keyword === kw;
      if (f.keywordMode === "all") {
        if (![...f.keywords].every(hasKw)) return false;
      } else {
        if (![...f.keywords].some(hasKw)) return false;
      }
    }

    if (f.upgradableOnly && !isUpgradable(g)) return false;
    if (f.fuseOnly && !isFuseOnly(g)) return false;

    return true;
  });
}

function TierBadge({ tier }: { tier: number }) {
  const label = TIER_LABELS[tier] ?? String(tier);
  const colorClass = TIER_COLORS[tier] ?? "text-gray-400";
  return (
    <span className={`text-xs font-bold border rounded px-1 ${colorClass} border-current opacity-80`}>
      {label}
    </span>
  );
}

function SinIcon({ sin, size = 16 }: { sin: Sin; size?: number }) {
  return (
    <img
      src={SIN_IMAGE_URLS[sin]}
      alt={SIN_LABELS[sin]}
      title={SIN_LABELS[sin]}
      width={size}
      height={size}
      className="object-contain inline-block"
      onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
    />
  );
}

function KeywordIcon({ keyword, size = 16 }: { keyword: Keyword; size?: number }) {
  const url = KEYWORD_IMAGE_URLS[keyword];
  if (!url) return null;
  return (
    <img
      src={url}
      alt={KEYWORD_LABELS[keyword]}
      title={KEYWORD_LABELS[keyword]}
      width={size}
      height={size}
      className="object-contain inline-block"
      onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
    />
  );
}

function GiftCard({ gift, selected, onClick }: { gift: EgoGift; selected: boolean; onClick: () => void }) {
  const upgradable = isUpgradable(gift);
  const fuse = isFuseOnly(gift);

  return (
    <button
      onClick={onClick}
      className={`
        group relative flex flex-col items-center gap-1.5 p-2 rounded-lg border transition-all text-left
        ${selected
          ? "border-primary bg-primary/10 shadow-[0_0_12px_2px_hsl(var(--primary)/0.3)]"
          : "border-border/50 bg-card hover:border-primary/60 hover:bg-card/80"}
      `}
    >
      <div className="relative w-full aspect-square rounded overflow-hidden bg-black/30">
        <img
          src={getGiftImageUrl(gift.id)}
          alt={gift.nameEN}
          className="w-full h-full object-contain"
          loading="lazy"
          onError={(e) => {
            (e.target as HTMLImageElement).src =
              "https://gll-fun.com/images/md-gifts/gift_0.webp";
          }}
        />
        {upgradable && (
          <span className="absolute top-0.5 right-0.5 text-[9px] bg-amber-500/80 text-black rounded px-0.5 font-bold leading-tight">↑</span>
        )}
        {fuse && (
          <span className="absolute bottom-0.5 left-0.5 text-[9px] bg-blue-500/80 text-white rounded px-0.5 font-bold leading-tight">⚗</span>
        )}
      </div>
      <div className="w-full flex items-center justify-between gap-1">
        <div className="flex items-center gap-1 flex-shrink-0">
          <SinIcon sin={gift.sin} size={12} />
          {gift.keyword !== "none" && <KeywordIcon keyword={gift.keyword} size={12} />}
        </div>
        <TierBadge tier={gift.tier} />
      </div>
      <p className="text-[11px] leading-tight text-center text-foreground/90 line-clamp-2 w-full">
        {gift.nameEN}
      </p>
    </button>
  );
}

function StatusCard({ status }: { status: Status }) {
  const [segments] = useMemo(() => {
    const raw = status.descriptionEN ?? "";
    return parseDescription(raw, statusMap);
  }, [status]);

  return (
    <div className="border border-border/50 rounded-lg p-3 bg-black/20">
      <p className="text-xs font-semibold text-primary mb-1">{status.nameEN}</p>
      <p className="text-[11px] text-foreground/75 leading-relaxed">
        {renderSegments(segments)}
      </p>
    </div>
  );
}

function FuseRecipeDisplay({ obtainEN }: { obtainEN: string }) {
  const parts = parseFuseRecipe(obtainEN);
  if (parts.length === 0) return null;

  return (
    <div className="mt-2 p-2 rounded bg-blue-950/30 border border-blue-800/30">
      <p className="text-[10px] font-semibold text-blue-300 mb-1.5 uppercase tracking-wider">Recipe</p>
      <div className="flex flex-wrap items-center gap-2">
        {parts.map((id, i) => {
          const g = giftMap.get(id);
          return (
            <React.Fragment key={id}>
              {i > 0 && <span className="text-xs text-foreground/40">+</span>}
              <div className="flex items-center gap-1">
                <img
                  src={getGiftImageUrl(id)}
                  alt={g?.nameEN ?? id}
                  className="w-6 h-6 object-contain rounded"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                />
                <span className="text-[11px] text-foreground/80">{g?.nameEN ?? id}</span>
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}

function GiftDetail({ gift }: { gift: EgoGift }) {
  const grades = useMemo(() => {
    const g: number[] = [1];
    if (gift.grade2EN?.trim()) g.push(2);
    if (gift.grade3EN?.trim()) g.push(3);
    return g;
  }, [gift]);

  const [selectedGrade, setSelectedGrade] = useState(1);

  React.useEffect(() => {
    setSelectedGrade(1);
  }, [gift.id]);

  const gradeText = useMemo(() => {
    if (selectedGrade === 3 && gift.grade3EN) return gift.grade3EN;
    if (selectedGrade === 2 && gift.grade2EN) return gift.grade2EN;
    return gift.grade1EN ?? "";
  }, [gift, selectedGrade]);

  const [segments, referencedIds] = useMemo(() => {
    return parseDescription(gradeText, statusMap);
  }, [gradeText]);

  const referencedStatuses = useMemo(() => {
    return [...referencedIds]
      .map(id => statusMap.get(id))
      .filter(Boolean) as Status[];
  }, [referencedIds]);

  const fuse = isFuseOnly(gift);
  const mg = maxGrade(gift);

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex gap-3 items-start">
        <img
          src={getGiftImageUrl(gift.id)}
          alt={gift.nameEN}
          className="w-16 h-16 object-contain rounded-lg border border-border/40 bg-black/30 flex-shrink-0"
          onError={(e) => {
            (e.target as HTMLImageElement).src = "https://gll-fun.com/images/md-gifts/gift_0.webp";
          }}
        />
        <div className="flex-1 min-w-0">
          <h2 className="text-base font-semibold text-foreground leading-tight mb-1">
            {gift.nameEN}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <TierBadge tier={gift.tier} />
            <div className="flex items-center gap-1 text-xs text-foreground/60">
              <SinIcon sin={gift.sin} size={14} />
              <span>{SIN_LABELS[gift.sin]}</span>
            </div>
            {gift.keyword !== "none" && (
              <div className="flex items-center gap-1 text-xs text-foreground/60">
                <KeywordIcon keyword={gift.keyword} size={14} />
                <span>{KEYWORD_LABELS[gift.keyword]}</span>
              </div>
            )}
            {fuse && (
              <span className="text-[10px] bg-blue-500/20 text-blue-300 border border-blue-500/30 rounded px-1 font-medium">
                Fuse Only
              </span>
            )}
            {mg > 1 && (
              <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded px-1 font-medium">
                Upgradable
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Fuse recipe */}
      {fuse && <FuseRecipeDisplay obtainEN={gift.obtainEN} />}

      {/* Grade selector */}
      {grades.length > 1 && (
        <div className="flex gap-1.5">
          {grades.map((g) => (
            <button
              key={g}
              onClick={() => setSelectedGrade(g)}
              className={`
                px-3 py-1 rounded text-xs font-semibold border transition-colors
                ${selectedGrade === g
                  ? "bg-primary text-primary-foreground border-primary"
                  : "border-border/50 text-foreground/60 hover:border-primary/60 hover:text-foreground"}
              `}
            >
              Grade {g}
            </button>
          ))}
        </div>
      )}

      {/* Description */}
      <div className="text-[12.5px] leading-relaxed text-foreground/85">
        {renderSegments(segments)}
      </div>

      {/* Status cards */}
      {referencedStatuses.length > 0 && (
        <div>
          <p className="text-[10px] font-semibold text-foreground/40 uppercase tracking-wider mb-2">
            Status Effects
          </p>
          <div className="flex flex-col gap-2">
            {referencedStatuses.map((s) => (
              <StatusCard key={s.id} status={s} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Chip({
  active, onClick, children, className = "",
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`
        flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border transition-all
        ${active
          ? "bg-primary/20 border-primary text-primary font-semibold"
          : "border-border/40 text-foreground/60 hover:border-primary/60 hover:text-foreground"}
        ${className}
      `}
    >
      {children}
    </button>
  );
}

export default function Home() {
  const {
    filters, toggle, setName, setDescription, setKeywordMode,
    toggleKeywordless, toggleKeyword, toggleUpgradable, toggleFuseOnly,
    clearAll, hasAnyFilter,
  } = useFilters();

  const [selected, setSelected] = useState<EgoGift | null>(null);

  const filtered = useMemo(() => applyFilters(gifts, filters), [filters]);

  const handleGiftClick = useCallback((g: EgoGift) => {
    setSelected(prev => prev?.id === g.id ? null : g);
  }, []);

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      {/* ── Sidebar ─────────────────────────────── */}
      <aside className="w-56 flex-shrink-0 border-r border-border/30 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-3 py-3 border-b border-border/30">
          <h1 className="text-sm font-bold text-primary tracking-wide uppercase">EGO Gifts</h1>
          <p className="text-[10px] text-foreground/40">Mirror Dungeon</p>
        </div>

        {/* Filters */}
        <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4 text-xs">

          {/* Name search */}
          <div>
            <label className="block text-[10px] font-semibold text-foreground/40 uppercase tracking-wider mb-1">Name</label>
            <input
              type="text"
              value={filters.name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Search name…"
              className="w-full bg-black/30 border border-border/40 rounded px-2 py-1.5 text-xs placeholder:text-foreground/30 focus:outline-none focus:border-primary/60"
            />
          </div>

          {/* Description search */}
          <div>
            <label className="block text-[10px] font-semibold text-foreground/40 uppercase tracking-wider mb-1">Description</label>
            <input
              type="text"
              value={filters.description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Search description…"
              className="w-full bg-black/30 border border-border/40 rounded px-2 py-1.5 text-xs placeholder:text-foreground/30 focus:outline-none focus:border-primary/60"
            />
          </div>

          {/* Tier */}
          <div>
            <label className="block text-[10px] font-semibold text-foreground/40 uppercase tracking-wider mb-1.5">Tier</label>
            <div className="flex flex-wrap gap-1.5">
              {AVAILABLE_TIERS.map((t) => (
                <button
                  key={t}
                  onClick={() => toggle("tiers", t as any)}
                  className={`
                    px-2 py-0.5 rounded border text-xs font-bold transition-all
                    ${filters.tiers.has(t)
                      ? `bg-primary/20 border-primary ${TIER_COLORS[t]}`
                      : `border-border/40 ${TIER_COLORS[t]} opacity-50 hover:opacity-80`}
                  `}
                >
                  {TIER_LABELS[t]}
                </button>
              ))}
            </div>
          </div>

          {/* Sin affinity */}
          <div>
            <label className="block text-[10px] font-semibold text-foreground/40 uppercase tracking-wider mb-1.5">Sin Affinity</label>
            <div className="flex flex-wrap gap-1.5">
              {SINS.map((sin) => (
                <button
                  key={sin}
                  onClick={() => toggle("sins", sin)}
                  title={SIN_LABELS[sin]}
                  className={`
                    w-8 h-8 rounded border flex items-center justify-center transition-all
                    ${filters.sins.has(sin)
                      ? "border-primary bg-primary/20"
                      : "border-border/40 opacity-50 hover:opacity-80 hover:border-primary/50"}
                  `}
                >
                  <SinIcon sin={sin} size={18} />
                </button>
              ))}
            </div>
          </div>

          {/* Keywords */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[10px] font-semibold text-foreground/40 uppercase tracking-wider">Keyword</label>
              <div className="flex items-center gap-0.5 border border-border/40 rounded overflow-hidden">
                {(["any", "all"] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setKeywordMode(m)}
                    className={`px-1.5 py-0.5 text-[9px] font-bold uppercase transition-colors ${
                      filters.keywordMode === m
                        ? "bg-primary/30 text-primary"
                        : "text-foreground/40 hover:text-foreground/70"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-[9px] text-foreground/30 mb-1.5 italic">Status effects</p>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {STATUS_KEYWORDS.map((kw) => (
                <Chip
                  key={kw}
                  active={filters.keywords.has(kw)}
                  onClick={() => toggleKeyword(kw)}
                >
                  <KeywordIcon keyword={kw} size={12} />
                  {KEYWORD_LABELS[kw]}
                </Chip>
              ))}
            </div>
            <p className="text-[9px] text-foreground/30 mb-1.5 italic">Damage type</p>
            <div className="flex flex-wrap gap-1.5">
              {DMG_KEYWORDS.map((kw) => (
                <Chip
                  key={kw}
                  active={filters.keywords.has(kw)}
                  onClick={() => toggleKeyword(kw)}
                >
                  <KeywordIcon keyword={kw} size={12} />
                  {KEYWORD_LABELS[kw]}
                </Chip>
              ))}
            </div>
          </div>

          {/* Other toggles */}
          <div>
            <label className="block text-[10px] font-semibold text-foreground/40 uppercase tracking-wider mb-1.5">Other</label>
            <div className="flex flex-col gap-1.5">
              <Chip active={filters.keywordless} onClick={toggleKeywordless}>
                Keywordless
              </Chip>
              <Chip active={filters.upgradableOnly} onClick={toggleUpgradable}>
                Upgradable
              </Chip>
              <Chip active={filters.fuseOnly} onClick={toggleFuseOnly}>
                ⚗ Fuse Only
              </Chip>
            </div>
          </div>
        </div>

        {/* Footer: count + clear */}
        <div className="px-3 py-2 border-t border-border/30 flex items-center justify-between">
          <span className="text-[10px] text-foreground/40">
            {filtered.length} / {gifts.length}
          </span>
          {hasAnyFilter && (
            <button
              onClick={clearAll}
              className="text-[10px] text-foreground/50 hover:text-foreground transition-colors"
            >
              Clear all
            </button>
          )}
        </div>
      </aside>

      {/* ── Gift grid ───────────────────────────── */}
      <main className={`flex-1 overflow-y-auto p-3 ${selected ? "w-0 min-w-0" : ""}`}>
        {filtered.length === 0 ? (
          <div className="flex items-center justify-center h-full text-foreground/30 text-sm">
            No gifts match the current filters.
          </div>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(90px,1fr))] gap-2">
            {filtered.map((g, idx) => (
              <GiftCard
                key={`${g.id}-${idx}`}
                gift={g}
                selected={selected?.id === g.id && selected?.nameEN === g.nameEN}
                onClick={() => handleGiftClick(g)}
              />
            ))}
          </div>
        )}
      </main>

      {/* ── Detail panel ────────────────────────── */}
      {selected && (
        <aside className="w-80 flex-shrink-0 border-l border-border/30 flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-3 py-2 border-b border-border/30">
            <span className="text-[10px] font-semibold text-foreground/40 uppercase tracking-wider">Gift Info</span>
            <button
              onClick={() => setSelected(null)}
              className="text-foreground/40 hover:text-foreground transition-colors text-lg leading-none"
              aria-label="Close"
            >
              ×
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4">
            <GiftDetail gift={selected} />
          </div>
        </aside>
      )}
    </div>
  );
}
