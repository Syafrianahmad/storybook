import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Accordion } from '../../components/Accordion/Accordion'
import { Button } from '../../components/Button/Button'
import { Checkbox } from '../../components/Checkbox/Checkbox'
import { Dialog } from '../../components/Dialog/Dialog'
import { MenuButton } from '../../components/MenuButton/MenuButton'
import { RadioGroup } from '../../components/RadioGroup/RadioGroup'
import { Tabs } from '../../components/Tabs/Tabs'
import { TextField } from '../../components/TextField/TextField'
import './Dashboard.css'

// Fake data for the demo. Not exported: this template is a Storybook sample, not an API.
type Status = 'Active' | 'Paused'
type Project = { id: string; name: string; status: Status }

const seedProjects: Project[] = [
  { id: 'atlas', name: 'Atlas', status: 'Active' },
  { id: 'beacon', name: 'Beacon', status: 'Active' },
  { id: 'cobalt', name: 'Cobalt', status: 'Paused' },
  { id: 'delta', name: 'Delta', status: 'Active' },
  { id: 'onboarding', name: 'Customer onboarding revamp', status: 'Paused' },
]

const statusFilters = [
  { value: 'All', label: 'All' },
  { value: 'Active', label: 'Active' },
  { value: 'Paused', label: 'Paused' },
]

const accountMenu = [
  { id: 'profile', label: 'Profile' },
  { id: 'sign-out', label: 'Sign out' },
]

const rowMenu = (status: Status) => [
  { id: 'toggle', label: status === 'Paused' ? 'Resume' : 'Pause' },
  { id: 'delete', label: 'Delete' },
]

const helpItems = [
  {
    id: 'uptime',
    title: 'How is uptime measured?',
    content: <p>Uptime is the share of the last 30 days when the service answered requests.</p>,
  },
  {
    id: 'delete',
    title: 'Who can delete a project?',
    content: <p>Workspace admins can delete a project. Deleting also removes its reports.</p>,
  },
]

export function Dashboard() {
  const id = useId()
  const [projects, setProjects] = useState(seedProjects)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  // The project whose deletion is being confirmed. The dialog is open while this is set.
  const [pending, setPending] = useState<Project | null>(null)
  // The Projects status message: "Atlas deleted.", "Beacon paused.", "Beacon resumed.".
  const [message, setMessage] = useState('')
  // Set by a handler when the focused row is about to leave the list; the commit after it moves focus to the heading.
  const needsHeadingFocus = useRef(false)
  // Counts Save presses. Each one mounts a new message node, and a change to the form resets it to 0.
  const [saves, setSaves] = useState(0)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const messageId = `${id}-message`

  // Child effects run first, so the Dialog has already returned focus (to a row that is now gone) when this runs.
  useEffect(() => {
    if (!needsHeadingFocus.current) return
    needsHeadingFocus.current = false
    headingRef.current?.focus()
  })

  const needle = query.toLowerCase()
  const visible = projects.filter(
    (project) =>
      project.name.toLowerCase().includes(needle) &&
      (statusFilter === 'All' || project.status === statusFilter),
  )
  const metrics = [
    { label: 'Active projects', value: String(projects.filter((project) => project.status === 'Active').length) },
    { label: 'Open issues', value: '18' },
    { label: 'Uptime (30 days)', value: '99.9%' },
  ]

  const setStatus = (projectId: string, status: Status) =>
    setProjects((current) =>
      current.map((project) => (project.id === projectId ? { ...project, status } : project)),
    )

  const togglePause = (project: Project) => {
    const next: Status = project.status === 'Paused' ? 'Active' : 'Paused'
    setStatus(project.id, next)
    setMessage(`${project.name} ${next === 'Paused' ? 'paused' : 'resumed'}.`)
    // Under a Status filter the row can leave the list. Then focus would fall to the body, so it goes to the heading.
    needsHeadingFocus.current = statusFilter !== 'All' && statusFilter !== next
  }

  const confirmDelete = () => {
    if (!pending) return
    setProjects((current) => current.filter((project) => project.id !== pending.id))
    setMessage(`${pending.name} deleted.`)
    needsHeadingFocus.current = true
    setPending(null)
  }

  const saveSettings = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSaves((count) => count + 1)
  }

  // Each panel has its own status: a hidden panel's status is not in the accessibility tree.
  const projectsPanel = (
    <section className="dash__section">
      <h2 ref={headingRef} tabIndex={-1} aria-describedby={messageId}>
        Projects
      </h2>
      <div className="dash__filters">
        <TextField
          type="search"
          label="Search projects"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <RadioGroup label="Status" items={statusFilters} value={statusFilter} onChange={setStatusFilter} />
      </div>
      <p id={messageId} role="status" className="dash__status">
        {message}
      </p>
      <p role="status" className="dash__vh">
        {`${visible.length} of ${projects.length} projects shown`}
      </p>
      <table className="dash__table">
        <caption className="dash__vh">Projects</caption>
        <thead>
          <tr>
            <th scope="col">Actions</th>
            <th scope="col">Project</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {visible.length === 0 && (
            <tr>
              <td colSpan={3}>{projects.length === 0 ? 'No projects.' : 'No projects match.'}</td>
            </tr>
          )}
          {visible.map((project) => (
            <tr key={project.id}>
              <td>
                <MenuButton
                  items={rowMenu(project.status)}
                  onSelect={(itemId) => {
                    if (itemId === 'delete') setPending(project)
                    else togglePause(project)
                  }}
                >
                  Actions<span className="dash__vh"> for {project.name}</span>
                </MenuButton>
              </td>
              <th scope="row" className="dash__name">
                {project.name}
              </th>
              <td>{project.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )

  const settingsPanel = (
    <section className="dash__section">
      <form onSubmit={saveSettings} onChange={() => setSaves(0)}>
        <Checkbox label="Email me a weekly summary" />
        <Checkbox label="Notify me when a project is paused" />
        <Button type="submit">Save settings</Button>
        <p role="status" className="dash__status">
          {saves > 0 && <span key={saves}>Settings saved.</span>}
        </p>
      </form>
    </section>
  )

  return (
    <main className="dash">
      <header className="dash__header">
        <h1>Dashboard</h1>
        <MenuButton items={accountMenu} onSelect={() => undefined}>
          Account
        </MenuButton>
      </header>
      <section className="dash__section" aria-labelledby={`${id}-summary`}>
        <h2 id={`${id}-summary`}>Summary</h2>
        <dl className="dash__metrics">
          {metrics.map((metric) => (
            <div key={metric.label} className="dash__metric">
              <dt>{metric.label}</dt>
              <dd>{metric.value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <Tabs
        label="Workspace views"
        items={[
          { id: 'projects', label: 'Projects', content: projectsPanel },
          { id: 'settings', label: 'Settings', content: settingsPanel },
        ]}
      />
      <section className="dash__section" aria-labelledby={`${id}-help`}>
        <h2 id={`${id}-help`}>Help</h2>
        <Accordion items={helpItems} />
      </section>
      <Dialog
        open={pending !== null}
        onClose={() => setPending(null)}
        title={`Delete project “${pending?.name ?? ''}”?`}
        description="This removes the project and its reports. This can't be undone."
        actions={
          <>
            <Button variant="secondary" onClick={() => setPending(null)}>
              Keep project
            </Button>
            <Button variant="danger" onClick={confirmDelete}>
              Delete project
            </Button>
          </>
        }
      />
    </main>
  )
}
