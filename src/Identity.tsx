import model from './assembly.webp'

export function Brand({compact=false}:{compact?:boolean}){
  return <div className="hs-brand">
    <svg aria-hidden="true" viewBox="0 0 50 44" width="46" height="42">
      <path fill="#3b82ff" d="M0 40 12 4H25L13 40Z" />
      <path fill="currentColor" d="M24 40 36 4H49L37 40Z" />
      <path fill="#77c5ff" d="M5.7 23 34 13 30 25 1.7 35Z" />
      <path fill="#1a65eb" d="M16.1 30 30 25 24 40Z" />
    </svg>
    <div><b>{compact?'华盛智造':'华盛装备制造集团'}</b><span>{compact?'ENTERPRISE AI':'HUASHENG EQUIPMENT'}</span></div>
  </div>
}
export function Assembly({full=false}:{full?:boolean}){
 return <div className="assembly" aria-hidden="true">
  <svg viewBox="0 0 960 614" fill="none" stroke="#76bcff">
    <g transform="rotate(-18.335 480 307)" opacity=".44" strokeWidth=".85">
      <path d="M-440 307H1400M-200 134H1400M-200 480H1400" strokeDasharray="10 5 1 5"/>
      <path d="M-180 172H1300M-180 446H1300M-180 352H1300M-180 248H1300" opacity=".7" strokeWidth=".6" />
      {[131,260,467,687,796].map((x,i)=><g key={x}>
        <ellipse cx={x} cy="307" rx={i===0?78:120} ry={i===0?124:190} strokeDasharray={i===0?'2 3':i===3?'':'7 4'}/>
        <path d={`M${x} 50V560`} opacity=".6"/>
        {i%2===0&&<ellipse cx={x} cy="307" rx={i===0?85:134} ry={i===0?135:212} opacity=".64"/>}
      </g>)}
      {Array.from({length:92},(_,i)=><path key={i} d={`M${i*11} 525v${i%5?4:11}`} opacity=".8" />)}
      <ellipse cx="268" cy="307" rx="143" ry="227" strokeWidth="3" strokeDasharray=".7 8"/>
    </g>
    {full&&Array.from({length:24},(_,i)=> <path key={i} strokeWidth=".85" opacity=".6" transform={`translate(${i%6*167+56} ${Math.floor(i/6)*142+73})`} d="M-5 0H5M0 -5V5"/>)}
  </svg>
  <img draggable="false" src={model} alt=""/>
  {full&&<svg className="draft" viewBox="0 0 960 614" fill="none" stroke="#98d4ff" strokeWidth="1">
    <g opacity=".65"><path d="M280 239 193 152H68M614 385 708 479H865M797 199 865 131H955"/>
    <circle cx="280" cy="239" r="6"/><circle cx="614" cy="385" r="6"/><circle cx="797" cy="199" r="6"/></g>
    <g stroke="none" fill="#d3edff"><circle cx="280" cy="239" r="3"/><circle cx="614" cy="385" r="3"/><circle cx="797" cy="199" r="3"/></g>
    <g fontSize="12" letterSpacing="1.4" fill="#a7d5ff" stroke="none" fontFamily="monospace" opacity=".85"><text x="69" y="142">Ø 320.00</text><text x="732" y="469">SECTION A–A</text></g>
  </svg>}
 </div>
}
