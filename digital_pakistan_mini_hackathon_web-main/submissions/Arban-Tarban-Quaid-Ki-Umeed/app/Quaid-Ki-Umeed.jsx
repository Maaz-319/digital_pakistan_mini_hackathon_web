import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowLeft,
  ArrowRight,
  MapPin,
  Calendar,
  BookOpen,
  Users,
  Info,
  Search,
  RotateCcw,
  Menu,
  X,
  ExternalLink,
  Award,
  Compass,
  FileText,
  Network,
  Clock,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

/**
 * DESIGN PALETTE (Strictly enforced)
 * Background (ivory):    #F5F1E8
 * Primary (forest green):#173F35
 * Text (charcoal):       #252923
 * Accent (antique gold): #B69A60
 * Cards (white):         #FFFFFF
 * Borders (sand):        #DDD5C8
 * Dark strip (scrubber): #181C18
 */

/* =========================================================================
 * DATA: HISTORICAL INVESTIGATIONS (5 Structured Case Studies)
 * ========================================================================= */
const INVESTIGATIONS = [
  {
    id: 'making-of-pakistan',
    number: '01',
    title: 'The Making of Pakistan',
    subtitle: 'From Constitutional Safeguards to Sovereign Statehood',
    period: '1906–1947',
    question:
      'Why did the demand for Muslim political safeguards gradually evolve from federal guarantees inside a united India to full sovereignty?',
    background:
      'For decades after 1906, Muslim political leadership primarily sought constitutional guarantees—separate electorates, provincial autonomy, and fair representation—within a federal India. Experiences during the 1937–1939 provincial ministries, the failure of repeated constitutional compromises, and the breakdown of the Cabinet Mission Plan (1946) convinced the All-India Muslim League that permanent safeguards required independent statehood.',
    events: [
      '1929: Jinnah presents the Fourteen Points seeking federal autonomy.',
      '1937: Provincial elections and ministries deepen political divergence.',
      '1940: Lahore Resolution articulates the demand for independent states.',
      '1946: Cabinet Mission Plan negotiations fail to sustain a stable federation.',
      '1947: 3rd June Plan and Indian Independence Act establish Pakistan.',
    ],
    personalities: ['Muhammad Ali Jinnah', 'Allama Muhammad Iqbal', 'Liaquat Ali Khan'],
    source: 'Constituent Assembly of Pakistan Debates (Vol. I) & Quaid-e-Azam Papers (NAP)',
    conclusion:
      'Understanding the Making of Pakistan requires examining the gradual exhaustion of federal compromises and how constitutional advocacy merged with mass democratic mobilization.',
  },
  {
    id: 'lahore-resolution',
    number: '02',
    title: 'The Lahore Resolution',
    subtitle: '23 March 1940 — A Turning Point in South Asian Politics',
    period: '1940',
    question:
      'How did the Lahore Resolution transform the All-India Muslim League from a reformist body into a mass national movement?',
    background:
      'Adopted at the 27th Annual Session of the All-India Muslim League at Minto Park (now Greater Iqbal Park), Lahore, the resolution was moved by A. K. Fazlul Huq under Muhammad Ali Jinnah’s presidency. It demanded that geographically contiguous areas where Muslims were numerically a majority be grouped to constitute independent states.',
    events: [
      '22 March 1940: Jinnah delivers his Presidential Address framing the constitutional deadlock.',
      '23 March 1940: A. K. Fazlul Huq moves the Lahore Resolution.',
      '24 March 1940: Resolution is unanimously adopted by the session.',
    ],
    personalities: ['Muhammad Ali Jinnah', 'A. K. Fazlul Huq', 'Liaquat Ali Khan'],
    source: 'Proceedings of the 27th Annual Session of the AIML (NIHCR)',
    conclusion:
      'The Lahore Resolution gave millions of Muslims a clear constitutional objective and reshaped every subsequent negotiation between the League, Congress, and British authorities.',
  },
  {
    id: 'political-journey',
    number: '03',
    title: 'The Political Journey',
    subtitle: 'From Ambassador of Hindu–Muslim Unity to Quaid-e-Azam',
    period: '1896–1947',
    question:
      'What shaped Jinnah’s evolution from a young barrister in Bombay to the foremost leader of the Pakistan Movement?',
    background:
      'Trained at Lincoln’s Inn, London, Jinnah began his political career in the Indian National Congress. He earned widespread respect for brokering the 1916 Lucknow Pact between the Congress and the Muslim League, advocating joint constitutional reform.',
    events: [
      '1896: Called to the Bar at Lincoln’s Inn; starts practice in Bombay.',
      '1913: Joins the All-India Muslim League while retaining Congress membership.',
      '1916: Architect of the Lucknow Pact between Congress and the Muslim League.',
      '1920: Resigns from Congress over disagreement with extra-constitutional agitation.',
      '1934: Returns from London to reorganize the All-India Muslim League.',
    ],
    personalities: ['Muhammad Ali Jinnah', 'Gopal Krishna Gokhale', 'Sarojini Naidu'],
    source: 'Quaid-e-Azam Papers & Imperial Legislative Council Records',
    conclusion:
      'His journey reflects a consistent commitment to constitutionalism, legal procedure, and the protection of political rights.',
  },
  {
    id: 'challenges-independence',
    number: '04',
    title: 'Challenges of Independence',
    subtitle: 'Building a New State Amid Unprecedented Crisis',
    period: '1947–1948',
    question:
      'How did Pakistan’s founding leadership navigate the administrative, humanitarian, and economic crises of 1947?',
    background:
      'On 14 August 1947, Pakistan emerged without an established central secretariat, with limited financial reserves, divided military assets, and the largest human migration in recorded history. Jinnah took office as the first Governor-General while already in fragile health.',
    events: [
      'August 1947: Federal capital established in Karachi with minimal office infrastructure.',
      'September 1947: Relief and rehabilitation efforts launched for millions of refugees.',
      'July 1948: Inauguration of the State Bank of Pakistan for independent monetary policy.',
    ],
    personalities: ['Muhammad Ali Jinnah', 'Liaquat Ali Khan', 'Fatima Jinnah'],
    source: 'Governor-General’s Speeches & State Bank of Pakistan Archive',
    conclusion:
      'The survival of Pakistan in its first year depended on disciplined institutional building and the collective resilience of its citizens.',
  },
  {
    id: 'leadership-character',
    number: '05',
    title: 'Leadership & Character',
    subtitle: 'Integrity, Constitutionalism, and Civic Responsibility',
    period: '1876–1948',
    question: 'Which documented personal traits defined Jinnah’s public leadership style?',
    background:
      'Both allies and political opponents noted Jinnah’s incorruptibility, meticulous preparation, discipline, and adherence to legal procedure. He consistently emphasized that freedom brought moral and civic duties—particularly regarding education, rule of law, and equal citizenship.',
    events: [
      '11 August 1947: Constituent Assembly address affirming equal citizenship regardless of creed.',
      '24 March 1948: Dhaka University Convocation address on youth and civic duty.',
      'June 1948: Staff College Quetta address affirming constitutional supremacy.',
    ],
    personalities: ['Muhammad Ali Jinnah', 'Fatima Jinnah', 'Allama Muhammad Iqbal'],
    source: 'Official Broadcasts and Addresses, 1947–1948 (NAP / NIHCR)',
    conclusion:
      'Studying Jinnah’s character shifts history beyond memorization toward practical civic principles relevant to students today.',
  },
];

/* =========================================================================
 * DATA: EXPLORE (REAL LEAFLET MAP MARKERS)
 * ========================================================================= */
const MAP_LOCATIONS = [
  {
    id: 'karachi',
    name: 'Karachi',
    lat: 24.8607,
    lng: 67.0011,
    date: '1876 & 1947–1948',
    what: 'Birthplace of Muhammad Ali Jinnah (Wazir Mansion, 25 Dec 1876) and first capital of Pakistan. Site of the 11 August 1947 Constituent Assembly address and State Bank inauguration (1948).',
    source: 'National Archives of Pakistan',
  },
  {
    id: 'lahore',
    name: 'Lahore',
    lat: 31.5204,
    lng: 74.3587,
    date: '22–24 March 1940',
    what: 'Site of the 27th Annual Session of the All-India Muslim League at Minto Park, where the Lahore Resolution calling for independent Muslim-majority states was adopted.',
    source: 'NIHCR Proceedings',
  },
  {
    id: 'delhi',
    name: 'Delhi',
    lat: 28.6139,
    lng: 77.2090,
    date: '1910–1947',
    what: 'Capital of British India; hosted the Imperial Legislative Council, presentation of the Fourteen Points (1929), Cabinet Mission talks (1946), and the 3rd June 1947 Plan negotiations.',
    source: 'Quaid-e-Azam Papers Project',
  },
  {
    id: 'bombay',
    name: 'Bombay (Mumbai)',
    lat: 19.076,
    lng: 72.8777,
    date: '1896–1947',
    what: 'Home of Jinnah’s distinguished legal practice and Malabar Hill residence; venue for the 1944 Jinnah–Gandhi talks.',
    source: 'Quaid-e-Azam Papers Project',
  },
  {
    id: 'lucknow',
    name: 'Lucknow',
    lat: 26.8467,
    lng: 80.9462,
    date: 'December 1916',
    what: 'Venue of the landmark Lucknow Pact between the Indian National Congress and the All-India Muslim League, brokered by Jinnah.',
    source: 'Congress–League Joint Session Records',
  },
  {
    id: 'dhaka',
    name: 'Dhaka',
    lat: 23.8103,
    lng: 90.4125,
    date: '1906 & March 1948',
    what: 'Birthplace of the All-India Muslim League (30 Dec 1906) and site of Jinnah’s March 1948 public and Dhaka University Convocation addresses.',
    source: 'Published Speeches, 1947–1948 (NAP)',
  },
];

/* =========================================================================
 * DATA: HISTORICAL CONNECTIONS (16-Node SVG Web Diagram)
 * ========================================================================= */
const NODE_COLORS = {
  person: '#173F35',
  event: '#B69A60',
  place: '#3B5B6E',
  document: '#8C4A32',
};

const CONNECTION_NODES = [
  { id: 'jinnah', label: 'M. A. Jinnah', type: 'person', x: 400, y: 260, date: '1876–1948', desc: 'Founder of Pakistan, constitutional lawyer, and first Governor-General.', source: 'National Archives of Pakistan' },
  { id: 'iqbal', label: 'Allama Iqbal', type: 'person', x: 210, y: 120, date: '1877–1938', desc: 'Philosopher-poet whose 1930 Allahabad Address articulated the vision of a consolidated Muslim state.', source: 'Iqbal Academy Pakistan' },
  { id: 'liaquat', label: 'Liaquat Ali Khan', type: 'person', x: 590, y: 120, date: '1895–1951', desc: 'General Secretary of the AIML and first Prime Minister of Pakistan.', source: 'NAP' },
  { id: 'fatima', label: 'Fatima Jinnah', type: 'person', x: 200, y: 400, date: '1893–1967', desc: 'Madr-e-Millat; advisor and companion of Quaid-e-Azam, champion of women’s civic role.', source: 'Quaid-e-Azam Papers' },
  { id: 'fazlul', label: 'A. K. Fazlul Huq', type: 'person', x: 590, y: 400, date: '1873–1962', desc: 'Bengali statesman who moved the Lahore Resolution on 23 March 1940.', source: 'NIHCR' },

  { id: 'lahore_res', label: 'Lahore Resolution', type: 'event', x: 400, y: 70, date: '23 Mar 1940', desc: 'Historic resolution calling for independent states in Muslim-majority areas.', source: 'NIHCR Proceedings' },
  { id: 'lucknow_pact', label: 'Lucknow Pact', type: 'event', x: 675, y: 210, date: 'Dec 1916', desc: 'Joint Congress–Muslim League constitutional reform agreement.', source: 'Imperial Records' },
  { id: 'independence', label: 'Independence', type: 'event', x: 400, y: 455, date: '14 Aug 1947', desc: 'Creation of Pakistan as a sovereign independent dominion.', source: 'Indian Independence Act 1947' },
  { id: 'allahabad', label: 'Allahabad Address', type: 'event', x: 95, y: 165, date: '29 Dec 1930', desc: 'Presidential address delivered by Allama Muhammad Iqbal (not Jinnah).', source: 'Iqbal Academy Pakistan' },

  { id: 'doc_14', label: 'Fourteen Points', type: 'document', x: 115, y: 295, date: 'Mar 1929', desc: 'Constitutional charter advocating provincial autonomy and minority safeguards.', source: 'Quaid-e-Azam Papers' },
  { id: 'doc_aug11', label: '11 Aug 1947 Speech', type: 'document', x: 685, y: 315, date: '11 Aug 1947', desc: 'Foundational Constituent Assembly address affirming equal citizenship and rule of law.', source: 'Constituent Assembly Debates' },
  { id: 'doc_sbp', label: 'SBP Inaugural', type: 'document', x: 535, y: 480, date: '1 Jul 1948', desc: 'Address establishing the State Bank of Pakistan for independent monetary policy.', source: 'State Bank Archive' },

  { id: 'pl_karachi', label: 'Karachi', type: 'place', x: 265, y: 480, date: '1876 / 1947', desc: 'Birthplace of Jinnah and first federal capital of Pakistan.', source: 'NAP' },
  { id: 'pl_lahore', label: 'Lahore', type: 'place', x: 310, y: 45, date: '1940', desc: 'Host city of the 27th AIML Annual Session at Minto Park.', source: 'NIHCR' },
  { id: 'pl_delhi', label: 'Delhi', type: 'place', x: 495, y: 45, date: '1910–1947', desc: 'Seat of the Imperial Legislative Council and Cabinet Mission talks.', source: 'Quaid-e-Azam Papers' },
  { id: 'pl_dhaka', label: 'Dhaka', type: 'place', x: 720, y: 425, date: '1906 / 1948', desc: 'Founding site of the AIML (1906) and 1948 Convocation address.', source: 'NAP' },
];

const CONNECTION_EDGES = [
  { from: 'jinnah', to: 'iqbal', label: 'corresponded' },
  { from: 'jinnah', to: 'liaquat', label: 'deputy' },
  { from: 'jinnah', to: 'fatima', label: 'sister & advisor' },
  { from: 'jinnah', to: 'lahore_res', label: 'presided' },
  { from: 'jinnah', to: 'lucknow_pact', label: 'brokered' },
  { from: 'jinnah', to: 'doc_14', label: 'authored' },
  { from: 'jinnah', to: 'independence', label: 'led' },
  { from: 'jinnah', to: 'doc_aug11', label: 'delivered' },
  { from: 'iqbal', to: 'allahabad', label: 'delivered' },
  { from: 'iqbal', to: 'lahore_res', label: 'inspired' },
  { from: 'fazlul', to: 'lahore_res', label: 'moved' },
  { from: 'liaquat', to: 'lahore_res', label: 'organized' },
  { from: 'lahore_res', to: 'pl_lahore', label: 'held in' },
  { from: 'doc_14', to: 'pl_delhi', label: 'presented' },
  { from: 'independence', to: 'pl_karachi', label: 'first capital' },
  { from: 'independence', to: 'doc_aug11', label: 'framed' },
  { from: 'fatima', to: 'pl_karachi', label: 'served in' },
  { from: 'doc_sbp', to: 'pl_karachi', label: 'opened in' },
  { from: 'jinnah', to: 'doc_sbp', label: 'inaugurated' },
  { from: 'fazlul', to: 'pl_dhaka', label: 'Bengal' },
];

/* =========================================================================
 * DATA: DIGITAL EVIDENCE ARCHIVE
 * ========================================================================= */
const ARCHIVE_RECORDS = [
  {
    id: 'arch-11-aug',
    title: 'Address to the Constituent Assembly of Pakistan',
    date: '11 August 1947',
    place: 'Karachi',
    type: 'Speech',
    summary: 'Foundational address defining the duties of the legislature, rule of law, and equal citizenship regardless of creed.',
    whyItMatters: 'Establishes the primary constitutional vision of Pakistan as an inclusive state free from corruption and nepotism.',
    related: 'M. A. Jinnah, Independence (1947)',
    sourceLabel: 'Constituent Assembly of Pakistan Debates, Vol. I (NAP)',
    sourceUrl: 'https://www.pakistani.org/pakistan/legislation/constituent_address_11aug1947.html',
    verified: true,
  },
  {
    id: 'arch-lahore',
    title: 'Lahore Resolution (23 March 1940)',
    date: '22–24 March 1940',
    place: 'Lahore',
    type: 'Resolution',
    summary: 'Historic resolution adopted at Minto Park, Lahore, calling for independent states in Muslim-majority areas of British India.',
    whyItMatters: 'Marked the decisive constitutional shift from federal safeguards to the demand for sovereign statehood.',
    related: 'M. A. Jinnah, A. K. Fazlul Huq, Lahore Resolution',
    sourceLabel: 'All-India Muslim League Proceedings (NIHCR)',
    sourceUrl: 'https://en.wikipedia.org/wiki/Lahore_Resolution',
    verified: true,
  },
  {
    id: 'arch-14-pts',
    title: 'The Fourteen Points of Jinnah (1929)',
    date: 'March 1929',
    place: 'Delhi',
    type: 'Document',
    summary: 'Fourteen-point constitutional charter responding to the Nehru Report, proposing federal autonomy and minority safeguards.',
    whyItMatters: 'Served as the unified constitutional position of Muslim political leadership across the 1930s.',
    related: 'M. A. Jinnah, Delhi Constitutional Debates',
    sourceLabel: 'Quaid-e-Azam Papers Project',
    sourceUrl: 'https://en.wikipedia.org/wiki/Fourteen_Points_of_Jinnah',
    verified: true,
  },
  {
    id: 'arch-lucknow',
    title: 'The Lucknow Pact (December 1916)',
    date: 'December 1916',
    place: 'Lucknow',
    type: 'Document',
    summary: 'Joint reform scheme agreed between the Indian National Congress and the All-India Muslim League.',
    whyItMatters: 'Highlights Jinnah’s early constitutional effort toward inter-communal cooperation.',
    related: 'M. A. Jinnah, Bal Gangadhar Tilak',
    sourceLabel: 'Congress–League Joint Session Records',
    sourceUrl: 'https://en.wikipedia.org/wiki/Lucknow_Pact',
    verified: true,
  },
  {
    id: 'arch-iqbal-letters',
    title: 'Jinnah–Iqbal Correspondence (1936–1937)',
    date: '1936–1937',
    place: 'Lahore & Bombay',
    type: 'Correspondence',
    summary: 'Exchange of letters between Allama Muhammad Iqbal and Muhammad Ali Jinnah examining political unity and constitutional future.',
    whyItMatters: 'Documents the intellectual bridge between Iqbal’s philosophical vision and Jinnah’s constitutional strategy.',
    related: 'Allama Muhammad Iqbal, M. A. Jinnah',
    sourceLabel: 'Iqbal Academy Pakistan',
    sourceUrl: 'https://www.iqbalacademy.gov.pk/',
    verified: true,
  },
  {
    id: 'arch-dhaka-1948',
    title: 'Dhaka University Convocation Address',
    date: '24 March 1948',
    place: 'Dhaka',
    type: 'Speech',
    summary: 'Address reminding university students of discipline, civic duty, and nation-building after independence.',
    whyItMatters: 'Reflects the founding leadership’s emphasis on education and national cohesion.',
    related: 'M. A. Jinnah, Dhaka Visit (1948)',
    sourceLabel: 'Published Speeches, 1947–1948 (NAP)',
    sourceUrl: 'https://en.wikipedia.org/wiki/Muhammad_Ali_Jinnah',
    verified: true,
  },
  {
    id: 'arch-sbp',
    title: 'Inaugural Address — State Bank of Pakistan',
    date: '1 July 1948',
    place: 'Karachi',
    type: 'Photograph',
    summary: 'Jinnah’s final major public appearance inaugurating Pakistan’s central bank.',
    whyItMatters: 'Demonstrates commitment to independent economic institutions rooted in social welfare.',
    related: 'M. A. Jinnah, Zahid Husain',
    sourceLabel: 'State Bank of Pakistan Historical Archive',
    sourceUrl: 'https://www.sbp.org.pk/',
    verified: true,
  },
];

/* =========================================================================
 * DATA: NEW MUSEUM CHRONOLOGY TIMELINE (13 Verified Milestones)
 * ========================================================================= */
const TIMELINE_CATEGORIES = {
  'Early Life (1876–1905)': '#285747',
  'Political Career (1906–1930)': '#B69A60',
  'Pakistan Movement (1931–1940)': '#8C4A32',
  'Road to Independence (1941–1947)': '#173F35',
  'Early Pakistan (1947–1948)': '#3B5B6E',
};

const TIMELINE_FILTERS = [
  'All Events',
  'Early Life (1876–1905)',
  'Political Career (1906–1930)',
  'Pakistan Movement (1931–1940)',
  'Road to Independence (1941–1947)',
  'Early Pakistan (1947–1948)',
];

const TIMELINE_EVENTS = [
  { id: 'birth-1876', year: 1876, dateLabel: '25 December 1876', title: 'Birth of Muhammad Ali Jinnah', category: 'Early Life (1876–1905)', place: 'Karachi, Sindh', summary: 'Born at Wazir Mansion in Karachi to Jinnahbhai Poonja and Mithibai.', description: 'Muhammad Ali Jinnah was born on 25 December 1876 in the cosmopolitan port city of Karachi into a mercantile family from Gujarat. His early schooling took place in Karachi before he moved to Bombay and later London.', significance: 'Growing up in Karachi gave Jinnah early exposure to commerce, civic diversity, and disciplined self-reliance.', relatedPeople: ['Jinnahbhai Poonja', 'Mithibai', 'Fatima Jinnah'], source: 'National Archives of Pakistan / Wazir Mansion Museum', credit: 'Archival Typographic Plate — Licensed photo slot', isWiderContext: false },
  { id: 'london-1892', year: 1892, dateLabel: '1892–1896', title: 'Legal Studies at Lincoln’s Inn', category: 'Early Life (1876–1905)', place: 'London, UK', summary: 'Trained in law at Lincoln’s Inn and called to the Bar in 1896.', description: 'Traveling to London in 1892, Jinnah trained in law at Lincoln’s Inn and was called to the Bar in 1896, observing British parliamentary debates and constitutional procedure.', significance: 'Constitutional law and disciplined legal argument became the defining foundation of his political career.', relatedPeople: ['Dadabhai Naoroji'], source: 'Lincoln’s Inn Archives / Quaid-e-Azam Papers', credit: 'Archival Typographic Plate — Licensed photo slot', isWiderContext: false },
  { id: 'aiml-1906', year: 1906, dateLabel: '30 December 1906', title: 'Formation of All-India Muslim League', category: 'Political Career (1906–1930)', place: 'Dhaka', summary: 'Founded at Dhaka to safeguard the political rights of Indian Muslims.', description: 'Established on 30 December 1906 during the Muhammadan Educational Conference in Dhaka. Jinnah was not a founding member at this time.', significance: 'Created the political platform that would later lead the democratic struggle for Pakistan.', relatedPeople: ['Nawab Salimullah Khan', 'Aga Khan III'], source: 'NIHCR', credit: 'Archival Typographic Plate — Licensed photo slot', isWiderContext: true },
  { id: 'joins-league-1913', year: 1913, dateLabel: 'October 1913', title: 'Jinnah Joins the Muslim League', category: 'Political Career (1906–1930)', place: 'Bombay / Lucknow', summary: 'Joined the All-India Muslim League while remaining in Congress.', description: 'In October 1913, Jinnah formally joined the All-India Muslim League after it adopted self-government as its goal, advocating cooperation across both parties.', significance: 'Positioned him as a rare constitutional bridge-builder between South Asia’s two major political communities.', relatedPeople: ['Gopal Krishna Gokhale', 'Muhammad Ali Jauhar'], source: 'Quaid-e-Azam Papers (NAP)', credit: 'Archival Typographic Plate — Licensed photo slot', isWiderContext: false },
  { id: 'lucknow-1916', year: 1916, dateLabel: 'December 1916', title: 'The Lucknow Pact', category: 'Political Career (1906–1930)', place: 'Lucknow', summary: 'Historic constitutional agreement between Congress and the Muslim League.', description: 'Brokered by Jinnah in December 1916, uniting the Congress and Muslim League behind shared constitutional reforms and minority representation.', significance: 'Earned Jinnah lasting recognition as the “Ambassador of Hindu–Muslim Unity” at that stage of his career.', relatedPeople: ['Bal Gangadhar Tilak', 'Sarojini Naidu'], source: 'National Archives of Pakistan', credit: 'Archival Typographic Plate — Licensed photo slot', isWiderContext: false },
  { id: 'fourteen-points-1929', year: 1929, dateLabel: 'March 1929', title: 'The Fourteen Points', category: 'Political Career (1906–1930)', place: 'Delhi', summary: 'Federal safeguards proposed in response to the Nehru Report.', description: 'Presented in March 1929 outlining minimum constitutional safeguards for Muslims in a federal India, including provincial autonomy and adequate representation.', significance: 'Unified diverse Muslim political factions around a clear constitutional charter throughout the 1930s.', relatedPeople: ['Motilal Nehru', 'Maulana Shaukat Ali'], source: 'Quaid-e-Azam Papers', credit: 'Archival Typographic Plate — Licensed photo slot', isWiderContext: false },
  { id: 'allahabad-1930', year: 1930, dateLabel: '29 December 1930', title: 'Allahabad Address', category: 'Political Career (1906–1930)', place: 'Allahabad', summary: 'Presidential address delivered by Allama Muhammad Iqbal.', description: 'Delivered by Allama Muhammad Iqbal (not Jinnah) at the 1930 Muslim League session, envisioning the consolidation of northwestern Muslim-majority provinces.', significance: 'Provided the philosophical vision that helped shape the later demand for Pakistan.', relatedPeople: ['Allama Muhammad Iqbal'], source: 'Iqbal Academy Pakistan / NIHCR', credit: 'Archival Typographic Plate — Licensed photo slot', isWiderContext: true },
  { id: 'return-1934', year: 1934, dateLabel: '1934', title: 'Return & Reorganization', category: 'Pakistan Movement (1931–1940)', place: 'Bombay / Delhi', summary: 'Returned from London to revive and reorganize the Muslim League.', description: 'Urged by colleagues including Liaquat Ali Khan and Allama Iqbal, Jinnah returned permanently from London in 1934 and resumed leadership of the League.', significance: 'Transformed a fragmented organization into a disciplined, nationwide democratic movement.', relatedPeople: ['Liaquat Ali Khan', 'Allama Muhammad Iqbal'], source: 'Quaid-e-Azam Papers', credit: 'Archival Typographic Plate — Licensed photo slot', isWiderContext: false },
  { id: 'lahore-1940', year: 1940, dateLabel: '23 March 1940', title: 'The Lahore Resolution', category: 'Pakistan Movement (1931–1940)', place: 'Lahore', summary: 'Historic resolution passed at Minto Park calling for independent states.', description: 'Moved by A. K. Fazlul Huq under Jinnah’s presidency at Minto Park, Lahore (22–24 March 1940), demanding independent Muslim-majority states with minority safeguards.', significance: 'Marked the decisive shift from federal safeguards to the demand for sovereign statehood.', relatedPeople: ['A. K. Fazlul Huq', 'Liaquat Ali Khan', 'Fatima Jinnah'], source: 'National Archives of Pakistan / NIHCR', credit: 'Archival Typographic Plate — Licensed photo slot', isWiderContext: false },
  { id: 'elections-1946', year: 1946, dateLabel: '1945–1946', title: 'Elections & Cabinet Mission', category: 'Road to Independence (1941–1947)', place: 'Delhi & Provinces', summary: 'Muslim League won an overwhelming mandate across Muslim seats.', description: 'The League swept Muslim seats in the Central Legislative Assembly and won decisive provincial support, followed by the Cabinet Mission Plan negotiations.', significance: 'Demonstrated an unmistakable democratic mandate behind the demand for Pakistan.', relatedPeople: ['Stafford Cripps', 'Pethick-Lawrence', 'Liaquat Ali Khan'], source: 'National Archives of Pakistan', credit: 'Archival Typographic Plate — Licensed photo slot', isWiderContext: false },
  { id: 'independence-1947', year: 1947, dateLabel: '14 August 1947', title: 'Independence of Pakistan', category: 'Road to Independence (1941–1947)', place: 'Karachi', summary: 'Pakistan emerged as an independent sovereign state.', description: 'Following the 3rd June Plan and Indian Independence Act, Pakistan gained independence on 14 August 1947 amid unprecedented migration and administrative challenges.', significance: 'Culminated decades of constitutional advocacy under Quaid-e-Azam’s leadership.', relatedPeople: ['Lord Mountbatten', 'Liaquat Ali Khan', 'Fatima Jinnah'], source: 'Government of Pakistan / NAP', credit: 'Archival Typographic Plate — Licensed photo slot', isWiderContext: false },
  { id: 'gg-1947', year: 1947, dateLabel: '15 August 1947', title: 'First Governor-General', category: 'Early Pakistan (1947–1948)', place: 'Karachi', summary: 'Sworn in as Pakistan’s first Governor-General in Karachi.', description: 'Took oath on 15 August 1947, following his 11 August Constituent Assembly address affirming equal citizenship, rule of law, and opposition to corruption.', significance: 'Anchored Pakistan’s earliest civil administration and founding institutions.', relatedPeople: ['Liaquat Ali Khan', 'Justice Abdur Rashid'], source: 'Constituent Assembly Debates, Vol. I', credit: 'Archival Typographic Plate — Licensed photo slot', isWiderContext: false },
  { id: 'passing-1948', year: 1948, dateLabel: '11 September 1948', title: 'Passing of Quaid-e-Azam', category: 'Early Pakistan (1947–1948)', place: 'Karachi', summary: 'Passed away in Karachi at the age of 71.', description: 'After months of declining health spent partly at Ziarat Residency, Muhammad Ali Jinnah returned to Karachi and passed away on 11 September 1948.', significance: 'Left behind the enduring motto of Unity, Faith, and Discipline and Pakistan’s constitutional vision.', relatedPeople: ['Fatima Jinnah', 'Liaquat Ali Khan'], source: 'Mazar-e-Quaid Archives / NAP', credit: 'Archival Typographic Plate — Licensed photo slot', isWiderContext: false },
];

/* =========================================================================
 * DATA: KNOWLEDGE & REFLECTION ROOM
 * ========================================================================= */
const QUIZ_QUESTIONS = [
  {
    q: 'In which city was the Lahore Resolution adopted on 23–24 March 1940?',
    options: ['Karachi', 'Lahore', 'Delhi', 'Lucknow'],
    answer: 1,
    note: 'It was adopted at the 27th Annual Session of the All-India Muslim League at Minto Park, Lahore.',
  },
  {
    q: 'Where did Muhammad Ali Jinnah qualify as a barrister?',
    options: ['Oxford', 'Lincoln’s Inn, London', 'Bombay Law College', 'Aligarh'],
    answer: 1,
    note: 'Jinnah studied law at Lincoln’s Inn in London and was called to the Bar in 1896.',
  },
  {
    q: 'Who delivered the famous 1930 Allahabad Presidential Address?',
    options: ['Muhammad Ali Jinnah', 'Allama Muhammad Iqbal', 'Liaquat Ali Khan', 'A. K. Fazlul Huq'],
    answer: 1,
    note: 'Allama Muhammad Iqbal delivered the 1930 Allahabad Address.',
  },
  {
    q: 'What core principle did Jinnah affirm in his 11 August 1947 Constituent Assembly address?',
    options: ['Equal citizenship and rule of law', 'Regional restriction of office', 'Suspension of courts', 'Ending elections'],
    answer: 0,
    note: 'He explicitly emphasized equal rights, rule of law, and ending corruption and nepotism.',
  },
];

const VISION_SCENARIOS = [
  {
    principle: 'Integrity',
    title: 'Academic Honesty',
    prompt: 'A classmate offers you leaked exam questions before finals. What reflects founding civic integrity?',
    good: 'Decline and rely on honest preparation — strong institutions begin with everyday honesty.',
    reflect: 'Shortcuts erode trust; Jinnah’s 11 August 1947 address warned strongly against corruption.',
  },
  {
    principle: 'Unity',
    title: 'Respecting Diversity on Campus',
    prompt: 'A student club splits along regional and linguistic lines. How can you apply the principle of Unity?',
    good: 'Organize an inclusive dialogue around shared student goals beyond regional labels.',
    reflect: 'National cohesion requires overcoming provincialism through mutual respect.',
  },
  {
    principle: 'Discipline',
    title: 'Community Relief Drive',
    prompt: 'A neighborhood flood-relief drive becomes disorganized with untracked donations.',
    good: 'Create a transparent checklist and clear volunteer roles for accountability.',
    reflect: 'In 1947, disciplined administration enabled refugee relief amid scarce resources.',
  },
];

/* =========================================================================
 * HELPER: ARCHIVAL PLATE (Safe visual fallback — no broken external URLs)
 * ========================================================================= */
function ArchivalPlate({ year, place, color = '#173F35', large = false }) {
  return (
    <div
      className={`relative w-full overflow-hidden border border-[#DDD5C8] flex flex-col items-center justify-center ${
        large ? 'h-64 sm:h-80' : 'h-32'
      }`}
      style={{
        background:
          'repeating-linear-gradient(-45deg, #F5F1E8, #F5F1E8 10px, #ECE6D8 10px, #ECE6D8 20px)',
      }}
    >
      <span className="absolute top-2 left-2 w-2.5 h-2.5 border-t border-l border-[#B69A60]" />
      <span className="absolute top-2 right-2 w-2.5 h-2.5 border-t border-r border-[#B69A60]" />
      <span className="absolute bottom-2 left-2 w-2.5 h-2.5 border-b border-l border-[#B69A60]" />
      <span className="absolute bottom-2 right-2 w-2.5 h-2.5 border-b border-r border-[#B69A60]" />
      <span
        className={`font-bold tracking-tight ${large ? 'text-5xl' : 'text-2xl'}`}
        style={{ color, fontFamily: "'Playfair Display', Georgia, serif" }}
      >
        {year}
      </span>
      <span className="mt-1 px-2 py-0.5 text-[9px] uppercase tracking-[0.16em] text-[#252923]/75 bg-[#FFFFFF]/85 border border-[#DDD5C8]">
        {place}
      </span>
    </div>
  );
}

/* =========================================================================
 * COMPONENT: REAL INTERACTIVE LEAFLET MAP (CDN-loaded safely)
 * ========================================================================= */
function LeafletExplorerMap() {
  const mapDivRef = useRef(null);
  const mapInstRef = useRef(null);
  const [selectedLoc, setSelectedLoc] = useState(MAP_LOCATIONS[1]); // Lahore default
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    // Load Leaflet CSS
    if (!document.getElementById('leaflet-css-cdn')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css-cdn';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }

    const initMap = () => {
      if (!window.L || !mapDivRef.current || mapInstRef.current) return;
      const L = window.L;
      const map = L.map(mapDivRef.current, {
        scrollWheelZoom: false,
        center: [25.5, 76.5],
        zoom: 4.5,
        minZoom: 4,
        maxZoom: 8,
      });

      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Tiles &copy; Esri &mdash; Source: US National Park Service',
          maxZoom: 8,
          minZoom: 4,
        }
      ).addTo(map);

      MAP_LOCATIONS.forEach((loc) => {
        const marker = L.circleMarker([loc.lat, loc.lng], {
          radius: 9,
          fillColor: '#173F35',
          color: '#B69A60',
          weight: 2.5,
          opacity: 1,
          fillOpacity: 0.92,
        }).addTo(map);

        marker.bindTooltip(loc.name, { direction: 'top', offset: [0, -8] });
        marker.on('click', () => {
          setSelectedLoc(loc);
          map.flyTo([loc.lat, loc.lng], 6, { duration: 0.6 });
        });
      });

      mapInstRef.current = map;
      setMapReady(true);
    };

    if (window.L) {
      initMap();
    } else if (!document.getElementById('leaflet-js-cdn')) {
      const script = document.createElement('script');
      script.id = 'leaflet-js-cdn';
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.onload = initMap;
      document.body.appendChild(script);
    } else {
      const timer = setInterval(() => {
        if (window.L) {
          clearInterval(timer);
          initMap();
        }
      }, 150);
      return () => clearInterval(timer);
    }

    return () => {
      if (mapInstRef.current) {
        mapInstRef.current.remove();
        mapInstRef.current = null;
      }
    };
  }, []);

  const resetView = () => {
    if (mapInstRef.current) {
      mapInstRef.current.setView([25.5, 76.5], 4.5);
    }
  };

  const focusLocation = (loc) => {
    setSelectedLoc(loc);
    if (mapInstRef.current) {
      mapInstRef.current.flyTo([loc.lat, loc.lng], 6, { duration: 0.6 });
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#DDD5C8] bg-[#FFFFFF]">
      <div className="lg:col-span-8 relative border-b lg:border-b-0 lg:border-r border-[#DDD5C8]">
        <div
          ref={mapDivRef}
          className="w-full h-[380px] sm:h-[460px] bg-[#ECE6D8] z-0"
          aria-label="Interactive map of South Asia"
        />
        {!mapReady && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#F5F1E8]/90 text-xs uppercase tracking-widest text-[#173F35]">
            Loading Leaflet Map…
          </div>
        )}
        <button
          type="button"
          onClick={resetView}
          className="absolute top-3 right-3 z-[400] inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FFFFFF] border border-[#173F35] text-[#173F35] text-xs font-semibold uppercase tracking-wider shadow hover:bg-[#173F35] hover:text-[#FFFFFF] transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset View
        </button>
      </div>

      <div className="lg:col-span-4 p-6 flex flex-col justify-between bg-[#FFFFFF]">
        <div>
          <span className="text-[10px] uppercase tracking-[0.2em] text-[#B69A60] font-semibold">
            {selectedLoc.date}
          </span>
          <h3
            className="text-2xl font-bold text-[#173F35] mt-1 mb-3"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            {selectedLoc.name}
          </h3>
          <p className="text-sm text-[#252923]/85 leading-relaxed mb-4">
            {selectedLoc.what}
          </p>
          <p className="text-[11px] uppercase tracking-wider text-[#252923]/55 mb-5">
            Source: {selectedLoc.source}
          </p>

          <div className="border-t border-[#DDD5C8] pt-4">
            <span className="block text-[10px] uppercase tracking-[0.18em] text-[#252923]/60 mb-2">
              Jump to Historic City
            </span>
            <div className="flex flex-wrap gap-1.5">
              {MAP_LOCATIONS.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => focusLocation(loc)}
                  className={`px-2.5 py-1 text-xs border transition-colors ${
                    selectedLoc.id === loc.id
                      ? 'bg-[#173F35] text-[#FFFFFF] border-[#173F35]'
                      : 'bg-[#F5F1E8] text-[#252923] border-[#DDD5C8] hover:border-[#B69A60]'
                  }`}
                >
                  {loc.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
 * MAIN APPLICATION
 * ========================================================================= */
export default function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Investigations state (auto-scroll ONLY after user click)
  const [activeInvId, setActiveInvId] = useState(INVESTIGATIONS[0].id);
  const [invUserClicked, setInvUserClicked] = useState(false);
  const invDetailsRef = useRef(null);

  // Connections state
  const [selectedNodeId, setSelectedNodeId] = useState('jinnah');

  // Archive state
  const [archiveQuery, setArchiveQuery] = useState('');
  const [archiveType, setArchiveType] = useState('All');

  // Timeline (Museum Chronology) state
  const [timelinePeriod, setTimelinePeriod] = useState('All Events');
  const [selectedEventId, setSelectedEventId] = useState(TIMELINE_EVENTS[0].id);
  const [tlUserClicked, setTlUserClicked] = useState(false);
  const [windowState, setWindowState] = useState({ left: 0, width: 28 });
  const tlTrackRef = useRef(null);
  const tlStripRef = useRef(null);
  const tlDetailsRef = useRef(null);
  const tlTopRef = useRef(null);
  const tlDraggingRef = useRef(false);

  // Knowledge Room state
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizChoice, setQuizChoice] = useState(null);
  const [visionOpen, setVisionOpen] = useState({});

  // Load Google Fonts
  useEffect(() => {
    if (!document.getElementById('qku-main-fonts')) {
      const link = document.createElement('link');
      link.id = 'qku-main-fonts';
      link.rel = 'stylesheet';
      link.href =
        'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Nastaliq+Urdu:wght@400;600;700&family=Playfair+Display:ital,wght@0,600;0,700;1,400&display=swap';
      document.head.appendChild(link);
    }
  }, []);

  // Auto-scroll Investigations details panel on explicit click
  useEffect(() => {
    if (!invUserClicked) return;
    invDetailsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [activeInvId, invUserClicked]);

  const activeInvestigation =
    INVESTIGATIONS.find((i) => i.id === activeInvId) || INVESTIGATIONS[0];

  // Filtered Archive
  const filteredArchive = useMemo(() => {
    const q = archiveQuery.trim().toLowerCase();
    return ARCHIVE_RECORDS.filter((rec) => {
      const matchType = archiveType === 'All' || rec.type === archiveType;
      const matchQuery =
        !q ||
        rec.title.toLowerCase().includes(q) ||
        rec.summary.toLowerCase().includes(q) ||
        rec.place.toLowerCase().includes(q);
      return matchType && matchQuery;
    });
  }, [archiveQuery, archiveType]);

  // Filtered Timeline Events
  const filteredTimeline = useMemo(() => {
    if (timelinePeriod === 'All Events') return TIMELINE_EVENTS;
    return TIMELINE_EVENTS.filter((e) => e.category === timelinePeriod);
  }, [timelinePeriod]);

  useEffect(() => {
    if (!filteredTimeline.some((e) => e.id === selectedEventId) && filteredTimeline.length > 0) {
      setSelectedEventId(filteredTimeline[0].id);
    }
  }, [filteredTimeline, selectedEventId]);

  const selectedEvent =
    filteredTimeline.find((e) => e.id === selectedEventId) || filteredTimeline[0];
  const selectedTlIndex = filteredTimeline.findIndex((e) => e.id === selectedEvent?.id);

  // Sync draggable gold scrubber window
  const syncWindowFromScroll = () => {
    const el = tlTrackRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    if (maxScroll <= 0) {
      setWindowState({ left: 0, width: 100 });
      return;
    }
    const widthPct = Math.max(14, (el.clientWidth / el.scrollWidth) * 100);
    const leftPct = (el.scrollLeft / maxScroll) * (100 - widthPct);
    setWindowState({ left: leftPct, width: widthPct });
  };

  useEffect(() => {
    syncWindowFromScroll();
    window.addEventListener('resize', syncWindowFromScroll);
    return () => window.removeEventListener('resize', syncWindowFromScroll);
  }, [filteredTimeline.length]);

  // Auto-scroll Timeline details panel ONLY after explicit user selection
  useEffect(() => {
    if (!tlUserClicked) return;
    tlDetailsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [selectedEventId, tlUserClicked]);

  const handleSelectTimelineEvent = (id) => {
    setSelectedEventId(id);
    setTlUserClicked(true);
    const card = tlTrackRef.current?.querySelector(`[data-tl-id="${id}"]`);
    card?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  };

  const scrollTlTrack = (dir) => {
    const el = tlTrackRef.current;
    if (!el) return;
    const step = Math.max(280, el.clientWidth * 0.65);
    el.scrollBy({ left: dir === 'left' ? -step : step, behavior: 'smooth' });
  };

  const moveTlByStripPointer = (clientX) => {
    const strip = tlStripRef.current;
    const track = tlTrackRef.current;
    if (!strip || !track) return;
    const rect = strip.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    track.scrollLeft = ratio * maxScroll;
    syncWindowFromScroll();
  };

  const selectedNode =
    CONNECTION_NODES.find((n) => n.id === selectedNodeId) || CONNECTION_NODES[0];

  const navLinks = [
    { href: '#home', label: 'Home' },
    { href: '#investigations', label: 'Investigations' },
    { href: '#explore', label: 'Explore' },
    { href: '#connections', label: 'Connections' },
    { href: '#archive', label: 'Archive' },
    { href: '#timeline', label: 'Timeline' },
    { href: '#knowledge', label: 'Knowledge Room' },
  ];

  return (
    <div
      className="min-h-screen bg-[#F5F1E8] text-[#252923]"
      style={{ fontFamily: "'Inter', system-ui, sans-serif" }}
    >
      {/* 1. STICKY HEADER & NAVIGATION */}
      <header className="sticky top-0 z-50 bg-[#173F35] text-[#F5F1E8] border-b border-[#B69A60]/45 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <a href="#home" className="flex items-center gap-3">
            <span
              className="px-2.5 py-0.5 border border-[#B69A60] text-[#B69A60] text-lg leading-none pb-1.5"
              style={{ fontFamily: "'Noto Nastaliq Urdu', serif", direction: 'rtl' }}
            >
              قائد کی امید
            </span>
            <span
              className="hidden sm:block text-xs uppercase tracking-[0.18em] text-[#F5F1E8]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              Quaid ki Umeed
            </span>
          </a>

          <nav className="hidden lg:flex items-center gap-5 text-[11px] uppercase tracking-[0.14em]">
            {navLinks.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="text-[#F5F1E8]/85 hover:text-[#B69A60] transition-colors"
              >
                {l.label}
              </a>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 border border-[#B69A60]/50 text-[#F5F1E8]"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <nav className="lg:hidden bg-[#173F35] border-t border-[#B69A60]/30 px-4 py-3 flex flex-col gap-2 text-xs uppercase tracking-[0.15em]">
            {navLinks.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 border-b border-[#B69A60]/15 text-[#F5F1E8]/90 hover:text-[#B69A60]"
              >
                {l.label}
              </a>
            ))}
          </nav>
        )}
      </header>

      {/* 2. HERO SECTION */}
      <section
        id="home"
        className="bg-[#173F35] text-[#F5F1E8] border-b-2 border-[#B69A60] py-14 md:py-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <p className="text-xs uppercase tracking-[0.22em] text-[#B69A60] font-semibold">
              Team Arban-Tarban · Problem 8 — Knowing the Quaid Beyond the Textbook
            </p>
            <h1
              className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.12]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              History isn’t just remembered.{' '}
              <span className="italic font-normal text-[#B69A60]">It’s understood.</span>
            </h1>
            <p className="text-sm sm:text-base text-[#F5F1E8]/85 max-w-2xl leading-relaxed">
              An interactive digital museum exploring the life, constitutional struggles,
              documents, geography, and civic vision of Quaid-e-Azam Muhammad Ali Jinnah.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href="#explore"
                className="px-6 py-3 bg-[#B69A60] text-[#173F35] text-xs font-bold uppercase tracking-[0.16em] hover:bg-[#FFFFFF] transition-colors"
              >
                Start Exploring
              </a>
              <a
                href="#investigations"
                className="px-6 py-3 border border-[#B69A60] text-[#F5F1E8] text-xs font-semibold uppercase tracking-[0.16em] hover:bg-[#B69A60] hover:text-[#173F35] transition-colors"
              >
                Discover Investigations
              </a>
            </div>
          </div>

          {/* Framed Quaid-e-Azam portrait */}
          <div className="lg:col-span-5">
            <div className="border border-[#B69A60] p-3 bg-[#181C18]">
              <div className="border border-[#B69A60]/40 p-6 text-center bg-[#252923]">
                <img
                  src="/quaid-e-azam.jpg"
                  alt="Quaid-e-Azam Muhammad Ali Jinnah"
                  className="w-44 h-44 sm:w-52 sm:h-52 mx-auto mb-4 rounded-full object-cover object-[50%_36%] border-2 border-[#B69A60]"
                />
                <div
                  className="text-2xl text-[#B69A60] mb-1"
                  style={{ fontFamily: "'Noto Nastaliq Urdu', serif", direction: 'rtl' }}
                >
                  محمد علی جناح
                </div>
                <p
                  className="text-lg text-[#F5F1E8]"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                >
                  Muhammad Ali Jinnah
                </p>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#F5F1E8]/60 mt-1">
                  1876 – 1948 · Founder of Pakistan
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. HISTORICAL INVESTIGATIONS */}
      <section id="investigations" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="mb-8">
          <p className="text-xs uppercase tracking-[0.2em] text-[#B69A60] font-semibold mb-1">
            Feature 01 · Case Studies
          </p>
          <h2
            className="text-3xl sm:text-4xl font-bold text-[#173F35]"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            Historical Investigations
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 mb-8">
          {INVESTIGATIONS.map((inv) => {
            const active = inv.id === activeInvId;
            return (
              <button
                key={inv.id}
                type="button"
                onClick={() => {
                  setActiveInvId(inv.id);
                  setInvUserClicked(true);
                }}
                className={`text-left p-4 border transition-colors ${
                  active
                    ? 'bg-[#173F35] text-[#F5F1E8] border-[#B69A60]'
                    : 'bg-[#FFFFFF] text-[#252923] border-[#DDD5C8] hover:border-[#B69A60]'
                }`}
              >
                <span className="block text-[10px] uppercase tracking-[0.18em] text-[#B69A60] font-semibold mb-1">
                  {inv.number} · {inv.period}
                </span>
                <span
                  className="block text-sm font-bold leading-snug"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                >
                  {inv.title}
                </span>
              </button>
            );
          })}
        </div>

        {/* Auto-scroll target with scroll-mt-24 so sticky header never covers heading */}
        <article
          ref={invDetailsRef}
          className="scroll-mt-24 bg-[#FFFFFF] border border-[#DDD5C8] border-t-4 border-t-[#173F35] p-6 sm:p-10"
        >
          <span className="text-xs uppercase tracking-[0.18em] text-[#B69A60] font-semibold">
            Case Study {activeInvestigation.number} · {activeInvestigation.period}
          </span>
          <h3
            className="text-2xl sm:text-3xl font-bold text-[#173F35] mt-1 mb-2"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            {activeInvestigation.title}
          </h3>
          <p className="text-sm text-[#252923]/65 mb-5">{activeInvestigation.subtitle}</p>

          <div className="bg-[#F5F1E8] border-l-4 border-[#B69A60] p-4 mb-6">
            <p className="text-[10px] uppercase tracking-[0.18em] text-[#173F35] font-semibold mb-1">
              Central Question
            </p>
            <p
              className="italic text-lg text-[#173F35]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              {activeInvestigation.question}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-4">
              <p className="text-sm sm:text-base leading-relaxed text-[#252923]/90">
                {activeInvestigation.background}
              </p>
              <ul className="space-y-2 text-sm text-[#252923]/85">
                {activeInvestigation.events.map((ev) => (
                  <li key={ev} className="flex gap-2.5">
                    <span className="text-[#B69A60] font-bold">—</span>
                    <span>{ev}</span>
                  </li>
                ))}
              </ul>
              <p className="pt-3 border-t border-[#DDD5C8] text-sm text-[#252923]/85">
                <strong>Conclusion:</strong> {activeInvestigation.conclusion}
              </p>
            </div>
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-[#F5F1E8] border border-[#DDD5C8] p-4">
                <h4 className="text-[10px] uppercase tracking-[0.18em] text-[#173F35] font-semibold mb-2">
                  Key Personalities
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {activeInvestigation.personalities.map((p) => (
                    <span key={p} className="px-2 py-1 bg-[#FFFFFF] border border-[#DDD5C8] text-xs">
                      {p}
                    </span>
                  ))}
                </div>
              </div>
              <div className="bg-[#181C18] text-[#F5F1E8] p-4">
                <h4 className="text-[10px] uppercase tracking-[0.18em] text-[#B69A60] mb-1">
                  Source Reference
                </h4>
                <p className="text-xs text-[#F5F1E8]/80">{activeInvestigation.source}</p>
              </div>
            </div>
          </div>
        </article>
      </section>

      {/* 4. EXPLORE — REAL INTERACTIVE LEAFLET MAP */}
      <section id="explore" className="bg-[#ECE6D8] border-y border-[#DDD5C8] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-[#B69A60] font-semibold mb-1">
              <Compass className="w-3.5 h-3.5" /> Feature 02 · Historical Geography
            </p>
            <h2
              className="text-3xl sm:text-4xl font-bold text-[#173F35]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              Interactive Explorer (South Asia)
            </h2>
          </div>
          <LeafletExplorerMap />
        </div>
      </section>

      {/* 5. HISTORICAL CONNECTIONS (16-Node Interactive SVG Graph) */}
      <section id="connections" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-[#B69A60] font-semibold mb-1">
              <Network className="w-3.5 h-3.5" /> Feature 03 · Relationship Web
            </p>
            <h2
              className="text-3xl sm:text-4xl font-bold text-[#173F35]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              Historical Connections
            </h2>
          </div>
          <div className="flex flex-wrap gap-3 text-[11px]">
            {Object.entries(NODE_COLORS).map(([type, color]) => (
              <span key={type} className="inline-flex items-center gap-1.5 uppercase tracking-wider">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
                {type}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#DDD5C8] bg-[#FFFFFF]">
          <div className="lg:col-span-8 overflow-x-auto bg-[#F5F1E8] border-b lg:border-b-0 lg:border-r border-[#DDD5C8] p-2">
            <svg viewBox="0 0 800 520" className="min-w-[640px] w-full h-[440px]">
              {CONNECTION_EDGES.map((edge, idx) => {
                const n1 = CONNECTION_NODES.find((n) => n.id === edge.from);
                const n2 = CONNECTION_NODES.find((n) => n.id === edge.to);
                const active = edge.from === selectedNodeId || edge.to === selectedNodeId;
                const mx = (n1.x + n2.x) / 2;
                const my = (n1.y + n2.y) / 2;
                return (
                  <g key={idx}>
                    <line
                      x1={n1.x}
                      y1={n1.y}
                      x2={n2.x}
                      y2={n2.y}
                      stroke={active ? '#B69A60' : '#173F35'}
                      strokeOpacity={active ? 0.95 : 0.16}
                      strokeWidth={active ? 2.2 : 1}
                    />
                    {active && (
                      <text
                        x={mx}
                        y={my - 4}
                        textAnchor="middle"
                        fontSize="9"
                        fill="#173F35"
                        fontWeight="600"
                      >
                        {edge.label}
                      </text>
                    )}
                  </g>
                );
              })}

              {CONNECTION_NODES.map((n) => {
                const isSel = n.id === selectedNodeId;
                const isNeighbor = CONNECTION_EDGES.some(
                  (e) =>
                    (e.from === selectedNodeId && e.to === n.id) ||
                    (e.to === selectedNodeId && e.from === n.id)
                );
                const r = n.id === 'jinnah' ? 24 : 15;
                return (
                  <g
                    key={n.id}
                    transform={`translate(${n.x}, ${n.y})`}
                    className="cursor-pointer"
                    opacity={isSel || isNeighbor || selectedNodeId === 'jinnah' ? 1 : 0.4}
                    onClick={() => setSelectedNodeId(n.id)}
                  >
                    <circle
                      r={r}
                      fill={NODE_COLORS[n.type]}
                      stroke={isSel ? '#B69A60' : '#FFFFFF'}
                      strokeWidth={isSel ? 3.5 : 2}
                    />
                    <text
                      y={r + 13}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="600"
                      fill="#252923"
                    >
                      {n.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="lg:col-span-4 p-6 bg-[#FFFFFF]">
            <span className="text-[10px] uppercase tracking-[0.2em] text-[#B69A60] font-semibold">
              {selectedNode.type} · {selectedNode.date}
            </span>
            <h3
              className="text-2xl font-bold text-[#173F35] mt-1 mb-3"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              {selectedNode.label}
            </h3>
            <p className="text-sm text-[#252923]/85 leading-relaxed mb-5">
              {selectedNode.desc}
            </p>
            <p className="text-[11px] uppercase tracking-wider text-[#252923]/55 border-t border-[#DDD5C8] pt-3">
              Source: {selectedNode.source}
            </p>
          </div>
        </div>
      </section>

      {/* 6. DIGITAL EVIDENCE ARCHIVE */}
      <section id="archive" className="bg-[#ECE6D8] border-y border-[#DDD5C8] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-6">
            <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-[#B69A60] font-semibold mb-1">
              <FileText className="w-3.5 h-3.5" /> Feature 04 · Primary Sources
            </p>
            <h2
              className="text-3xl sm:text-4xl font-bold text-[#173F35]"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              Digital Evidence Archive
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 mb-6">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#252923]/45 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={archiveQuery}
                onChange={(e) => setArchiveQuery(e.target.value)}
                placeholder="Search archive by title, place, or keyword…"
                className="w-full pl-9 pr-4 py-2.5 bg-[#FFFFFF] border border-[#DDD5C8] text-sm focus:outline-none focus:border-[#173F35]"
              />
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['All', 'Speech', 'Document', 'Resolution', 'Correspondence', 'Photograph'].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setArchiveType(type)}
                  className={`px-3.5 py-2 text-xs uppercase tracking-wider border ${
                    archiveType === type
                      ? 'bg-[#173F35] text-[#FFFFFF] border-[#173F35]'
                      : 'bg-[#FFFFFF] text-[#252923] border-[#DDD5C8] hover:border-[#B69A60]'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredArchive.map((rec) => (
              <div
                key={rec.id}
                className="bg-[#FFFFFF] border border-[#DDD5C8] p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.16em] text-[#B69A60] font-semibold mb-2">
                    <span>{rec.type} · {rec.place}</span>
                    <span>{rec.date}</span>
                  </div>
                  <h3
                    className="text-lg font-bold text-[#173F35] mb-2"
                    style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                  >
                    {rec.title}
                  </h3>
                  <p className="text-xs text-[#252923]/80 leading-relaxed mb-3">{rec.summary}</p>
                  <p className="text-xs bg-[#F5F1E8] border-l-2 border-[#B69A60] p-2.5 text-[#252923]/85 mb-3">
                    <strong>Why it matters:</strong> {rec.whyItMatters}
                  </p>
                  <p className="text-[11px] text-[#252923]/65 mb-4">
                    <strong>Related:</strong> {rec.related}
                  </p>
                </div>
                <div className="pt-3 border-t border-[#DDD5C8] flex flex-col gap-2.5">
                  <span className="text-[10px] uppercase tracking-wider text-[#252923]/60">
                    Source: {rec.sourceLabel}
                  </span>
                  <a
                    href={rec.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#173F35] text-[#FFFFFF] text-[11px] font-semibold uppercase tracking-[0.12em] hover:bg-[#B69A60] hover:text-[#173F35] transition-colors"
                  >
                    Open Official Source ↗
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. INTERACTIVE MUSEUM CHRONOLOGY TIMELINE (REPLACED WITH NEW DESIGN) */}
      <section id="timeline" ref={tlTopRef} className="pt-16 pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center mb-6">
          <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-[#B69A60] font-semibold mb-1">
            <Clock className="w-3.5 h-3.5" /> Feature 05 · Museum Chronology (1876–1948)
          </p>
          <h2
            className="text-3xl sm:text-4xl font-bold text-[#173F35] mb-5"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            Interactive Historical Timeline
          </h2>

          <div
            className="flex flex-wrap justify-center gap-2"
            role="tablist"
            aria-label="Filter timeline by historical period"
          >
            {TIMELINE_FILTERS.map((period) => {
              const active = timelinePeriod === period;
              return (
                <button
                  key={period}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setTimelinePeriod(period);
                    setTlUserClicked(false);
                  }}
                  className={`px-3.5 py-1.5 text-xs border transition-colors ${
                    active
                      ? 'bg-[#173F35] text-[#FFFFFF] border-[#173F35]'
                      : 'bg-[#FFFFFF] text-[#252923] border-[#DDD5C8] hover:border-[#B69A60]'
                  }`}
                >
                  {period}
                </button>
              );
            })}
          </div>
        </div>

        {/* Full-Width Chronology Stage */}
        <div className="relative w-full overflow-hidden border-y-2 border-[#B69A60] bg-[#1F2723]">
          <svg
            className="absolute inset-0 w-full h-full opacity-20 pointer-events-none"
            viewBox="0 0 1200 500"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            <defs>
              <pattern id="tlGrid" width="60" height="60" patternUnits="userSpaceOnUse">
                <path d="M 60 0 L 0 0 0 60" fill="none" stroke="#B69A60" strokeWidth="0.6" strokeOpacity="0.45" />
              </pattern>
            </defs>
            <rect width="1200" height="500" fill="url(#tlGrid)" />
            <circle cx="600" cy="250" r="220" fill="none" stroke="#F5F1E8" strokeWidth="0.8" strokeDasharray="6 6" />
            <path
              d="M420,90 L520,65 L615,85 L675,140 L750,185 L725,255 L650,315 L585,410 L540,415 L495,320 L435,270 L395,220 Z"
              fill="#173F35"
              fillOpacity="0.5"
              stroke="#F5F1E8"
              strokeWidth="1.2"
            />
          </svg>
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(to bottom, rgba(23,63,53,0.58) 0%, rgba(37,41,35,0.42) 60%, rgba(24,28,24,0.92) 100%)',
            }}
          />

          {/* Floating Top Date Pill */}
          <div className="relative z-10 flex justify-center pt-5">
            <span
              className="px-5 py-1.5 bg-[#181C18]/85 border border-[#B69A60] text-[#F5F1E8] text-sm sm:text-base"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              {selectedEvent?.dateLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={() => scrollTlTrack('left')}
            aria-label="Scroll timeline left"
            className="hidden sm:grid place-items-center absolute left-3 top-[46%] -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#173F35]/95 border border-[#B69A60] text-[#F5F1E8] hover:bg-[#B69A60] hover:text-[#173F35] transition-colors shadow-lg"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => scrollTlTrack('right')}
            aria-label="Scroll timeline right"
            className="hidden sm:grid place-items-center absolute right-3 top-[46%] -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[#173F35]/95 border border-[#B69A60] text-[#F5F1E8] hover:bg-[#B69A60] hover:text-[#173F35] transition-colors shadow-lg"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Horizontal Museum Cards */}
          <div
            ref={tlTrackRef}
            onScroll={syncWindowFromScroll}
            className="relative z-10 flex gap-6 overflow-x-auto snap-x snap-mandatory px-6 sm:px-16 pt-7 pb-10"
            style={{ scrollbarWidth: 'none' }}
          >
            {filteredTimeline.map((event) => {
              const color = TIMELINE_CATEGORIES[event.category] || '#173F35';
              const isSelected = event.id === selectedEvent?.id;
              return (
                <article
                  key={event.id}
                  data-tl-id={event.id}
                  onClick={() => handleSelectTimelineEvent(event.id)}
                  className={`relative flex-none w-[264px] sm:w-[288px] snap-center bg-[#FFFFFF] flex flex-col cursor-pointer transition-all duration-200 ${
                    isSelected
                      ? 'border-2 border-[#B69A60] shadow-2xl -translate-y-1'
                      : 'border border-[#DDD5C8] shadow-xl hover:-translate-y-1 hover:border-[#B69A60]'
                  }`}
                >
                  <span
                    className="block px-3 py-1 text-[10px] uppercase tracking-[0.14em] font-semibold text-[#FFFFFF]"
                    style={{ backgroundColor: color }}
                  >
                    {event.category}
                  </span>
                  <div className="px-4 pt-3 pb-2">
                    <h3
                      className="text-[16px] font-bold leading-snug text-[#252923]"
                      style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                    >
                      {event.title}
                    </h3>
                    <p className="text-xs text-[#252923]/65 mt-0.5">{event.dateLabel}</p>
                  </div>
                  <div className="px-4">
                    <ArchivalPlate year={event.year} place={event.place} color={color} />
                  </div>
                  <p className="px-4 pt-3 pb-3 text-[13px] leading-relaxed text-[#252923]/85 flex-1">
                    {event.summary}
                  </p>
                  <div className="px-4 pb-3.5 flex justify-end">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSelectTimelineEvent(event.id);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-[#173F35] text-[#FFFFFF] text-[11px] font-semibold uppercase tracking-wider hover:bg-[#B69A60] hover:text-[#173F35] transition-colors"
                    >
                      Read more <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-[11px] left-1/2 -translate-x-1/2 w-0 h-0"
                    style={{
                      borderLeft: '11px solid transparent',
                      borderRight: '11px solid transparent',
                      borderTop: `11px solid ${isSelected ? '#B69A60' : '#FFFFFF'}`,
                    }}
                  />
                </article>
              );
            })}
          </div>

          {/* Dark Year Scrubber Strip (#181C18) */}
          <div
            ref={tlStripRef}
            onPointerDown={(e) => {
              tlDraggingRef.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              moveTlByStripPointer(e.clientX);
            }}
            onPointerMove={(e) => {
              if (!tlDraggingRef.current) return;
              moveTlByStripPointer(e.clientX);
            }}
            onPointerUp={() => { tlDraggingRef.current = false; }}
            onPointerCancel={() => { tlDraggingRef.current = false; }}
            className="relative z-10 bg-[#181C18] border-t border-[#B69A60]/45 pt-3 pb-2 cursor-ew-resize select-none touch-none overflow-hidden"
          >
            <div
              aria-hidden="true"
              className="absolute top-0 bottom-0 border-2 border-[#B69A60] bg-[#B69A60]/15 pointer-events-none transition-[left,width] duration-75"
              style={{ left: `${windowState.left}%`, width: `${windowState.width}%` }}
            />
            <div className="relative flex justify-around items-end px-2 sm:px-6 gap-1">
              {filteredTimeline.map((event) => {
                const color = TIMELINE_CATEGORIES[event.category] || '#B69A60';
                const isSelected = event.id === selectedEvent?.id;
                return (
                  <button
                    key={event.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectTimelineEvent(event.id);
                    }}
                    title={`${event.year} — ${event.title}`}
                    className={`flex flex-col items-center gap-1 px-1 ${
                      isSelected ? 'text-[#B69A60]' : 'text-[#F5F1E8]/70 hover:text-[#B69A60]'
                    }`}
                  >
                    <span className="text-[10px] sm:text-[11px] font-medium tabular-nums">
                      {event.year}
                    </span>
                    <span
                      className={`w-2.5 h-2.5 rounded-full border border-[#FFFFFF] ${
                        isSelected ? 'scale-125 ring-2 ring-[#B69A60]/60' : ''
                      }`}
                      style={{ backgroundColor: color }}
                    />
                    <span className="w-px h-2.5 bg-[#DDD5C8]/45" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Integrated Editorial Details Panel */}
        {selectedEvent && (
          <article
            ref={tlDetailsRef}
            className="scroll-mt-24 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-6"
            aria-live="polite"
          >
            <div className="bg-[#FFFFFF] border border-[#DDD5C8] border-t-4 border-t-[#173F35] p-6 sm:p-10 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDD5C8] pb-4 mb-6">
                <button
                  type="button"
                  onClick={() => tlTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 border border-[#173F35] text-[#173F35] text-xs uppercase tracking-wider font-semibold hover:bg-[#173F35] hover:text-[#FFFFFF] transition-colors"
                >
                  <ArrowUp className="w-3.5 h-3.5" /> Back to timeline
                </button>
                <div className="flex flex-wrap gap-2">
                  {selectedEvent.isWiderContext && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#F5F1E8] border border-[#B69A60] text-[#8C4A32] text-[10px] uppercase tracking-wider font-semibold">
                      <Info className="w-3 h-3" /> Wider Historical Development
                    </span>
                  )}
                  <span
                    className="px-3 py-1 text-[10px] uppercase tracking-[0.14em] font-semibold text-[#FFFFFF]"
                    style={{ backgroundColor: TIMELINE_CATEGORIES[selectedEvent.category] || '#173F35' }}
                  >
                    {selectedEvent.category}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-5">
                  <ArchivalPlate
                    year={selectedEvent.year}
                    place={selectedEvent.place}
                    color={TIMELINE_CATEGORIES[selectedEvent.category]}
                    large
                  />
                  <p className="text-[11px] text-[#252923]/65 mt-2">
                    <strong>Credit:</strong> {selectedEvent.credit}
                  </p>
                </div>
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex flex-wrap gap-4 text-xs text-[#252923]/70">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#B69A60]" /> {selectedEvent.dateLabel}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#B69A60]" /> {selectedEvent.place}
                    </span>
                  </div>
                  <h3
                    className="text-2xl sm:text-3xl font-bold text-[#173F35]"
                    style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                  >
                    {selectedEvent.title}
                  </h3>
                  <p className="text-sm sm:text-base leading-relaxed text-[#252923]/90">
                    {selectedEvent.description}
                  </p>
                  <div className="bg-[#F5F1E8] border-l-4 border-[#B69A60] p-4">
                    <h4 className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.16em] font-semibold text-[#173F35] mb-1">
                      <BookOpen className="w-3.5 h-3.5" /> Significance
                    </h4>
                    <p className="text-sm text-[#252923]/85">{selectedEvent.significance}</p>
                  </div>
                  <div>
                    <h4 className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.16em] font-semibold text-[#173F35] mb-2">
                      <Users className="w-3.5 h-3.5" /> Related People
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedEvent.relatedPeople.map((p) => (
                        <span key={p} className="px-2.5 py-1 bg-[#F5F1E8] border border-[#DDD5C8] text-xs">
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>
                  <p className="text-xs text-[#252923]/65 pt-3 border-t border-[#DDD5C8]">
                    <strong>Source:</strong> {selectedEvent.source}
                  </p>
                </div>
              </div>

              <div className="mt-8 pt-4 border-t border-[#DDD5C8] flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={selectedTlIndex <= 0}
                  onClick={() => handleSelectTimelineEvent(filteredTimeline[selectedTlIndex - 1].id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#F5F1E8] border border-[#DDD5C8] text-xs uppercase tracking-wider font-semibold disabled:opacity-40"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Previous
                </button>
                <span className="text-xs text-[#252923]/60 tabular-nums">
                  {selectedTlIndex + 1} / {filteredTimeline.length}
                </span>
                <button
                  type="button"
                  disabled={selectedTlIndex >= filteredTimeline.length - 1}
                  onClick={() => handleSelectTimelineEvent(filteredTimeline[selectedTlIndex + 1].id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#F5F1E8] border border-[#DDD5C8] text-xs uppercase tracking-wider font-semibold disabled:opacity-40"
                >
                  Next <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </article>
        )}
      </section>

      {/* 8. KNOWLEDGE & REFLECTION ROOM */}
      <section id="knowledge" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="mb-8">
          <p className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-[#B69A60] font-semibold mb-1">
            <Award className="w-3.5 h-3.5" /> Feature 06 · Quiz &amp; Civic Reflection
          </p>
          <h2
            className="text-3xl sm:text-4xl font-bold text-[#173F35]"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            Knowledge &amp; Reflection Room
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Part A: Quiz */}
          <div className="lg:col-span-6 bg-[#FFFFFF] border border-[#DDD5C8] p-6 sm:p-8">
            <span className="text-[10px] uppercase tracking-[0.2em] text-[#B69A60] font-semibold">
              Part A · Knowledge Challenge
            </span>
            {quizIdx >= QUIZ_QUESTIONS.length ? (
              <div className="text-center py-8">
                <h3
                  className="text-3xl font-bold text-[#173F35] mb-2"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                >
                  Score: {quizScore} / {QUIZ_QUESTIONS.length}
                </h3>
                <p className="text-sm text-[#252923]/75 mb-6">
                  Revisit the Investigations and Timeline to reinforce historical connections.
                </p>
                <button
                  type="button"
                  onClick={() => { setQuizIdx(0); setQuizScore(0); setQuizChoice(null); }}
                  className="px-6 py-2.5 bg-[#173F35] text-[#FFFFFF] text-xs uppercase tracking-wider font-semibold"
                >
                  Restart Quiz
                </button>
              </div>
            ) : (
              <div className="mt-3">
                <div className="flex justify-between text-xs text-[#252923]/60 mb-3">
                  <span>Question {quizIdx + 1} of {QUIZ_QUESTIONS.length}</span>
                  <span>Score: {quizScore}</span>
                </div>
                <h3
                  className="text-xl font-bold text-[#173F35] mb-4"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                >
                  {QUIZ_QUESTIONS[quizIdx].q}
                </h3>
                <div className="space-y-2.5">
                  {QUIZ_QUESTIONS[quizIdx].options.map((opt, idx) => {
                    const answered = quizChoice !== null;
                    const isRight = idx === QUIZ_QUESTIONS[quizIdx].answer;
                    const isPick = idx === quizChoice;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={answered}
                        onClick={() => {
                          setQuizChoice(idx);
                          if (idx === QUIZ_QUESTIONS[quizIdx].answer) setQuizScore((s) => s + 1);
                        }}
                        className={`w-full text-left px-4 py-3 border text-sm flex items-center justify-between transition-colors ${
                          !answered
                            ? 'bg-[#F5F1E8] border-[#DDD5C8] hover:border-[#173F35]'
                            : isRight
                            ? 'bg-[#173F35] text-[#FFFFFF] border-[#173F35]'
                            : isPick
                            ? 'bg-[#8C4A32] text-[#FFFFFF] border-[#8C4A32]'
                            : 'bg-[#F5F1E8] border-[#DDD5C8] opacity-60'
                        }`}
                      >
                        <span>{opt}</span>
                        {answered && isRight && <CheckCircle2 className="w-4 h-4" />}
                        {answered && isPick && !isRight && <XCircle className="w-4 h-4" />}
                      </button>
                    );
                  })}
                </div>
                {quizChoice !== null && (
                  <div className="mt-4 space-y-3">
                    <p className="text-xs bg-[#F5F1E8] border-l-4 border-[#B69A60] p-3">
                      {QUIZ_QUESTIONS[quizIdx].note}
                    </p>
                    <button
                      type="button"
                      onClick={() => { setQuizIdx((i) => i + 1); setQuizChoice(null); }}
                      className="px-5 py-2 bg-[#B69A60] text-[#173F35] text-xs font-bold uppercase tracking-wider"
                    >
                      {quizIdx + 1 === QUIZ_QUESTIONS.length ? 'View Score' : 'Next Question →'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Part B: Vision Today */}
          <div className="lg:col-span-6 space-y-4">
            {VISION_SCENARIOS.map((sc, i) => (
              <div key={sc.principle} className="bg-[#FFFFFF] border border-[#DDD5C8] p-5">
                <span className="text-[10px] uppercase tracking-[0.18em] text-[#B69A60] font-semibold">
                  Part B · Principle: {sc.principle}
                </span>
                <h3
                  className="text-lg font-bold text-[#173F35] mt-1 mb-1"
                  style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                >
                  {sc.title}
                </h3>
                <p className="text-xs text-[#252923]/80 mb-3">{sc.prompt}</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setVisionOpen((prev) => ({ ...prev, [i]: 'good' }))}
                    className="px-3 py-1.5 bg-[#173F35] text-[#FFFFFF] text-xs"
                  >
                    Uphold {sc.principle}
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisionOpen((prev) => ({ ...prev, [i]: 'reflect' }))}
                    className="px-3 py-1.5 bg-[#F5F1E8] border border-[#DDD5C8] text-xs"
                  >
                    Take Shortcut
                  </button>
                </div>
                {visionOpen[i] && (
                  <p className="mt-3 p-3 bg-[#F5F1E8] border-l-4 border-[#B69A60] text-xs text-[#252923]/85">
                    {visionOpen[i] === 'good' ? sc.good : sc.reflect}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#252923] text-[#F5F1E8] border-t-2 border-[#B69A60] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left">
            <div
              className="text-2xl text-[#B69A60]"
              style={{ fontFamily: "'Noto Nastaliq Urdu', serif", direction: 'rtl' }}
            >
              قائد کی امید
            </div>
            <p className="text-xs text-[#F5F1E8]/70">
              Team Arban-Tarban · Problem 8 — Knowing the Quaid Beyond the Textbook
            </p>
          </div>
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#F5F1E8]/55">
            History isn’t just remembered. It’s understood.
          </p>
        </div>
      </footer>
    </div>
  );
}