import { dnrMeasureUrl, dnrSurvivalUrl } from './thickness';

export interface Faq {
  id: string;
  question: string;
  answer: string;
  link?: { href: string; label: string };
}

export const reportFaqs: Faq[] = [
  {
    id: 'current-mn-ice-thickness',
    question: 'How thick is the ice in Minnesota right now?',
    answer: 'There is no single number. Thickness differs between lakes and across the same lake, and the Minnesota DNR does not measure it. Ice Relay shows recent readings from people on the ice, each with its lake, spot and time. Treat them as clues and measure for yourself.',
    link: { href: '/mn-ice-reports/', label: 'See the latest MN ice reports' },
  },
  {
    id: 'reports-near-me',
    question: 'How do I find ice reports near me?',
    answer: 'Open Find reports and either type a lake name or use your location to list nearby readings. The map shows the same reports by position. Coverage depends on what people submit, so a lake with no reports is simply unreported.',
    link: { href: '/near-me/', label: 'Find reports near you' },
  },
  {
    id: 'are-reports-verified',
    question: 'Are the reports verified?',
    answer: 'No. Reports come from community members and nobody checks them. GPS shows where a report was sent from, not whether the reading is right. Ice Relay is independent and is not run or endorsed by the Minnesota DNR.',
    link: { href: '/community-ice-reports/', label: 'How to read a community report' },
  },
  {
    id: 'how-old-is-too-old',
    question: 'How old can a report be before I ignore it?',
    answer: 'No age is a safe cutoff, because warm weather, snow, wind and current can change ice within hours. Ice Relay keeps reports for up to 180 days as history and shows the age on each one. Use older readings to see how a lake behaves, not to judge today.',
  },
  {
    id: 'need-an-account',
    question: 'Do I need an account to add a report?',
    answer: 'No. Tap Share a report, use your location, enter what you measured and send it. Ice Relay is free and has no sign-up.',
    link: { href: '/contribute/', label: 'What makes a useful report' },
  },
  {
    id: 'why-location',
    question: 'Why does the report form need my location?',
    answer: 'Ice can change within a few yards, so a reading only helps if others know where it was taken. Your coordinates are published with the report. If you would rather not share the spot, please do not submit one.',
    link: { href: '/privacy-policy/', label: 'Read the privacy policy' },
  },
  {
    id: 'lake-not-listed',
    question: 'My lake is not listed. Can I still report it?',
    answer: 'Yes. Type the lake name in the form and send your reading. The lake becomes searchable from then on.',
  },
  {
    id: 'no-signal',
    question: 'What if I lose signal on the lake?',
    answer: 'Your unsent report stays saved in your browser for 2 hours. Open the form again when you have signal and send it.',
  },
];

export const iceFaqs: Faq[] = [
  {
    id: 'safe-to-walk',
    question: 'How thick should ice be to walk on?',
    answer: 'The Minnesota DNR guideline is at least 4 inches of new, clear ice for ice fishing or other activity on foot, and to stay off anything thinner. Double that on white ice. No thickness makes ice completely safe.',
    link: { href: '/ice-thickness-chart/', label: 'See the full ice thickness chart' },
  },
  {
    id: 'safe-for-snowmobile',
    question: 'How thick should ice be for a snowmobile or ATV?',
    answer: 'The Minnesota DNR guideline is 5 to 7 inches of new, clear ice for a snowmobile or small ATV, and 7 to 8 inches for a side-by-side ATV.',
    link: { href: '/ice-thickness-chart/', label: 'See the full ice thickness chart' },
  },
  {
    id: 'safe-for-truck',
    question: 'How thick should ice be to drive a truck on?',
    answer: 'On new, clear ice the Minnesota DNR guideline is 9 to 10 inches for a small car or SUV, 11 to 12 inches for a medium SUV or small truck, 13 inches for a medium truck, and 16 to 17 inches for a heavy-duty truck. A heavy-duty truck with a wheelhouse needs 20 inches or more. Parked vehicles need thicker ice than moving ones.',
    link: { href: '/ice-thickness-chart/', label: 'See the full ice thickness chart' },
  },
  {
    id: 'white-ice',
    question: 'What is the difference between clear ice and white ice?',
    answer: 'Clear ice, sometimes called blue or black ice, is the strongest kind. White ice forms when snow melts on the ice and refreezes. The Minnesota DNR says it is only about half as strong as new, clear ice and that you should double the thickness guidelines on it.',
  },
  {
    id: 'measure-ice',
    question: 'How do I measure ice thickness?',
    answer: 'Make a hole with a chisel, auger or drill, hook a tape measure under the bottom edge of the ice, and read it at the top. Start near shore and check again often as you go, because one hole only tells you about that spot.',
    link: { href: '/how-to-measure-ice-thickness/', label: 'Measuring ice, step by step' },
  },
  {
    id: 'when-lakes-freeze',
    question: 'When do Minnesota lakes freeze?',
    answer: 'It varies by lake and year. Among the lakes listed here that have a long DNR record, the median ice-in date runs from late November to mid December. Ice-in means the whole lake has frozen over, not that it is thick enough to use.',
    link: { href: '/mn-ice-thickness/#freeze-dates', label: 'Compare freeze dates by lake' },
  },
  {
    id: 'cracking-sounds',
    question: 'Does booming or cracking ice mean it is unsafe?',
    answer: 'Not by itself. The Minnesota DNR explains that ice booms and cracks as it expands and contracts with temperature. Quiet ice is not proof of strength either, so keep measuring.',
  },
  {
    id: 'fall-through',
    question: 'What should I do if I fall through the ice?',
    answer: 'The Minnesota DNR advises: keep your winter clothes on, turn back toward the direction you came from, put your arms on the unbroken ice, kick and use ice picks to work your way out, then lie flat and roll away from the hole. Get warm straight away. In an emergency call 911.',
    link: { href: dnrSurvivalUrl, label: 'DNR survival steps' },
  },
  {
    id: 'who-measures',
    question: 'Does the DNR report ice thickness?',
    answer: 'No. The Minnesota DNR states that it does not measure ice thickness on Minnesota lakes. It publishes general guidelines and advises people to check for themselves.',
    link: { href: dnrMeasureUrl, label: 'DNR advice on checking ice' },
  },
];

const pick = (...ids: string[]) => [...reportFaqs, ...iceFaqs].filter((faq) => ids.includes(faq.id));
export const homeFaqs = pick('current-mn-ice-thickness', 'are-reports-verified', 'need-an-account', 'lake-not-listed', 'safe-to-walk');
