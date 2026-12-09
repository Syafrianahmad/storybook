import { useEffect, useId, useRef, useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import { Accordion } from '../../components/Accordion/Accordion'
import { Alert } from '../../components/Alert/Alert'
import { Button } from '../../components/Button/Button'
import { Dialog } from '../../components/Dialog/Dialog'
import { MenuButton } from '../../components/MenuButton/MenuButton'
import { RadioGroup } from '../../components/RadioGroup/RadioGroup'
import { Select } from '../../components/Select/Select'
import { Switch } from '../../components/Switch/Switch'
import { Table } from '../../components/Table/Table'
import type { TableColumn } from '../../components/Table/Table'
import { Tabs } from '../../components/Tabs/Tabs'
import { Textarea } from '../../components/Textarea/Textarea'
import { TextField } from '../../components/TextField/TextField'
import { VisuallyHidden } from '../../components/VisuallyHidden/VisuallyHidden'
import './Dashboard.css'

// Fake data for the demo. Not exported: this template is a Storybook sample, not an API.
type Status = 'Active' | 'Paused'
type Project = { id: string; name: string; status: Status; deploys: number }

const seedProjects: Project[] = [
  { id: 'atlas', name: 'Atlas', status: 'Active', deploys: 42 },
  { id: 'beacon', name: 'Beacon', status: 'Active', deploys: 31 },
  { id: 'cobalt', name: 'Cobalt', status: 'Paused', deploys: 12 },
  { id: 'delta', name: 'Delta', status: 'Active', deploys: 27 },
  { id: 'onboarding', name: 'Customer onboarding revamp', status: 'Paused', deploys: 8 },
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

// Chart numbers are sample data. Only the project counts (donut, cards, Top projects) follow the state.
const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const issuesOpened = [14, 18, 12, 22, 16, 6, 8]
const issuesResolved = [10, 15, 14, 18, 19, 9, 7]
const responseMs = [310, 285, 340, 270, 255, 262, 238]
const openIssuesTrend = [22, 20, 23, 21, 19, 22, 18]
const uptimeTrend = [99.7, 99.8, 99.9, 99.8, 99.9, 99.9, 99.9]

// Custom properties carry geometry only (a count or a percentage). Colours stay in the CSS.
type CssVars = CSSProperties & { [name: `--${string}`]: string | number }
const vars = (values: Record<`--${string}`, string | number>): CssVars => values

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
const initials = (name: string) => name.slice(0, 2).toUpperCase()

// Maps a response time to the 40-unit height of the line chart: 360 ms at the top, 200 ms at the bottom. The axis does
// not start at 0, so the chart draws a line and gridlines only: an area fill would make the gaps look larger than they are.
const yOf = (ms: number) => 4 + ((360 - ms) / 160) * 32
const percentOf = (y: number) => `${(y / 40) * 100}%`

// A tiny trend shape for a metric card. aria-hidden: the card's delta text carries the meaning. A line only: the scale
// runs from the lowest to the highest value, not from 0, so a filled area would overstate the change.
// The end dot takes the series shape (square for 2, diamond for 3), so the two trends differ without colour.
function Sparkline({ values, tone }: { values: number[]; tone: 2 | 3 }) {
  const low = Math.min(...values)
  const span = Math.max(...values) - low || 1
  const ys = values.map((value) => 4 + (1 - (value - low) / span) * 24)
  const line = ys.map((y, i) => `${(i / (values.length - 1)) * 100},${y}`).join(' ')
  return (
    <span className="dash__spark-wrap" aria-hidden="true">
      <svg className={`dash__spark dash__spark--${tone}`} viewBox="0 0 100 32" preserveAspectRatio="none" focusable="false">
        <polyline points={line} />
      </svg>
      <span className={`dash__swatch dash__swatch--${tone} dash__spark-dot`} style={vars({ '--y': `${(ys[ys.length - 1] / 32) * 100}%` })} />
    </span>
  )
}

// Day names under a chart: three letters, or one in a narrow card (the container query in the CSS picks one).
// The data table under each chart names every day in full.
function DayLabels({ hidden }: { hidden?: boolean }) {
  return (
    <ul className="dash__days-labels" aria-hidden={hidden || undefined}>
      {dayNames.map((day) => (
        <li key={day}>
          <span className="dash__day-long">{day.slice(0, 3)}</span>
          <span className="dash__day-short">{day.slice(0, 1)}</span>
        </li>
      ))}
    </ul>
  )
}

// Vertical bars per day. Labels are HTML so they keep 0.75rem at 320 px; the table repeats the numbers.
function IssuesChart() {
  const max = Math.max(...issuesOpened, ...issuesResolved)
  const opened = sum(issuesOpened)
  const resolved = sum(issuesResolved)
  // The busiest day is the opened peak, so its index is searched in the opened series. max can come from resolved.
  const peakOpened = Math.max(...issuesOpened)
  const busiest = issuesOpened.indexOf(peakOpened)
  const rows = [
    { value: max, top: '0%' },
    { value: max / 2, top: '50%' },
    { value: 0, top: '100%' },
  ]
  return (
    <>
      <div
        className="dash__bars"
        role="img"
        aria-label={`Bar chart. ${opened} issues opened and ${resolved} resolved over 7 days. Busiest day: ${dayNames[busiest]}, ${peakOpened} opened.`}
      >
        <div className="dash__plot">
          {rows.map((row) => (
            <span key={row.top} className="dash__gridline" style={vars({ '--y': row.top })} />
          ))}
          <ul className="dash__days">
            {dayNames.map((day, i) => (
              <li key={day} className="dash__day">
                <span className="dash__bar dash__bar--1" style={vars({ '--v': issuesOpened[i], '--max': max })} />
                <span className="dash__bar dash__bar--2" style={vars({ '--v': issuesResolved[i], '--max': max })} />
              </li>
            ))}
          </ul>
          {rows.map((row) => (
            <span key={`${row.top}-tick`} className="dash__tick" style={vars({ '--y': row.top })}>
              {row.value}
            </span>
          ))}
        </div>
        <DayLabels />
      </div>
      <ul className="dash__legend" role="list">
        <li><span className="dash__swatch dash__swatch--1" aria-hidden="true" />Opened {opened}</li>
        <li><span className="dash__swatch dash__swatch--2" aria-hidden="true" />Resolved {resolved}</li>
      </ul>
      <details className="dash__data">
        <summary>Show data as a table</summary>
        <table>
          <caption>Issues per day</caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">Opened</th>
              <th scope="col">Resolved</th>
            </tr>
          </thead>
          <tbody>
            {dayNames.map((day, i) => (
              <tr key={day}>
                <th scope="row">{day}</th>
                <td>{issuesOpened[i]}</td>
                <td>{issuesResolved[i]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  )
}

// A smooth line (cubic segments that stop at each point) with HTML markers and a value bubble at the last point.
function ResponseChart() {
  const points = responseMs.map((ms, i): [number, number] => [(i / (responseMs.length - 1)) * 100, yOf(ms)])
  const [start, ...rest] = points
  let curve = `M${start[0]} ${start[1]}`
  let previous = start
  for (const point of rest) {
    const midX = (previous[0] + point[0]) / 2
    curve += ` C${midX} ${previous[1]} ${midX} ${point[1]} ${point[0]} ${point[1]}`
    previous = point
  }
  const last = responseMs[responseMs.length - 1]
  const slowest = Math.max(...responseMs)
  const lastY = percentOf(yOf(last))
  return (
    <>
      <div
        className="dash__line"
        role="img"
        aria-label={`Line chart. Median response time fell from ${responseMs[0]} ms on ${dayNames[0]} to ${last} ms on ${dayNames[6]}. Slowest: ${slowest} ms on ${dayNames[responseMs.indexOf(slowest)]}.`}
      >
        <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          {[360, 280, 200].map((ms) => (
            <line key={ms} className="dash__grid" x1="0" x2="100" y1={yOf(ms)} y2={yOf(ms)} />
          ))}
          <path className="dash__curve" d={curve} />
        </svg>
        {[360, 280, 200].map((ms) => (
          <span key={ms} className="dash__tick" style={vars({ '--y': percentOf(yOf(ms)) })}>
            {ms}
          </span>
        ))}
        <span className="dash__marker" style={vars({ '--y': lastY })} />
        <span className="dash__bubble" style={vars({ '--y': lastY })}>
          {last} ms
        </span>
      </div>
      {/* The table below repeats every day, so these labels are hidden from screen readers. */}
      <DayLabels hidden />
      {/* Visible text, so screen readers read it as well: the cut axis is a choice, and the reader should know it. */}
      <p className="dash__muted dash__axis-note">The axis starts at 200 ms, not at 0.</p>
      <details className="dash__data">
        <summary>Show data as a table</summary>
        <table>
          <caption>Median response time (ms)</caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">ms</th>
            </tr>
          </thead>
          <tbody>
            {dayNames.map((day, i) => (
              <tr key={day}>
                <th scope="row">{day}</th>
                <td>{responseMs[i]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  )
}

// The ring is 100 units around, so pathLength 100 reads as percent. Each segment is shortened by GAP at its end.
const RING = { cx: 21, cy: 21, r: 15.9155 }
const GAP = 1.5

function StatusDonut({ active, paused }: { active: number; paused: number }) {
  const total = active + paused
  const activeShare = total === 0 ? 0 : (active / total) * 100
  const pausedShare = total === 0 ? 0 : (paused / total) * 100
  // A dash and its gap add up to 100, so the pattern repeats once per ring. The 25 offset starts the first segment at 12 o'clock.
  const activeDash = Math.max(activeShare - GAP, 0)
  const pausedDash = Math.max(pausedShare - GAP, 0)
  const label =
    total === 0 ? 'Donut chart. No projects.' : `Donut chart. ${active} of ${total} projects active, ${paused} paused.`
  return (
    <>
      <div className="dash__donut" role="img" aria-label={label}>
        <svg viewBox="0 0 42 42" aria-hidden="true" focusable="false">
          <circle className="dash__ring-track" {...RING} />
          {activeDash > 0 && (
            <circle
              className="dash__seg-active"
              {...RING}
              pathLength={100}
              strokeDasharray={`${activeDash} ${100 - activeDash}`}
              strokeDashoffset={25}
            />
          )}
          {pausedDash > 0 && (
            <circle
              className="dash__seg-paused"
              {...RING}
              pathLength={100}
              strokeDasharray={`${pausedDash} ${100 - pausedDash}`}
              strokeDashoffset={25 - activeShare}
            />
          )}
        </svg>
        <span className="dash__donut-value">
          {active}/{total}
          <span className="dash__muted">active</span>
        </span>
      </div>
      {total === 0 && <p className="dash__muted">No projects.</p>}
      <ul className="dash__legend" role="list">
        <li><span className="dash__swatch dash__swatch--1" aria-hidden="true" />Active {active}</li>
        <li><span className="dash__swatch dash__swatch--3" aria-hidden="true" />Paused {paused}</li>
      </ul>
      <details className="dash__data">
        <summary>Show data as a table</summary>
        <table>
          <caption>Project status</caption>
          <thead>
            <tr>
              <th scope="col">Status</th>
              <th scope="col">Projects</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Active</th>
              <td>{active}</td>
            </tr>
            <tr>
              <th scope="row">Paused</th>
              <td>{paused}</td>
            </tr>
          </tbody>
        </table>
      </details>
    </>
  )
}

const sections = [
  ['dash-summary', 'Summary'],
  ['dash-activity', 'Activity'],
  ['dash-workspace', 'Workspace'],
  ['dash-help', 'Help'],
] as const

export function Dashboard() {
  const id = useId()
  const [projects, setProjects] = useState(seedProjects)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  // The project whose deletion is being confirmed. The dialog is open while this is set.
  const [pending, setPending] = useState<Project | null>(null)
  // The name shown in the dialog. It keeps the last project while the dialog fades out, so the title does not go blank.
  const [shownName, setShownName] = useState('')
  if (pending && pending.name !== shownName) setShownName(pending.name)
  // The Projects status message: "Atlas deleted.", "Beacon paused.", "Beacon resumed.".
  const [message, setMessage] = useState('')
  // Set by a handler when the focused row is about to leave the list; the commit after it moves focus to the heading.
  const needsHeadingFocus = useRef(false)
  // Counts Save presses. Each one mounts a new message node, and a change to the form resets it to 0.
  const [saves, setSaves] = useState(0)
  // The section in view: set by the scroll-spy below, and at once by a followed link.
  const [section, setSection] = useState('dash-summary')
  const headingRef = useRef<HTMLHeadingElement>(null)
  const messageId = `${id}-message`

  // Child effects run first, so the Dialog has already returned focus (to a row that is now gone) when this runs.
  // Scroll-spy: the section whose top has passed a line 30% down the viewport is the current one; at the end of the
  // page it is the last section (Help is too short to reach that line). IntersectionObserver only says when to look
  // again: a band at that line for section edges, and the whole viewport for the last section coming fully into view.
  // A smooth scroll (End, Home, a wheel) can cross those edges before it stops, so `scrollend` looks once more where it
  // stopped (Chrome 114+, Firefox 109+; without it the observers alone decide). Nothing scrolls by itself, so reduced
  // motion has nothing to stop. A followed link sets the section at once (onClick).
  useEffect(() => {
    const targets = sections
      .map(([target]) => document.getElementById(target))
      .filter((element): element is HTMLElement => element !== null)
    if (targets.length === 0 || typeof IntersectionObserver === 'undefined') return
    const pick = () => {
      const page = document.documentElement
      const line = window.innerHeight * 0.3
      const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= page.scrollHeight - 2
      let current = targets[0].id
      if (atEnd) current = targets[targets.length - 1].id
      else for (const element of targets) if (element.getBoundingClientRect().top <= line) current = element.id
      setSection(current)
    }
    const band = new IntersectionObserver(pick, { rootMargin: '0px 0px -70% 0px' })
    const whole = new IntersectionObserver(pick, { threshold: [0, 1] })
    for (const element of targets) band.observe(element)
    whole.observe(targets[targets.length - 1])
    window.addEventListener('scrollend', pick)
    return () => {
      band.disconnect()
      whole.disconnect()
      window.removeEventListener('scrollend', pick)
    }
  }, [])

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
  const active = projects.filter((project) => project.status === 'Active').length
  const paused = projects.length - active
  const topProjects = projects
    .filter((project) => project.status === 'Active')
    .sort((a, b) => b.deploys - a.deploys)
    .slice(0, 3)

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

  // Project and Status sort; Actions does not. The status text carries the status; the dot shape (filled or ring)
  // repeats it without colour. Stacked, the status and the trigger need no label of their own.
  const projectColumns: TableColumn<Project>[] = [
    { id: 'name', header: 'Project', cell: (project) => project.name, rowHeader: true, sortValue: (project) => project.name, className: 'dash__name' },
    {
      id: 'status',
      header: 'Status',
      sortValue: (project) => project.status,
      stackedLabel: false,
      className: 'dash__state',
      cell: (project) => (
        <span className={`dash__tag dash__tag--${project.status.toLowerCase()}`}>
          <span className="dash__dot" aria-hidden="true" />
          {project.status}
        </span>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      align: 'end',
      stackedLabel: false,
      className: 'dash__actions',
      cell: (project) => (
        // A compact trigger: three dots on screen, "Actions for <project>" as its name.
        <MenuButton
          items={rowMenu(project.status)}
          onSelect={(itemId) => {
            if (itemId === 'delete') setPending(project)
            else togglePause(project)
          }}
        >
          <svg className="dash__more" width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
            <circle cx="4" cy="10" r="1.75" />
            <circle cx="10" cy="10" r="1.75" />
            <circle cx="16" cy="10" r="1.75" />
          </svg>
          <VisuallyHidden>Actions for {project.name}</VisuallyHidden>
        </MenuButton>
      ),
    },
  ]

  // Each panel has its own status: a hidden panel's status is not in the accessibility tree.
  const projectsPanel = (
    <section className="dash__section">
      <h3 ref={headingRef} className="dash__panel-title" tabIndex={-1} aria-describedby={messageId}>
        Projects
      </h3>
      <div className="dash__filters">
        <div className="dash__search">
          <TextField
            type="search"
            label="Search projects"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <RadioGroup
          label="Status"
          items={statusFilters}
          value={statusFilter}
          onChange={setStatusFilter}
          orientation="horizontal"
        />
      </div>
      {/* In the page from the start, empty until an action: a status added together with its text is often not read. */}
      <Alert id={messageId} variant="success" className="dash__status">
        {message}
      </Alert>
      <VisuallyHidden role="status">{`${visible.length} of ${projects.length} projects shown`}</VisuallyHidden>
      {/* Project first, Actions last. Each row's trigger opens a menu, which a scroll area would clip, so a narrow card
          stacks the rows (name, then status, the trigger beside it) and keeps the sort buttons above them. */}
      <Table
        className="dash__table"
        caption="Projects"
        captionHidden
        narrow="stack"
        columns={projectColumns}
        rows={visible}
        rowKey={(project) => project.id}
        empty={projects.length === 0 ? 'No projects.' : 'No projects match.'}
      />
    </section>
  )

  const settingsPanel = (
    <section className="dash__section">
      <h3 className="visually-hidden">Settings</h3>
      <form onSubmit={saveSettings} onChange={() => setSaves(0)}>
        {/* On/off settings are switches; one choice from a short fixed list is a native select; free text is a textarea
            with a visible count. All of them are saved together by the button, so the form still has one Save. */}
        <Switch label="Email me a weekly summary" defaultChecked />
        <div className="dash__field">
          <Select label="Summary day" name="summary-day" defaultValue="monday">
            <option value="monday">Monday</option>
            <option value="wednesday">Wednesday</option>
            <option value="friday">Friday</option>
          </Select>
        </div>
        <Switch label="Notify me when a project is paused" />
        <div className="dash__field">
          <Textarea
            label="Status page message"
            hint="Shown to visitors while a project is paused."
            name="status-message"
            rows={3}
            maxLength={160}
            showCount
          />
        </div>
        <Button type="submit">Save settings</Button>
        <Alert variant="success" className="dash__status">
          {saves > 0 && <span key={saves}>Settings saved.</span>}
        </Alert>
      </form>
    </section>
  )

  return (
    <div className="dash">
      <header className="dash__side">
        <p className="dash__brand">
          <span className="dash__avatar dash__avatar--accent" aria-hidden="true">WS</span>
          Demo workspace
        </p>
        <nav aria-label="Dashboard sections">
          <ul className="dash__nav" role="list">
            {sections.map(([target, name]) => (
              <li key={target}>
                <a
                  href={`#${target}`}
                  aria-current={section === target ? 'location' : undefined}
                  onClick={() => setSection(target)}
                >
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        {/* A row like the links above, with a chevron: it opens a menu, it does not go to a section. */}
        <div className="dash__account">
          <MenuButton items={accountMenu} onSelect={() => undefined}>
            Account
          </MenuButton>
        </div>
      </header>
      <main className="dash__main">
        <div className="dash__intro">
          <h1>Dashboard</h1>
          <p className="dash__note">Chart numbers are sample data. Project counts follow the table below.</p>
        </div>
        <section id="dash-summary" className="dash__section" aria-labelledby={`${id}-summary`}>
          <h2 id={`${id}-summary`}>Summary</h2>
          <dl className="dash__metrics">
            <div className="dash__card dash__metric">
              <dt>Active projects</dt>
              <dd className="dash__value">{active}</dd>
              <dd>
                <span className="dash__delta dash__delta--neutral">of {projects.length} total</span>
              </dd>
              <dd aria-hidden="true">
                <svg className="dash__progress" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                  <rect className="dash__progress-track" width="100" height="8" />
                  <rect
                    className="dash__progress-fill"
                    width={projects.length === 0 ? 0 : (active / projects.length) * 100}
                    height="8"
                  />
                </svg>
              </dd>
            </div>
            <div className="dash__card dash__metric">
              <dt>Open issues</dt>
              <dd className="dash__value">18</dd>
              <dd>
                <span className="dash__delta dash__delta--good">
                  <VisuallyHidden>Down </VisuallyHidden>
                  <span aria-hidden="true">▼ </span>
                  4 vs last week
                </span>
              </dd>
              <dd aria-hidden="true">
                <Sparkline values={openIssuesTrend} tone={3} />
              </dd>
            </div>
            <div className="dash__card dash__metric">
              <dt>Uptime (30 days)</dt>
              <dd className="dash__value">99.9%</dd>
              <dd>
                <span className="dash__delta dash__delta--good">
                  <VisuallyHidden>Up </VisuallyHidden>
                  <span aria-hidden="true">▲ </span>
                  0.1 pt vs last month
                </span>
              </dd>
              <dd aria-hidden="true">
                <Sparkline values={uptimeTrend} tone={2} />
              </dd>
            </div>
          </dl>
        </section>
        <section id="dash-activity" className="dash__section" aria-labelledby={`${id}-activity`}>
          <h2 id={`${id}-activity`}>Activity</h2>
          <div className="dash__charts">
            <div className="dash__card dash__wide">
              <h3>Issues opened and resolved per day</h3>
              <IssuesChart />
            </div>
            <div className="dash__card">
              <h3>Project status</h3>
              <StatusDonut active={active} paused={paused} />
            </div>
            <div className="dash__card dash__wide dash__tall">
              <h3>Median response time (ms), last 7 days</h3>
              <ResponseChart />
            </div>
            <div className="dash__card">
              <h3 id={`${id}-top`}>Top projects</h3>
              {topProjects.length === 0 ? (
                <p className="dash__muted">No active projects.</p>
              ) : (
                <ol className="dash__top" role="list" aria-labelledby={`${id}-top`}>
                  {topProjects.map((project, index) => (
                    <li key={project.id}>
                      <span className={`dash__avatar dash__avatar--${index + 1}`} aria-hidden="true">
                        {initials(project.name)}
                      </span>
                      <span className="dash__top-text">
                        <span className="dash__top-name">{project.name}</span>
                        <span className="dash__muted">{project.deploys} deploys</span>
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
            <section className="dash__band" aria-labelledby={`${id}-band`}>
              <h3 id={`${id}-band`}>Paused projects</h3>
              <p>
                {paused === 0
                  ? 'All projects are running.'
                  : `${paused} of ${projects.length} projects are paused. Resume them to bring the active count up.`}
              </p>
              {paused > 0 && (
                <a className="dash__link" href="#dash-workspace">
                  Review paused projects
                </a>
              )}
            </section>
          </div>
        </section>
        <section id="dash-workspace" className="dash__card" aria-labelledby={`${id}-workspace`}>
          <h2 id={`${id}-workspace`} className="visually-hidden">Workspace</h2>
          <Tabs
            label="Workspace views"
            items={[
              { id: 'projects', label: 'Projects', content: projectsPanel },
              { id: 'settings', label: 'Settings', content: settingsPanel },
            ]}
          />
        </section>
        <section id="dash-help" className="dash__card" aria-labelledby={`${id}-help`}>
          <h2 id={`${id}-help`}>Help</h2>
          <Accordion items={helpItems} />
        </section>
      </main>
      <Dialog
        open={pending !== null}
        onClose={() => setPending(null)}
        title={`Delete project “${shownName}”?`}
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
    </div>
  )
}
