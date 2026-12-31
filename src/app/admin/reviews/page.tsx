import Link from "next/link";
import { Check, Trash2, X } from "lucide-react";
import { AdminPageHeader, Panel, TableShell, Td, Th } from "@/components/admin/ui";
import { StatusPill } from "@/components/ui/status-pill";
import { Rating } from "@/components/ui/rating";
import { query } from "@/lib/db";
import { moderateReviewAction } from "@/app/admin/actions";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status = "ALL" } = await searchParams;
  const reviews = query<{
    id: number;
    rating: number;
    title: string | null;
    body: string;
    author_name: string;
    status: string;
    created_at: string;
    verified_purchase: number;
    product_name: string;
    product_slug: string;
  }>(
    `SELECT r.*, p.name as product_name, p.slug as product_slug
     FROM reviews r JOIN products p ON p.id = r.product_id
     ${status === "ALL" ? "" : "WHERE r.status = ?"}
     ORDER BY r.created_at DESC LIMIT 100`,
    status === "ALL" ? [] : [status],
  );

  const counts = query<{ status: string; count: number }>("SELECT status, COUNT(*) as count FROM reviews GROUP BY status");

  return (
    <div>
      <AdminPageHeader
        title="Reviews"
        description="Moderate customer feedback before it appears on the storefront"
        breadcrumb={[{ label: "Admin", href: "/admin" }, { label: "Reviews" }]}
        actions={
          <div className="flex gap-1.5">
            {["ALL", "PENDING", "APPROVED", "REJECTED"].map((value) => (
              <Link
                key={value}
                href={`/admin/reviews${value === "ALL" ? "" : `?status=${value}`}`}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${
                  status === value ? "bg-ink-900 text-white" : "bg-white text-ink-600 ring-1 ring-inset ring-ink-200"
                }`}
              >
                {value === "ALL" ? "All" : value.toLowerCase()} (
                {value === "ALL" ? counts.reduce((sum, row) => sum + row.count, 0) : counts.find((row) => row.status === value)?.count ?? 0})
              </Link>
            ))}
          </div>
        }
      />

      <Panel>
        <TableShell>
          <thead>
            <tr>
              <Th>Product</Th>
              <Th>Review</Th>
              <Th>Rating</Th>
              <Th>Status</Th>
              <Th>Date</Th>
              <Th />
            </tr>
          </thead>
          <tbody>
            {reviews.length === 0 && (
              <tr>
                <Td className="py-10 text-center text-ink-400">No reviews in this queue.</Td>
              </tr>
            )}
            {reviews.map((review) => (
              <tr key={review.id} className="align-top hover:bg-ink-50/50">
                <Td>
                  <Link href={`/product/${review.product_slug}`} target="_blank" className="line-clamp-2 max-w-[180px] font-medium text-ink-900 hover:text-brand-600">
                    {review.product_name}
                  </Link>
                </Td>
                <Td className="max-w-[380px]">
                  <p className="text-[11.5px] font-semibold text-ink-800">{review.author_name}</p>
                  {review.title && <p className="text-[11px] font-medium text-ink-900">{review.title}</p>}
                  <p className="mt-0.5 line-clamp-3 text-[11px] leading-4 text-ink-500">{review.body}</p>
                </Td>
                <Td>
                  <Rating value={review.rating} size={11} showValue={false} />
                </Td>
                <Td>
                  <StatusPill status={review.status} />
                  {review.verified_purchase === 1 && (
                    <span className="mt-1 block text-[9px] font-bold uppercase text-mint-600">Verified</span>
                  )}
                </Td>
                <Td className="text-[10.5px] text-ink-400">{formatDate(review.created_at)}</Td>
                <Td>
                  <div className="flex gap-1">
                    <form action={moderateReviewAction}>
                      <input type="hidden" name="id" value={review.id} />
                      <input type="hidden" name="action" value="approve" />
                      <button className="grid h-7 w-7 place-items-center rounded-md bg-mint-50 text-mint-600 hover:bg-mint-100" aria-label="Approve">
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    </form>
                    <form action={moderateReviewAction}>
                      <input type="hidden" name="id" value={review.id} />
                      <input type="hidden" name="action" value="reject" />
                      <button className="grid h-7 w-7 place-items-center rounded-md bg-amber-50 text-amber-600 hover:bg-amber-100" aria-label="Reject">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </form>
                    <form action={moderateReviewAction}>
                      <input type="hidden" name="id" value={review.id} />
                      <input type="hidden" name="action" value="delete" />
                      <button className="grid h-7 w-7 place-items-center rounded-md bg-rose-50 text-rose-600 hover:bg-rose-100" aria-label="Delete">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  </div>
                </Td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      </Panel>
    </div>
  );
}
