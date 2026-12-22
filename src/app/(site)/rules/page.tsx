import type { Metadata } from "next";

export const metadata: Metadata = { title: "House rules and privacy" };

export default function Rules() {
  return (
    <article className="mx-auto w-full max-w-2xl px-5 pb-28 pt-8">
      <div className="paper px-7 py-10 sm:px-12 [&_h2]:mt-9 [&_h2]:text-[1.7rem] [&_li]:mt-2 [&_p]:mt-3 [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:pl-5">
        <h1 className="text-[2.6rem] sm:text-[3.1rem]">House rules and privacy</h1>
        <h2>Be gentle</h2>
        <p>Someone real is on the other end of every note. We read each wish and each reply before it appears, and we leave out anything that:</p>
        <ul>
          <li>is cruel, hateful, threatening or sexual;</li>
          <li>names or identifies someone, including you;</li>
          <li>contains links, contact details or advertising;</li>
          <li>encourages anyone to hurt themselves or somebody else.</li>
        </ul>
        <h2>What we keep</h2>
        <p>We keep the words you write, when you wrote them and whether they were approved. We don&rsquo;t ask for a name or an email, and there are no accounts, adverts or tracking cookies.</p>
        <p>To stop spam, we turn your internet address into a scrambled code that changes every day. It is used only to count how often someone is posting, and it is never stored with your wish.</p>
        <p>Your browser remembers which wishes you&rsquo;ve drawn until you close the tab, and whether you asked us to keep the animations still.</p>
        <h2>Your private link</h2>
        <p>Your private link is the only key to your wish and its replies. We store a one-way fingerprint of it, never the link itself, so we can&rsquo;t recover it for you. Anyone who has it can open your page.</p>
        <h2>If something worries you</h2>
        <p>Use the report link under any note and someone will look at it. The department isn&rsquo;t a crisis service. If you or someone else may be in danger, please contact your local emergency services, or <a className="link font-medium" href="https://findahelpline.com" rel="noreferrer" target="_blank">find a helpline</a>.</p>
      </div>
    </article>
  );
}
