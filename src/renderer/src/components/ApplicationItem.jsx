export default function ApplicationItem({ name, running, onChoose }) {
  let text
  let className

  if (running) {
    text = 'Aberto'
    className = 'text-ok'
  } else {
    text = 'Fechado'
    className = 'text-sand'
  }

  return (
    <li className="flex items-center justify-between gap-4 px-5 py-4">
      <span>{name}</span>
      <div className="flex items-center gap-4">
        <span className={className}>{text}</span>
        <button
          onClick={onChoose}
          className="rounded-lg border border-line px-3 py-1 text-sm text-sand hover:text-cream"
        >
          Alterar caminho
        </button>
      </div>
    </li>
  )
}
