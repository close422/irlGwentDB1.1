import { useState, useEffect, useMemo } from 'react';
import { cards as allCards, factions, neutralColor } from './data/cardData';
import CardPool from './components/CardPool';
import DeckList from './components/DeckList';
import DeckLibrary from './components/DeckLibrary';
import RestrictionsTracker from './components/RestrictionsTracker';
import './App.css';

// ─── Deck compliance checker ─────────────────────────────────────────────────
export function checkCompliance(deck) {
  const units = deck.filter((c) => c.type !== 'leader' && !c.isSpecial);
  const leaders = deck.filter((c) => c.type === 'leader');
  const spies = deck.filter((c) => c.isSpy);
  const medics = deck.filter((c) => c.isMedic);
  const specials = deck.filter((c) => c.isSpecial);
  const totalStrength = units.reduce((sum, c) => sum + (c.strength || 0), 0);

  return {
    hasLeader: leaders.length === 1,
    unitCount: units.length,
    unitsOk: units.length >= 22,
    spyCount: spies.length,
    spiesOk: spies.length <= 2,
    medicCount: medics.length,
    medicsOk: medics.length <= 2,
    specialCount: specials.length,
    specialsOk: specials.length <= 5,
    totalStrength,
    strengthOk: totalStrength <= 130,
    isCompliant:
      leaders.length === 1 &&
      units.length >= 22 &&
      spies.length <= 2 &&
      medics.length <= 2 &&
      specials.length <= 5 &&
      totalStrength <= 130,
  };
}

// ─── Tab definitions ──────────────────────────────────────────────────────────
const TABS = [
  { id: 'pool', label: 'Card Pool' },
  { id: 'deck', label: 'Deck List' },
  { id: 'library', label: 'Library' },
];

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [activeTab, setActiveTab] = useState('pool');
  const [deck, setDeck] = useState([]);

  const [library, setLibrary] = useState(() => {
    try {
      const saved = localStorage.getItem('gwent_library');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [deckName, setDeckName] = useState('');

  // ── Leader swap modal state ───────────────────────────────────────────────
  // pendingLeader holds the card the user tried to add that triggered the warn
  const [pendingLeader, setPendingLeader] = useState(null);
  const [incompatibleCards, setIncompatibleCards] = useState([]);

  useEffect(() => {
    localStorage.setItem('gwent_library', JSON.stringify(library));
  }, [library]);

  // ── Derive active faction from leader in deck ─────────────────────────────
  const activeFaction = useMemo(() => {
    const leader = deck.find((c) => c.type === 'leader');
    return leader ? leader.faction : null;
  }, [deck]);

  // ── Filtered card pool based on faction lock ──────────────────────────────
  const availableCards = useMemo(() => {
    if (!activeFaction) return allCards;
    return allCards.filter(
      (c) => c.faction === activeFaction || c.faction === 'neutral'
    );
  }, [activeFaction]);

  // ── Deck counts map ───────────────────────────────────────────────────────
  const deckCounts = useMemo(() => {
    return deck.reduce((acc, c) => {
      acc[c.id] = (acc[c.id] || 0) + 1;
      return acc;
    }, {});
  }, [deck]);

  // ── Find cards in deck incompatible with a given faction ──────────────────
  const getIncompatibleCards = (newFaction) => {
    return deck.filter(
      (c) =>
        c.type !== 'leader' &&
        c.faction !== newFaction &&
        c.faction !== 'neutral'
    );
  };

  // ── Add card ──────────────────────────────────────────────────────────────
  const addCard = (card) => {
    if (card.type === 'leader') {
      const currentLeader = deck.find((c) => c.type === 'leader');

      // Same leader clicked again — ignore
      if (currentLeader && currentLeader.id === card.id) return;

      // Check for incompatible cards if switching faction
      const incompatible = getIncompatibleCards(card.faction);

      if (incompatible.length > 0) {
        // Show warning modal
        setPendingLeader(card);
        setIncompatibleCards(incompatible);
        return;
      }

      // No incompatible cards — swap leader silently
      const deckWithoutLeader = deck.filter((c) => c.type !== 'leader');
      setDeck([...deckWithoutLeader, card]);
      return;
    }

    // Non-leader: respect count limit
    const copiesInDeck = deckCounts[card.id] || 0;
    if (copiesInDeck >= card.count) return;
    setDeck((prev) => [...prev, card]);
  };

  // ── Confirm leader swap — purge incompatible cards ────────────────────────
  const confirmLeaderSwap = () => {
    if (!pendingLeader) return;
    const purged = deck.filter(
      (c) =>
        c.type !== 'leader' &&
        (c.faction === pendingLeader.faction || c.faction === 'neutral')
    );
    setDeck([...purged, pendingLeader]);
    setPendingLeader(null);
    setIncompatibleCards([]);
  };

  // ── Cancel leader swap ────────────────────────────────────────────────────
  const cancelLeaderSwap = () => {
    setPendingLeader(null);
    setIncompatibleCards([]);
  };

  // ── Remove one copy of a card ─────────────────────────────────────────────
  const removeCard = (cardId) => {
    const idx = deck.map((c) => c.id).lastIndexOf(cardId);
    if (idx === -1) return;
    setDeck((prev) => [...prev.slice(0, idx), ...prev.slice(idx + 1)]);
  };

  // ── Clear entire deck ─────────────────────────────────────────────────────
  const clearDeck = () => {
    setDeck([]);
    setDeckName('');
  };

  // ── Save deck to library ──────────────────────────────────────────────────
  const saveDeck = () => {
    if (!deckName.trim()) return;
    const compliance = checkCompliance(deck);
    const saved = {
      id: Date.now(),
      name: deckName.trim(),
      cards: deck,
      isCompliant: compliance.isCompliant,
      savedAt: new Date().toISOString(),
    };
    setLibrary((prev) => [...prev, saved]);
    setDeckName('');
  };

  // ── Load deck from library ────────────────────────────────────────────────
  const loadDeck = (savedDeck) => {
    setDeck(savedDeck.cards);
    setDeckName(savedDeck.name);
    setActiveTab('deck');
  };

  // ── Delete deck from library ──────────────────────────────────────────────
  const deleteDeck = (deckId) => {
    setLibrary((prev) => prev.filter((d) => d.id !== deckId));
  };

  const compliance = checkCompliance(deck);

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-ornament left" />
        <h1 className="app-title">
          <span className="title-sub">Big Stats'</span>
          <span className="title-gwent">IRL GWENT</span>
          <span className="title-sub">Deck Builder</span>
        </h1>
        <div className="header-ornament right" />
      </header>

      <div className="tracker-strip">
        <RestrictionsTracker compliance={compliance} />
      </div>

      <nav className="tab-bar">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
            {tab.id === 'deck' && deck.length > 0 && (
              <span className="tab-badge">{deck.length}</span>
            )}
            {tab.id === 'library' && library.length > 0 && (
              <span className="tab-badge">{library.length}</span>
            )}
          </button>
        ))}
      </nav>

      <main className="app-body">
        <section
          className={`panel panel-pool ${
            activeTab === 'pool' ? 'tab-active' : 'tab-inactive'
          }`}
        >
          <h2 className="panel-title">
            Card Pool
            {activeFaction && (
              <span className="panel-title-faction">
                {' — '}
                {factions[activeFaction]?.label} + Neutral
              </span>
            )}
          </h2>
          <CardPool
            allCards={availableCards}
            deck={deck}
            deckCounts={deckCounts}
            factions={factions}
            activeFaction={activeFaction}
            onAddCard={addCard}
          />
        </section>

        <section
          className={`panel panel-deck ${
            activeTab === 'deck' ? 'tab-active' : 'tab-inactive'
          }`}
        >
          <h2 className="panel-title">Deck List</h2>
          <DeckList
            deck={deck}
            factions={factions}
            compliance={compliance}
            deckName={deckName}
            onDeckNameChange={setDeckName}
            onRemoveCard={removeCard}
            onSaveDeck={saveDeck}
            onClearDeck={clearDeck}
          />
        </section>

        <section
          className={`panel panel-library ${
            activeTab === 'library' ? 'tab-active' : 'tab-inactive'
          }`}
        >
          <h2 className="panel-title">Deck Library</h2>
          <DeckLibrary
            library={library}
            onLoadDeck={loadDeck}
            onDeleteDeck={deleteDeck}
          />
        </section>
      </main>

      {/* ── Leader swap warning modal ─────────────────────────────────────── */}
      {pendingLeader && (
        <div className="modal-overlay" onClick={cancelLeaderSwap}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <span className="modal-icon">⚠</span>
              <h3 className="modal-title">Switch Faction?</h3>
            </div>

            <p className="modal-body">
              Switching to{' '}
              <strong style={{ color: 'var(--gold)' }}>
                {factions[pendingLeader.faction]?.label}
              </strong>{' '}
              will remove{' '}
              <strong style={{ color: 'var(--fail)' }}>
                {incompatibleCards.length} card
                {incompatibleCards.length !== 1 ? 's' : ''}
              </strong>{' '}
              from your deck that are incompatible with this faction:
            </p>

            {/* List the cards that will be removed */}
            <ul className="modal-card-list">
              {incompatibleCards.map((c, i) => (
                <li key={`${c.id}-${i}`} className="modal-card-item">
                  <span
                    className="modal-card-pip"
                    style={{
                      background:
                        c.faction === 'neutral'
                          ? neutralColor
                          : factions[c.faction]?.color,
                    }}
                  />
                  {c.name}
                </li>
              ))}
            </ul>

            <div className="modal-actions">
              <button className="btn-modal-cancel" onClick={cancelLeaderSwap}>
                Cancel
              </button>
              <button className="btn-modal-confirm" onClick={confirmLeaderSwap}>
                Switch & Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
