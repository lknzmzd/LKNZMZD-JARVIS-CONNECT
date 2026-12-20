import { BookOpen, ChevronLeft, ChevronRight, Clock3 } from 'lucide-react'
import { clean, type Source } from './core'
import { Bridge } from './art'

const pages = [
  {
    title: 'Why bridges sway',
    intro:
      'A little movement can help a bridge survive. The challenge is keeping that movement under control.',
    head: 'A weight that pushes back',
    mark: 'A tuned mass damper is a suspended weight that moves against the motion of a bridge, reducing the vibrations people feel underfoot.',
    rest: 'When footsteps fall into a steady rhythm, they can reinforce the movement of a flexible deck. This effect is called resonance. Engineers measure the natural frequencies of the span and tune the damper to respond at the frequency that causes the most trouble.',
    ending: 'How to check the design',
    last: 'First, measure the deck as a group of people walks across it. Compare the vibration with and without the damper. Inspect the mounts and repeat the test after major repairs.',
  },
  {
    title: 'Room to move',
    intro:
      'A steel bridge grows a little longer on a hot day. Small gaps let it change shape without pushing against its supports.',
    head: 'Closing the gap',
    mark: 'An expansion joint is a flexible connection that allows one part of a bridge to move relative to the next as temperatures change.',
    rest: 'The longer the deck, the more movement the joint must accommodate. A row of interlocking metal fingers can let car tires roll over the gap while the steel beneath them slowly shifts.',
    ending: 'Looking after the joint',
    last: 'Inspect the gap for stones and debris. Check that the seals keep rainwater away from the support bearings. Measure the gap at different temperatures before deciding on a repair.',
  },
]
export function sampleSource(index: number, kind: 'Page' | 'Selection'): Source {
  const page = pages[index]
  const selection = window.getSelection()
  const manual =
    selection?.rangeCount &&
    document.querySelector('.article')?.contains(selection.getRangeAt(0).commonAncestorContainer)
      ? selection.toString().trim()
      : ''
  return {
    kind,
    label: 'Fieldnotes',
    text: clean(kind === 'Page' ? Object.values(page).join('\n') : manual || page.mark),
  }
}
export function Article({ index, onChange }: { index: number; onChange: () => void }) {
  const p = pages[index]
  return (
    <section className="paper">
      <header className="mast">
        <div>
          <BookOpen size={24} strokeWidth={1.9} />
          Fieldnotes
        </div>
        <div className="pager">
          <button title="Previous article" onClick={onChange}>
            <ChevronLeft />
          </button>
          <span>0{index + 1} / 02</span>
          <button title="Next article" onClick={onChange}>
            <ChevronRight />
          </button>
        </div>
      </header>
      <article className="article">
        <div className="category">
          ENGINEERING <i /> <span>FIELD GUIDE Nº 0{index + 1}</span>
        </div>
        <h1>{p.title}</h1>
        <p className="lead">{p.intro}</p>
        <div className="by">
          <span>Fieldnotes Studio</span>
          <i /> <Clock3 size={14} /> 1 min read
        </div>
        <Bridge second={!!index} />
        <h2>{p.head}</h2>
        <p>
          <mark>{p.mark}</mark>
        </p>
        <p>{p.rest}</p>
        <h2>{p.ending}</h2>
        <p>{p.last}</p>
        <button className="more" onClick={onChange}>
          Read next · {pages[1 - index].title} <ChevronRight />
        </button>
      </article>
    </section>
  )
}
