// RestrictionsTracker.jsx
// Live compliance strip — strength is a MAXIMUM of 130, not a minimum.

export default function RestrictionsTracker({ compliance }) {
  const {
    hasLeader,
    unitCount,
    unitsOk,
    spyCount,
    spiesOk,
    medicCount,
    medicsOk,
    specialCount,
    specialsOk,
    totalStrength,
    strengthOk,
    isCompliant,
  } = compliance;

  // Strength: ok = under 130, warn = 121-130, fail = over 130
  const strengthStatus = totalStrength <= 130
    ? totalStrength >= 121 ? "warn" : "ok"
    : "fail";

  const items = [
    {
      label: "Leader",
      value: hasLeader ? "✓" : "0 / 1",
      status: hasLeader ? "ok" : "fail",
    },
    {
      label: "Units",
      value: `${unitCount} / 22`,
      status: unitsOk ? "ok" : unitCount >= 18 ? "warn" : "fail",
    },
    {
      label: "Spies",
      value: `${spyCount} / 2 max`,
      status: spiesOk ? "ok" : "fail",
    },
    {
      label: "Medics",
      value: `${medicCount} / 2 max`,
      status: medicsOk ? "ok" : "fail",
    },
    {
      label: "Specials",
      value: `${specialCount} / 5 max`,
      status: specialsOk ? "ok" : "fail",
    },
    {
      label: "Strength",
      value: `${totalStrength} / 130 max`,
      status: strengthStatus,
    },
  ];

  return (
    <div className="restrictions">
      {/* Overall compliance indicator */}
      <div
        className={`restriction-item ${isCompliant ? "ok" : "fail"}`}
        style={{ fontWeight: 600, marginRight: 4 }}
      >
        <span className="restriction-dot" />
        {isCompliant ? "COMPLIANT" : "INCOMPLETE"}
      </div>

      <div style={{
        width: 1,
        background: "var(--gold-dim)",
        alignSelf: "stretch",
        margin: "0 4px",
      }} />

      {items.map((item) => (
        <div
          key={item.label}
          className={`restriction-item ${item.status}`}
        >
          <span className="restriction-dot" />
          <span style={{ opacity: 0.75 }}>{item.label}:</span>
          <span style={{ fontWeight: 600 }}>{item.value}</span>
        </div>
      ))}
    </div>
  );
}