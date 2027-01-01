import Link from 'next/link';
import type { Faq } from '../../lib/faq';

export default function FaqList({ items }: { items: Faq[] }) {
  return (
    <div className="ui-faq">
      {items.map((item) => (
        <details key={item.question} id={item.id}>
          <summary><h3>{item.question}</h3></summary>
          <p>{item.answer}</p>
          {item.link && (item.link.href.startsWith('/')
            ? <Link href={item.link.href}>{item.link.label}</Link>
            : <a href={item.link.href}>{item.link.label}</a>)}
        </details>
      ))}
    </div>
  );
}
