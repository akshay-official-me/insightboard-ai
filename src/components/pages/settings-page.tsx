"use client";
import { useState } from "react";
import { Button, Card } from "@/components/kit/ui";
import { AIModePanel } from "@/components/kit/ai-mode-panel";
import { ThemeToggle } from "@/components/kit/theme-toggle";
import { Modal, PageHeader, inputCls } from "@/components/kit/primitives";
import { useWorkspace } from "@/lib/workspace";

const SHORTCUTS = [["⌘K / Ctrl K", "Command palette"], ["⌘/Ctrl Enter", "Run the SQL editor"], ["Esc", "Close dialogs and menus"], ["Tab", "Move through every control"]];
export function SettingsPage() {
  const w = useWorkspace();
  const [name, setName] = useState(w.prefs.workspace);
  const [confirm, setConfirm] = useState(false);
  const save = () => { const n = name.trim(); if (!n) return; w.setPrefs({ ...w.prefs, workspace: n }); w.log("settings", "Renamed workspace", { detail: n }); w.toast("Workspace saved."); };
  const toggle = (k: "digest" | "alertEmails") => { w.setPrefs({ ...w.prefs, [k]: !w.prefs[k] }); w.toast("Preference saved."); };
  const exportAll = () => {
    const data = { exportedAt: new Date().toISOString(), note: "Sample workspace. Contains questions and SQL only; never data or keys.", workspace: w.prefs, saved: w.saved, history: w.history, board: w.board, alerts: w.alerts, members: w.members, activity: w.activity };
    const u = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })); const a = document.createElement("a"); a.href = u; a.download = "insightboard-workspace.json"; a.click(); URL.revokeObjectURL(u);
    w.log("export", "Exported workspace as JSON"); w.toast("Workspace exported.");
  };
  return (
    <>
      <PageHeader title="Settings" lede="Workspace, AI, notifications and privacy." />
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <Card><h2 className="text-lg font-semibold">Workspace</h2>
            <form className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end" onSubmit={(e) => { e.preventDefault(); save(); }}><div className="flex-1"><label htmlFor="wn" className="kicker">Name</label><input id="wn" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className={`${inputCls} mt-1 w-full`} /></div><Button type="submit" disabled={!name.trim() || name.trim() === w.prefs.workspace}>Save</Button></form>
            <p className="mt-2 text-xs text-muted-foreground">Signed in as {w.session?.name} ({w.session?.role}), {w.session?.email}. Sample identity.</p></Card>
          <Card><h2 className="text-lg font-semibold">Notifications</h2>
            {([["digest", "Weekly digest", "A Monday summary of what changed. Shown in the bell in this demo."], ["alertEmails", "Email me when an alert fires", "Not sent in this demo; the setting is saved for the layout."]] as const).map(([k, t, d]) => (
              <label key={k} className="mt-2 flex min-h-11 cursor-pointer items-start gap-3 text-sm"><input type="checkbox" className="mt-1 h-5 w-5" checked={w.prefs[k]} onChange={() => toggle(k)} /><span><span className="block font-medium">{t}</span><span className="text-xs text-muted-foreground">{d}</span></span></label>))}</Card>
          <Card><h2 className="text-lg font-semibold">Appearance</h2><div className="mt-2 flex items-center gap-3"><ThemeToggle /><p className="text-sm text-muted-foreground">Light and dark are separate palettes. Motion is reduced automatically if your system asks for it.</p></div></Card>
          <Card><h2 className="text-lg font-semibold">Data &amp; privacy</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground"><li>CSV files are queried in this tab by DuckDB and never uploaded.</li><li>With your own AI key, only column names and 3 sample rows per table go to your provider. The key lives in memory only.</li><li>Questions, pins and alerts are stored in this browser’s localStorage.</li></ul>
            <div className="mt-3 flex flex-wrap gap-2"><Button variant="outline" onClick={exportAll}>Export workspace (JSON)</Button><Button variant="outline" onClick={() => setConfirm(true)}>Reset demo data</Button></div></Card>
        </div>
        <div className="space-y-6"><AIModePanel /><Card><h2 className="text-sm font-semibold">Keyboard shortcuts</h2><dl className="mt-2 space-y-1.5 text-sm">{SHORTCUTS.map(([k, d]) => <div key={k} className="flex justify-between gap-2"><dt><kbd className="rounded-sm border border-border px-1.5 font-mono text-xs">{k}</kbd></dt><dd className="text-muted-foreground">{d}</dd></div>)}</dl></Card></div>
      </div>
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Reset the demo?"><p className="text-sm">This clears everything stored in this browser (saved questions, history, pins, alerts, activity, team changes) and restores the sample workspace. You will be signed out.</p><div className="mt-4 flex justify-end gap-2"><Button variant="outline" onClick={() => setConfirm(false)}>Cancel</Button><Button onClick={w.resetDemo}>Reset</Button></div></Modal>
    </>
  );
}
