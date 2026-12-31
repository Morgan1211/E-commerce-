import { AdminPageHeader, Panel, TableShell, Td, Th } from "@/components/admin/ui";
import { query } from "@/lib/db";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default function AdminAuditPage() {
  const logs = query<{
    id: number;
    actor_email: string | null;
    action: string;
    entity: string | null;
    entity_id: string | null;
    metadata: string | null;
    ip: string | null;
    created_at: string;
  }>("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 200");

  return (
    <div>
      <AdminPageHeader
        title="Audit log"
        description="Every privileged action, newest first"
        breadcrumb={[{ label: "Admin", href: "/admin" }, { label: "Audit log" }]}
      />

      <Panel title="Activity trail" description={`${logs.length} entries`}>
        <TableShell>
          <thead>
            <tr>
              <Th>Action</Th>
              <Th>Actor</Th>
              <Th>Entity</Th>
              <Th>Metadata</Th>
              <Th>When</Th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 && (
              <tr>
                <Td className="py-10 text-center text-ink-400">No activity recorded yet.</Td>
              </tr>
            )}
            {logs.map((log) => (
              <tr key={log.id} className="hover:bg-ink-50/50">
                <Td>
                  <span className="rounded bg-ink-900 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-white">
                    {log.action.replace(/_/g, " ")}
                  </span>
                </Td>
                <Td className="text-[11px] text-ink-600">{log.actor_email ?? "system"}</Td>
                <Td className="text-[11px]">
                  {log.entity ?? "—"} {log.entity_id ? <span className="text-ink-400">#{log.entity_id}</span> : null}
                </Td>
                <Td className="max-w-[280px]">
                  <code className="line-clamp-2 text-[9.5px] text-ink-400">{log.metadata ?? "{}"}</code>
                </Td>
                <Td className="whitespace-nowrap text-[10.5px] text-ink-400">{formatDate(log.created_at, "long")}</Td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      </Panel>
    </div>
  );
}
