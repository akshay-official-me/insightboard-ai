"use client";
import { useState } from "react";
import { Button, Card, Badge } from "@/components/kit/ui";
import { Glyph } from "@/components/kit/glyph";
import { Empty, Modal, PageHeader, ago, inputCls } from "@/components/kit/primitives";
import { useWorkspace } from "@/lib/workspace";

const CONNECTORS = [
  { name: "Slack digest", note: "Post the weekly digest and firing alerts to a channel." },
  { name: "Email digest", note: "Send a Monday summary of what changed." },
  { name: "Google Sheets", note: "Pull a sheet in as a table." },
  { name: "Postgres / BigQuery", note: "Query a warehouse read-only (needs a server component)." },
];
const randomKey = () => { const b = new Uint8Array(24); crypto.getRandomValues(b); return `ib_demo_${[...b].map((x) => x.toString(16).padStart(2, "0")).join("")}`; };

export function IntegrationsPage() {
  const w = useWorkspace();
  const [open, setOpen] = useState(false); const [name, setName] = useState(""); const [scope, setScope] = useState<"read" | "read-write">("read"); const [fresh, setFresh] = useState("");
  const create = () => {
    const key = randomKey();
    w.setKeys([{ id: `k${Date.now().toString(36)}`, name: name.trim() || "Untitled key", prefix: key.slice(0, 12), created: Date.now(), scope }, ...w.keys]);
    w.log("apikey", `Created API key “${name.trim() || "Untitled key"}”`); setFresh(key); setName("");
  };
  const copy = async () => { try { await navigator.clipboard.writeText(fresh); w.toast("Key copied."); } catch { w.toast("Select the key and copy it.", "info"); } };
  return (
    <>
      <PageHeader title="Integrations" lede="API keys and connectors. This demo runs without a server, so keys here are placeholders and connectors are previews." actions={<Button onClick={() => { setFresh(""); setOpen(true); }}><Glyph name="key" size={16} />Create API key</Button>} />
      <div className="space-y-6">
        <Card><h2 className="text-lg font-semibold">API keys</h2>
          <p className="text-xs text-muted-foreground">Generated in your browser with a secure random source. Only the first characters are stored, so a key can be shown once. The REST API itself is not part of this demo.</p>
          {w.keys.length === 0 ? <div className="mt-3"><Empty title="No API keys" body="Create a key to see how access would be scoped and revoked." /></div> : (
            <ul className="mt-2 divide-y divide-border" data-testid="keys">{w.keys.map((k) => (
              <li key={k.id} className="flex flex-wrap items-center gap-2 py-2"><div className="min-w-0 flex-1"><p className="text-sm font-medium">{k.name} <Badge>{k.scope}</Badge></p><p className="font-mono text-xs text-muted-foreground">{k.prefix}••••••••••••</p></div>
                <span className="text-xs text-muted-foreground">Created {ago(k.created)}{k.lastUsed ? ` · used ${ago(k.lastUsed)}` : " · never used"}</span>
                <Button variant="outline" className="!px-3 text-xs" onClick={() => { const prev = w.keys; w.setKeys(w.keys.filter((x) => x.id !== k.id)); w.log("apikey", `Revoked API key “${k.name}”`); w.toast("Key revoked.", "ok", () => w.setKeys(prev)); }}>Revoke</Button></li>))}</ul>)}
        </Card>
        <Card><h2 className="text-lg font-semibold">Connectors</h2><p className="text-xs text-muted-foreground">Previews of where results would go. None is connected in this demo, so none can send data anywhere.</p>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">{CONNECTORS.map((c) => (<li key={c.name} className="flex items-start justify-between gap-2 rounded-lg border border-border p-3"><div><p className="text-sm font-medium">{c.name}</p><p className="text-xs text-muted-foreground">{c.note}</p></div><Button variant="outline" className="!px-3 text-xs" onClick={() => w.toast(`${c.name} is a preview: nothing is connected in this demo.`, "info")}>Connect</Button></li>))}</ul></Card>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title={fresh ? "Copy your new key" : "Create an API key"}>
        {fresh ? (<div className="space-y-3"><p className="text-sm">This is the only time the full key is shown. In this demo it does nothing on a server.</p><input readOnly value={fresh} onFocus={(e) => e.currentTarget.select()} aria-label="New API key" className={`${inputCls} w-full font-mono text-xs`} /><div className="flex justify-end gap-2"><Button variant="outline" onClick={() => void copy()}>Copy</Button><Button onClick={() => setOpen(false)}>Done</Button></div></div>) : (
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); create(); }}>
            <div><label htmlFor="kn" className="kicker">Name</label><input id="kn" data-autofocus value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className={`${inputCls} mt-1 w-full`} placeholder="e.g. Finance sheet sync" /></div>
            <div><label htmlFor="ks" className="kicker">Access</label><select id="ks" value={scope} onChange={(e) => setScope(e.target.value as "read" | "read-write")} className={`${inputCls} mt-1 w-full`}><option value="read">Read only</option><option value="read-write">Read and write</option></select></div>
            <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Create key</Button></div></form>)}
      </Modal>
    </>
  );
}
