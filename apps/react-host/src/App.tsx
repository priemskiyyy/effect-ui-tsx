import { useState } from "react"
import { NavLink, Route, Routes } from "react-router"
import { EffectIsland } from "./EffectIsland"
import { Counter } from "./features/counter/module"
import { Profile } from "./features/profile/module"

const steps = [1, 5, 10]

const link = ({ isActive }: { isActive: boolean }) =>
  isActive ? "font-semibold text-indigo-600" : "text-slate-600 hover:text-slate-900"

function Home({ name }: { name: string }) {
  const [step, setStep] = useState(1)
  return (
    <main className="space-y-4">
      <h1 className="text-xl font-semibold">Home</h1>
      <div className="flex items-center gap-2 text-sm">
        <span>Step, chosen in React:</span>
        {steps.map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={value === step}
            onClick={() => setStep(value)}
            className="rounded-md border border-slate-300 px-2 py-1 aria-pressed:bg-slate-900 aria-pressed:text-white"
          >
            {value}
          </button>
        ))}
      </div>
      {/* Both props come from React state. The name is set on the settings page. */}
      <EffectIsland component={Counter} props={{ owner: name, step }} />
    </main>
  )
}

function Settings({ name, onRename }: { name: string; onRename: (name: string) => void }) {
  return (
    <main className="space-y-4">
      <h1 className="text-xl font-semibold">Settings</h1>
      {/* The feature has no parent to hear its event through a tag, so the island passes it on. */}
      <EffectIsland component={Profile} props={{ name }} onEmit={(event) => onRename(event.name)} />
    </main>
  )
}

export function App() {
  const [name, setName] = useState("Guest")
  return (
    <div className="mx-auto max-w-2xl space-y-6 p-6 text-slate-900">
      <header className="flex items-center justify-between border-b border-slate-200 pb-4">
        <nav className="flex gap-4">
          <NavLink to="/" end className={link}>
            Home
          </NavLink>
          <NavLink to="/settings" className={link}>
            Settings
          </NavLink>
        </nav>
        <p className="text-sm text-slate-500">Signed in as {name}</p>
      </header>
      <Routes>
        <Route path="/" element={<Home name={name} />} />
        <Route path="/settings" element={<Settings name={name} onRename={setName} />} />
      </Routes>
    </div>
  )
}
