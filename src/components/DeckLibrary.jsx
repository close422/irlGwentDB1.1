// DeckLibrary.jsx
// Displays all saved decks with compliance indicators.
// Each deck can be loaded back into the deck list for editing or deleted.

export default function DeckLibrary({ library, onLoadDeck, onDeleteDeck }) {
  if (library.length === 0) {
    return (
      <div className="library-list">
        <p className="library-empty">
          No saved decks yet.<br />
          <span style={{ fontSize: "0.8rem" }}>
            Build a deck and save it to see it here.
          </span>
        </p>
      </div>
    );
  }

  return (
    <div className="library-list">
      {library.map((savedDeck) => {
        const cardCount   = savedDeck.cards.length;
        const unitCount   = savedDeck.cards.filter(
          (c) => c.type !== "leader" && !c.isSpecial
        ).length;
        const strength    = savedDeck.cards
          .filter((c) => c.type !== "leader" && !c.isSpecial)
          .reduce((sum, c) => sum + (c.strength || 0), 0);
        const savedDate   = new Date(savedDeck.savedAt).toLocaleDateString(
          undefined,
          { day: "numeric", month: "short", year: "numeric" }
        );

        return (
          <div
            key={savedDeck.id}
            className={`library-deck-item ${savedDeck.isCompliant ? "" : "non-compliant"}`}
          >
            {/* Deck header */}
            <div className="library-deck-header">
              <span className="library-deck-name">{savedDeck.name}</span>
              <div className="library-deck-meta">
                <span
                  className={`compliance-pip ${savedDeck.isCompliant ? "ok" : "fail"}`}
                  aria-label={savedDeck.isCompliant ? "Compliant" : "Non-compliant"}
                />
                <span>{savedDeck.isCompliant ? "Valid" : "Incomplete"}</span>
              </div>
            </div>

            {/* Deck stats */}
            <div className="library-deck-stats">
              <span>{cardCount} cards</span>
              <span className="deck-stats-divider">·</span>
              <span>{unitCount} units</span>
              <span className="deck-stats-divider">·</span>
              <span>{strength} str</span>
              <span className="deck-stats-divider">·</span>
              <span>{savedDate}</span>
            </div>

            {/* Non-compliant warning */}
            {!savedDeck.isCompliant && (
              <div className="compliance-banner">
                ⚠ Does not meet deck requirements
              </div>
            )}

            {/* Actions */}
            <div className="library-deck-actions">
              <button
                className="btn-load"
                onClick={() => onLoadDeck(savedDeck)}
                aria-label={`Load deck: ${savedDeck.name}`}
              >
                Load & Edit
              </button>
              <button
                className="btn-delete"
                onClick={() => onDeleteDeck(savedDeck.id)}
                aria-label={`Delete deck: ${savedDeck.name}`}
              >
                Delete
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}