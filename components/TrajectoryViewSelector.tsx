'use client';

import { BookOpen, Braces, Clock3, MessageSquareText } from 'lucide-react';

export type TrajectoryCategory = 'default' | 'glossary' | 'code' | 'timeline';

interface TrajectoryViewSelectorProps {
  category: TrajectoryCategory;
  highlightedText?: string;
  content?: string;
  className?: string;
}

export function TrajectoryViewSelector(props: TrajectoryViewSelectorProps) {
  switch (props.category) {
    case 'glossary':
      return <GlossaryLayout {...props} />;
    case 'code':
      return <CodeLayout {...props} />;
    case 'timeline':
      return <TimelineLayout {...props} />;
    default:
      return <DefaultLayout {...props} />;
  }
}

function Frame({ icon, eyebrow, className, children }: { icon: React.ReactNode; eyebrow: string; className?: string; children: React.ReactNode }) {
  return <section className={`rounded-2xl border border-stone-200 bg-stone-50 p-5 ${className ?? ''}`}><header className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-[.16em] text-amber-700">{icon}{eyebrow}</header>{children}</section>;
}

function GlossaryLayout({ highlightedText, content, className }: TrajectoryViewSelectorProps) {
  const terms = (content || highlightedText || '').split(/[,;\n]/).map((term) => term.trim()).filter(Boolean).slice(0, 6);
  return <Frame icon={<BookOpen className="size-4" />} eyebrow="Glossary" className={className}><dl className="divide-y divide-stone-200">{(terms.length ? terms : ['Key concept']).map((term, index) => <div className="py-3 first:pt-0" key={`${term}-${index}`}><dt className="font-serif text-lg text-stone-950">{term}</dt><dd className="mt-1 text-sm leading-6 text-stone-600">A working definition drawn from this trajectory.</dd></div>)}</dl></Frame>;
}

function CodeLayout({ highlightedText, content, className }: TrajectoryViewSelectorProps) {
  return <Frame icon={<Braces className="size-4" />} eyebrow="Code" className={className}><pre className="overflow-x-auto rounded-xl bg-zinc-950 p-4 text-sm leading-6 text-zinc-100"><code>{content || highlightedText || '// Continue the branch to build this example.'}</code></pre></Frame>;
}

function TimelineLayout({ highlightedText, content, className }: TrajectoryViewSelectorProps) {
  const events = (content || highlightedText || '').split(/\n+/).map((event) => event.trim()).filter(Boolean).slice(0, 6);
  return <Frame icon={<Clock3 className="size-4" />} eyebrow="Timeline" className={className}><ol className="ml-1 border-l border-amber-300">{(events.length ? events : ['Trajectory started']).map((event, index) => <li className="relative pb-5 pl-6 last:pb-0" key={`${event}-${index}`}><span className="absolute -left-1.5 top-1 size-3 rounded-full border-2 border-stone-50 bg-amber-600" /><span className="text-[10px] font-bold uppercase tracking-wider text-stone-500">Step {index + 1}</span><p className="mt-1 text-sm leading-6 text-stone-800">{event}</p></li>)}</ol></Frame>;
}

function DefaultLayout({ highlightedText, content, className }: TrajectoryViewSelectorProps) {
  return <Frame icon={<MessageSquareText className="size-4" />} eyebrow="Trajectory" className={className}><blockquote className="border-l-2 border-amber-600 pl-4 font-serif text-lg leading-7 text-stone-800">{highlightedText || 'Select a passage to begin a new trajectory.'}</blockquote>{content && <p className="mt-4 text-sm leading-6 text-stone-600">{content}</p>}</Frame>;
}
