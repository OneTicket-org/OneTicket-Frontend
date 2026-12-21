export function EventArt({ genre, compact = false }: { genre: string; compact?: boolean }) {
  const variant = /elect|rock|live/i.test(genre) ? 'electric' : /jazz/i.test(genre) ? 'jazz' : 'classical'
  return <div className={'event-art art-' + variant + (compact ? ' compact' : '')} aria-hidden="true">
    <svg viewBox="0 0 360 180" preserveAspectRatio="xMidYMid slice">
      {variant === 'classical' ? <>
        <circle cx="266" cy="40" r="27" fill="#ffcc8a" opacity=".92" />
        {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M-20 ${182+i*5} Q90 ${-28+i*10} 191 ${110+i*4} T390 ${68+i*10}`} fill="none" stroke="#f6a884" strokeWidth="1.5" opacity=".65" />)}
      </> : variant === 'electric' ? <>
        {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M${-50+i*22} 190 L${105+i*14} -15 L${172+i*19} 190`} fill="none" stroke={i % 3 ? '#80cddd' : '#f5b2fb'} strokeWidth="2" opacity=".8" />)}
      </> : <>
        {Array.from({ length: 12 }, (_, i) => <ellipse key={i} cx="242" cy="108" rx={15+i*13} ry={10+i*8} transform="rotate(-25 242 108)" fill="none" stroke="#ffd889" strokeWidth="2" opacity=".75" />)}
      </>}
    </svg>
    <span className="art-mark">OT / LIVE</span>
  </div>
}
