import type { Direction } from "@/lib/couples";

export const round1 = (n: number) => Math.round(n * 10) / 10 || 0;
export const fmt = (n: number) => {
  const r = round1(n);
  return r < 0 ? `−${Math.abs(r)}` : String(r);
};
export const signed = (n: number) => (round1(n) > 0 ? `+${fmt(n)}` : fmt(n));

export default function DirectionDetail({ d }: { d: Direction }) {
  return (
    <div className="direction">
      <p className="direction-label">
        {d.voterName} <span aria-hidden>→</span> {d.partnerName}
      </p>
      <div className="mini-stats">
        <div><strong>{fmt(d.given)}</strong><span>gave</span></div>
        <div><strong>{fmt(d.expected)}</strong><span>expected</span></div>
        <div><strong className={round1(d.excess) > 0 ? "up" : ""}>{signed(d.excess)}</strong><span>extra</span></div>
      </div>
      <table>
        <tbody>
          {d.details.map((r) => (
            <tr key={r.roundName + r.songTitle}>
              <td>
                <span className="td-round">{r.roundName}</span>
                <span className="td-song">{r.songTitle}</span>
              </td>
              <td>{fmt(r.given)} <small>vs</small> {fmt(r.expected)}</td>
              <td className={round1(r.given - r.expected) > 0 ? "up" : ""}>{signed(r.given - r.expected)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
