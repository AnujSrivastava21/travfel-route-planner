/** The mark before a row of the trip: a green ring for From, a number for a stop, a red pin for To. */
export default function RowMark({ row }) {
  if (row.isFrom) return <span className="dot" />;
  if (row.isTo) return <span className="dot end" />;
  return <span className="stops-num">{row.number}</span>;
}
