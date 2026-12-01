"use client";
/* eslint-disable react-hooks/purity -- client-only demo state: time reads and effect-driven resets are intentional (static export, no SSR data) */
import { useState } from "react";
import { Button, Card, Badge } from "@/components/kit/ui";
import { Glyph } from "@/components/kit/glyph";
import { Modal, PageHeader, ago, inputCls } from "@/components/kit/primitives";
import type { Member, Role } from "@/lib/seed";
import { useWorkspace } from "@/lib/workspace";

const ROLES: Role[] = ["Owner", "Admin", "Analyst", "Viewer"];
const CAN: Record<Role, string> = { Owner: "Everything, including billing and deleting the workspace", Admin: "Members, data, integrations and settings", Analyst: "Ask, save, pin, share and export", Viewer: "Read dashboards and the library" };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function TeamPage() {
  const w = useWorkspace();
  const [open, setOpen] = useState(false); const [email, setEmail] = useState(""); const [role, setRole] = useState<Role>("Analyst");
  const me = w.members.find((m) => m.email === w.session?.email);
  const canEdit = me?.role === "Owner" || me?.role === "Admin";
  const change = (m: Member, r: Role) => { w.setMembers(w.members.map((x) => (x.id === m.id ? { ...x, role: r } : x))); w.log("role", `Changed ${m.name}`, { detail: `${m.role} → ${r}` }); w.toast(`${m.name} is now ${r}.`); };
  const invite = () => {
    const e = email.trim().toLowerCase();
    if (!EMAIL.test(e) || w.members.some((m) => m.email === e)) return;
    const name = e.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    w.setMembers([...w.members, { id: `m${Date.now().toString(36)}`, name, email: e, role, status: "invited", lastSeen: 0 }]);
    w.log("member", `Invited ${e}`, { detail: `as ${role}` }); w.toast(`Invitation recorded for ${e}. Demo: no email is sent.`); setOpen(false); setEmail("");
  };
  const dup = w.members.some((m) => m.email === email.trim().toLowerCase());
  return (
    <>
      <PageHeader title="Team" lede="Members of the sample workspace and what each role can do. Roles are mock: they are not enforced by a server in this demo." actions={canEdit ? <Button onClick={() => setOpen(true)}><Glyph name="plus" size={16} />Invite member</Button> : undefined} />
      <div className="space-y-6">
        <Card><h2 className="sr-only">Members</h2>
          <div tabIndex={0} role="region" aria-label="Members" className="relative overflow-x-auto"><table className="w-full min-w-[34rem] text-left text-sm" data-testid="members"><caption className="sr-only">Workspace members</caption>
            <thead><tr className="text-xs text-muted-foreground"><th scope="col" className="py-2 pr-3 font-medium">Member</th><th scope="col" className="pr-3 font-medium">Role</th><th scope="col" className="pr-3 font-medium">Last seen</th><th scope="col" className="font-medium"><span className="sr-only">Actions</span></th></tr></thead>
            <tbody>{w.members.map((m) => (
              <tr key={m.id} className="border-t border-border"><td className="py-2 pr-3"><span className="block font-medium">{m.name}{m.email === w.session?.email && <span className="ml-1 text-xs text-muted-foreground">(you)</span>}</span><span className="text-xs text-muted-foreground">{m.email}</span></td>
                <td className="pr-3">{canEdit && m.role !== "Owner" ? <><label className="sr-only" htmlFor={`r-${m.id}`}>Role for {m.name}</label><select id={`r-${m.id}`} value={m.role} onChange={(e) => change(m, e.target.value as Role)} className={`${inputCls} !min-h-11`}>{ROLES.filter((r) => r !== "Owner").map((r) => <option key={r}>{r}</option>)}</select></> : <Badge>{m.role}</Badge>}{m.status === "invited" && <Badge className="ml-1">Invited</Badge>}</td>
                <td className="whitespace-nowrap pr-3 text-xs text-muted-foreground">{m.status === "invited" ? "Not joined" : m.lastSeen > Date.now() - 6e4 ? "Now" : ago(m.lastSeen)}</td>
                <td className="text-right">{canEdit && m.role !== "Owner" && <Button variant="ghost" aria-label={`Remove ${m.name}`} onClick={() => { const prev = w.members; w.setMembers(w.members.filter((x) => x.id !== m.id)); w.log("member", `Removed ${m.email}`); w.toast(`${m.name} removed.`, "ok", () => w.setMembers(prev)); }}><Glyph name="trash" size={16} /></Button>}</td></tr>))}</tbody></table></div>
        </Card>
        <Card><h2 className="text-lg font-semibold">What each role can do</h2><dl className="mt-2 grid gap-2 sm:grid-cols-2">{ROLES.map((r) => <div key={r} className="rounded-lg border border-border p-3"><dt className="font-medium">{r}</dt><dd className="text-xs text-muted-foreground">{CAN[r]}</dd></div>)}</dl></Card>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Invite a member">
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); invite(); }}>
          <div><label htmlFor="ie" className="kicker">Work email</label><input id="ie" data-autofocus type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputCls} mt-1 w-full`} placeholder="name@company.example" required aria-invalid={!!email && (!EMAIL.test(email) || dup)} />{dup && <p role="alert" className="mt-1 text-xs text-signal">That person is already a member.</p>}</div>
          <div><label htmlFor="ir" className="kicker">Role</label><select id="ir" value={role} onChange={(e) => setRole(e.target.value as Role)} className={`${inputCls} mt-1 w-full`}>{ROLES.filter((r) => r !== "Owner").map((r) => <option key={r}>{r}</option>)}</select><p className="mt-1 text-xs text-muted-foreground">{CAN[role]}</p></div>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" disabled={!EMAIL.test(email.trim()) || dup}>Send invite</Button></div>
        </form>
      </Modal>
    </>
  );
}
