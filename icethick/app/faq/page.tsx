import WebsiteShell from '../components/WebsiteShell';
import Breadcrumbs from '../components/Breadcrumbs';
import FaqList from '../components/FaqList';
import JsonLd from '../components/JsonLd';
import { ShareReportButton } from '../components/ReportFlow';
import { createPageMetadata } from '../../lib/metadata';
import { iceFaqs, reportFaqs } from '../../lib/faq';

export const metadata = createPageMetadata(
  'Ice Thickness FAQ: Minnesota Ice Reports and Safety | Ice Relay',
  'Answers about Minnesota ice thickness, how thick ice should be for walking, snowmobiles and trucks, how to measure it, and how community ice reports work.',
  '/faq/',
);

export default function FaqPage() {
  return (
    <WebsiteShell>
      <main className="ui-page container">
        <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'FAQ', path: '/faq/' }]} />
        <h1>Ice thickness questions, answered</h1>
        <p className="ui-lead">Short answers about ice thickness in Minnesota and how Ice Relay works. Thickness figures come from the Minnesota DNR.</p>
        <section><h2>Ice thickness and safety</h2><FaqList items={iceFaqs} /></section>
        <section><h2>Using Ice Relay</h2><FaqList items={reportFaqs} /></section>
        <section className="ui-callout"><h2>At the lake now?</h2><p>A measured reading takes about a minute to share and needs no account.</p><ShareReportButton /></section>
      </main>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: [...iceFaqs, ...reportFaqs].map(({ question, answer }) => ({
          '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer },
        })),
      }} />
    </WebsiteShell>
  );
}
