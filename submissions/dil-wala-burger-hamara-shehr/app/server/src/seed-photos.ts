/**
 * Real photographs for the sample reports. All are public domain or CC0, so no credit is needed; sources are in
 * PHOTO-CREDITS.md. They show the same kind of problem, not the place in the report, and the page says so.
 */
const PHOTOS: Record<string, [before: string, after?: string]> = {
  'Garbage pile beside the corner market': ['waste-heap'], 'Rubbish heap by the market wall': ['waste-wall'], 'Overfull waste container not collected': ['waste-bin', 'waste-bin-fixed'],
  'Market waste dumped on the green belt': ['waste-plot', 'waste-fixed'], 'Waste left along the roadside': ['waste-wall', 'waste-path-fixed'], 'Garbage burning in an empty plot': ['waste-burn'],
  'Waste collecting at the old gate': ['waste-street', 'waste-fixed'], 'Illegal dumping behind the college': ['waste-plot'], 'Litter along the walking track': ['waste-heap', 'waste-path-fixed'],
  'Deep pothole at the U-turn': ['road-hole'], 'Broken road edge outside the bus stop': ['road-pothole'], 'Road surface worn out near the crossing': ['road-cracked', 'road-fixed'],
  'Road dug up and never repaired': ['road-trench'], 'Brick paving left unfinished': ['road-bricks', 'waste-path-fixed'], 'Cracked road near the canal crossing': ['road-cracked', 'road-crew-fixed'], 'Large potholes on the link road': ['road-pothole', 'road-crew-fixed'],
  'Low water pressure in the evening': ['water-dry'], 'Water leaking from the main line': ['water-leak', 'water-pipe-fixed'], 'Muddy tap water for three days': ['water-dirty'], 'Burst pipe flooding the footpath': ['water-leak', 'water-pipe-fixed'],
  'Overflowing drain outside the school gate': ['sewer-drain', 'sewer-drain-fixed'], 'Open manhole on the footpath': ['sewer-manhole'], 'Rubbish blocking the storm drain': ['sewer-blocked', 'sewer-drain-fixed'], 'گلی میں سیوریج کا پانی کھڑا ہے': ['sewer-drain'],
  'Broken drain covers near the bazaar': ['sewer-grate', 'sewer-fixed'], 'Standing sewage near the railway crossing': ['sewer-drain'],
  'Street lights out along the service road': ['light-dark', 'light-fixed'], 'No light at the pedestrian crossing': ['light-dark'], 'Tangled wires on a street light pole': ['light-wires', 'light-fixed'], 'Hanging electric wires in a narrow lane': ['light-wires'],
  'Street light always on during the day': ['light-day'], 'No street lights near the hostel': ['light-dark', 'light-fixed'],
  'Hand pump broken in the public park': ['park-pump', 'park-pump-fixed'], 'Broken fence around the children’s park': ['park-fence', 'park-fixed'], 'Digging machine blocking the lane': ['road-trench'],
  // Outside Lahore
  'Uncollected waste beside the shops': ['waste-street', 'waste-fixed'], 'Waste container overflowing': ['waste-bin', 'waste-bin-fixed'], 'Rubbish being burned near homes': ['waste-burn', 'waste-path-fixed'], 'Rubbish dumped into the drain': ['waste-drain', 'sewer-drain-fixed'],
  'Large pothole on the main road': ['road-hole', 'road-fixed'], 'Road surface breaking up': ['road-cracked', 'road-crew-fixed'], 'Trench left open after pipe work': ['road-trench', 'road-fixed'],
  'Water line leaking into the street': ['water-leak', 'water-pipe-fixed'], 'No water supply for four days': ['water-dry', 'water-fixed'], 'Tap water has a bad smell': ['water-dirty', 'water-fixed'],
  'Sewage standing in the street': ['sewer-drain', 'sewer-drain-fixed'], 'Broken gutter cover near the school': ['sewer-grate', 'sewer-fixed'], 'Open manhole in the market street': ['sewer-manhole', 'sewer-fixed'],
  'Street lights not working': ['light-dark', 'light-fixed'], 'No light at the busy crossing': ['light-dark', 'light-fixed'], 'Loose electric wire near a shop': ['light-wires', 'light-fixed'],
  'Broken hand pump in the public park': ['park-pump', 'park-pump-fixed'], 'Broken fence at the playground': ['park-fence', 'park-fixed'],
};
export function photosFor(title: string): { before: string; after: string } {
  const [before, after = ''] = PHOTOS[title] ?? [];
  if (!before) throw new Error(`No sample photo for "${title}".`);
  return { before: `/demo/${before}.webp`, after: after && `/demo/${after}.webp` };
}
