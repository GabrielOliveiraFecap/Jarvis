import { useEffect, useState } from 'react'

export default function Applications() {
  const [applications, setApplications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [launchError, setLaunchError] = useState('')
  const [launchMessage, setLaunchMessage] = useState('')
  const [removeMessage, setRemoveMessage] = useState('')
  const [removeError, setRemoveError] = useState('')

  useEffect(() => {
    async function loadApplications() {
      try {
        setApplications(await window.api.listApplications())
        setError('')
      } catch (error) {
        setError(error.message)
        console.error(error)
      } finally {
        setLoading(false)
      }
    }
    loadApplications()
    const id = setInterval(() => loadApplications(), 3000)

    return () => clearInterval(id)
  }, [])

  // Some com a mensagem 5 segundos depois que ela aparece
  useEffect(() => {
    if (!launchMessage && !removeMessage && !removeError && !launchError) return

    const id = setTimeout(() => {
      setLaunchMessage('')
      setRemoveMessage('')
      setRemoveError('')
      setLaunchError('')
    }, 5000)

    return () => clearTimeout(id)
  }, [launchMessage, removeMessage, removeError, launchError])

  async function handleActivate(id) {
    setLaunchError('')
    setLaunchMessage('')

    try {
      const result = await window.api.launchApplication(id)

      if (result === 'launched') {
        setLaunchMessage('Aplicação iniciada com sucesso')
      } else {
        setLaunchMessage('Aplicação já iniciada')
      }
    } catch (error) {
      setLaunchError('Não foi possível lançar a aplicação')
      console.error(error)
    }
  }

  async function handleRemove(id) {
    setRemoveError('')
    setRemoveMessage('')

    try {
      const confirmou = window.confirm('Deseja confirmar?')
      if (confirmou) {
        await window.api.removeApplication(id)
        setRemoveMessage('Aplicação excluída com sucesso.')
      }
    } catch (error) {
      setRemoveError('Aplicação não pôde ser excluída, verifique se está num modo.')
      console.error(error)
    }
  }

  return (
    <>
      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-medium tracking-widest text-sand uppercase">Aplicações</h2>
        {error && <p className="text-fail">Não foi possível verificar as aplicações</p>}
        {loading ? (
          <p className="text-sand">Carregando...</p>
        ) : (
          <ul className="divide-y divide-line rounded-xl border border-line bg-panel">
            {applications.map((application) => (
              <li
                key={application.id}
                className="flex items-center justify-between gap-4 px-5 py-4"
              >
                <span>{application.name}</span>
                <div className="flex items-center gap-4">
                  {application.running ? (
                    <span className="text-ok">Aberto</span>
                  ) : (
                    <span className="text-sand">Fechado</span>
                  )}
                  <button
                    onClick={() => handleActivate(application.id)}
                    className="rounded-lg border border-line px-4 py-1.5 text-base text-sand transition hover:border-cream hover:bg-cream hover:text-ink active:translate-y-px active:scale-95"
                  >
                    Iniciar
                  </button>
                  <button
                    onClick={() => handleRemove(application.id)}
                    className="rounded-lg border border-line px-4 py-1.5 text-base text-sand transition hover:border-cream hover:bg-cream hover:text-ink active:translate-y-px active:scale-95"
                  >
                    Excluir
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {launchError && <p className="text-fail">{launchError}</p>}
        {launchMessage && <p className="text-ok">{launchMessage}</p>}
        {removeError && <p className="text-fail">{removeError}</p>}
        {removeMessage && <p className="text-ok">{removeMessage}</p>}
      </section>
    </>
  )
}
