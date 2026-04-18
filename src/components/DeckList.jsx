// DeckList.jsx
// Displays the cards currently selected in the deck.
// Sorted: Leader → Heroes (strength high-low) → Units (strength high-low) → Specials (A-Z)
// Includes deck naming, save button, clear button, and compliance warning.

import { neutralColor } from '../data/cardData';

// ── Sort helper ───────────────────────────────────────────────────────────────
function getSortGroup(card) {
  if (card.type === 'leader') return 0;
  if (card.isHero) return 1;
  if (!card.isSpecial) return 2;
  return 3;
}

function sortDeck(cards) {
  return [...cards].sort((a, b) => {
    const groupA = getSortGroup(a);
    const groupB = getSortGroup(b);
    if (groupA !== groupB) return groupA - groupB;
    if (groupA === 0 || groupA === 3) return a.name.localeCompare(b.name);
    return (b.strength || 0) - (a.strength || 0);
  });
}

// ── Section label helper ──────────────────────────────────────────────────────
function getSectionLabel(card) {
  if (card.type === 'leader') return 'Leader';
  if (card.isHero) return 'Heroes';
  if (!card.isSpecial) return 'Units';
  return 'Special Cards';
}

// ── Type badge helper ─────────────────────────────────────────────────────────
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

// ── Type CSS class ────────────────────────────────────────────────────────────
function getTypeClass(card) {
  if (card.type === 'leader') return 'type-leader';
  if (card.isHero) return 'type-hero';
  return '';
}

// ── DeckList ──────────────────────────────────────────────────────────────────
export default function DeckList({
  deck,
  factions,
  compliance,
  deckName,
  onDeckNameChange,
  onRemoveCard,
  onSaveDeck,
  onClearDeck,
}) {
  const sorted = sortDeck(deck);

  // Build rows with section label dividers
  const rows = [];
  let lastSection = null;

  sorted.forEach((card) => {
    const section = getSectionLabel(card);
    if (section !== lastSection) {
      rows.push({ type: 'label', label: section, key: `label-${section}` });
      lastSection = section;
    }
    rows.push({ type: 'card', card, key: `card-${card.id}-${Math.random()}` });
  });

  const canSave = deckName.trim().length > 0 && deck.length > 0;
  const canClear = deck.length > 0;

  const units = deck.filter((c) => c.type !== 'leader' && !c.isSpecial);
  const totalStrength = units.reduce((sum, c) => sum + (c.strength || 0), 0);

  return (
    <>
      {/* Non-compliant warning */}
      {deck.length > 0 && !compliance.isCompliant && (
        <div className="compliance-banner">
          ⚠ Deck does not meet requirements
        </div>
      )}

      {/* Card rows */}
      <div className="deck-list-body">
        {deck.length === 0 ? (
          <p className="empty-state">
            Your deck is empty.
            <br />
            <span style={{ fontSize: '0.8rem' }}>
              Tap a card in the pool to add it.
            </span>
          </p>
        ) : (
          rows.map((row) => {
            if (row.type === 'label') {
              return (
                <div key={row.key} className="deck-section-label">
                  {row.label}
                </div>
              );
            }

            const { card } = row;
            const badges = getTypeBadges(card);
            const typeClass = getTypeClass(card);
            const factionColor =
              card.faction === 'neutral'
                ? neutralColor
                : factions[card.faction]?.color;

            return (
              <div
                key={row.key}
                className={`card-item ${typeClass}`}
                style={{ '--faction-color': factionColor }}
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

                <button
                  className="btn-remove"
                  onClick={() => onRemoveCard(card.id)}
                  aria-label={`Remove ${card.name} from deck`}
                >
                  ✕
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Save area */}
      <div className="deck-save-area">
        {/* Deck stats */}
        {deck.length > 0 && (
          <div className="deck-stats">
            <span>{deck.length} cards</span>
            <span className="deck-stats-divider">·</span>
            <span
              style={{
                color: compliance.strengthOk ? 'var(--ok)' : 'var(--fail)',
              }}
            >
              {totalStrength} strength
            </span>
            <span className="deck-stats-divider">·</span>
            <span
              style={{
                color: compliance.unitsOk ? 'var(--ok)' : 'var(--fail)',
              }}
            >
              {compliance.unitCount} units
            </span>
          </div>
        )}

        <input
          className="deck-name-input"
          type="text"
          placeholder="Name your deck..."
          value={deckName}
          onChange={(e) => onDeckNameChange(e.target.value)}
          maxLength={40}
          aria-label="Deck name"
        />

        <button
          className="btn-save"
          onClick={onSaveDeck}
          disabled={!canSave}
          aria-label="Save deck to library"
        >
          {compliance.isCompliant ? 'Save Deck' : 'Save Deck (Incomplete)'}
        </button>

        <button
          className="btn-clear"
          onClick={onClearDeck}
          disabled={!canClear}
          aria-label="Clear deck"
        >
          Clear Deck
        </button>
      </div>
    </>
  );
}
