// CardPool.jsx
// Displays available cards with sorting, filtering, text search,
// quantity indicators, and faction-lock awareness.

import { useState, useMemo } from 'react';
import { neutralColor } from '../data/cardData';

// ── Sort helper ───────────────────────────────────────────────────────────────
function getSortGroup(card) {
  if (card.type === 'leader') return 0;
  if (card.isHero) return 1;
  if (!card.isSpecial) return 2;
  return 3;
}

function sortCards(cards) {
  return [...cards].sort((a, b) => {
    const groupA = getSortGroup(a);
    const groupB = getSortGroup(b);
    if (groupA !== groupB) return groupA - groupB;

    // Leaders: group by faction first, then A-Z by name within faction
    if (groupA === 0) {
      const factionCompare = a.faction.localeCompare(b.faction);
      if (factionCompare !== 0) return factionCompare;
      return a.name.localeCompare(b.name);
    }

    // Specials: A-Z by name
    if (groupA === 3) return a.name.localeCompare(b.name);

    // Heroes and units: strength high to low
    return (b.strength || 0) - (a.strength || 0);
  });
}

// ── Badge helpers ─────────────────────────────────────────────────────────────
function getTypeBadges(card) {
  const badges = [];
  if (card.type === 'leader') return [{ label: 'Leader', cls: 'badge-leader' }];
  if (card.isHero) badges.push({ label: 'Hero', cls: 'badge-hero' });
  if (card.isSpy) badges.push({ label: 'Spy', cls: 'badge-spy' });
  if (card.isMedic) badges.push({ label: 'Medic', cls: 'badge-medic' });
  if (card.isSpecial) badges.push({ label: 'Special', cls: 'badge-special' });
  if (badges.length === 0) badges.push({ label: 'Unit', cls: 'badge-unit' });
  return badges;
}

function getTypeClass(card) {
  if (card.type === 'leader') return 'type-leader';
  if (card.isHero) return 'type-hero';
  return '';
}

// ── CardPool ──────────────────────────────────────────────────────────────────
export default function CardPool({
  allCards,
  deck,
  deckCounts,
  factions,
  activeFaction,
  onAddCard,
}) {
  const [filterFaction, setFilterFaction] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [filterStrength, setFilterStrength] = useState('');
  const [searchText, setSearchText] = useState('');

  // Derive unique non-neutral factions present in the card pool for the filter dropdown
  const availableFactions = useMemo(() => {
    const seen = new Set(
      allCards.filter((c) => c.faction !== 'neutral').map((c) => c.faction)
    );
    return [...seen];
  }, [allCards]);

  // Apply filters then sort
  const visibleCards = useMemo(() => {
    let filtered = allCards;

    // Text search — case insensitive name match
    if (searchText.trim()) {
      const term = searchText.trim().toLowerCase();
      filtered = filtered.filter((c) => c.name.toLowerCase().includes(term));
    }

    // Faction filter — always include neutral cards alongside selected faction
    if (!activeFaction && filterFaction !== 'all') {
      filtered = filtered.filter(
        (c) => c.faction === filterFaction || c.faction === 'neutral'
      );
    }

    // Type filter
    if (filterType !== 'all') {
      switch (filterType) {
        case 'leader':
          filtered = filtered.filter((c) => c.type === 'leader');
          break;
        case 'hero':
          filtered = filtered.filter((c) => c.isHero);
          break;
        case 'spy':
          filtered = filtered.filter((c) => c.isSpy);
          break;
        case 'medic':
          filtered = filtered.filter((c) => c.isMedic);
          break;
        case 'special':
          filtered = filtered.filter((c) => c.isSpecial);
          break;
        case 'unit':
          filtered = filtered.filter(
            (c) => c.type !== 'leader' && !c.isHero && !c.isSpecial
          );
          break;
        default:
          break;
      }
    }

    // Exact strength filter
    if (filterStrength !== '') {
      const exactStr = parseInt(filterStrength, 10);
      if (!isNaN(exactStr)) {
        filtered = filtered.filter(
          (c) => c.strength !== null && c.strength === exactStr
        );
      }
    }

    return sortCards(filtered);
  }, [
    allCards,
    activeFaction,
    filterFaction,
    filterType,
    filterStrength,
    searchText,
  ]);

  // How many copies of this card are in the deck
  const copiesInDeck = (card) => deckCounts[card.id] || 0;

  // Is this card at its copy limit?
  const isAtLimit = (card) => {
    if (card.type === 'leader') return deck.some((c) => c.type === 'leader');
    return copiesInDeck(card) >= card.count;
  };

  const handleCardClick = (card) => {
    if (isAtLimit(card)) return;
    onAddCard(card);
  };

  return (
    <>
      {/* Faction lock notice */}
      {activeFaction && (
        <div className="faction-lock-notice">
          <span
            className="faction-lock-pip"
            style={{ background: factions[activeFaction]?.color }}
          />
          Showing {factions[activeFaction]?.label} &amp; Neutral cards only.
          Remove your leader to unlock all factions.
        </div>
      )}

      {/* Filter controls */}
      <div className="card-pool-controls">
        {/* Text search */}
        <input
          className="filter-input filter-search"
          type="text"
          placeholder="Search cards..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          aria-label="Search cards by name"
        />

        {/* Faction filter — locked when a faction is active */}
        <select
          className="filter-select"
          value={activeFaction ? activeFaction : filterFaction}
          onChange={(e) => setFilterFaction(e.target.value)}
          disabled={!!activeFaction}
          aria-label="Filter by faction"
        >
          <option value="all">All Factions</option>
          {availableFactions.map((f) => (
            <option key={f} value={f}>
              {factions[f]?.label || f}
            </option>
          ))}
        </select>

        {/* Type filter */}
        <select
          className="filter-select"
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          aria-label="Filter by card type"
        >
          <option value="all">All Types</option>
          <option value="leader">Leaders</option>
          <option value="hero">Heroes</option>
          <option value="spy">Spies</option>
          <option value="medic">Medics</option>
          <option value="special">Specials</option>
          <option value="unit">Units</option>
        </select>

        {/* Minimum strength filter */}
        <input
          className="filter-input"
          type="number"
          min="0"
          placeholder="Strength"
          value={filterStrength}
          onChange={(e) => setFilterStrength(e.target.value)}
          aria-label="Filter by minimum strength"
          style={{ width: '76px' }}
        />
      </div>

      {/* Card list */}
      <div className="card-pool-list">
        {visibleCards.length === 0 ? (
          <p className="empty-state">No cards match your filters.</p>
        ) : (
          visibleCards.map((card) => {
            const atLimit = isAtLimit(card);
            const inDeckCount = copiesInDeck(card);
            const badges = getTypeBadges(card);
            const typeClass = getTypeClass(card);
            const factionColor =
              card.faction === 'neutral'
                ? neutralColor
                : factions[card.faction]?.color;

            return (
              <div
                key={card.id}
                className={`card-item ${typeClass} ${atLimit ? 'in-deck' : ''}`}
                style={{ '--faction-color': factionColor }}
                onClick={() => handleCardClick(card)}
                role="button"
                tabIndex={atLimit ? -1 : 0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') handleCardClick(card);
                }}
                aria-label={`Add ${card.name} to deck`}
                aria-disabled={atLimit}
              >
                {/* Strength, crown, or star */}
                {card.type === 'leader' ? (
                  <span className="card-crown">♛</span>
                ) : card.isSpecial ? (
                  <span className="card-star">✦</span>
                ) : (
                  <span
                    className={`card-strength ${
                      card.isHero ? 'hero-strength' : ''
                    }`}
                  >
                    {card.strength !== null ? card.strength : '—'}
                  </span>
                )}

                {/* Name */}
                <span className="card-name">{card.name}</span>

                {/* Type badges — multiple for combo cards e.g. Hero + Medic */}
                <span className="card-badges">
                  {badges.map((badge) => (
                    <span
                      key={badge.label}
                      className={`card-type-badge ${badge.cls}`}
                    >
                      {badge.label}
                    </span>
                  ))}
                </span>

                {/* Quantity indicator — only show for cards with count > 1
                    or when some copies are already in the deck */}
                {(card.count > 1 || inDeckCount > 0) &&
                  card.type !== 'leader' && (
                    <span
                      className={`card-count-badge ${
                        atLimit
                          ? 'count-full'
                          : inDeckCount > 0
                          ? 'count-partial'
                          : 'count-available'
                      }`}
                      aria-label={`${inDeckCount} of ${card.count} copies in deck`}
                    >
                      {inDeckCount}/{card.count}
                    </span>
                  )}

                {/* Leader slot full indicator */}
                {card.type === 'leader' &&
                  atLimit &&
                  !deck.some((c) => c.id === card.id) && (
                    <span className="slot-full-label">SLOT FULL</span>
                  )}
              </div>
            );
          })
        )}
      </div>
    </>
  );
}
