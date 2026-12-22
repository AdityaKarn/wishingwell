import Link from "next/link";
import { Paper } from "./Paper";
import { ReplyForm } from "./ReplyForm";
import { ReportDialog } from "./ReportDialog";
import { ShareBar } from "./ShareBar";

export function PublicWish({ wish, responsesOpen }: { wish: { slug: string; body: string; full: boolean }; responsesOpen: boolean }) {
  return (
    <>
      <h1 className="sr-only">A wish from the well</h1>
      <Paper body={wish.body} className="-rotate-[.5deg] text-left" />
      <ShareBar slug={wish.slug} className="mt-3" />
      <div className="mt-5">
        {wish.full ? <p>This wish has received all the kindness it can hold. Others are still waiting.</p>
          : responsesOpen ? <ReplyForm slug={wish.slug} />
          : <p>We aren&rsquo;t taking replies just now. Please come back soon.</p>}
      </div>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link href="/draw" className="tag tag-gold">Draw a Wish</Link>
        <Link href="/make" className="tag tag-dusk">Make a Wish</Link>
      </div>
      <ReportDialog target={{ type: "wish", slug: wish.slug }} className="mt-2 text-[.95rem]" />
    </>
  );
}
